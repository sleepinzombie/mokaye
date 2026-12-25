/**
 * @file The text of the files setup writes into a content repository: the explanation of the format
 * and the two starter databases. The ids are fixed, so an interrupted setup that is finished later
 * writes the same databases rather than a second pair.
 */

export const TASKS_DATABASE_PATH = "databases/tasks--t4sk5d8b2x/database.yml";
export const BOOKMARKS_DATABASE_PATH = "databases/bookmarks--b00km4rk5q/database.yml";

export const README = `# Notes

This repository holds a Mokaye workspace. Mokaye is a notes app that keeps every page as a plain Markdown file
here, so the notes stay readable on GitHub and in any other editor, and belong to you.

## Layout

- \`.mokaye/workspace.yml\` marks this as a Mokaye repository and records its format version.
- \`pages/\` holds the pages, one Markdown file each, with the title and other details in YAML front matter.
- \`journal/\` holds one file per day.
- \`inbox/\` holds quick captures that have not been filed yet.
- \`databases/\` holds one folder per database, with a \`database.yml\` for its properties and views and a
  \`rows/\` folder of Markdown files for its rows.
- \`templates/\` and \`attachments/\` hold templates and images.

Folders appear when the app first needs them. Edit these files by hand if you like; Mokaye merges your changes
with the ones made on your devices.
`;

export const TASKS_DATABASE = `id: t4sk5d8b2x
title: Tasks
icon: ✅
properties:
  - { id: p1, name: Status, type: status, options: [{ id: o1, name: To do, color: gray }, { id: o2, name: Doing, color: blue }, { id: o3, name: Done, color: green }] }
  - { id: p2, name: Due, type: date }
  - { id: p3, name: Priority, type: select, options: [{ id: o4, name: High, color: red }, { id: o5, name: Low, color: gray }] }
  - { id: p4, name: Tags, type: multi_select, options: [] }
views:
  - { id: v1, name: Today, type: list, filter: { all: [{ property: p2, op: on_or_before, value: today }, { property: p1, op: is_not, value: o3 }] }, sort: [{ property: p2, dir: asc }] }
  - { id: v2, name: Board, type: board, group_by: p1 }
  - { id: v3, name: Calendar, type: calendar, date: p2 }
`;

export const BOOKMARKS_DATABASE = `id: b00km4rk5q
title: Bookmarks
icon: 🔖
properties:
  - { id: p1, name: URL, type: url }
  - { id: p2, name: Tags, type: multi_select, options: [] }
views:
  - { id: v1, name: All, type: table }
`;
