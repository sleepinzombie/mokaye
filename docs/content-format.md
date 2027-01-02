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

`favourites` lists the ids of the favourite pages, in the order they were added:

```yaml
format: 1
favourites:
  - k3f9x2a7qd
```

The app writes only the lines of that key, and leaves an empty list behind when the last favourite is taken out. When
two devices change the list, the merge keeps what either added and drops what either took out. An id with no page on
the device is not shown.

## What the app does with a version

| Marker                                      | State       | The app                                          |
| ------------------------------------------- | ----------- | ------------------------------------------------ |
| `format` equals the app's highest version   | `supported` | opens the repository                             |
| `format` is lower than the app's highest    | `older`     | migrates it first, without losing data           |
| `format` is higher than the app's highest   | `newer`     | refuses it and asks for an app update            |
| the file is missing                         | `missing`   | writes into it only if the repository is empty   |
| the file is not YAML or has no valid `format` | `malformed` | refuses it, because it cannot tell what it holds |

The current version is `CURRENT_FORMAT` in `src/lib/content-format/content-format.ts`.

## Pages

A page is a Markdown file under `pages/`, with its details in YAML front matter:

```markdown
---
id: k3f9x2a7qd
title: Launch plan
icon: 🚀
created: 2026-12-12T09:14:02+04:00
updated: 2026-12-12T10:02:45+04:00
---

The page's text, in GitHub-flavoured Markdown.
```

| Key | Holds |
| --- | --- |
| `id` | Ten random lowercase letters and digits. It identifies the page and never changes. |
| `title` | The title. |
| `icon` | An emoji, when the page has one. |
| `created`, `updated` | Local time with its offset from UTC. |
| `parent` | The `id` of the page this one sits under, when it sits under one. |
| `order` | The page's place among its siblings, as text that sorts by its characters. |
| `trashed` | When the page was moved to the Trash. Empty, or not there, for a page that is not in it. |

The file is named `<words of the title>--<id>.md`. The name follows the title until the page is first sent to GitHub, and
never changes after that, so a new title changes one line of the file and cannot break a link or clash with an edit on
another device. A title with no letter or digit gives `untitled`.

### The tree

Pages form a tree from `parent`. Moving a page changes that key and never the file's path. Siblings with an `order` come
first, by it, then the others with the oldest first; equal values go by `id`. A page whose parent is missing shows at the
top level, and where pages are each other's parents, the one with the lowest `id` does, so every device shows the same
tree and no page is hidden.

Moving a page under another writes its `parent`, and empties its `order` so that it takes its place among its new
siblings by age. Moving it to the top level leaves `parent` empty. Moving it up or down writes an `order` key to it, and
to siblings that need one, which then have changes to publish too.

### The Trash

Moving a page to the Trash writes `trashed`, and restoring it empties that key. The file stays where it is. The pages
under it are not changed: they are out of sight because their parent is. A page restored while a page above it is still
in the Trash goes to the top level.

A page is deleted 30 days after it was moved there, and only by **Publish all**. The pages under it go with it. All of
them must also have been left unedited for those 30 days and be on GitHub as they are on the device, or none is deleted.
An edit published by another device wins over the delete, and Git's history keeps every deleted file.

**Delete permanently** in the Trash does not wait. It brings in the newest version first, and deletes the page and the
pages under it in one commit. A page that another device changed meanwhile is kept.

### Files written by hand

Every key is optional, and a file that is missing some, or has mistakes, still lists and opens:

| The file | What the app does |
| --- | --- |
| has no `title` | shows the heading the text starts with, or else the words of the file name |
| has no `id` | works one out from the path, the same on every device, and does not write it into the file |
| has the same `id` as another | gives it to the file named after that id, or else to the first by path; the others get one from their path |
| has front matter that is not valid YAML, or repeats a key | reads none of its keys, so it is listed as if it had none, and leaves it as it is until it is fixed |
| has text between two `---` lines that is not a set of keys | treats it as part of the text |

### What saving changes

An edit changes only what was edited. In the front matter only the value that changed is replaced, so comments, quotes,
the order of the keys and keys the app does not know stay as they are. `updated` is set on each edit when the file already
has it. A page without front matter gets some only when a key such as its title is set.

## Merging and conflicts

When two devices change the same page, their edits are combined. Front matter is combined key by key, and only the lines of
a changed key are replaced. When both changed the same key, the later edit wins, except that lists keep what either added.

When both changed the same words of the text, both versions stay in the page between HTML comments, which GitHub and other
editors show as nothing:

```markdown
<!-- mokaye:conflict device="iPhone" at="2026-12-12T10:02:45+04:00" -->
Meet at one.
<!-- mokaye:conflict-other device="MacBook" at="2026-12-12T10:03:10+04:00" -->
Meet at two.
<!-- mokaye:conflict-end -->
```

If both devices then change a conflict that is not settled yet, each different version gets its own `conflict-other` part,
and a version that a device replaced is not kept.
On the page, **Choose** keeps one version or all of them, and removes only that block's markers. Editing the text by hand
works too.

Markers are never put inside markers. A YAML file never gets them: when two changes to one cannot be combined, the merge
keeps the device's own file and reports that a person has to choose.

## The journal

A day is the file `journal/<year>/<year>-<month>-<day>.md`, by the device's own calendar. It has no `id` and no title:
its date is its name.

```markdown
---
created: 2027-01-01T08:12:00+04:00
updated: 2027-01-01T08:15:30+04:00
---

Slept well.
```

The file is made by the first thing typed into the day, so a day that was only looked at has none. A day that GitHub
never had is removed again once it is blank, unless a detail was added to it by hand. A published day that is erased is
a change to send, like any other. Two devices that start the same day offline keep both bodies, in the same order on
both.

A note captured for today goes at the end of the day, under the time it was written, as `**14:05** Buy oat milk`. One of
several lines starts on the line after its time.

## The Inbox

A note captured for the Inbox is its own file, `inbox/<yyyymmdd>-<hhmmss>--<id>.md`, named by when it was written on the
device's own clock. It has no title. It is published and merged as a page is.

```markdown
---
id: p0s8w1b3zr
created: 2027-01-01T09:15:02+04:00
updated: 2027-01-01T09:15:02+04:00
---

Buy oat milk
```

A file in `inbox/` written by hand, with or without these details, is listed too. Deleting a note deletes its file, which
the next publish removes from GitHub.

## What publishing writes

**Publish** sends the files that changed, and only those, in one commit named after how many there are and the device,
such as `Update 2 pages from iPhone`. It brings in what GitHub has first, so it never overwrites a change the device has
not seen. A file is written byte for byte as the device holds it. A large publish is split into several commits.
Nothing is committed unless the owner asks for it.

## Bringing in changes

While the app is open it looks for changes published elsewhere: when it starts, when it comes back into view or back
online, and every minute. A page without unpublished edits takes GitHub's version, and one with them is merged and stays
unpublished. A page that is being typed in waits until the cursor leaves it. A file that cannot be merged without a
person, or read, is left as it is and tried again, and it is not published until then. Nothing is brought in from, or
written to, a repository of a newer format version.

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
