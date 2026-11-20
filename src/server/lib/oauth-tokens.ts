import { symmetricDecrypt, symmetricEncrypt } from "better-auth/crypto";

/**
 * Encrypts and decrypts the OAuth tokens and provider credentials OpenSEO
 * stores. The scheme matches Better Auth's own `account` rows, so grants
 * written before this module (and its social-login rows) stay readable.
 */
export async function tokenCrypto() {
  // Imported lazily: auth.ts imports GoogleAccountService, which imports the
  // Google OAuth module, so a static import would close a cycle.
  const { getAuth } = await import("@/lib/auth");
  const ctx = await getAuth().$context;
  const enabled = ctx.options.account?.encryptOAuthTokens;
  return {
    encrypt: (value: string) =>
      enabled
        ? symmetricEncrypt({ key: ctx.secretConfig, data: value })
        : value,
    decrypt: (value: string) =>
      enabled
        ? symmetricDecrypt({ key: ctx.secretConfig, data: value })
        : value,
  };
}
