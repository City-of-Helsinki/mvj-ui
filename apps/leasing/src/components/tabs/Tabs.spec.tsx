import React from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { MemoryRouter, useLocation, useNavigate } from "react-router";
import Tabs, { getAllowedTabIndex } from "@/components/tabs/Tabs";
import TabContent from "@/components/tabs/TabContent";

afterEach(cleanup);

describe("Tabs", () => {
  const tabs = [
    { label: "Summary", allow: true },
    { label: "Hidden", allow: false },
    { label: "Rents", allow: true, isDirty: true },
    { label: "Contracts", allow: true, isDirty: true, hasError: true },
  ];

  it("adds the stretch modifier only when requested", () => {
    const { container, rerender } = render(
      <Tabs active={0} onTabClick={vi.fn()} tabs={tabs} />,
    );
    expect(container.querySelector(".hds-page-tabs--stretch")).toBeNull();
    rerender(<Tabs active={0} onTabClick={vi.fn()} stretch tabs={tabs} />);
    expect(container.querySelector(".hds-page-tabs--stretch")).not.toBeNull();
  });

  it("keeps URL indexes when filtering tabs and marks edits", () => {
    const onTabClick = vi.fn();
    render(<Tabs active={2} isEditMode onTabClick={onTabClick} tabs={tabs} />);

    expect(screen.queryByRole("tab", { name: "Hidden" })).toBeNull();
    expect(
      screen.getByRole("tab", { name: /Rents/ }).getAttribute("aria-selected"),
    ).toBe("true");
    expect(screen.getByLabelText("Tallentamattomia muutoksia")).toBeTruthy();
    expect(screen.getByLabelText("Virhe")).toBeTruthy();
    fireEvent.click(screen.getByRole("tab", { name: /Contracts/ }));
    expect(onTabClick).toHaveBeenCalledWith(3);
  });

  it("renders a single permitted tab", () => {
    render(<Tabs active={0} onTabClick={vi.fn()} tabs={tabs.slice(0, 2)} />);
    expect(screen.getAllByRole("tab")).toHaveLength(1);
    expect(
      screen
        .getByRole("tab", { name: "Summary" })
        .getAttribute("aria-selected"),
    ).toBe("true");
  });

  it("follows the selected tab when the URL changes", () => {
    const { rerender } = render(
      <Tabs active={0} onTabClick={vi.fn()} tabs={tabs} />,
    );
    rerender(<Tabs active={2} onTabClick={vi.fn()} tabs={tabs} />);
    expect(
      screen.getByRole("tab", { name: "Rents" }).getAttribute("aria-selected"),
    ).toBe("true");
    rerender(<Tabs active={0} onTabClick={vi.fn()} tabs={tabs} />);
    expect(
      screen
        .getByRole("tab", { name: "Summary" })
        .getAttribute("aria-selected"),
    ).toBe("true");
  });

  it("keeps the tab list mounted on click but remounts on external URL changes", () => {
    const onTabClick = vi.fn();
    const { rerender } = render(
      <Tabs active={0} onTabClick={onTabClick} tabs={tabs} />,
    );
    const tabList = screen.getByRole("tablist");

    fireEvent.click(screen.getByRole("tab", { name: "Rents" }));
    rerender(<Tabs active={2} onTabClick={onTabClick} tabs={tabs} />);
    expect(screen.getByRole("tablist")).toBe(tabList);

    rerender(<Tabs active={0} onTabClick={onTabClick} tabs={tabs} />);
    expect(screen.getByRole("tablist")).not.toBe(tabList);
    expect(
      screen
        .getByRole("tab", { name: "Summary" })
        .getAttribute("aria-selected"),
    ).toBe("true");
  });

  it("accepts string URL indexes and invalid values without looping", () => {
    const { rerender } = render(
      <Tabs active="2" onTabClick={vi.fn()} tabs={tabs} />,
    );
    expect(
      screen.getByRole("tab", { name: "Rents" }).getAttribute("aria-selected"),
    ).toBe("true");
    rerender(<Tabs active="invalid" onTabClick={vi.fn()} tabs={tabs} />);
    expect(screen.getAllByRole("tab")).toHaveLength(3);
  });

  it.each(["999", "1", "invalid"])(
    "normalizes unavailable URL tab %s and displays the permitted panel",
    (requestedTab) => {
      const allowedTabs = [
        { label: "Hidden", allow: false },
        { label: "Also hidden", allow: false },
        { label: "Rents", allow: true },
      ];
      const Page = () => {
        const location = useLocation();
        const navigate = useNavigate();
        const query = new URLSearchParams(location.search);
        const active = getAllowedTabIndex(
          Number(query.get("tab")),
          allowedTabs,
        );
        return (
          <>
            <span data-testid="url">{location.search}</span>
            <Tabs
              active={active}
              tabs={allowedTabs}
              onTabClick={(tab) => {
                query.set("tab", String(tab));
                navigate({ search: query.toString() });
              }}
            />
            <TabContent active={active} selectedIndex={active === 2 ? 0 : -1}>
              <div>Hidden content</div>
              <div>Also hidden content</div>
              <div>Rents content</div>
            </TabContent>
          </>
        );
      };

      render(
        <MemoryRouter initialEntries={[`/?tab=${requestedTab}&other=kept`]}>
          <Page />
        </MemoryRouter>,
      );

      const tab = screen.getByRole("tab", { name: "Rents" });
      expect(tab.getAttribute("tabindex")).toBe("0");
      expect(tab.getAttribute("aria-selected")).toBe("true");
      expect(screen.getByTestId("url").textContent).toBe(
        `?tab=${requestedTab}&other=kept`,
      );
      expect(screen.getByRole("tabpanel", { name: "Rents" }).textContent).toBe(
        "Rents content",
      );
    },
  );

  it("does not request a fallback when no tabs are permitted", () => {
    const onTabClick = vi.fn();
    expect(getAllowedTabIndex(999, [{ label: "Hidden", allow: false }])).toBe(
      -1,
    );
    render(<Tabs active={999} onTabClick={onTabClick} tabs={[]} />);
    expect(screen.queryByRole("tablist")).toBeNull();
    expect(onTabClick).not.toHaveBeenCalled();
  });

  it("normalizes a selection when permissions change", () => {
    const onTabClick = vi.fn();
    const permittedTabs = tabs.map((tab, index) =>
      index === 2 ? { ...tab, allow: false } : tab,
    );
    const { rerender } = render(
      <Tabs active={2} onTabClick={onTabClick} tabs={tabs} />,
    );
    rerender(
      <Tabs
        active={getAllowedTabIndex(2, permittedTabs)}
        onTabClick={onTabClick}
        tabs={permittedTabs}
      />,
    );
    expect(onTabClick).not.toHaveBeenCalled();
    expect(screen.getByRole("tab", { name: "Summary" }).tabIndex).toBe(0);
    fireEvent.click(screen.getByRole("tab", { name: "Contracts" }));
    expect(onTabClick).toHaveBeenCalledWith(3);
  });

  it("links an unfiltered panel and retains single-child content", () => {
    const { rerender } = render(
      <TabContent active={1}>
        <div>First</div>
        <div>Second</div>
      </TabContent>,
    );
    expect(screen.getByRole("tabpanel").id).toBe("tab-1-panel");
    expect(screen.getByRole("tabpanel").textContent).toBe("Second");
    rerender(
      <TabContent active={1}>
        <div>Only child</div>
      </TabContent>,
    );
    expect(screen.getByRole("tabpanel").textContent).toBe("Only child");
  });

  it("supports keyboard selection and links the selected panel", () => {
    const onTabClick = vi.fn();
    render(
      <>
        <Tabs
          active={2}
          isEditMode={false}
          onTabClick={onTabClick}
          tabs={tabs}
        />
        <TabContent active={2} selectedIndex={1}>
          <div>Summary content</div>
          <div>Hidden content</div>
          <div>Rents content</div>
        </TabContent>
      </>,
    );

    const selectedTab = screen.getByRole("tab", { name: "Rents" });
    const panel = screen.getByRole("tabpanel", { name: "Rents" });
    expect(selectedTab.getAttribute("aria-controls")).toBe(panel.id);
    expect(panel.textContent).toBe("Rents content");
    fireEvent.keyDown(selectedTab, { key: "Enter" });
    expect(onTabClick).toHaveBeenCalledWith(2);
  });
});
