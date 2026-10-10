import { Link } from "@tanstack/react-router";
import { ArrowLeftRight } from "lucide-react";
import { PageHeader } from "@/client/components/PageHeader";
import { Button } from "@/client/components/ui/button";
import { SearchPerformanceSourceToggle } from "@/client/features/search-performance/SearchPerformanceSourceToggle";
import type { SearchPerformanceSource } from "@/types/schemas/search-performance";

/** Title, the Google|Bing source switch, and the property shortcut. */
export function SearchPerformanceHeader({
  projectId,
  source,
  connected,
  onSourceChange,
}: {
  projectId: string;
  source: SearchPerformanceSource;
  connected: boolean;
  onSourceChange: (source: SearchPerformanceSource) => void;
}) {
  return (
    <PageHeader
      title="Search Performance"
      description="See your site's clicks, impressions, CTR, and position from Google Search Console."
      actions={
        <>
          <SearchPerformanceSourceToggle
            value={source}
            onChange={onSourceChange}
          />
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
              <ArrowLeftRight data-icon="inline-start" />
              Change property
            </Button>
          ) : null}
        </>
      }
    />
  );
}
