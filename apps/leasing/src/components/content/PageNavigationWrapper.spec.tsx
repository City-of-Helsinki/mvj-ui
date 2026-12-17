import React from "react";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import PageNavigationContext from "./PageNavigationContext";
import PageNavigationWrapper from "./PageNavigationWrapper";

afterEach(cleanup);

describe("PageNavigationWrapper", () => {
  it("renders navigation into the shell and removes it on unmount", () => {
    const target = document.createElement("div");
    document.body.appendChild(target);
    const { rerender, unmount } = render(
      <PageNavigationContext.Provider value={target}>
        <PageNavigationWrapper>First navigation</PageNavigationWrapper>
      </PageNavigationContext.Provider>,
    );
    expect(target.textContent).toBe("First navigation");

    rerender(
      <PageNavigationContext.Provider value={target}>
        <PageNavigationWrapper>Updated navigation</PageNavigationWrapper>
      </PageNavigationContext.Provider>,
    );
    expect(target.textContent).toBe("Updated navigation");
    unmount();
    expect(target.textContent).toBe("");
    target.remove();
  });

  it("waits for the shell target and renders inline without a provider", () => {
    const { rerender } = render(
      <PageNavigationContext.Provider value={null}>
        <PageNavigationWrapper>Navigation</PageNavigationWrapper>
      </PageNavigationContext.Provider>,
    );
    expect(screen.queryByText("Navigation")).toBeNull();

    rerender(<PageNavigationWrapper>Navigation</PageNavigationWrapper>);
    expect(screen.getByText("Navigation")).toBeTruthy();
  });
});
