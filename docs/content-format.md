# Content format

A Mokaye content repository is a plain Git repository of Markdown and YAML files. Other editors and forks of this
app read the same files, so the format is a public contract: it changes only with a new version number, and a
change that could lose data comes with a migration.

## The marker

`.mokaye/workspace.yml` marks a repository as a Mokaye repository and carries its version:

```yaml
format: 1
```

`format` is a positive whole number. The file may hold other settings beside it; readers ignore keys they do not
know and keep them when they rewrite the file.

## What the app does with a version

| Marker                                      | State       | The app                                          |
| ------------------------------------------- | ----------- | ------------------------------------------------ |
| `format` equals the app's highest version   | `supported` | opens the repository                             |
| `format` is lower than the app's highest    | `older`     | migrates it first, without losing data           |
| `format` is higher than the app's highest   | `newer`     | refuses it and asks for an app update            |
| the file is missing                         | `missing`   | writes into it only if the repository is empty   |
| the file is not YAML or has no valid `format` | `malformed` | refuses it, because it cannot tell what it holds |

The current version is `CURRENT_FORMAT` in `src/lib/content-format/content-format.ts`.

## Starter files

Setup writes these into an empty repository, or one whose only file is a README, and never changes a file that is
already there:

- `.mokaye/workspace.yml`, with `format: 1`, written first so that an interrupted setup is recognisable.
- `README.md`, explaining the layout, only when the repository has no README of any kind.
- `databases/tasks--t4sk5d8b2x/database.yml` and `databases/bookmarks--b00km4rk5q/database.yml`, the Tasks and
  Bookmarks databases. Their ids are fixed, so finishing an interrupted setup writes the same two databases.

No pages are written. A repository holding only `.mokaye` (and perhaps a README) is an unfinished setup, and the
app finishes it instead of opening it.

## Changing the format

Raise the version when the front matter, the hidden settings files or the databases change in a way an older app
would misread. Ship a migration from the previous version in the same change. A migration never drops text or
properties it does not understand.
