/**
 * Default coordinates for Map (helsinki centrum)
 * @readonly
 * @const {{lat: number, lng: number}}
 */
export const DEFAULT_CENTER = {
  lat: 60.1699,
  lng: 24.9384,
};

/**
 * Default zoom level
 * @readonly
 * @const {number}
 */
export const DEFAULT_ZOOM = 5;

/**
 * Minimum zoom
 * @readonly
 * @const {number}
 */
export const MIN_ZOOM = 2;

/**
 * Maximum zoom
 * @readonly
 * @const {number}
 */
export const MAX_ZOOM = 12;

/**
 * Url of the ptp.hel.fi API
 * @readonly
 * @const {string}
 */
export const PAIKKATIETOPALVELU_URL = "https://ptp.hel.fi";

/**
 * Url of the City of Helsinki map WMS service
 * @readonly
 * @const {string}
 */
export const HELSINKI_WMS_URL =
  "https://kartta.hel.fi/ws/geoserver/avoindata/wms?";

/**
 * Delete modal button text
 * @readonly
 * @const {string}
 */
export const DELETE_MODAL_BUTTON_TEXT = "Poista";

/**
 * Maximum number of results per page on list tables
 * @readonly
 * @const {number}
 */
export const LIST_TABLE_PAGE_SIZE = 25;

/**
 * Base url for Service Map API
 * @readonly
 * @const {string}
 */
export const SERVICE_MAP_URL = "https://api.hel.fi/servicemap/v2";

/**
 * Maximum file size for uploads in megabytes
 */
export const MAX_FILE_SIZE_MB = 20;

/**
 * Maximum file size for uploads in bytes
 */
export const MAX_FILE_SIZE_BYTES = MAX_FILE_SIZE_MB * 1024 * 1024;
