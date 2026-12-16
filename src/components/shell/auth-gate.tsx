/**
 * @file Decides what to show from the sign-in state. A visitor who is signed out sees the sign-in
 * screen. A failure to reach GitHub, such as being offline, is not "signed out": the app opens
 * and keeps working, because a screen never waits for the network. It also shares the state with
 * the rest of the app.
 */

"use client";

import { SignInScreen } from "@/components/shell/sign-in-screen";
import { AuthContext, type AuthState } from "@/hooks/use-auth";
import { useAccessToken } from "@/hooks/use-access-token";

/**
 * Turns the token state into the state the app shares.
 * @param status - The token hook's status.
 * @param login - The signed-in account, when there is one.
 * @returns The auth state, or `null` when the visitor is signed out.
 */
const toAuthState = (status: string, login: string | undefined): AuthState | null => {
  if (status === "signed-in" && login) return { status: "signed-in", login };
  if (status === "signed-out") return null;
  return status === "loading" ? { status: "loading" } : { status: "unknown" };
};

/**
 * Wraps the app, showing the sign-in screen when nobody is signed in.
 * @param props - The component props.
 * @param props.children - The app to show when sign-in is not in question.
 * @returns The app, the sign-in screen, or an empty page while the first answer is awaited.
 */
export const AuthGate = ({ children }: { children: React.ReactNode }) => {
  const { state } = useAccessToken();
  const auth = toAuthState(state.status, state.status === "signed-in" ? state.login : undefined);

  if (auth === null) return <SignInScreen />;
  if (auth.status === "loading") return <div className="bg-background fixed inset-0" />;
  return <AuthContext value={auth}>{children}</AuthContext>;
};
