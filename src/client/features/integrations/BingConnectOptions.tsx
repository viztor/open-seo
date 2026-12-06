import { Btn } from "@/client/components/optic";
import { BingWebmasterLogo } from "@/client/features/integrations/BingWebmasterLogo";
import { BingApiKeyForm } from "@/client/features/integrations/BingApiKeyForm";

/** The not-yet-connected state: OAuth as the primary path, with the API-key
 *  form hidden behind a link until the user opts in. Either credential is
 *  verified with Bing before it is stored. */
export function BingConnectOptions({
  bingOAuthConfigured,
  pitch,
  start,
  adding,
  busy,
  linking,
  onConnect,
  onUseKey,
  apiKey,
  onApiKeyChange,
  onSaveKey,
  savingKey,
  onCancelKey,
}: {
  bingOAuthConfigured: boolean;
  pitch?: string;
  start?: boolean;
  adding: boolean;
  busy: boolean;
  linking: boolean;
  onConnect: () => void;
  onUseKey: () => void;
  apiKey: string;
  onApiKeyChange: (value: string) => void;
  onSaveKey: () => void;
  savingKey: boolean;
  onCancelKey: () => void;
}) {
  return (
    <div className="space-y-3">
      {pitch ? (
        <p
          className={
            start
              ? "o-ws-gcard-pitch"
              : "text-[13px] font-medium text-[var(--o-ink)]"
          }
        >
          {pitch}
        </p>
      ) : null}
      {bingOAuthConfigured && !adding ? (
        <div
          className={
            start
              ? "flex flex-wrap items-center justify-center gap-2"
              : "o-ws-gcard-actions"
          }
        >
          <Btn
            variant="primary"
            size="sm"
            onClick={onConnect}
            disabled={busy || linking}
            pending={linking}
            icon={<BingWebmasterLogo className="size-4" />}
          >
            Connect with Bing
          </Btn>
          <Btn variant="quiet" size="sm" disabled={busy} onClick={onUseKey}>
            Use an API key instead
          </Btn>
        </div>
      ) : (
        <div className="space-y-3 text-left">
          {bingOAuthConfigured ? (
            <Btn
              variant="secondary"
              size="sm"
              onClick={onConnect}
              disabled={busy || linking}
              pending={linking}
              icon={<BingWebmasterLogo className="size-4" />}
            >
              Connect with Bing
            </Btn>
          ) : null}
          <BingApiKeyForm
            apiKey={apiKey}
            onApiKeyChange={onApiKeyChange}
            onSave={onSaveKey}
            saving={savingKey}
            busy={busy}
            showCancel={bingOAuthConfigured}
            onCancel={onCancelKey}
          />
        </div>
      )}
    </div>
  );
}
