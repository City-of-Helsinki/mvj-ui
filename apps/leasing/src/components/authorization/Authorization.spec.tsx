import React from "react";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import Authorization from "./Authorization";

describe("Authorization content", () => {
  it("renders text when access is allowed", () => {
    render(<Authorization allow>Allowed content</Authorization>);

    expect(screen.getByText("Allowed content")).toBeDefined();
  });

  it("renders multiple children when access is allowed", () => {
    render(
      <Authorization allow>
        {[<span key="first">First</span>, <span key="second">Second</span>]}
      </Authorization>,
    );

    expect(screen.getByText("First")).toBeDefined();
    expect(screen.getByText("Second")).toBeDefined();
  });

  it("renders fallback text instead of protected content", () => {
    render(
      <Authorization allow={false} errorComponent="Access denied">
        Protected content
      </Authorization>,
    );

    expect(screen.getByText("Access denied")).toBeDefined();
    expect(screen.queryByText("Protected content")).toBeNull();
  });

  it("renders nothing when access is denied without a fallback", () => {
    const { container } = render(
      <Authorization allow={false}>Protected content</Authorization>,
    );

    expect(container.innerHTML).toBe("");
  });

  it("accepts empty content when access is allowed", () => {
    const { container } = render(<Authorization allow>{null}</Authorization>);

    expect(container.innerHTML).toBe("");
  });
});
