/** React Query keys for the Bing surfaces. A connect, disconnect, or account
 *  change must invalidate every view that shows the connection, not only the
 *  card that made the change. */
export const bingConnectionKey = (projectId: string) => [
  "bingConnection",
  projectId,
];
export const bingSitesKey = (projectId: string) => ["bingSites", projectId];

/** Views that read Bing data for one project, besides the connection itself. */
export function bingDependentKeys(projectId: string) {
  return [
    ["dashboardActivation", projectId],
    ["dashboardBingSummary", projectId],
    ["bingSummary", projectId],
    ["bingPerformance", projectId],
  ];
}
