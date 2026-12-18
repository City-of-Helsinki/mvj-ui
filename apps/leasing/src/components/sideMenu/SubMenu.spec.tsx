import React, { useState } from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { afterEach, describe, expect, it, vi } from "vitest";
import SubMenu from "./SubMenu";

afterEach(cleanup);

describe("SubMenu", () => {
  it("renders submenu items inline and handles dismissal", () => {
    const onLinkClick = vi.fn();
    const Menu = () => {
      const [open, setOpen] = useState(false);
      return (
        <div className="side-menu">
          <ul>
            <SubMenu
              header="Tools"
              isOpen={open}
              items={[
                {
                  allow: true,
                  text: "Reports",
                  to: "/reports",
                  onClick: onLinkClick,
                },
              ]}
              menuKey="tools"
              onHeaderClick={(key) => setOpen(Boolean(key))}
            />
          </ul>
        </div>
      );
    };
    const { container } = render(
      <MemoryRouter>
        <Menu />
      </MemoryRouter>,
    );
    const toggle = screen.getByRole("button", { name: "Tools" });
    expect(toggle.getAttribute("aria-expanded")).toBe("false");
    expect(
      toggle
        .querySelector('svg[aria-label="angle-down"]')
        ?.getAttribute("aria-hidden"),
    ).toBe("true");
    fireEvent.click(toggle.querySelector('svg[aria-label="angle-down"] path')!);
    expect(toggle.getAttribute("aria-expanded")).toBe("true");
    expect(
      toggle
        .querySelector('svg[aria-label="angle-up"]')
        ?.getAttribute("aria-hidden"),
    ).toBe("true");
    fireEvent.click(toggle.querySelector('svg[aria-label="angle-up"] path')!);
    expect(toggle.getAttribute("aria-expanded")).toBe("false");
    fireEvent.click(toggle.querySelector('svg[aria-label="angle-down"] path')!);
    expect(toggle.getAttribute("aria-expanded")).toBe("true");
    const link = screen.getByText("Reports");
    const submenu = container.querySelector(".side-menu__submenu");
    expect(submenu?.contains(link)).toBe(true);
    expect(submenu?.classList.contains("side-menu__submenu--is-open")).toBe(
      true,
    );
    fireEvent.click(link);
    expect(onLinkClick).toHaveBeenCalledOnce();
    expect(screen.getByText("Reports")).toBeTruthy();
    fireEvent.keyDown(window, { keyCode: 27 });
    expect(toggle.getAttribute("aria-expanded")).toBe("false");
    expect(submenu?.classList.contains("side-menu__submenu--is-open")).toBe(
      false,
    );
    fireEvent.click(toggle.querySelector('svg[aria-label="angle-down"] path')!);
    expect(toggle.getAttribute("aria-expanded")).toBe("true");
    fireEvent.click(document.body);
    expect(toggle.getAttribute("aria-expanded")).toBe("false");
  });
});
