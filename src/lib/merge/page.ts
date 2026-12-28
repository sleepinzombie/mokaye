/**
 * @file Merges two versions of a page that both changed: the front matter key by key and the body by lines
 * and words. Front matter that cannot be merged by key is merged as text with the rest of the page, so
 * nothing is dropped.
 */

import { mergeBody } from "@/lib/merge/body";
import { compare } from "@/lib/merge/compare";
import { mergeYamlText } from "@/lib/merge/front-text";
import { pick } from "@/lib/merge/pick";
import type { BodyResult, Meta } from "@/lib/merge/types";
import { splitPage } from "@/lib/pages/front-matter";

/** A page cut into its parts; the fences and the YAML are empty when there is no front matter. */
type Parts = { open: string; yaml: string; close: string; body: string };

/**
 * Cuts a page into its parts.
 * @param text - The page.
 * @returns The parts, which joined together give it back.
 */
const partsOf = (text: string): Parts => {
  const { front, body } = splitPage(text);
  const open = front.slice(0, front.indexOf("\n") + 1);
  const close = /---[ \t]*(\r?\n)?$/.exec(front)?.[0] ?? "";
  return { open, yaml: front.slice(open.length, front.length - close.length), close, body };
};

/**
 * Puts the merged front matter of three pages together.
 * @param base - The last synced page.
 * @param local - This device's page.
 * @param remote - The other device's page.
 * @returns The front matter, or `null` when the pages do not all have one that can be merged by key.
 */
const mergeFrontParts = (base: Parts, local: Parts, remote: Parts): string | null => {
  const [b, l, r] = [base, local, remote];
  if ([b, l, r].every((page) => page.open === "")) return "";
  if ([b, l, r].some((page) => page.open === "")) return null;
  const yaml = mergeYamlText(b.yaml, l.yaml, r.yaml);
  if (yaml === null) return null;
  return pick(b.open, l.open, r.open) + yaml + pick(b.close, l.close, r.close);
};

/**
 * Merges three versions of a page.
 * @param base - The last synced page.
 * @param local - This device's page.
 * @param remote - The other device's page.
 * @param localMeta - Who wrote the local version.
 * @param remoteMeta - Who wrote the remote version.
 * @returns The merged page and how many regions a person has to choose between.
 */
export const mergePage = (
  base: string,
  local: string,
  remote: string,
  localMeta: Meta,
  remoteMeta: Meta,
): BodyResult => {
  const [b, l, r] = [base, local, remote].map(partsOf) as [Parts, Parts, Parts];
  const front = mergeFrontParts(b, l, r);
  if (front === null) return mergeBody(base, local, remote, localMeta, remoteMeta);
  const body = mergeBody(b.body, l.body, r.body, localMeta, remoteMeta);
  return { text: front + body.text, conflicts: body.conflicts };
};

/**
 * Puts two texts that share nothing one after the other, in an order both devices agree on.
 * @param a - One text.
 * @param b - The other.
 * @returns Both, or the one when they are the same.
 */
const together = (a: string, b: string): string => {
  const [first = "", second = ""] = [a, b].sort(compare);
  return first === second ? first : `${first.replace(/\n+$/, "")}\n\n${second}`;
};

/**
 * Merges a page that both devices created, with no common version: keeps both bodies.
 * @param local - This device's page.
 * @param remote - The other device's page.
 * @returns A page holding both.
 */
export const mergeCreated = (local: string, remote: string): string => {
  const [l, r] = [local, remote].map(partsOf) as [Parts, Parts];
  const body = together(l.body, r.body);
  if (!l.open || !r.open) {
    const only = l.open ? l : r;
    return only.open + only.yaml + only.close + body;
  }
  const yaml = mergeYamlText("", l.yaml, r.yaml);
  if (yaml === null) return together(local, remote);
  return pick("", l.open, r.open) + yaml + pick("", l.close, r.close) + body;
};
