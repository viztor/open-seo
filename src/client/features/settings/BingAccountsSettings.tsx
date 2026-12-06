import * as React from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Btn, ConfirmAction } from "@/client/components/optic";
import { BingLinkErrorAlert } from "@/client/features/integrations/BingLinkErrorAlert";
import { BingWebmasterLogo } from "@/client/features/integrations/BingWebmasterLogo";
import { startBingLinkFlow } from "@/client/features/integrations/bingLink";
import { useLinkRedirectPending } from "@/client/features/integrations/linkRedirect";
import {
  getErrorCode,
  getStandardErrorMessage,
} from "@/client/lib/error-messages";
import { captureClientEvent } from "@/client/lib/posthog";
import { BING_WEBMASTER_API_KEY_DOCS_URL } from "@/shared/bing";
import {
  listBingAccounts,
  removeBingApiKey,
  removeBingOAuthGrant,
  saveBingApiKey,
} from "@/serverFunctions/bing";
import { GhostRows, LoadError, Row, Section } from "./optic/layout";

const accountsKey = ["bingAccounts"];

/**
 * The signed-in user's own Bing Webmaster accounts, on the Personal settings
 * page. Keys are per user (not per project), so this is where they are added
 * and removed; projects only pick a verified site on one of them.
 */
export function BingAccountsSettings() {
  const queryClient = useQueryClient();
  const [apiKey, setApiKey] = React.useState("");
  const [showKeyForm, setShowKeyForm] = React.useState(false);
  const [removing, setRemoving] = React.useState<{
    credentialId: string | null;
    label: string;
    oauth: boolean;
  } | null>(null);
  const linking = useLinkRedirectPending();

  const accountsQuery = useQuery({
    queryKey: accountsKey,
    queryFn: () => listBingAccounts(),
  });
  const accounts = accountsQuery.data?.accounts ?? [];
  const hasOAuthGrant = accountsQuery.data?.hasOAuthGrant === true;
  const oauthRequiresReconnect =
    accountsQuery.data?.oauthRequiresReconnect === true;
  const oauthUnavailable = accountsQuery.data?.oauthUnavailable === true;
  const bingOAuthConfigured = accountsQuery.data?.bingOAuthConfigured === true;
  const showKey = showKeyForm || !bingOAuthConfigured;
  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: accountsKey });
    for (const queryKey of [
      ["bingConnection"],
      ["bingSites"],
      ["dashboardActivation"],
      ["dashboardBingSummary"],
      ["bingSummary"],
      ["bingPerformance"],
    ])
      void queryClient.invalidateQueries({ queryKey });
  };

  const saveMutation = useMutation({
    meta: { errorToast: false },
    mutationFn: () => saveBingApiKey({ data: { apiKey: apiKey.trim() } }),
    onSuccess: () => {
      captureClientEvent("bing:key_save", { source: "account_settings" });
      toast.success("Bing account added");
      setApiKey("");
      invalidate();
    },
  });
  const removeMutation = useMutation({
    meta: { errorToast: false },
    mutationFn: (credentialId: string | null) =>
      credentialId === null
        ? removeBingOAuthGrant()
        : removeBingApiKey({ data: { credentialId } }),
    onSuccess: (_result, credentialId) => {
      toast.success(
        credentialId === null ? "Bing disconnected" : "Bing account removed",
      );
      setRemoving(null);
      invalidate();
    },
  });

  const saveErrorMessage = saveMutation.error
    ? getErrorCode(saveMutation.error) === "FORBIDDEN"
      ? "Bing rejected that API key. Check it in Bing Webmaster Tools → Settings → API Access, then try again."
      : getStandardErrorMessage(saveMutation.error)
    : null;

  return (
    <Section
      title="Bing Webmaster Tools"
      description="Your own Bing accounts — delegated OAuth or API keys. Projects connect to a verified property on one of them."
      actions={
        bingOAuthConfigured && !hasOAuthGrant && !accountsQuery.isPending ? (
          <Btn
            variant="primary"
            size="sm"
            onClick={() => void startBingLinkFlow(window.location.href)}
            disabled={linking || removeMutation.isPending}
            pending={linking}
            icon={<BingWebmasterLogo className="size-4" />}
          >
            Connect with Bing
          </Btn>
        ) : undefined
      }
    >
      <BingLinkErrorAlert />

      {accountsQuery.isPending ? (
        <GhostRows rows={2} label="Loading Bing accounts" />
      ) : accountsQuery.isError ? (
        <LoadError
          error={accountsQuery.error}
          fallback="Couldn't load your Bing accounts."
          onRetry={() => void accountsQuery.refetch()}
          retrying={accountsQuery.isFetching}
        />
      ) : (
        <>
          {hasOAuthGrant ? (
            <Row
              label={
                <span className="inline-flex items-center gap-2">
                  <BingWebmasterLogo className="size-4 shrink-0" />
                  Bing account · OAuth
                </span>
              }
              description={
                oauthRequiresReconnect
                  ? "Access revoked — reconnect to continue"
                  : oauthUnavailable
                    ? "Couldn't reach Bing"
                    : "Connected with Bing"
              }
            >
              <Btn
                variant="quiet"
                size="sm"
                className="o-ws-quiet-danger"
                disabled={removeMutation.isPending}
                onClick={() =>
                  setRemoving({
                    credentialId: null,
                    label: "Bing account · OAuth",
                    oauth: true,
                  })
                }
              >
                Disconnect
              </Btn>
            </Row>
          ) : null}

          {accounts.map((account) => {
            const label = `Bing account · ${account.keyLast4}`;
            return (
              <Row
                key={account.credentialId}
                label={
                  <span className="inline-flex items-center gap-2">
                    <BingWebmasterLogo className="size-4 shrink-0" />
                    {label}
                  </span>
                }
                description={
                  account.requiresReconnect
                    ? "Key rejected — remove it and add a new one"
                    : account.unavailable
                      ? "Couldn't load properties from Bing"
                      : `${account.verifiedSiteCount} verified propert${account.verifiedSiteCount === 1 ? "y" : "ies"}`
                }
              >
                <Btn
                  variant="quiet"
                  size="sm"
                  className="o-ws-quiet-danger"
                  disabled={removeMutation.isPending}
                  onClick={() =>
                    setRemoving({
                      credentialId: account.credentialId,
                      label,
                      oauth: false,
                    })
                  }
                >
                  Remove
                </Btn>
              </Row>
            );
          })}

          {accounts.length === 0 && !hasOAuthGrant ? (
            <Row
              label="Connected accounts"
              description="No Bing accounts connected yet."
            />
          ) : null}
        </>
      )}

      {showKey ? (
        <Row
          label="API key"
          htmlFor="settings-bing-api-key"
          field
          description={
            <>
              Generate in{" "}
              <a
                href={BING_WEBMASTER_API_KEY_DOCS_URL}
                target="_blank"
                rel="noreferrer"
                className="underline underline-offset-2"
              >
                Settings → API Access
              </a>{" "}
              (account-level key, stored encrypted).
            </>
          }
          error={saveErrorMessage ?? undefined}
        >
          <div className="flex flex-wrap items-center gap-2">
            <input
              id="settings-bing-api-key"
              type="password"
              className="o-input min-w-48 flex-1"
              autoComplete="off"
              spellCheck={false}
              value={apiKey}
              onChange={(event) => setApiKey(event.target.value)}
              placeholder="Bing Webmaster API key"
            />
            <Btn
              variant="primary"
              size="sm"
              onClick={() => saveMutation.mutate()}
              disabled={saveMutation.isPending || apiKey.trim().length === 0}
              pending={saveMutation.isPending}
            >
              Add
            </Btn>
            {bingOAuthConfigured ? (
              <Btn
                variant="quiet"
                size="sm"
                onClick={() => {
                  setShowKeyForm(false);
                  setApiKey("");
                }}
                disabled={saveMutation.isPending}
              >
                Cancel
              </Btn>
            ) : null}
          </div>
        </Row>
      ) : (
        <Row
          label="API key"
          description="Prefer a per-account key over OAuth? Add one here."
        >
          <Btn
            variant="secondary"
            size="sm"
            onClick={() => setShowKeyForm(true)}
          >
            Add API key
          </Btn>
        </Row>
      )}

      {removing ? (
        <ConfirmAction
          title={
            removing.oauth ? "Disconnect Bing?" : `Remove ${removing.label}?`
          }
          confirmLabel={removing.oauth ? "Disconnect" : "Remove account"}
          tone="danger"
          pending={removeMutation.isPending}
          onClose={() => setRemoving(null)}
          onConfirm={() => removeMutation.mutate(removing.credentialId)}
        >
          {removing.oauth
            ? "Bing access is revoked and the account is disconnected from every project that used it. Any of those projects will need a new site selected."
            : "The key is deleted and the account is disconnected from every project that used it. Any of those projects will need a new property selected."}
        </ConfirmAction>
      ) : null}
    </Section>
  );
}
