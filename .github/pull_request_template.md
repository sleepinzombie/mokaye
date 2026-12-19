## Summary

<!-- What this pull request changes and why, in a sentence or two. -->

## Changes

<!-- The main changes, one per line. -->

-

## How to test

<!-- Steps a reviewer can follow, with the commands or URLs to use. -->

1.

## Linked issues

<!-- The issue this pull request finishes, as "Closes #<number>". CI fails without one. Mention any other related issue with "Relates to #<number>". -->

Closes #

## Checklist

- [ ] The branch is named `<type>/<slug>` and every commit subject is `<type>: <summary>` (Conventional Commits).
- [ ] The pull request has the same milestone as the issue it closes.
- [ ] This title and description still match the branch's commits.
- [ ] The branch is split into focused commits that each pass the five checks, or this description says why it is one.
- [ ] `bun run format:check`, `bun run lint`, `bun run typecheck`, `bun run test` and `bun run build` pass locally.
- [ ] Every new or changed file opens with a `@file` block, and every function has a JSDoc block, with an `@example` where usage is not obvious.
- [ ] Functions are arrow functions bound with `const`.
- [ ] Nothing here (code, tests, fixtures, commit messages or this description) names or links a private repository, or includes content from one.
- [ ] No secrets, tokens or `.env` values are committed.
- [ ] Documentation is updated where behaviour changed.
