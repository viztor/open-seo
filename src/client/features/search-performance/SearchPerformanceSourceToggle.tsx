import { Seg } from "@/client/components/optic";
import { GoogleGlyph } from "@/client/features/gsc/GoogleGlyph";
import { BingWebmasterLogo } from "@/client/features/integrations/BingWebmasterLogo";
import type { SearchPerformanceSource } from "@/types/schemas/search-performance";

export function SearchPerformanceSourceToggle({
  value,
  onChange,
}: {
  value: SearchPerformanceSource;
  onChange: (source: SearchPerformanceSource) => void;
}) {
  return (
    <Seg
      size="sm"
      label="Search performance source"
      value={value}
      onChange={onChange}
      options={[
        {
          value: "gsc",
          label: (
            <span className="o-ws-seg-opt">
              <GoogleGlyph className="size-3.5" />
              Google
            </span>
          ),
        },
        {
          value: "bing",
          label: (
            <span className="o-ws-seg-opt">
              <BingWebmasterLogo className="size-3.5" />
              Bing
            </span>
          ),
        },
      ]}
    />
  );
}
