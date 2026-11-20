import { and, eq, gt, like, lt } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { verification } from "@/db/schema";

/**
 * Single-use OAuth state shared by every provider's grant flow. The state is a
 * random nonce whose payload lives in Better Auth's `verification` table and is
 * deleted the moment a callback presents it, so a captured consent URL cannot
 * be replayed.
 *
 * Callers name their rows through `keyOf` (for example `google-link:gsc:<nonce>`)
 * and pass the matching prefix so abandoned consents can be swept.
 */

const STATE_TTL_MS = 10 * 60 * 1_000;

const oauthStateSchema = z.object({
  userId: z.string().min(1),
  callbackPath: z.string().min(1),
});

export type OAuthStatePayload = z.infer<typeof oauthStateSchema>;

export function bytesToBase64Url(bytes: Uint8Array) {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary)
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replaceAll("=", "");
}

/** Persist a fresh state and return the nonce to send to the provider. */
export async function createOAuthState(input: {
  sweepPrefix: string;
  keyOf: (state: string) => string;
  userId: string;
  callbackPath: string;
}) {
  const state = bytesToBase64Url(crypto.getRandomValues(new Uint8Array(32)));
  const now = new Date();
  // Abandoned consents never come back to delete their row; sweep them here
  // so the table does not grow without bound.
  await db
    .delete(verification)
    .where(
      and(
        like(verification.identifier, `${input.sweepPrefix}%`),
        lt(verification.expiresAt, now),
      ),
    );
  await db.insert(verification).values({
    id: crypto.randomUUID(),
    identifier: input.keyOf(state),
    value: JSON.stringify({
      userId: input.userId,
      callbackPath: input.callbackPath,
    }),
    expiresAt: new Date(now.getTime() + STATE_TTL_MS),
  });
  return state;
}

/**
 * Atomically delete and return the state's payload, or null when it is
 * unknown, already used, or expired. Two callbacks racing on one state can
 * only have one winner.
 */
export async function consumeOAuthState(input: {
  keyOf: (state: string) => string;
  state: string | null;
}): Promise<OAuthStatePayload | null> {
  if (!input.state) return null;
  const [row] = await db
    .delete(verification)
    .where(
      and(
        eq(verification.identifier, input.keyOf(input.state)),
        gt(verification.expiresAt, new Date()),
      ),
    )
    .returning({ value: verification.value });
  if (!row) return null;
  try {
    return oauthStateSchema.parse(JSON.parse(row.value));
  } catch {
    return null;
  }
}
