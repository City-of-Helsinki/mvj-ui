import React from "react";
import { flushSync } from "react-dom";
import { createRoot } from "react-dom/client";
import * as Sentry from "@sentry/react";
import { afterEach, describe, expect, it, vi } from "vitest";

describe("React 19 error reporting", () => {
  afterEach(async () => {
    await Sentry.close();
    vi.restoreAllMocks();
  });

  it("reports uncaught render errors through the root handler", async () => {
    const beforeSend = vi.fn(() => null);
    Sentry.init({
      dsn: "https://public@example.com/1",
      defaultIntegrations: false,
      beforeSend,
    });
    const consoleError = vi
      .spyOn(console, "error")
      .mockImplementation(() => {});
    const root = createRoot(document.createElement("div"), {
      onUncaughtError: Sentry.reactErrorHandler((error) => {
        console.error(error);
      }),
    });
    const renderError = new Error("Uncaught render failure");
    const ThrowingComponent = () => {
      throw renderError;
    };

    try {
      flushSync(() => {
        root.render(<ThrowingComponent />);
      });
      await Sentry.flush();

      expect(beforeSend).toHaveBeenCalledTimes(1);
      expect(beforeSend).toHaveBeenCalledWith(
        expect.objectContaining({
          exception: expect.objectContaining({
            values: expect.arrayContaining([
              expect.objectContaining({ value: renderError.message }),
            ]),
          }),
        }),
        expect.anything(),
      );
      expect(consoleError).toHaveBeenCalledWith(renderError);
    } finally {
      flushSync(() => root.unmount());
    }
  });
});
