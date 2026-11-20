import { consumeOAuthState, createOAuthState } from "@/server/lib/oauth-state";

/**
 * Single-use OAuth state for the Bing grant flow (bingOAuth.ts). Same machinery
 * as the Google flow, minus PKCE — Bing exchanges the code with the client
 * secret alone.
 */

const STATE_IDENTIFIER_PREFIX = "bing-link:";

function stateIdentifier(state: string) {
  return `${STATE_IDENTIFIER_PREFIX}${state}`;
}

/** Persist a fresh state and return the nonce to send to Bing. */
export async function createState(input: {
  userId: string;
  callbackPath: string;
}) {
  return createOAuthState({
    sweepPrefix: STATE_IDENTIFIER_PREFIX,
    keyOf: stateIdentifier,
    userId: input.userId,
    callbackPath: input.callbackPath,
  });
}

/** Consume the state a Bing callback presents, or null when it is unusable. */
export async function consumeState(input: { state: string | null }) {
  return consumeOAuthState({ keyOf: stateIdentifier, state: input.state });
}
