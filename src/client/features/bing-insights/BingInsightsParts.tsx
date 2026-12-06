import { useMemo, useState } from "react";
import {
  ChartLineIcon,
  GlobeIcon,
  MagnifyingGlassMinusIcon,
  TargetIcon,
} from "@phosphor-icons/react";
import { cn } from "cn";
import { Btn, cssVars, Spinner } from "@/client/components/optic";
import { BingConnectionCard } from "@/client/features/integrations/BingConnectionCard";
import { Message } from "@/client/features/search-performance/tableParts";
import { formatPeriod } from "@/client/features/search-performance/chartMath";
import {
  METRICS,
  type MetricKey,
} from "@/client/features/search-performance/metrics";
import { PerformanceChart } from "@/client/features/search-performance/PerformanceChart";
import {
  formatCount,
  formatCtr,
  formatPosition,
} from "@/client/features/search-performance/SearchPerformanceColumns";
import type {
  BingCoverage,
  BingSiteSummary,
} from "@/server/features/bing/bingPerformance";
import type { BingTrafficRow } from "@/server/lib/bingClient";

// Bing's daily traffic endpoint provides clicks & impressions (and derived CTR),
// not daily average position, so clicks/impressions/ctr toggle chart lines while
// average position stays an informational summary tile.
const CHART_KEYS = new Set<MetricKey>(["clicks", "impressions", "ctr"]);

/** The whole-site headline tiles and Optic daily trend chart. */
export function BingSummary({
  pending,
  summary,
  coverage,
  trend,
}: {
  pending: boolean;
  summary: BingSiteSummary | null;
  coverage?: BingCoverage;
  trend: BingTrafficRow[];
}) {
  const [picked, setPicked] = useState<MetricKey[]>(["clicks", "impressions"]);

  const chartDays = useMemo(
    () =>
      trend.map((day) => ({
        date: day.date,
        clicks: day.clicks,
        impressions: day.impressions,
        ctr: day.impressions > 0 ? day.clicks / day.impressions : null,
        position: null,
      })),
    [trend],
  );

  const toggle = (key: MetricKey) => {
    if (!CHART_KEYS.has(key)) return;
    setPicked((current) => {
      if (!current.includes(key)) return [...current, key];
      return current.length > 1
        ? current.filter((item) => item !== key)
        : current;
    });
  };

  if (pending) {
    return (
      <section
        className="o-panel o-thick o-cast sp-summary"
        aria-busy
        aria-label="Loading Bing performance"
      >
        <div className="sp-tiles" style={cssVars({ "--n": "4" })} aria-hidden>
          {[0, 1, 2, 3].map((index) => (
            <div key={index} className="sp-tile sp-tile-ghost">
              <span className="o-ghost" style={{ width: 84, height: 6 }} />
              <span className="o-ghost" style={{ width: 72, height: 16 }} />
              <span className="o-ghost" style={{ width: 44, height: 6 }} />
            </div>
          ))}
        </div>
        <div className="sp-chart-wrap">
          <div className="o-load-line sp-load-inline" role="status">
            <Spinner />
            <span>
              Loading your Bing Webmaster data
              <span className="o-sep"> · </span>
              usually a few seconds
            </span>
          </div>
          <span className="o-ghost sp-chart-ghost" />
        </div>
      </section>
    );
  }

  const values: Record<MetricKey, string> = {
    clicks: summary ? formatCount(summary.clicks) : "—",
    impressions: summary ? formatCount(summary.impressions) : "—",
    ctr: summary ? formatCtr(summary.ctr) : "—",
    position:
      summary?.position === undefined ? "—" : formatPosition(summary.position),
  };

  const periodText =
    coverage?.startDate && coverage.endDate
      ? `${formatPeriod(coverage.startDate, coverage.endDate)} (${coverage.days} days, ${coverage.timeZone})`
      : null;

  return (
    <section
      className="o-panel o-thick o-cast sp-summary"
      aria-label="Bing performance"
    >
      <div
        className="sp-tiles"
        role="group"
        aria-label="Metrics shown in the chart"
        style={cssVars({ "--n": "4" })}
      >
        {METRICS.map((metric) => {
          const toggleable =
            CHART_KEYS.has(metric.key) && chartDays.length >= 2;
          const on = toggleable && picked.includes(metric.key);
          return toggleable ? (
            <button
              key={metric.key}
              type="button"
              className={cn("sp-tile", on && "o-thick o-cast")}
              aria-pressed={on}
              data-on={on ? "" : undefined}
              style={cssVars({ "--c": metric.color })}
              onClick={() => toggle(metric.key)}
              title={
                on && picked.length === 1
                  ? undefined
                  : on
                    ? `Hide ${metric.noun} from the chart`
                    : `Show ${metric.noun} in the chart`
              }
            >
              <span className="sp-tile-k">
                <i className="sp-key-box" aria-hidden />
                {metric.label}
              </span>
              <span className="sp-tile-v">{values[metric.key]}</span>
            </button>
          ) : (
            <div
              key={metric.key}
              className="sp-tile"
              style={cssVars({ "--c": metric.color })}
            >
              <span className="sp-tile-k">
                <i className="sp-key-box" aria-hidden />
                {metric.label}
              </span>
              <span className="sp-tile-v">{values[metric.key]}</span>
            </div>
          );
        })}
      </div>

      {chartDays.length >= 2 ? (
        <div className="sp-chart-wrap">
          <div className="sp-chart-head">
            <h2 className="sp-chart-title">
              Daily Bing traffic
              {periodText ? (
                <span className="sp-chart-sub"> · {periodText}</span>
              ) : null}
            </h2>
          </div>
          <PerformanceChart
            trend={chartDays}
            prevTrend={[]}
            metrics={picked}
            compare={false}
            label="Bing daily site traffic"
          />
        </div>
      ) : periodText ? (
        <div className="sp-chart-head px-5 pb-4">
          <span className="sp-chart-sub">{periodText}</span>
        </div>
      ) : null}
    </section>
  );
}

/** The table's filter strip. Bing's API offers no device, country, or date
 *  filter, so the note says so rather than showing controls that do nothing. */
export function BingFilterBar({
  showFilters,
  entity,
  queryFilter,
  onQueryFilterChange,
  minImpressions,
  onMinImpressionsChange,
  onClearFilters,
  activeFilterCount,
}: {
  showFilters: boolean;
  entity: "queries" | "pages";
  queryFilter: string;
  onQueryFilterChange: (value: string) => void;
  minImpressions: string;
  onMinImpressionsChange: (value: string) => void;
  onClearFilters: () => void;
  activeFilterCount: number;
}) {
  if (!showFilters) return null;
  return (
    <div className="flex flex-wrap items-center gap-3 border-b border-[var(--o-line)] px-5 py-3 text-[13px]">
      <label className="flex items-center gap-2">
        <span className="text-xs text-[var(--o-ink-2)]">Search</span>
        <input
          type="text"
          className="o-input h-8 w-48"
          placeholder={`Filter ${entity}…`}
          value={queryFilter}
          onChange={(event) => onQueryFilterChange(event.target.value)}
        />
      </label>
      <label className="flex items-center gap-2">
        <span className="text-xs text-[var(--o-ink-2)]">Min impressions</span>
        <input
          type="number"
          min={0}
          inputMode="numeric"
          className="o-input h-8 w-28"
          placeholder="0"
          value={minImpressions}
          onChange={(event) => onMinImpressionsChange(event.target.value)}
        />
      </label>
      {activeFilterCount > 0 ? (
        <Btn variant="quiet" size="sm" onClick={onClearFilters}>
          Clear filters
        </Btn>
      ) : null}
      <p className="w-full text-xs text-[var(--o-ink-3)]">
        Bing&rsquo;s API returns one fixed window (about three months) with no
        device or country breakdown, so only supported filters are shown.
      </p>
    </div>
  );
}

const START_FEATURES = [
  {
    icon: ChartLineIcon,
    title: "Site traffic",
    text: "Daily clicks, impressions and click-through rate across Bing's reporting window.",
  },
  {
    icon: TargetIcon,
    title: "Opportunities",
    text: "Queries ranking at positions 5 to 20 that are one push from top results.",
  },
  {
    icon: GlobeIcon,
    title: "Queries & pages",
    text: "Top queries and landing pages driving organic clicks from Bing search.",
  },
];

export function BingStartConnect({
  projectId,
  requiresReconnect,
}: {
  projectId: string;
  requiresReconnect: boolean;
}) {
  return (
    <div className="space-y-3">
      {requiresReconnect ? (
        <div className="o-ws-note o-ws-note-bad" role="alert">
          <span className="o-ws-note-text">
            The Bing connection needs reconnecting — reconnect it below.
          </span>
        </div>
      ) : null}
      <BingConnectionCard
        projectId={projectId}
        start
        footer={
          <ul className="sp-start-features" aria-label="What you'll see here">
            {START_FEATURES.map(({ icon: Icon, title, text }) => (
              <li key={title}>
                <Icon aria-hidden />
                <b>{title}</b>
                <span>{text}</span>
              </li>
            ))}
          </ul>
        }
      />
    </div>
  );
}

export function BingEmptyMessage({
  isFiltered,
  tab,
  onClearFilters,
}: {
  isFiltered: boolean;
  tab: "striking" | "queries" | "pages";
  onClearFilters: () => void;
}) {
  const title = isFiltered
    ? "No rows match these filters"
    : tab === "striking"
      ? "No striking-distance queries"
      : "No Bing data found";
  const body = isFiltered
    ? "Try clearing your search or lowering the minimum impressions."
    : tab === "striking"
      ? "Queries ranking at positions 5 to 20 will appear here."
      : "Bing data can take a few days to appear after a property is verified.";
  return (
    <Message
      icon={MagnifyingGlassMinusIcon}
      title={title}
      actions={
        isFiltered ? (
          <Btn variant="secondary" size="sm" onClick={onClearFilters}>
            Clear filters
          </Btn>
        ) : undefined
      }
    >
      {body}
    </Message>
  );
}
