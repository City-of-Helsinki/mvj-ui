import React from "react";

type Props = {
  active: number | string;
  selectedIndex?: number;
  children: React.ReactNode;
};

const TabContent = ({
  active,
  selectedIndex = Number(active),
  children,
}: Props) => {
  const content = Array.isArray(children)
    ? children[Number(active)] || null
    : children || null;
  return (
    <div
      role={selectedIndex >= 0 ? "tabpanel" : undefined}
      id={selectedIndex >= 0 ? `tab-${selectedIndex}-panel` : undefined}
      aria-labelledby={
        selectedIndex >= 0 ? `tab-${selectedIndex}-button` : undefined
      }
      tabIndex={selectedIndex >= 0 ? 0 : undefined}
    >
      {content}
    </div>
  );
};

export default TabContent;
