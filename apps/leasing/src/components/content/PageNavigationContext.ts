import { createContext } from "react";

const PageNavigationContext = createContext<HTMLElement | null | undefined>(
  undefined,
);

export default PageNavigationContext;
