import React, { useCallback } from "react";
import isFuture from "date-fns/isFuture";
import type { StyleFunction } from "leaflet";
import LeafletGeoJSONLayer from "@/components/map/LeafletGeoJSONLayer";
import {
  ARCHIVED_LEASE_AREA_COLOR,
  DRAFT_LEASE_AREA_COLOR,
} from "@/components/map/mapStyles";
import useGeoJsonFeatureInteractions from "@/components/map/useGeoJsonFeatureInteractions";
import { LeaseFieldTitles } from "@/leases/enums";
import { formatDate, getLabelOfOption, isArchived } from "@/util/helpers";
import { html } from "@/util/html";
import { getRouteById, Routes } from "@/root/routes";
import type {
  LeafletGeoJson,
  LeafletLeaseFeature,
  LeaseFeatureProperties,
} from "@/types";

type Props = {
  color: string;
  defaultPlot?: number;
  leasesGeoJson: LeafletGeoJson;
  search: string;
  stateOptions: Array<Record<string, any>>;
};

const LeaseListLayer: React.FC<Props> = ({
  color,
  defaultPlot,
  leasesGeoJson,
  search,
  stateOptions,
}) => {
  const getPopupContent = useCallback(
    (feature: LeafletLeaseFeature) => {
      const { end_date, id, identifier, start_date, state } =
        feature.properties ?? {};
      const getLeaseLink = () => {
        return `${getRouteById(Routes.LEASE)}/${identifier}/${search}`;
      };

      return html`<p class="title">
          <strong>${getLabelOfOption(stateOptions, state) || "-"}</strong>
        </p>
        <p><strong>Id:</strong> ${id}</p>
        <p>
          <strong>${LeaseFieldTitles.IDENTIFIER}:</strong>
          <a href="${getLeaseLink()}">${identifier}</a>
        </p>
        <p>
          <strong>${LeaseFieldTitles.START_DATE}:</strong>
          ${formatDate(start_date) || "-"}
        </p>
        <p>
          <strong>${LeaseFieldTitles.END_DATE}:</strong>
          ${formatDate(end_date) || "-"}
        </p>`;
    },
    [search, stateOptions],
  );
  const isHighlighted = useCallback(
    (feature: LeafletLeaseFeature) => feature.properties?.id === defaultPlot,
    [defaultPlot],
  );
  const onEachFeature = useGeoJsonFeatureInteractions({
    getPopupContent,
    isHighlighted,
  });
  const style = useCallback<StyleFunction>(
    (feature) => {
      const lease: LeaseFeatureProperties = feature?.properties;

      if (isArchived(lease)) {
        return { color: ARCHIVED_LEASE_AREA_COLOR };
      }

      if (
        (lease?.start_date && isFuture(new Date(lease.start_date))) ||
        lease?.all_areas_in_preparation
      ) {
        return { color: DRAFT_LEASE_AREA_COLOR };
      }

      return { color };
    },
    [color],
  );

  return (
    <LeafletGeoJSONLayer
      data={leasesGeoJson}
      onEachFeature={onEachFeature}
      style={style}
    />
  );
};

export default LeaseListLayer;
