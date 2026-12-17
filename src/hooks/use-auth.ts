/**
 * @file Who is signed in, shared with every screen. The shell's auth gate fills it in, so a component
 * can show the account or tell that sign-in is unknown (for example while offline) without asking
 * for a token itself.
 */

"use client";

import { createContext, useContext } from "react";

/**
 * What the app knows about sign-in. `unknown` means GitHub could not be reached to find out, which
 * is normal offline, and the app keeps working from the copy on the device.
 */
export type AuthState =
  { status: "loading" } | { status: "unknown" } | { status: "signed-in"; login: string };

/** Holds the current state. Components read it with `useAuth`. */
export const AuthContext = createContext<AuthState>({ status: "loading" });

/**
 * Reads who is signed in.
 * @returns The current auth state.
 */
export const useAuth = (): AuthState => useContext(AuthContext);
