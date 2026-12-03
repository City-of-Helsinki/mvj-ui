import type L from "leaflet";

const SVG_NAMESPACE = "http://www.w3.org/2000/svg";
const PATTERN_WIDTH = "250";
const PATTERN_HEIGHT = "160";

export type SvgTextPattern = {
  backgroundColor: string;
  textColor: string;
  id: string;
  text: string;
};

type SvgPath = L.Path & {
  _renderer?: {
    _container?: SVGSVGElement;
  };
};

export const addSvgTextPattern = (
  path: L.Path,
  { backgroundColor, textColor, id, text }: SvgTextPattern,
): void => {
  const svg = (path as SvgPath)._renderer?._container;
  if (!svg || svg.querySelector(`#${id}`)) {
    return;
  }

  const defs = document.createElementNS(SVG_NAMESPACE, "defs");
  const pattern = document.createElementNS(SVG_NAMESPACE, "pattern");
  pattern.setAttribute("id", id);
  pattern.setAttribute("width", PATTERN_WIDTH);
  pattern.setAttribute("height", PATTERN_HEIGHT);
  pattern.setAttribute("patternUnits", "userSpaceOnUse");
  pattern.setAttribute("patternTransform", "rotate(-30)");

  const background = document.createElementNS(SVG_NAMESPACE, "rect");
  background.setAttribute("width", PATTERN_WIDTH);
  background.setAttribute("height", PATTERN_HEIGHT);
  background.setAttribute("fill", backgroundColor);

  const label = document.createElementNS(SVG_NAMESPACE, "text");
  label.setAttribute("fill", textColor);
  label.setAttribute("font-size", "20");
  label.setAttribute("font-weight", "600");
  label.setAttribute("opacity", "1");
  label.setAttribute("x", "8");
  label.setAttribute("y", "40");
  label.textContent = text;

  const offsetLabel = label.cloneNode(true) as SVGTextElement;
  offsetLabel.setAttribute("x", "118");
  offsetLabel.setAttribute("y", "120");
  pattern.append(background, label, offsetLabel);
  defs.append(pattern);
  svg.prepend(defs);
};
