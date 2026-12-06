import * as React from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowClockwiseIcon } from "@phosphor-icons/react";
import { toast } from "sonner";
import { cn } from "cn";
import { Btn, ConfirmAction, Panel } from "@/client/components/optic";
import { BingWebmasterLogo } from "@/client/features/integrations/BingWebmasterLogo";
import { BingConnectedState } from "@/client/features/integrations/BingConnectedState";
import { BingConnectOptions } from "@/client/features/integrations/BingConnectOptions";
import { BingLinkErrorAlert } from "@/client/features/integrations/BingLinkErrorAlert";
import {
  BingAccountPicker,
  type BingPickerSelection,
} from "@/client/features/integrations/BingAccountPicker";
import { useBingPickerResume } from "@/client/features/integrations/bingLink";
import {
  bingConnectionKey,
  bingDependentKeys,
  bingSitesKey,
} from "@/client/features/integrations/bingQueryKeys";
import { useLinkRedirectPending } from "@/client/features/integrations/linkRedirect";
import {
  getErrorCode,
  getStandardErrorMessage,
} from "@/client/lib/error-messages";
import { captureClientEvent } from "@/client/lib/posthog";
import {
  disconnectBing,
  getBingConnection,
  listBingSites,
  removeBingApiKey,
  removeBingOAuthGrant,
  saveBingApiKey,
  setBingSite,
} from "@/serverFunctions/bing";

const BING_PITCH =
  "Bring your Bing search clicks, impressions, and top queries into OpenSEO.";

function readConnectionState(
  query: ReturnType<
    typeof useQuery<Awaited<ReturnType<typeof getBingConnection>>>
  >,
) {
  const connection = query.data;
  return {
    connection,
    unavailable: query.isError && !connection,
    connected: Boolean(connection?.connected),
    hasCredentials: Boolean(connection?.hasCredentials),
    canManage: connection?.canManage === true,
    bingOAuthConfigured: connection?.bingOAuthConfigured === true,
  };
}

function findSelectedSite(
  accounts:
    | {
        credentialId: string | null;
        sites: { url: string; isSelected: boolean }[];
      }[]
    | undefined,
): BingPickerSelection | null {
  if (!accounts) return null;
  for (const account of accounts) {
    const saved = account.sites.find((site) => site.isSelected);
    if (saved) {
      return { credentialId: account.credentialId, siteUrl: saved.url };
    }
  }
  return null;
}

function BingLoadError({
  error,
  retrying,
  onRetry,
}: {
  error: unknown;
  retrying: boolean;
  onRetry: () => void;
}) {
  return (
    <div className="o-ws-note o-ws-note-bad" role="alert">
      <span className="o-ws-note-text">
        {getStandardErrorMessage(
          error,
          "Couldn't check this project's Bing connection.",
        )}
      </span>
      <span className="o-ws-note-action">
        <Btn
          variant="quiet"
          size="sm"
          icon={<ArrowClockwiseIcon aria-hidden />}
          pending={retrying}
          onClick={onRetry}
        >
          Retry
        </Btn>
      </span>
    </div>
  );
}

function formatSaveKeyError(error: unknown): string | null {
  if (!error) return null;
  if (getErrorCode(error) === "FORBIDDEN") {
    return "Bing rejected that API key. Check it in Bing Webmaster Tools → Settings → API Access, then try again.";
  }
  return getStandardErrorMessage(error);
}

/**
 * Connects one project to Bing Webmaster Tools: link a Bing account with
 * OAuth or add API keys, pick a verified site on any of them, change it, or
 * disconnect.
 */
export function BingConnectionCard({
  projectId,
  prominent,
  start,
  footer,
}: {
  projectId: string;
  /** Sells the connection on dashboard / setup surfaces. */
  prominent?: boolean;
  /** A page's whole start: centred over a primary button with feature footer. */
  start?: boolean;
  /** Below the connection, inside the card: what connecting brings. */
  footer?: React.ReactNode;
}) {
  const queryClient = useQueryClient();
  const titleId = React.useId();
  const [apiKey, setApiKey] = React.useState("");
  const [adding, setAdding] = React.useState(false);
  const [confirmingDisconnect, setConfirmingDisconnect] = React.useState(false);
  const [selection, setSelection] = React.useState<BingPickerSelection | null>(
    null,
  );
  const { picking, setPicking, linkAccount } = useBingPickerResume(projectId);
  const linking = useLinkRedirectPending();

  const connectionQuery = useQuery({
    queryKey: bingConnectionKey(projectId),
    queryFn: () => getBingConnection({ data: { projectId } }),
  });
  const {
    connection,
    unavailable: connectionUnavailable,
    connected,
    hasCredentials,
    canManage,
    bingOAuthConfigured,
  } = readConnectionState(connectionQuery);
  const showPicker =
    hasCredentials && !adding && picking !== false && (picking || !connected);

  const sitesQuery = useQuery({
    queryKey: bingSitesKey(projectId),
    queryFn: () => listBingSites({ data: { projectId } }),
    enabled: showPicker,
  });
  const accounts = sitesQuery.data?.accounts ?? [];

  // Preselect the saved site when reopening the picker.
  React.useEffect(() => {
    if (selection) return;
    const saved = findSelectedSite(sitesQuery.data?.accounts);
    if (saved) setSelection(saved);
  }, [sitesQuery.data, selection]);

  const invalidate = () => {
    for (const queryKey of [
      bingConnectionKey(projectId),
      bingSitesKey(projectId),
      ...bingDependentKeys(projectId),
    ])
      void queryClient.invalidateQueries({ queryKey });
  };

  const saveKeyMutation = useMutation({
    meta: { errorToast: false },
    mutationFn: () => saveBingApiKey({ data: { apiKey: apiKey.trim() } }),
    onSuccess: () => {
      captureClientEvent("bing:key_save");
      toast.success("Bing account added");
      setApiKey("");
      setAdding(false);
      setPicking(true);
      invalidate();
    },
  });
  const setSiteMutation = useMutation({
    meta: { errorToast: false },
    mutationFn: (selected: BingPickerSelection) =>
      setBingSite({
        data: {
          projectId,
          credentialId: selected.credentialId,
          siteUrl: selected.siteUrl,
        },
      }),
    onSuccess: () => {
      captureClientEvent("bing:site_select");
      toast.success("Bing Webmaster connected");
      setPicking(false);
      invalidate();
    },
  });
  const disconnectMutation = useMutation({
    meta: { errorToast: false },
    mutationFn: () => disconnectBing({ data: { projectId } }),
    onSuccess: () => {
      toast.success("Bing Webmaster disconnected from this project");
      setConfirmingDisconnect(false);
      setSelection(null);
      setPicking(false);
      invalidate();
    },
  });
  const removeAccountMutation = useMutation({
    meta: { errorToast: false },
    mutationFn: (credentialId: string | null) =>
      credentialId === null
        ? removeBingOAuthGrant()
        : removeBingApiKey({ data: { credentialId } }),
    onSuccess: (_result, credentialId) => {
      toast.success(
        credentialId === null ? "Bing disconnected" : "Bing account removed",
      );
      setSelection((current) =>
        current?.credentialId === credentialId ? null : current,
      );
      invalidate();
    },
  });

  const busy = [
    saveKeyMutation.isPending,
    setSiteMutation.isPending,
    disconnectMutation.isPending,
    removeAccountMutation.isPending,
    linking,
  ].some(Boolean);
  const mutationErrorMessage =
    formatSaveKeyError(saveKeyMutation.error) ??
    (() => {
      const other =
        setSiteMutation.error ??
        disconnectMutation.error ??
        removeAccountMutation.error;
      return other ? getStandardErrorMessage(other) : null;
    })();
  const hideStatus = Boolean(
    connectionQuery.isPending ||
    connectionUnavailable ||
    ((prominent || start) && !connected),
  );

  return (
    <Panel
      className={cn(
        "o-ws-gcard",
        prominent && "o-ws-gcard-prominent",
        start && "o-ws-gcard-start",
      )}
      labelledBy={titleId}
    >
      <header className="o-ws-gcard-head">
        <BingWebmasterLogo className="o-ws-gcard-logo" />
        <h2 className="o-panel-title" id={titleId}>
          {start && !connected
            ? "Connect Bing Webmaster Tools"
            : "Bing Webmaster Tools"}
        </h2>
        {hideStatus ? null : (
          <span
            className="o-ws-status"
            data-tone={connected ? "ok" : undefined}
          >
            {connected ? "Connected" : "Not connected"}
          </span>
        )}
      </header>
      <div className="o-ws-gcard-body">
        <BingLinkErrorAlert />
        {connectionQuery.isPending ? (
          <div
            role="status"
            aria-label="Loading connection"
            className="o-ws-gcard-wait"
          >
            <span className="o-ghost" style={{ width: "62%" }} />
            <span className="o-ghost" style={{ width: 120, height: 28 }} />
          </div>
        ) : connectionUnavailable ? (
          <BingLoadError
            error={connectionQuery.error}
            retrying={connectionQuery.isFetching}
            onRetry={() => void connectionQuery.refetch()}
          />
        ) : connected && !picking && !adding ? (
          <BingConnectedState
            siteUrl={connection?.siteUrl}
            credentialCount={connection?.credentialCount ?? 0}
            canManage={canManage}
            busy={busy}
            disconnecting={disconnectMutation.isPending}
            onChange={() => {
              setSelection(null);
              setPicking(true);
            }}
            onDisconnect={() => setConfirmingDisconnect(true)}
          />
        ) : showPicker ? (
          <fieldset disabled={busy} className="o-ws-gcard-picker text-left">
            <BingAccountPicker
              accounts={accounts}
              loading={sitesQuery.isLoading}
              isError={sitesQuery.isError}
              onRetry={() => void sitesQuery.refetch()}
              selection={selection}
              onSelect={setSelection}
              onSave={() => selection && setSiteMutation.mutate(selection)}
              saving={setSiteMutation.isPending}
              onAddAccount={() => {
                setAdding(true);
                setApiKey("");
              }}
              onRemoveAccount={(credentialId) =>
                removeAccountMutation.mutate(credentialId)
              }
              onCancel={
                connected
                  ? () => {
                      setPicking(false);
                      setSelection(null);
                    }
                  : undefined
              }
            />
          </fieldset>
        ) : (
          <BingConnectOptions
            bingOAuthConfigured={bingOAuthConfigured}
            pitch={prominent || start ? BING_PITCH : undefined}
            start={start}
            adding={adding}
            busy={busy}
            linking={linking}
            onConnect={() => void linkAccount(window.location.href)}
            onUseKey={() => {
              setApiKey("");
              setAdding(true);
            }}
            apiKey={apiKey}
            onApiKeyChange={setApiKey}
            onSaveKey={() => saveKeyMutation.mutate()}
            savingKey={saveKeyMutation.isPending}
            onCancelKey={() => {
              setAdding(false);
              setApiKey("");
            }}
          />
        )}

        {mutationErrorMessage ? (
          <div className="o-ws-note o-ws-note-bad" role="alert">
            <span className="o-ws-note-text">{mutationErrorMessage}</span>
          </div>
        ) : null}
        {connectionQuery.isSuccess && !canManage ? (
          <p className="o-ws-gcard-hint">
            Ask an organization owner or admin to change this project&rsquo;s
            Bing connection.
          </p>
        ) : null}
      </div>
      {footer}
      {confirmingDisconnect ? (
        <ConfirmAction
          title="Disconnect Bing Webmaster Tools?"
          confirmLabel="Disconnect"
          pending={disconnectMutation.isPending}
          onClose={() => setConfirmingDisconnect(false)}
          onConfirm={() => disconnectMutation.mutate()}
        >
          This project stops showing Bing Webmaster Tools data. Your Bing
          accounts stay saved, so you can choose a site again any time.
        </ConfirmAction>
      ) : null}
    </Panel>
  );
}
