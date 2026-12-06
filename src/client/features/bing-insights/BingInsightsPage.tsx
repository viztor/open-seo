import { useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { sort as sortBy } from "remeda";
import { SlidersHorizontalIcon } from "@phosphor-icons/react";
import { toast } from "sonner";
import {
  Btn,
  DataGrid,
  ExportMenu,
  fmtInt,
  PageFrame,
  PageHead,
  Pager,
  Seg,
  Spinner,
  type GridSort,
} from "@/client/components/optic";
import { BingWebmasterLogo } from "@/client/features/integrations/BingWebmasterLogo";
import { SearchPerformanceSourceToggle } from "@/client/features/search-performance/SearchPerformanceSourceToggle";
import { buildBingColumns } from "@/client/features/bing-insights/BingInsightsColumns";
import { formatCtr } from "@/client/features/search-performance/SearchPerformanceColumns";
import {
  BingEmptyMessage,
  BingFilterBar,
  BingStartConnect,
  BingSummary,
} from "@/client/features/bing-insights/BingInsightsParts";
import { ReportError } from "@/client/features/search-performance/States";
import {
  Footer,
  GhostRows,
  nextSort,
} from "@/client/features/search-performance/tableParts";
import { exportRows } from "@/client/lib/exportRows";
import { getStandardErrorMessage } from "@/client/lib/error-messages";
import { getBingPerformance, getBingSummary } from "@/serverFunctions/bing";
import type {
  BingGroupBy,
  BingPerformanceRow,
} from "@/server/features/bing/bingPerformance";
import {
  SEARCH_PERFORMANCE_DEFAULT_PAGE_SIZE,
  type SearchPerformanceSource,
} from "@/types/schemas/search-performance";

type BingTab = "striking" | "queries" | "pages";

const BING_TAB_GROUP: Record<BingTab, BingGroupBy> = {
  striking: "query",
  queries: "query",
  pages: "page",
};

const TAB_LABELS: Record<BingTab, { heading: string; grid: string }> = {
  striking: { heading: "Opportunities", grid: "Bing opportunities" },
  queries: { heading: "Queries", grid: "Bing queries" },
  pages: { heading: "Pages", grid: "Bing pages" },
};

function siteLabel(url: string) {
  return url.replace(/^https?:\/\//, "").replace(/\/$/, "");
}

function sortMetricValue(
  row: BingPerformanceRow,
  field: string,
): number | null {
  if (field === "clicks") return row.clicks;
  if (field === "impressions") return row.impressions;
  if (field === "ctr") return row.ctr;
  return row.position ?? null;
}

function sortBingRows(rows: BingPerformanceRow[], sort: GridSort) {
  const dir = sort.dir === "asc" ? 1 : -1;
  return sortBy(rows, (a, b) => {
    if (sort.field === "key") return a.key.localeCompare(b.key) * dir;
    const x = sortMetricValue(a, sort.field);
    const y = sortMetricValue(b, sort.field);
    if (x === null) return y === null ? 0 : 1;
    if (y === null) return -1;
    return (x - y) * dir;
  });
}

function defaultSortForTab(tab: BingTab): GridSort {
  return tab === "striking"
    ? { field: "impressions", dir: "desc" }
    : { field: "clicks", dir: "desc" };
}

export function BingInsightsPage({
  projectId,
  source = "bing",
  onSourceChange,
}: {
  projectId: string;
  source?: SearchPerformanceSource;
  onSourceChange?: (source: SearchPerformanceSource) => void;
}) {
  const [tab, setTab] = useState<BingTab>("striking");
  const groupBy = BING_TAB_GROUP[tab];
  const [showFilters, setShowFilters] = useState(false);
  const [queryFilter, setQueryFilter] = useState("");
  const [minImpressions, setMinImpressions] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState<number>(
    SEARCH_PERFORMANCE_DEFAULT_PAGE_SIZE,
  );
  const [isExporting, setIsExporting] = useState(false);
  const [sort, setSort] = useState<GridSort>(() =>
    defaultSortForTab("striking"),
  );

  const query = useQuery({
    queryKey: ["bingPerformance", projectId, groupBy],
    queryFn: () => getBingPerformance({ data: { projectId, groupBy } }),
    staleTime: 10 * 60_000,
  });
  const data = query.data;

  const summaryQuery = useQuery({
    queryKey: ["bingSummary", projectId],
    queryFn: () => getBingSummary({ data: { projectId } }),
    staleTime: 10 * 60_000,
  });
  const { connected, summary, trend, coverage, siteUrl } = readSummary(
    summaryQuery.data,
    data,
  );
  const bothPending = summaryQuery.isPending && query.isPending;
  const requiresReconnect = Boolean(
    summaryQuery.data?.requiresReconnect ||
    (data && !data.connected && data.requiresReconnect),
  );

  const activeFilterCount =
    Number(queryFilter.trim().length > 0) +
    Number(minImpressions.trim().length > 0 && Number(minImpressions) > 0);

  const sortedRows = useMemo(() => {
    if (data?.connected !== true) return [];
    let list = tab === "striking" ? data.strikingDistance : data.rows;
    const q = queryFilter.trim().toLowerCase();
    if (q) list = list.filter((r) => r.key.toLowerCase().includes(q));
    const min = Number(minImpressions);
    if (minImpressions.trim() !== "" && Number.isFinite(min) && min > 0) {
      list = list.filter((r) => r.impressions >= min);
    }
    return sortBingRows(list, sort);
  }, [data, tab, queryFilter, minImpressions, sort]);

  const pageCount = Math.max(1, Math.ceil(sortedRows.length / pageSize));
  const safePage = Math.min(page, pageCount);
  const pageRows = useMemo(
    () => sortedRows.slice((safePage - 1) * pageSize, safePage * pageSize),
    [sortedRows, safePage, pageSize],
  );
  const columns = useMemo(() => buildBingColumns(groupBy), [groupBy]);
  const isFiltered = activeFilterCount > 0;
  const entity = tab === "pages" ? "pages" : "queries";

  const resetFilters = () => {
    setQueryFilter("");
    setMinImpressions("");
    setPage(1);
  };

  const handleExport = async (target: "csv" | "sheets") => {
    if (!data?.connected || isExporting) return;
    setIsExporting(true);
    try {
      const stamp = `${data.coverage.startDate ?? "start"}-to-${data.coverage.endDate ?? "end"}`;
      await exportRows({
        format: target,
        feature: "search_performance",
        filename: `bing-performance-${groupBy}-${stamp}`,
        headers: [
          tab === "pages" ? "Page" : "Query",
          "Clicks",
          "Impressions",
          "CTR",
          "Position",
        ],
        rows: sortedRows.map((r: BingPerformanceRow) => [
          r.key,
          r.clicks,
          r.impressions,
          formatCtr(r.ctr),
          r.position ?? "",
        ]),
      });
    } catch (error) {
      toast.error(getStandardErrorMessage(error, "Export failed"));
    } finally {
      setIsExporting(false);
    }
  };

  const from = sortedRows.length === 0 ? 0 : (safePage - 1) * pageSize + 1;
  const to = Math.min(sortedRows.length, safePage * pageSize);

  return (
    <div className="o-area-search-performance sp-root">
      <PageFrame
        head={
          <PageHead
            title="Search Performance"
            description="How people find this site on Google and Bing: clicks, impressions and rankings."
            actions={
              <div className="flex flex-wrap items-center gap-2">
                {onSourceChange ? (
                  <SearchPerformanceSourceToggle
                    value={source}
                    onChange={onSourceChange}
                  />
                ) : null}
                {connected && siteUrl ? (
                  <Link
                    className="o-btn o-btn-quiet o-sm sp-property"
                    to="/p/$projectId/settings/integrations"
                    params={{ projectId }}
                    hash="bing-webmaster"
                    title={`${siteUrl}: change the Bing Webmaster property`}
                  >
                    <BingWebmasterLogo className="sp-glyph" />
                    <span className="sp-property-name">
                      {siteLabel(siteUrl)}
                    </span>
                    <span className="sp-property-change">Change</span>
                  </Link>
                ) : null}
              </div>
            }
          />
        }
      >
        {bothPending ? (
          <>
            <BingSummary pending summary={null} trend={[]} />
            <section className="o-panel o-thick o-cast" aria-hidden>
              <header className="o-res-head">
                <span className="o-ghost" style={{ width: 260, height: 14 }} />
              </header>
              <GhostRows cols={5} />
            </section>
          </>
        ) : summaryQuery.isError || query.isError ? (
          <ReportError
            error={summaryQuery.error ?? query.error}
            retrying={summaryQuery.isFetching || query.isFetching}
            onRetry={() => {
              void summaryQuery.refetch();
              void query.refetch();
            }}
            inline={false}
          />
        ) : !connected ? (
          <BingStartConnect
            projectId={projectId}
            requiresReconnect={requiresReconnect}
          />
        ) : (
          <>
            <BingSummary
              pending={summaryQuery.isPending}
              summary={summary}
              coverage={coverage}
              trend={trend}
            />

            <section
              className="o-panel o-results o-thick o-cast sp-results"
              aria-labelledby="bing-results-title"
            >
              <header className="o-res-head">
                <h2 className="o-sr" id="bing-results-title">
                  {TAB_LABELS[tab].heading}
                </h2>
                <Seg
                  label="Bing table"
                  value={tab}
                  onChange={(next) => {
                    setTab(next);
                    setSort(defaultSortForTab(next));
                    setPage(1);
                  }}
                  options={[
                    {
                      value: "striking",
                      label: (
                        <span className="sp-tab-label">
                          Opportunities
                          {data?.connected ? (
                            <span className="sp-tab-n">
                              {fmtInt(data.strikingDistance.length)}
                            </span>
                          ) : null}
                        </span>
                      ),
                    },
                    { value: "queries", label: "Queries" },
                    { value: "pages", label: "Pages" },
                  ]}
                />
                <Btn
                  variant={showFilters || isFiltered ? "secondary" : "quiet"}
                  size="sm"
                  icon={<SlidersHorizontalIcon aria-hidden />}
                  aria-expanded={showFilters}
                  onClick={() => setShowFilters((current) => !current)}
                >
                  Filters
                  {activeFilterCount > 0 ? ` (${activeFilterCount})` : ""}
                </Btn>
                {query.isFetching && !query.isPending ? (
                  <Spinner size="xs" label="Refreshing" />
                ) : null}
                <span className="o-grow" />
                <ExportMenu
                  label={`Export ${fmtInt(sortedRows.length)} Bing ${entity}`}
                  formats={["csv", "sheets"]}
                  onExport={(target) => {
                    if (target === "csv" || target === "sheets") {
                      void handleExport(target);
                    }
                  }}
                  disabled={isExporting || sortedRows.length === 0}
                />
              </header>

              <BingFilterBar
                showFilters={showFilters}
                entity={entity}
                queryFilter={queryFilter}
                onQueryFilterChange={(val) => {
                  setQueryFilter(val);
                  setPage(1);
                }}
                minImpressions={minImpressions}
                onMinImpressionsChange={(val) => {
                  setMinImpressions(val);
                  setPage(1);
                }}
                onClearFilters={resetFilters}
                activeFilterCount={activeFilterCount}
              />

              {query.isPending ? (
                <>
                  <div className="o-load-line sp-load-line" role="status">
                    <Spinner />
                    <span>Loading {entity} from Bing Webmaster Tools</span>
                  </div>
                  <GhostRows cols={5} />
                </>
              ) : pageRows.length === 0 ? (
                <BingEmptyMessage
                  isFiltered={isFiltered}
                  tab={tab}
                  onClearFilters={resetFilters}
                />
              ) : (
                <>
                  <DataGrid
                    label={TAB_LABELS[tab].grid}
                    columns={columns}
                    rows={pageRows}
                    getRowId={(row) => row.key}
                    sort={sort}
                    onSort={(field) => setSort((cur) => nextSort(cur, field))}
                  />
                  <Footer
                    range={`${fmtInt(from)}–${fmtInt(to)} of ${fmtInt(sortedRows.length)}`}
                    pageSize={pageSize}
                    onPageSize={(size) => {
                      setPageSize(size);
                      setPage(1);
                    }}
                    showSizes={sortedRows.length > 25}
                    pager={
                      <Pager
                        page={safePage}
                        pageCount={pageCount}
                        onPage={setPage}
                      />
                    }
                    busy={query.isFetching}
                  />
                </>
              )}
            </section>
          </>
        )}
      </PageFrame>
    </div>
  );
}

/** The summary query is authoritative when it resolves; the rows query is the
 *  fallback, so the page paints correctly whichever lands first. */
function readSummary(
  summaryData: Awaited<ReturnType<typeof getBingSummary>> | undefined,
  rowsData: Awaited<ReturnType<typeof getBingPerformance>> | undefined,
) {
  const fromSummary = summaryData?.connected ? summaryData : undefined;
  const fromRows = rowsData?.connected ? rowsData : undefined;
  return {
    connected: Boolean(fromSummary || fromRows),
    summary: fromSummary?.summary ?? null,
    trend: fromSummary?.trend ?? [],
    coverage: fromSummary?.coverage ?? fromRows?.coverage,
    siteUrl: fromSummary?.siteUrl ?? fromRows?.siteUrl,
  };
}
