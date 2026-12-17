import React, { useRef } from "react";
import classNames from "classnames";
import { IconAlertCircleFill, IconSize, Tabs as HdsTabs } from "hds-react";

type Tab = {
  label: string;
  allow: boolean;
  isDirty?: boolean;
  hasError?: boolean;
};

export const getAllowedTabIndex = (active: number | string, tabs: Tab[]) => {
  const index = Number(active);
  return tabs[index]?.allow ? index : tabs.findIndex((tab) => tab.allow);
};

type Props = {
  active: number | string | null | undefined;
  isEditMode?: boolean;
  onTabClick: (tab: number) => void;
  stretch?: boolean;
  tabs: Tab[];
};

const Tabs = ({ active, isEditMode, onTabClick, stretch, tabs }: Props) => {
  const activeIndex = Number(active);
  const shownIndex = useRef(activeIndex);
  const remounts = useRef(0);

  // HDS reads initiallyActiveTab only on mount, remount when the URL changes
  // without a click (e.g. browser back). Clicks already select the tab in HDS.
  if (!Object.is(shownIndex.current, activeIndex)) {
    shownIndex.current = activeIndex;
    remounts.current += 1;
  }

  const visibleTabs = tabs
    .map((tab, index) => ({ ...tab, index }))
    .filter((tab) => tab.allow);
  const requestedIndex = visibleTabs.findIndex(
    (tab) => tab.index === activeIndex,
  );
  const selectedIndex = Math.max(0, requestedIndex);
  const visibleTabKey = visibleTabs.map((tab) => tab.index).join("-");

  if (!visibleTabs.length) return null;

  return (
    <div
      className={classNames("hds-page-tabs", {
        "hds-page-tabs--stretch": stretch,
      })}
    >
      <HdsTabs
        key={`${remounts.current}-${visibleTabKey}`}
        initiallyActiveTab={selectedIndex}
      >
        <HdsTabs.TabList>
          {visibleTabs.map((tab) => (
            <HdsTabs.Tab
              key={tab.index}
              onClick={() => {
                shownIndex.current = tab.index;
                onTabClick(tab.index);
              }}
            >
              {tab.label}
              {isEditMode && tab.hasError && (
                <IconAlertCircleFill
                  className="hds-page-tabs__error"
                  aria-label="Virhe"
                  size={IconSize.Small}
                />
              )}
              {isEditMode && tab.isDirty && !tab.hasError && (
                <i
                  className="hds-page-tabs__dirty"
                  aria-label="Tallentamattomia muutoksia"
                  title="Tallentamattomia muutoksia"
                />
              )}
            </HdsTabs.Tab>
          ))}
        </HdsTabs.TabList>
        {null}
      </HdsTabs>
    </div>
  );
};

export default Tabs;
