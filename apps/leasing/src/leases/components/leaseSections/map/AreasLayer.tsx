import React, { useCallback } from "react";
import L from "leaflet";
import type { StyleFunction } from "leaflet";
import LeafletGeoJSONLayer from "@/components/map/LeafletGeoJSONLayer";
import { addSvgTextPattern } from "@/components/map/svgTextPattern";
import useGeoJsonFeatureInteractions from "@/components/map/useGeoJsonFeatureInteractions";
import { LeaseAreaState } from "@/leases/enums";
import { formatIntegerNumber, getLabelOfOption } from "@/util/helpers";
import { html } from "@/util/html";
import type { LeafletGeoJson } from "types";
import { DRAFT_LEASE_AREA_COLOR } from "@/components/map/mapStyles";

const PREPARATION_PATTERN = {
  textColor: "#000000",
  backgroundColor: DRAFT_LEASE_AREA_COLOR,
  id: "lease-area-preparation-pattern",
  text: "LUONNOS",
};

const isInPreparation = (feature?: GeoJSON.Feature) =>
  feature?.properties?.state === LeaseAreaState.IN_PREPARATION;

type Props = {
  areasGeoJson: LeafletGeoJson;
  color: string;
  defaultArea?: number;
  locationOptions: Array<Record<string, any>>;
  typeOptions: Array<Record<string, any>>;
};

const AreasLayer = ({
  areasGeoJson,
  color,
  defaultArea,
  locationOptions,
  typeOptions,
}: Props) => {
  const getPopupContent = useCallback(
    (feature: GeoJSON.Feature) => {
      const { area, id, identifier, location, type } = feature.properties ?? {};
      return html`<p class="title">
          <strong>
            Vuokrakohde${isInPreparation(feature) ? " (LUONNOS)" : ""}
          </strong>
        </p>
        <p><strong>Id:</strong> ${id}</p>
        <p><strong>Tunnus:</strong> ${identifier}</p>
        <p>
          <strong>Määritelmä:</strong>
          ${getLabelOfOption(typeOptions, type) || "-"}
        </p>
        <p>
          <strong>Kokonaisala:</strong>
          ${area || area === 0 ? `${formatIntegerNumber(area)} m²` : ""}
        </p>
        <p>
          <strong>Sijainti:</strong>
          ${getLabelOfOption(locationOptions, location) || "-"}
        </p>`;
    },
    [locationOptions, typeOptions],
  );
  const isHighlighted = useCallback(
    (feature: GeoJSON.Feature) => feature.properties?.id === defaultArea,
    [defaultArea],
  );
  const applyInteractions = useGeoJsonFeatureInteractions({
    getPopupContent,
    isHighlighted,
  });
  const onEachFeature = useCallback(
    (feature: GeoJSON.Feature, layer: L.Layer) => {
      applyInteractions(feature, layer);
      if (isInPreparation(feature) && layer instanceof L.Path) {
        layer.once("add", () => addSvgTextPattern(layer, PREPARATION_PATTERN));
      }
    },
    [applyInteractions],
  );
  const style = useCallback<StyleFunction>(
    (feature) =>
      isInPreparation(feature)
        ? {
            color: color,
            fillColor: `url(#${PREPARATION_PATTERN.id})`,
            fillOpacity: 0.5,
          }
        : { color },
    [color],
  );

  return (
    <LeafletGeoJSONLayer
      data={areasGeoJson}
      onEachFeature={onEachFeature}
      style={style}
    />
  );
};

export default AreasLayer;
