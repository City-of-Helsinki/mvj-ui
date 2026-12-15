import React from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import Tabs from "@/components/tabs/Tabs";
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
