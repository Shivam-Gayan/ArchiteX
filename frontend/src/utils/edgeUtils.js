/**
 * Edge utilities for ArchiteX.
 *
 * Source of truth: Backend GET /api/v1/edge-types (ApiContract.md §6).
 * All edge types, labels, descriptions, and defaultColor hex values
 * are fetched dynamically from the backend and passed here.
 */

/**
 * Resolves the color hex for an edge type directly from the backend-provided edgeTypes schema list.
 * @param {string} type - Edge type identifier (e.g. "Reads", "Writes", "Traffic")
 * @param {Array} edgeTypesList - List of edge types fetched from GET /api/v1/edge-types
 * @returns {string} Hex color string provided by the backend, or a fallback if still loading
 */
export const getEdgeColor = (type, edgeTypesList = []) => {
  if (Array.isArray(edgeTypesList) && edgeTypesList.length > 0) {
    const found = edgeTypesList.find((e) => e.type === type);
    if (found?.defaultColor) {
      return found.defaultColor;
    }
  }
  return '#6366F1';
};

/**
 * Returns a dictionary mapping edge type -> defaultColor directly from the backend response.
 * @param {Array} edgeTypesList - List of edge types fetched from GET /api/v1/edge-types
 * @returns {Record<string, string>}
 */
export const createEdgeColorMap = (edgeTypesList = []) => {
  const map = {};
  if (Array.isArray(edgeTypesList)) {
    for (const item of edgeTypesList) {
      if (item.type && item.defaultColor) {
        map[item.type] = item.defaultColor;
      }
    }
  }
  return map;
};
