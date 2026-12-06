import { Link } from "@tanstack/react-router";
import { ArrowsLeftRightIcon } from "@phosphor-icons/react";
import { PageHead } from "@/client/components/optic";
import { Button } from "@/client/components/ui/button";
import { SearchPerformanceSourceToggle } from "@/client/features/search-performance/SearchPerformanceSourceToggle";
import type { SearchPerformanceSource } from "@/types/schemas/search-performance";

/** Title, the Google|Bing source switch, and the property shortcut. */
export function SearchPerformanceHeader({
  projectId,
  source,
  connected,
  onSourceChange,
  description = "See your site's clicks, impressions, CTR, and position from Google Search Console.",
}: {
  projectId: string;
  source: SearchPerformanceSource;
  connected: boolean;
  onSourceChange?: (source: SearchPerformanceSource) => void;
  description?: string;
}) {
  return (
    <PageHead
      title="Search Performance"
      description={description}
      actions={
        <div className="flex flex-wrap items-center gap-2">
          {onSourceChange ? (
            <SearchPerformanceSourceToggle
              value={source}
              onChange={onSourceChange}
            />
          ) : null}
          {connected ? (
            <Button
              variant="outline"
              size="sm"
              nativeButton={false}
              render={
                <Link
                  to="/p/$projectId/settings/integrations"
                  params={{ projectId }}
                />
              }
            >
              <ArrowsLeftRightIcon data-icon="inline-start" />
              Change property
            </Button>
          ) : null}
        </div>
      }
    />
  );
}
