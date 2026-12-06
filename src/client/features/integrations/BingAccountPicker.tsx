import { ArrowClockwiseIcon, PlusIcon } from "@phosphor-icons/react";
import { Btn, Spinner } from "@/client/components/optic";
import {
  Combobox,
  ComboboxCollection,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxGroup,
  ComboboxInput,
  ComboboxItem,
  ComboboxLabel,
  ComboboxList,
} from "@/client/components/ui/combobox";
import type { listBingSites } from "@/serverFunctions/bing";

type BingAccount = Awaited<
  ReturnType<typeof listBingSites>
>["accounts"][number];

export type BingPickerSelection = {
  // Null selects the connector's delegated OAuth grant.
  credentialId: string | null;
  siteUrl: string;
};

type SiteItem = {
  credentialId: string | null;
  siteUrl: string;
  name: string;
  selectable: boolean;
};

type SiteGroup = {
  key: string;
  label: string;
  status?: string;
  items: SiteItem[];
};

function bingAccountLabel(keyLast4: string | null): string {
  return keyLast4 ? `Bing account · ${keyLast4}` : "Bing account · OAuth";
}

function accountStatus(account: BingAccount): string | undefined {
  if (account.requiresReconnect) return "connection expired";
  if (account.unavailable) return "couldn't load properties";
  return undefined;
}

function matchesSite(item: SiteItem, query: string): boolean {
  const needle = query.trim().toLowerCase();
  if (!needle) return true;
  return item.name.toLowerCase().includes(needle);
}

function sameSite(a: SiteItem, b: SiteItem): boolean {
  return a.credentialId === b.credentialId && a.siteUrl === b.siteUrl;
}

export function BingAccountPicker({
  accounts,
  loading,
  isError,
  onRetry,
  selection,
  onSelect,
  onSave,
  saving,
  onAddAccount,
  onRemoveAccount,
  onCancel,
}: {
  accounts: BingAccount[];
  loading: boolean;
  isError: boolean;
  onRetry: () => void;
  selection: BingPickerSelection | null;
  onSelect: (selection: BingPickerSelection) => void;
  onSave: () => void;
  saving: boolean;
  onAddAccount: () => void;
  onRemoveAccount: (credentialId: string | null) => void;
  onCancel?: () => void;
}) {
  const groups: SiteGroup[] = accounts
    .map((account) => ({
      key: account.credentialId ?? "oauth",
      label: bingAccountLabel(account.keyLast4),
      status: accountStatus(account),
      items: account.sites.map((site) => ({
        credentialId: account.credentialId,
        siteUrl: site.url,
        name: site.url,
        selectable:
          site.selectable && !account.requiresReconnect && !account.unavailable,
      })),
    }))
    .filter((group) => group.items.length > 0);
  const items = groups.flatMap((group) => group.items);
  const selected =
    items.find(
      (item) =>
        item.credentialId === selection?.credentialId &&
        item.siteUrl === selection?.siteUrl,
    ) ?? null;

  return (
    <div className="space-y-4">
      <div>
        <p className="mb-2 text-xs font-medium text-[var(--o-ink-2)]">
          Choose property
        </p>
        {loading ? (
          <div className="flex items-center gap-2 py-2 text-[13px] text-[var(--o-ink-2)]">
            <Spinner size="sm" label="Loading properties…" />
            <span>Loading properties…</span>
          </div>
        ) : isError ? (
          <div className="o-ws-note o-ws-note-bad" role="alert">
            <span className="o-ws-note-text">
              Couldn&rsquo;t load properties.
            </span>
            <span className="o-ws-note-action">
              <Btn
                variant="quiet"
                size="sm"
                icon={<ArrowClockwiseIcon aria-hidden />}
                onClick={onRetry}
              >
                Retry
              </Btn>
            </span>
          </div>
        ) : (
          <Combobox
            items={groups}
            value={selected}
            itemToStringLabel={(item) => item.name}
            isItemEqualToValue={sameSite}
            filter={matchesSite}
            autoHighlight
            onValueChange={(item) => {
              if (item) {
                onSelect({
                  credentialId: item.credentialId,
                  siteUrl: item.siteUrl,
                });
              }
            }}
          >
            <ComboboxInput
              className="w-full"
              placeholder="Search properties or accounts…"
              disabled={saving}
            />
            <ComboboxContent>
              <ComboboxEmpty>
                {items.length === 0
                  ? "No verified properties available. Add a Bing account below."
                  : "No matching properties or accounts."}
              </ComboboxEmpty>
              <ComboboxList>
                {(group: SiteGroup) => (
                  <ComboboxGroup key={group.key} items={group.items}>
                    <ComboboxLabel>
                      {group.label}
                      {group.status ? ` · ${group.status}` : ""}
                    </ComboboxLabel>
                    <ComboboxCollection>
                      {(item: SiteItem) => (
                        <ComboboxItem
                          key={`${item.credentialId ?? "oauth"}:${item.siteUrl}`}
                          value={item}
                          disabled={saving || !item.selectable}
                        >
                          <span className="min-w-0 flex-1 truncate">
                            {item.name}
                          </span>
                        </ComboboxItem>
                      )}
                    </ComboboxCollection>
                  </ComboboxGroup>
                )}
              </ComboboxList>
            </ComboboxContent>
          </Combobox>
        )}
      </div>

      <div className="space-y-1.5">
        <p className="text-xs font-medium text-[var(--o-ink-3)]">Accounts</p>
        {accounts.map((account) => {
          const oauth = account.credentialId === null;
          return (
            <div
              key={account.credentialId ?? "oauth"}
              className="flex items-center justify-between gap-2 text-[13px]"
            >
              <span className="min-w-0 truncate text-[var(--o-ink-2)]">
                {bingAccountLabel(account.keyLast4)}
                {account.requiresReconnect
                  ? " · connection expired"
                  : account.unavailable
                    ? " · couldn't load properties"
                    : ""}
              </span>
              <span className="flex shrink-0 items-center gap-1">
                {oauth && account.requiresReconnect ? (
                  <Btn
                    variant="quiet"
                    size="sm"
                    onClick={onAddAccount}
                    disabled={saving}
                  >
                    Reconnect
                  </Btn>
                ) : account.unavailable ? (
                  <Btn
                    variant="quiet"
                    size="sm"
                    onClick={onRetry}
                    disabled={saving}
                  >
                    Try again
                  </Btn>
                ) : null}
                <Btn
                  variant="quiet"
                  size="sm"
                  className="o-ws-quiet-danger"
                  disabled={saving}
                  onClick={() => onRemoveAccount(account.credentialId)}
                >
                  {oauth ? "Disconnect" : "Remove"}
                </Btn>
              </span>
            </div>
          );
        })}
        <Btn
          variant="quiet"
          size="sm"
          icon={<PlusIcon aria-hidden />}
          onClick={onAddAccount}
          disabled={saving}
        >
          Add Bing account
        </Btn>
      </div>

      <div className="o-ws-gcard-actions">
        {onCancel ? (
          <Btn variant="quiet" size="sm" disabled={saving} onClick={onCancel}>
            Cancel
          </Btn>
        ) : null}
        <Btn
          variant="primary"
          size="sm"
          onClick={onSave}
          disabled={saving || !selected?.selectable}
          pending={saving}
        >
          Save property
        </Btn>
      </div>
    </div>
  );
}
