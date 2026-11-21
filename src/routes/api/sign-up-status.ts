import { createFileRoute } from "@tanstack/react-router";
import { env } from "cloudflare:workers";
import { getAuthMode } from "@/lib/auth-mode";
import { isChatGptSignInOffered } from "@/server/auth/chatgpt-sign-in";

// Unauthenticated: tells the sign-in and sign-up pages whether this standalone
// installation still has no account, so its first visitor can create the
// administrator's (every other mode answers false without a database read),
// and whether to offer Sign in with Google or ChatGPT.
async function handleSignUpStatusRequest(): Promise<Response> {
  let firstAccount = false;
  if (getAuthMode(env.AUTH_MODE) === "password") {
    const { isFirstAccountOpen } = await import("@/server/standalone/sign-up");
    firstAccount = await isFirstAccountOpen();
  }
  // The server builds the Google provider only when both are set (auth.ts);
  // the page needs the same answer to decide between the chooser and the form.
  const googleLoginEnabled =
    Boolean(env.GOOGLE_CLIENT_ID?.trim()) &&
    Boolean(env.GOOGLE_CLIENT_SECRET?.trim());
  return Response.json(
    {
      firstAccount,
      chatGptSignIn: await isChatGptSignInOffered(env),
      googleLoginEnabled,
    },
    { headers: { "cache-control": "no-store" } },
  );
}

export const Route = createFileRoute("/api/sign-up-status")({
  server: {
    handlers: {
      GET: () => handleSignUpStatusRequest(),
    },
  },
});
