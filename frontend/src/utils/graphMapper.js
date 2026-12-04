/**
 * graphMapper.js — Maps React Flow canvas state to ArchiteX API Contract format.
 *
 * Spec reference: ApiContract.md §4 (POST /validate request body).
 *
 * Crucial mapping rules:
 * - Edge `source` is renamed to `sourceId`
 * - Edge `target` is renamed to `targetId`
 * - Edge `type` defaults to "Traffic"
 * - Node `properties` defaults to {}
 */

export function buildValidatePayload(nodes = [], edges = [], simulation = null, ruleFilter = null) {
  return {
    graph: {
      nodes: nodes.map((node) => ({
        id: node.id,
        type: node.data?.type || 'Server',
        label: node.data?.label || node.data?.type || 'Component',
        properties: node.data?.properties || {},
      })),
      edges: edges.map((edge) => ({
        id: edge.id,
        type: edge.data?.type || 'Traffic',
        sourceId: edge.source,
        targetId: edge.target,
        properties: edge.data?.properties || {},
      })),
    },
    ...(simulation && Object.keys(simulation).length > 0 ? { simulation } : {}),
    ...(ruleFilter ? { ruleFilter } : {}),
  };
}
