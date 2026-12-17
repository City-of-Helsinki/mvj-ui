import React from "react";
import { cleanup, fireEvent, render } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { afterEach, describe, expect, it, vi } from "vitest";
import SideMenu from "./SideMenu";
import { fetchUsersPermissions } from "@/usersPermissions/slice";

const dispatch = vi.fn();
vi.mock("@/root/hooks", () => ({
  useAppDispatch: () => dispatch,
  useAppSelector: (selector) =>
    selector({ usersPermissions: { isFetching: false, permissions: [] } }),
}));

vi.mock("@/app/ModalContext", () => ({
  ActionTypes: { SHOW_CONFIRMATION_MODAL: "confirm" },
  ModalConsumer: ({ children }) => children({ modalDispatch: vi.fn() }),
}));

afterEach(cleanup);

describe("SideMenu", () => {
  it("keeps menu content visible until the closing transition ends", () => {
    const props = {
      isOpen: false,
      onLinkClick: vi.fn(),
    };
    const view = (isOpen: boolean) => (
      <MemoryRouter>
        <SideMenu {...props} isOpen={isOpen} />
      </MemoryRouter>
    );
    const { container, rerender } = render(view(false));
    expect(dispatch).toHaveBeenCalledWith(fetchUsersPermissions());
    const menu = container.querySelector(".side-menu") as HTMLElement;
    expect(menu.tagName).toBe("NAV");
    expect(menu.getAttribute("aria-label")).toBe("Päävalikko");
    expect(menu.id).toBe("main-navigation");
    const list = menu.querySelector("ul") as HTMLElement;
    expect(list.hidden).toBe(true);
    rerender(view(true));
    expect(list.hidden).toBe(false);
    expect(menu.classList.contains("is-opening")).toBe(true);
    fireEvent.transitionEnd(menu);
    rerender(view(false));
    expect(list.hidden).toBe(false);
    expect(menu.classList.contains("is-closing")).toBe(true);
    fireEvent.transitionEnd(menu);
    expect(list.hidden).toBe(true);
    expect(dispatch).toHaveBeenCalledTimes(1);
  });
});
