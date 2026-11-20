import {
  bytesToBase64Url,
  consumeOAuthState,
  createOAuthState,
} from "@/server/lib/oauth-state";
import type { GoogleLinkProvider } from "@/shared/google-link";

/**
 * Single-use OAuth state and PKCE for the Google data-grant flow
 * (googleOAuth.ts). The state machinery is shared with the other providers
 * (oauth-state.ts); the PKCE verifier is an HMAC of that nonce.
 */

const STATE_IDENTIFIER_PREFIX = "google-link:";

function stateIdentifier(provider: GoogleLinkProvider, state: string) {
  return `${STATE_IDENTIFIER_PREFIX}${provider}:${state}`;
}

export async function getCodeVerifier(input: {
  state: string;
  clientSecret: string;
  provider: GoogleLinkProvider;
}) {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(
      `openseo:${input.provider}:pkce:${input.clientSecret}`,
    ),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const signature = await crypto.subtle.sign(
    "HMAC",
    key,
    new TextEncoder().encode(input.state),
  );
  return bytesToBase64Url(new Uint8Array(signature));
}

export async function getCodeChallenge(verifier: string) {
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(verifier),
  );
  return bytesToBase64Url(new Uint8Array(digest));
}

/** Persist a fresh state and return the nonce to send to Google. */
export async function createState(input: {
  provider: GoogleLinkProvider;
  userId: string;
  callbackPath: string;
}) {
  return createOAuthState({
    sweepPrefix: STATE_IDENTIFIER_PREFIX,
    keyOf: (state) => stateIdentifier(input.provider, state),
    userId: input.userId,
    callbackPath: input.callbackPath,
  });
}

/** Consume the state a Google callback presents, or null when it is unusable. */
export async function consumeState(input: {
  state: string | null;
  provider: GoogleLinkProvider;
}) {
  return consumeOAuthState({
    keyOf: (state) => stateIdentifier(input.provider, state),
    state: input.state,
  });
}
