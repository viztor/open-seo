import { useQuery } from "@tanstack/react-query";
import { WarningIcon } from "@phosphor-icons/react";
import { BingConnectionCard } from "@/client/features/integrations/BingConnectionCard";
import { BingWebmasterLogo } from "@/client/features/integrations/BingWebmasterLogo";
import { getBingSummary } from "@/serverFunctions/bing";
import {
  formatCount,
  formatCtr,
  formatPosition,
} from "@/client/features/search-performance/SearchPerformanceColumns";
import {
  DashPanel,
  Ghost,
  MetaParts,
  PanelError,
  PanelLink,
  Stat,
} from "./parts";

export function BingCard({
  projectId,
  connected,
}: {
  projectId: string;
  connected: boolean;
}) {
  const summaryQuery = useQuery({
    queryKey: ["dashboardBingSummary", projectId],
    queryFn: () => getBingSummary({ data: { projectId } }),
    enabled: connected,
    staleTime: 10 * 60_000,
  });
  const summaryData = summaryQuery.data;

  // Not connected (or a rejected key discovered by the report call): the
  // connection card sells and runs the whole flow itself.
  if (!connected || (summaryData && !summaryData.connected)) {
    return (
      <div id="connect-bing">
        <BingConnectionCard projectId={projectId} />
      </div>
    );
  }

  const total = summaryData?.connected ? summaryData.summary : null;
  const days =
    summaryData?.connected && summaryData.coverage.days > 0
      ? summaryData.coverage.days
      : null;

  return (
    <DashPanel
      id="bing"
      title="Bing performance"
      icon={<BingWebmasterLogo className="size-4" />}
      meta={
        <MetaParts
          parts={[
            "Bing Webmaster Tools",
            ...(days === null ? [] : [`last ${days} days`]),
          ]}
        />
      }
      action={
        <PanelLink
          to="/p/$projectId/search-performance"
          params={{ projectId }}
          search={{ source: "bing" }}
        >
          View Bing insights
        </PanelLink>
      }
    >
      {summaryQuery.isError ? (
        <PanelError
          title="Couldn't load Bing data"
          error={summaryQuery.error}
          icon={WarningIcon}
          retrying={summaryQuery.isFetching}
          onRetry={() => void summaryQuery.refetch()}
        />
      ) : !summaryData ? (
        <div className="o-dash-body" aria-hidden>
          <div className="o-dash-stats">
            {[56, 64, 48, 44].map((width, index) => (
              <div key={index} className="o-stat">
                <Ghost width={72} height={6} />
                <Ghost width={width} height={14} className="o-dash-ghost-v" />
              </div>
            ))}
          </div>
        </div>
      ) : !total ? (
        <div className="o-dash-body">
          <div className="o-dash-chart-empty o-dash-fill">
            No Bing data yet — it can take a few days to appear after a property
            is verified.
          </div>
        </div>
      ) : (
        <div className="o-dash-body">
          <dl className="o-dash-stats">
            <Stat label="Clicks" value={formatCount(total.clicks)} />
            <Stat label="Impressions" value={formatCount(total.impressions)} />
            <Stat label="CTR" value={formatCtr(total.ctr)} />
            <Stat
              label="Avg position"
              value={
                total.position === undefined
                  ? "—"
                  : formatPosition(total.position)
              }
            />
          </dl>
        </div>
      )}
    </DashPanel>
  );
}
