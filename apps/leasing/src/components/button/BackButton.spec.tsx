import React from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import BackButton from "./BackButton";

afterEach(cleanup);

it("provides a back label and invokes its click handler", () => {
  const onClick = vi.fn();
  render(<BackButton onClick={onClick} />);
  const button = screen.getByRole("button", { name: "Takaisin" });
  fireEvent.click(button);
  expect(onClick).toHaveBeenCalledOnce();
});
