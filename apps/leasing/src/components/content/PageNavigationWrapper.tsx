import React, { useContext } from "react";
import { createPortal } from "react-dom";
import PageNavigationContext from "./PageNavigationContext";

type Props = {
  children: React.ReactNode;
};

const PageNavigationWrapper = ({ children }: Props) => {
  const target = useContext(PageNavigationContext);
  const navigation = (
    <div className="content__page-navigator-wrapper">{children}</div>
  );

  if (target === undefined) return navigation;
  return target ? createPortal(navigation, target) : null;
};

export default PageNavigationWrapper;
