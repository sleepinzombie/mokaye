/**
 * @file Reads the YAML front matter of a page and changes one key of it in place. A page is written by
 * hand as well as by this app, so nothing here writes the front matter out again as a whole: comments,
 * quotes, key order, line endings and keys the app does not know all stay as they were written.
 */

import { isMap, isScalar, parseDocument, stringify, type Scalar, type YAMLMap } from "yaml";

/** A page split in two. The parts joined together are always the exact file. */
export type PageParts = {
  /** The front matter with its `---` lines, or an empty string when there is none. */
  front: string;
  body: string;
};

/** What a page's front matter holds. */
export type FrontMatter = {
  /** False when there is front matter but it is not valid YAML, or repeats a key. */
  readable: boolean;
  /** Every key with its value, empty when there is no front matter or it cannot be read. */
  values: Record<string, unknown>;
  /** The keys that hold a single value, as the text written in the file, so `2026` and `1.0` stay as typed. */
  texts: Record<string, string>;
};

type OpenFront = FrontMatter & {
  open: string;
  yaml: string;
  close: string;
  map: YAMLMap | null;
};

// The middle group tries to be empty first, so `---` straight after `---` closes the front matter.
const FENCE = /^(\uFEFF?---[ \t]*\r?\n)((?:[\s\S]*?\r?\n)??)(---[ \t]*(?:\r?\n|$))/;

/**
 * Collects the keys that hold a single value, as text.
 * @param map - The parsed front matter.
 * @returns The text of each key; a key with no value is left out.
 */
const scalarTexts = (map: YAMLMap): Record<string, string> => {
  const texts: Record<string, string> = {};
  for (const { key, value } of map.items) {
    if (!isScalar(key) || !isScalar(value) || value.value === null) continue;
    texts[String(key.value)] =
      typeof value.value === "string" ? value.value : (value.source ?? String(value.value));
  }
  return texts;
};

/**
 * Finds and parses the front matter of a file.
 * @param text - The whole file.
 * @returns The front matter, or `null` when the file has none. Text between two `---` lines that is valid
 * YAML but not a set of keys is part of the page, such as a paragraph between two rules.
 */
const openFront = (text: string): OpenFront | null => {
  const [, open, yaml = "", close = ""] = FENCE.exec(text) ?? [];
  if (open === undefined) return null;
  const found = { open, yaml, close };
  const broken = { ...found, readable: false, values: {}, texts: {}, map: null };
  try {
    const doc = parseDocument(yaml, { logLevel: "silent" });
    if (doc.errors.length > 0) return broken;
    if (doc.contents === null) {
      return { ...found, readable: true, values: {}, texts: {}, map: null };
    }
    if (!isMap(doc.contents)) return null;
    const values = doc.toJS() as Record<string, unknown>;
    return {
      ...found,
      readable: true,
      values,
      texts: scalarTexts(doc.contents),
      map: doc.contents,
    };
  } catch {
    return broken;
  }
};

/**
 * Splits a page into its front matter and body.
 * @param text - The whole file.
 * @returns The two parts, which joined together give the file back byte for byte.
 * @example
 * splitPage("---\ntitle: Plan\n---\n\nText\n"); // { front: "---\ntitle: Plan\n---\n", body: "\nText\n" }
 */
export const splitPage = (text: string): PageParts => {
  const found = openFront(text);
  const front = found ? found.open + found.yaml + found.close : "";
  return { front, body: text.slice(front.length) };
};

/**
 * Reads the front matter of a page. It never throws, because one bad edit by hand must not stop a page opening.
 * @param text - The whole file.
 * @returns What the front matter holds; a file without any is readable and holds nothing.
 */
export const readFrontMatter = (text: string): FrontMatter => {
  const { readable, values, texts } = openFront(text) ?? { readable: true, values: {}, texts: {} };
  return { readable, values, texts };
};

/**
 * Writes a value as YAML on one line, with quotes only when YAML needs them.
 * @param value - The value.
 * @returns The YAML.
 */
const plainYaml = (value: string): string =>
  /[\r\n]/.test(value)
    ? JSON.stringify(value)
    : stringify(value, { lineWidth: 0 }).replace(/\n$/, "");

/**
 * Writes a value as YAML on one line. Quotes that a person put around the old value by choice are kept; ones it needed,
 * such as those around an empty title, say nothing about the new value.
 * @param value - The new value.
 * @param old - The value it replaces, when there is one.
 * @returns The YAML.
 */
const toYaml = (value: string, old?: Scalar): string => {
  const plain = plainYaml(value);
  const type = old?.type;
  if (type !== "QUOTE_DOUBLE" && type !== "QUOTE_SINGLE") return plain;
  const chosen = !/^["']/.test(plainYaml(String(old?.value)));
  if (!chosen || /[\r\n]/.test(value)) return plain;
  return stringify(value, { lineWidth: 0, defaultStringType: type }).replace(/\n$/, "");
};

/**
 * Changes or adds one key in the YAML between the `---` lines.
 * @param found - The front matter.
 * @param key - The key.
 * @param value - The new value.
 * @param eol - The file's line ending.
 * @returns The new YAML, with every other character as it was.
 */
const changeYaml = (found: OpenFront, key: string, value: string, eol: string): string => {
  const { yaml, map } = found;
  const pair = map?.items.find((item) => isScalar(item.key) && item.key.value === key);
  if (!pair) {
    const firstKey = map?.items[0]?.key;
    const start = isScalar(firstKey) ? (firstKey.range?.[0] ?? 0) : 0;
    const indent = /[ \t]*$/.exec(yaml.slice(0, start))?.[0] ?? "";
    return `${yaml}${indent}${key}: ${toYaml(value)}${eol}`;
  }
  const old = pair.value as Scalar | null;
  const [start, end] = old?.range ?? [yaml.length, yaml.length];
  const written = yaml.slice(start, end);
  // A value on several lines includes its last line ending, which has to stay.
  const lineEnd = /(?:\r?\n)*$/.exec(written)?.[0] ?? "";
  const before = yaml[start - 1] === ":" ? " " : "";
  const after = yaml[end] === "#" ? " " : "";
  const next = toYaml(value, old ?? undefined);
  return yaml.slice(0, start) + before + next + after + lineEnd + yaml.slice(end);
};

/**
 * Sets one front matter key, leaving every other byte of the page alone. A page without front matter gets
 * some. The result is read back before it is returned, so an unusual file is refused rather than damaged.
 * @param text - The whole file.
 * @param key - The key, such as `title`.
 * @param value - The new value.
 * @returns The new file, or `null` when the front matter cannot be read or the key cannot be changed alone.
 * @example
 * setFrontMatter("---\ntitle: Plan # draft\n---\n", "title", "Launch"); // "---\ntitle: Launch # draft\n---\n"
 */
export const setFrontMatter = (text: string, key: string, value: string): string | null => {
  const eol = /\r?\n/.exec(text)?.[0] ?? "\n";
  const found = openFront(text);
  if (!found) {
    const mark = text.startsWith("\uFEFF") ? "\uFEFF" : "";
    const body = text.slice(mark.length);
    const block = `---${eol}${key}: ${toYaml(value)}${eol}---${eol}`;
    return `${mark}${block}${body === "" ? "" : eol}${body}`;
  }
  if (!found.readable) return null;
  if (found.texts[key] === value && found.values[key] === value) return text;
  const { front, body } = splitPage(text);
  const next = found.open + changeYaml(found, key, value, eol) + found.close;
  const check = openFront(next);
  const expected = JSON.stringify({ ...found.values, [key]: value });
  const safe =
    front !== "" &&
    check?.readable === true &&
    check.open + check.yaml + check.close === next &&
    JSON.stringify(check.values) === expected;
  return safe ? next + body : null;
};
