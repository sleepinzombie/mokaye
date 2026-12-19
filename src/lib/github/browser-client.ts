/**
 * @file Wires the GitHub client to this tab's token store, so a call gets a fresh token and a refused
 * one is replaced once. Browser only.
 */

import { browserTokenStore } from "@/lib/auth/browser-token";
import type { TokenResult } from "@/lib/auth/token-store";

import { createGitHubClient, type GitHubClient } from "./client";

let client: GitHubClient | undefined;

/**
 * Gets a token from this tab's store.
 * @returns The token result.
 */
const getToken = (): Promise<TokenResult> => browserTokenStore().getToken();

/**
 * Forgets this tab's token so the next call fetches a new one.
 */
const invalidate = (): void => {
  browserTokenStore().clear();
};

/**
 * Returns this tab's GitHub client, creating it on first use.
 * @returns The client.
 */
export const browserGitHubClient = (): GitHubClient => {
  client ??= createGitHubClient({ getToken, invalidate });
  return client;
};
