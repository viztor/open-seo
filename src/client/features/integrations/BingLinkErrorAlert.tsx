import * as React from "react";
import { WarningIcon, XIcon } from "@phosphor-icons/react";
import { Btn } from "@/client/components/optic";
import {
  clearBingLinkError,
  getBingLinkError,
  reportBingLinkErrorOnce,
} from "./bingLinkError";

function linkErrorCopy(code: string): { title: string; description: string } {
  if (code === "access_denied") {
    return {
      title: "Bing connection declined",
      description:
        "You declined the Bing Webmaster Tools consent screen. Connect again when you're ready — nothing was stored.",
    };
  }
  return {
    title: "Couldn't connect Bing",
    description:
      "Bing didn't complete the connection. Try connecting again; if it keeps failing, paste an API key instead.",
  };
}

/**
 * Inline error shown on a connect surface after a failed Bing link flow. The
 * OAuth callback sends failures back to the page that started the connect
 * (see bingOAuth.ts); bingLinkError.ts captures the params before the router
 * can redirect them away, and this renders the explanation next to the
 * Connect button that retries it. Persists until dismissed or the user
 * navigates.
 */
export function BingLinkErrorAlert() {
  const [error] = React.useState(() => getBingLinkError());
  const [dismissed, setDismissed] = React.useState(false);

  React.useEffect(() => {
    if (error) reportBingLinkErrorOnce();
  }, [error]);

  if (!error || dismissed) return null;
  const copy = linkErrorCopy(error.code);

  return (
    <div className="o-ws-note o-ws-note-bad" role="alert">
      <WarningIcon aria-hidden />
      <div className="o-ws-note-text">
        <p className="font-medium">{copy.title}</p>
        <p>{copy.description}</p>
      </div>
      <Btn
        variant="quiet"
        size="sm"
        className="o-icon-btn -my-1 flex-none"
        aria-label="Dismiss"
        onClick={() => {
          setDismissed(true);
          clearBingLinkError();
        }}
      >
        <XIcon aria-hidden />
      </Btn>
    </div>
  );
}
