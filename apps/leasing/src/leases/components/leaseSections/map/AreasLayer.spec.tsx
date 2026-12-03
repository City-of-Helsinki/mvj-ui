import React from "react";
import { render } from "@testing-library/react";
import L from "leaflet";
import { describe, expect, it } from "vitest";
import { LeafletMapContext } from "@/components/map/LeafletMapContext";
import type { LeafletGeoJson } from "types";
import AreasLayer from "./AreasLayer";

describe("AreasLayer", () => {
  it("watermarks only areas in preparation", () => {
    const container = document.createElement("div");
    const map = L.map(container, { renderer: new L.SVG() }).setView([0, 0], 10);
    const group = L.layerGroup().addTo(map);
    const geometry: GeoJSON.Polygon = {
      type: "Polygon",
      coordinates: [
        [
          [0, 0],
          [0, 1],
          [1, 1],
          [0, 0],
        ],
      ],
    };
    const areasGeoJson: LeafletGeoJson = {
      type: "FeatureCollection",
      features: [
        {
          type: "Feature",
          geometry,
          properties: { id: 1, state: "in_preparation" },
        },
        {
          type: "Feature",
          geometry,
          properties: { id: 2, state: "active" },
        },
      ],
    };
    const { unmount } = render(
      <LeafletMapContext.Provider value={group}>
        <AreasLayer
          areasGeoJson={areasGeoJson}
          color="#123456"
          locationOptions={[]}
          typeOptions={[]}
        />
      </LeafletMapContext.Provider>,
    );

    try {
      const paths = [
        ...map.getPanes().overlayPane.querySelectorAll("svg path"),
      ];
      const [draft, activeArea] = paths;
      const pattern = container.querySelector("pattern");
      expect(pattern?.querySelector("text")?.textContent).toBe("LUONNOS");
      expect(draft.getAttribute("fill")).toBe(`url(#${pattern?.id})`);
      expect(activeArea.getAttribute("fill")).toBe("#123456");
    } finally {
      unmount();
      map.remove();
    }
  });
});
