import React from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, useNavigate } from "react-router";
import { afterEach, describe, expect, it, vi } from "vitest";
import TopNavigation from "./TopNavigation";

vi.mock("@/app/ModalContext", () => ({
  ActionTypes: { SHOW_CONFIRMATION_MODAL: "confirm" },
  ModalConsumer: ({ children }) => children({ modalDispatch: vi.fn() }),
}));
vi.mock("@/components/inputs/SearchInput", () => ({
  default: ({ value, onChange }) => (
    <input aria-label="Search" value={value} onChange={onChange} />
  ),
}));

afterEach(cleanup);

describe("TopNavigation", () => {
  it("resets search on pathname changes but preserves edits on query changes", () => {
    const props = {
      isMenuOpen: false,
      linkUrl: "/",
      onLogout: vi.fn(),
      pageTitle: "Leases",
      showSearch: true,
      toggleSideMenu: vi.fn(),
      toggleDisplayUserGroups: vi.fn(),
      displayUserGroups: false,
      userActiveServiceUnit: null as any,
      userServiceUnits: [],
      username: "User",
    };
    const NavigationControls = () => {
      const navigate = useNavigate();
      return (
        <>
          <button onClick={() => navigate("/leases?search=changed")}>
            Query
          </button>
          <button onClick={() => navigate("/contacts?search=next")}>
            Path
          </button>
        </>
      );
    };
    render(
      <MemoryRouter initialEntries={["/leases?search=initial"]}>
        <TopNavigation {...props} />
        <NavigationControls />
      </MemoryRouter>,
    );
    const input = screen.getByLabelText("Search") as HTMLInputElement;
    const menuButton = screen.getByRole("button", {
      name: "Avaa tai sulje päävalikko",
    });
    expect(menuButton.getAttribute("aria-expanded")).toBe("false");
    expect(menuButton.getAttribute("aria-controls")).toBe("main-navigation");
    expect(input.value).toBe("initial");
    fireEvent.change(input, { target: { value: "edited" } });
    fireEvent.click(screen.getByText("Query"));
    expect(input.value).toBe("edited");
    fireEvent.click(screen.getByText("Path"));
    expect(input.value).toBe("next");
  });
});
