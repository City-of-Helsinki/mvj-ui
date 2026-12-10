import React from "react";
import { get } from "lodash-es";
import format from "date-fns/format";
import { formatDate, formatIntegerNumber, formatNumber } from "@/util/helpers";
import { LeaseReportsFormatOptions } from "@/reports/enums";
import type { Reports, SelectListOption } from "@/types";
import { FieldTypes } from "@/enums";
import type { ReportOptions, ReportOutputField } from "./types";
import { Link } from "hds-react";

/**
 * Get report type options
 * @param {Reports} reports
 * @return {Report[]}
 */
export const getReportTypeOptions = (
  reports: Reports,
): Array<SelectListOption> => {
  if (reports)
    return Object.entries(reports).map(([key, value]) => {
      return {
        value: key,
        label: value.name,
      };
    });
  else return [];
};

/**
 * Get report url
 * @param {Reports} reports
 * @param {string} reportType
 * @return {Report[]}
 */
export const getReportUrl = (reports: Reports, reportType: string): string => {
  let url = "";
  if (reports)
    Object.entries(reports).forEach(([key, value]) => {
      if (key === reportType) url = value.url;
    });
  return url;
};

/**
 * Get payload
 * @param {string} startDate
 * @param {string} endDate
 * @param {string} url
 * @param {string} leaseType
 * @param {string} invoiceState
 * @return {Object[]}
 */
export const getPayload = (
  query: string,
  url: string,
  reportType: string,
): Record<string, any> => {
  return {
    url: url,
    report_type: reportType,
    query: query,
  };
};

/**
 * Get display name from choices
 * @param {Object[]} choices
 * @param {string} value
 * @return {string}
 */
export const getDisplayName = (
  choices: Array<Record<string, any>>,
  value: string,
): string => {
  let displayName = value;
  const matchingName = choices.find(
    (choice) => choice.value === value,
  )?.display_name;

  if (matchingName) {
    displayName = matchingName;
  }

  return displayName;
};

export const getFormattedValue = (
  formatType: string,
  value: string | { url: string; name: string },
  decimals: number | null | undefined = 2,
): string | React.JSX.Element => {
  switch (formatType) {
    case LeaseReportsFormatOptions.DATE:
      return formatDate(value, "dd.MM.yyyy");

    case LeaseReportsFormatOptions.MONEY:
    case LeaseReportsFormatOptions.BOLD_MONEY:
      return `${formatNumber(value, decimals)} €`;

    case LeaseReportsFormatOptions.PERCENTAGE:
      return `${formatNumber(value, decimals)} %`;

    case LeaseReportsFormatOptions.AREA:
      return `${formatNumber(value, decimals)} m²`;

    case LeaseReportsFormatOptions.INTEGER_AREA:
      return `${formatIntegerNumber(value)} m²`;

    case LeaseReportsFormatOptions.URL: {
      if (typeof value === "object" && value !== null) {
        const { url, name } = value;
        return renderReportURL(url, name);
      }
    }
    default:
      return value.toString();
  }
};

/*
 * Get fields
 * @param {object} options
 */
export const getFields = (options: Record<string, any>): Array<any> => {
  return get(options, "actions.GET");
};

/*
 * Get Query parameters
 * @param {object} formValues
 */
export const getQueryParams = (formValues: Record<string, any>): any => {
  let query = "";
  if (formValues)
    Object.entries(formValues).forEach(([key, value]) => {
      if (key.includes("date")) {
        query += `${key}=${format(new Date(value), "yyyy-MM-dd")}&`;
      } else if (key.includes("service_unit")) {
        const serviceUnitIds = value;
        serviceUnitIds.forEach((id) => {
          if (id) {
            query += `service_unit=${id}&`;
          }
        });
      } else query += `${key}=${value}&`;
    });
  return query.slice(0, -1);
};

/**
 * Get outputfields
 * @param {Object} options
 * @return {Array[]}
 */
export const getOutputFields = (
  options: ReportOptions,
): Array<ReportOutputField> => {
  if (options)
    return Object.entries(options.output_fields).map(([key, value]) => {
      return {
        key: key,
        label: value.label,
        choices: value.choices,
        format: value.format,
        isNumeric: value.is_numeric,
      };
    });
  else return [];
};

/**
 * Format type
 * @param {Object} value
 * @return {string}
 */
export const formatType = (value: Record<string, any>): string => {
  const formattedValue = get(value, "type")
    .replace("Model", "")
    .replace("Field", "")
    .replace("Null", "")
    .toLowerCase();

  switch (formattedValue) {
    case "multiplechoice":
      return FieldTypes.MULTISELECT;

    default:
      return formattedValue;
  }
};

export const renderReportURL = (url: string, name: string) => {
  if (url && name) {
    return (
      <Link
        href={url}
        openInNewTab
        style={{ border: "unset", margin: "unset" }}
      >
        {name}
      </Link>
    );
  } else if (!url && name) {
    return name;
  }
  return "-";
};
