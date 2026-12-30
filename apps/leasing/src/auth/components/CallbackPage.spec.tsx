import React from "react";
import { cleanup, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { automaticLoginStorageKey } from "../constants";
import CallbackPage from "./CallbackPage";

const mocks = vi.hoisted(() => ({
  navigate: vi.fn(),
  callbackHandler: vi.fn(),
}));

vi.mock("hds-react", async (importOriginal) => ({
  ...(await importOriginal<typeof import("hds-react")>()),
  LoginCallbackHandler: mocks.callbackHandler,
  isHandlingLoginCallbackError: () => false,
}));

vi.mock("react-router", () => ({ useNavigate: () => mocks.navigate }));
vi.mock("@/root/routes", () => ({
  Routes: { LEASES: "leases" },
  getRouteById: () => "/leases",
}));
vi.mock("@/util/storage", () => ({
  getRedirectUrlFromSessionStorage: () => "/leases/42?tab=rent#details",
}));

describe("automatic login callback", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.callbackHandler.mockReturnValue(null);
    sessionStorage.setItem(automaticLoginStorageKey, "pending");
  });

  afterEach(() => {
    cleanup();
    sessionStorage.clear();
    vi.restoreAllMocks();
  });

  it("returns to the requested page on success", () => {
    render(<CallbackPage />);
    mocks.callbackHandler.mock.lastCall?.[0].onSuccess();

    expect(sessionStorage.getItem(automaticLoginStorageKey)).toBe("done");
    expect(mocks.navigate).toHaveBeenCalledWith("/leases/42?tab=rent#details", {
      replace: true,
    });
  });

  it.each(["login_required", "interaction_required"])(
    "quietly falls back on %s without allowing another attempt",
    (code) => {
      const logError = vi.spyOn(console, "error").mockImplementation(() => {});
      render(<CallbackPage />);
      mocks.callbackHandler.mock.lastCall?.[0].onError({
        originalError: Object.assign(new Error(code), { error: code }),
      });

      expect(sessionStorage.getItem(automaticLoginStorageKey)).toBe("done");
      expect(mocks.navigate).toHaveBeenCalledWith(
        "/leases/42?tab=rent#details",
        {
          replace: true,
        },
      );
      expect(logError).not.toHaveBeenCalled();
    },
  );

  it("reports unexpected callback failures before falling back", () => {
    const logError = vi.spyOn(console, "error").mockImplementation(() => {});
    const error = new Error("Token exchange failed");
    render(<CallbackPage />);
    mocks.callbackHandler.mock.lastCall?.[0].onError(error);

    expect(logError).toHaveBeenCalledWith("Login Callback Error:", error);
    expect(mocks.navigate).toHaveBeenCalledOnce();
  });

  it("returns to the login page after a manual callback failure", () => {
    sessionStorage.setItem(automaticLoginStorageKey, "done");
    vi.spyOn(console, "error").mockImplementation(() => {});
    render(<CallbackPage />);
    mocks.callbackHandler.mock.lastCall?.[0].onError(new Error("Login failed"));

    expect(mocks.navigate).toHaveBeenCalledWith("/leases/42?tab=rent#details", {
      replace: true,
    });
  });
});
