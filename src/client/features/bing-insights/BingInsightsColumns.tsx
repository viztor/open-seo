import { ArrowSquareOutIcon } from "@phosphor-icons/react";
import type { GridColumn } from "@/client/components/optic";
import { safeHttpUrl } from "@/shared/safe-url";
import {
  formatCount,
  formatCtr,
  formatPosition,
  pagePath,
} from "@/client/features/search-performance/SearchPerformanceColumns";
import type {
  BingGroupBy,
  BingPerformanceRow,
} from "@/server/features/bing/bingPerformance";

function keyLabel(groupBy: BingGroupBy): string {
  if (groupBy === "date") return "Date";
  if (groupBy === "page") return "Page";
  return "Query";
}

function PageKey({ url }: { url: string }) {
  const href = safeHttpUrl(url);
  return (
    <span className="sp-key-line">
      <span className="sp-key" title={url}>
        {pagePath(url)}
      </span>
      {href ? (
        <a
          className="sp-out"
          href={href}
          target="_blank"
          rel="noreferrer"
          aria-label={`Open ${url}`}
          title="Open the page"
          tabIndex={-1}
          onClick={(event) => event.stopPropagation()}
        >
          <ArrowSquareOutIcon aria-hidden />
        </a>
      ) : null}
    </span>
  );
}

export function buildBingColumns(
  groupBy: BingGroupBy,
): GridColumn<BingPerformanceRow>[] {
  const isPage = groupBy === "page";
  return [
    {
      id: "key",
      header: keyLabel(groupBy),
      width: "minmax(180px, 1fr)",
      sortable: true,
      cell: (row) =>
        isPage ? (
          <PageKey url={row.key} />
        ) : (
          <span className="sp-key" title={row.key}>
            {row.key}
          </span>
        ),
    },
    {
      id: "clicks",
      header: "Clicks",
      width: "100px",
      align: "end",
      sortable: true,
      cell: (row) => formatCount(row.clicks),
    },
    {
      id: "impressions",
      header: "Impressions",
      width: "116px",
      align: "end",
      sortable: true,
      cell: (row) => formatCount(row.impressions),
    },
    {
      id: "ctr",
      header: "CTR",
      width: "88px",
      align: "end",
      sortable: true,
      cell: (row) => formatCtr(row.ctr),
    },
    {
      id: "position",
      header: "Position",
      width: "96px",
      align: "end",
      sortable: true,
      cell: (row) =>
        row.position === undefined ? "—" : formatPosition(row.position),
    },
  ];
}
