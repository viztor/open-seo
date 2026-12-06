import { Btn } from "@/client/components/optic";
import { BING_WEBMASTER_API_KEY_DOCS_URL } from "@/shared/bing";

/** Paste-a-key form, shared by the empty state and the picker's add-account
 *  step. OAuth (when configured) is offered next to it, never instead of it. */
export function BingApiKeyForm({
  apiKey,
  onApiKeyChange,
  onSave,
  saving,
  busy,
  showCancel,
  onCancel,
}: {
  apiKey: string;
  onApiKeyChange: (value: string) => void;
  onSave: () => void;
  saving: boolean;
  busy: boolean;
  showCancel: boolean;
  onCancel: () => void;
}) {
  return (
    <div className="space-y-3">
      <p className="text-[13px] leading-relaxed text-[var(--o-ink-2)]">
        Paste a Bing Webmaster Tools API key from{" "}
        <a
          href={BING_WEBMASTER_API_KEY_DOCS_URL}
          target="_blank"
          rel="noreferrer"
          className="underline underline-offset-2 hover:text-[var(--o-ink)]"
        >
          Settings → API Access
        </a>{" "}
        (the account-level key, not a per-site IndexNow key). Stored encrypted
        and never shown again.
      </p>
      <div className="flex flex-wrap items-end gap-2">
        <div className="min-w-52 flex-1">
          <label
            htmlFor="bing-api-key"
            className="mb-1.5 block text-xs font-medium text-[var(--o-ink-2)]"
          >
            API key
          </label>
          <input
            id="bing-api-key"
            type="password"
            className="o-input w-full"
            autoComplete="off"
            spellCheck={false}
            value={apiKey}
            onChange={(event) => onApiKeyChange(event.target.value)}
            placeholder="Bing Webmaster API key"
          />
        </div>
        <Btn
          variant="primary"
          size="sm"
          onClick={onSave}
          disabled={busy || apiKey.trim().length === 0}
          pending={saving}
        >
          Add account
        </Btn>
        {showCancel ? (
          <Btn variant="quiet" size="sm" onClick={onCancel} disabled={busy}>
            Cancel
          </Btn>
        ) : null}
      </div>
    </div>
  );
}
