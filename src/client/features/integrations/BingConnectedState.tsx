import { Btn } from "@/client/components/optic";

export function BingConnectedState({
  siteUrl,
  credentialCount,
  canManage,
  busy,
  disconnecting,
  onChange,
  onDisconnect,
}: {
  siteUrl?: string | null;
  credentialCount: number;
  canManage: boolean;
  busy: boolean;
  disconnecting: boolean;
  onChange: () => void;
  onDisconnect: () => void;
}) {
  return (
    <>
      <div className="o-ws-gcard-prop">
        <p className="o-ws-gcard-prop-name">{siteUrl}</p>
        {credentialCount > 1 ? (
          <p className="o-ws-gcard-prop-meta">
            <span>{credentialCount} Bing accounts connected</span>
          </p>
        ) : null}
      </div>
      {canManage ? (
        <fieldset disabled={busy} className="o-ws-gcard-actions">
          <Btn
            variant="quiet"
            size="sm"
            className="o-ws-quiet-danger"
            pending={disconnecting}
            onClick={onDisconnect}
          >
            Disconnect project
          </Btn>
          <Btn size="sm" onClick={onChange}>
            Change property or account
          </Btn>
        </fieldset>
      ) : null}
    </>
  );
}
