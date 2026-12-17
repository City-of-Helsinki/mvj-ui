import { createContext } from "react";

const PageOverlayContext = createContext<HTMLElement | null>(null);

export default PageOverlayContext;
