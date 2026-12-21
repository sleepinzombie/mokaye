/**
 * @file The replies GitHub gave when a write was refused because the branch is protected, recorded
 * from a scratch public repository that held no real content. There is one reply for each rule type
 * (a classic branch protection rule and a ruleset that both require a pull request) and each API
 * Mokaye writes through (the Contents API and GraphQL), because they word the refusal differently.
 */

/** A recorded REST reply. */
export type RecordedRestReply = { status: number; body: unknown };

/** The Contents API refusing a commit on a branch with a classic protection rule. */
export const CONTENTS_CLASSIC: RecordedRestReply = {
  status: 409,
  body: {
    message: "Could not create file: Changes must be made through a pull request.",
    documentation_url: "https://docs.github.com/articles/about-protected-branches",
    status: "409",
  },
};

/** The Contents API refusing a commit on a branch covered by a ruleset. */
export const CONTENTS_RULESET: RecordedRestReply = {
  status: 409,
  body: {
    message: "Repository rule violations found\n\nChanges must be made through a pull request.\n\n",
    metadata: {},
    documentation_url: "https://docs.github.com/rest/repos/contents#create-or-update-file-contents",
    status: "409",
  },
};

/** GraphQL refusing `createCommitOnBranch` on a branch with a classic protection rule. It answers 200. */
export const GRAPHQL_CLASSIC = {
  data: { createCommitOnBranch: null },
  errors: [
    {
      type: "BRANCH_PROTECTION_RULE_VIOLATION",
      path: ["createCommitOnBranch"],
      locations: [{ line: 1, column: 46 }],
      message:
        "protected branch 'main' check failed:\n  Changes must be made through a pull request.",
    },
  ],
};

/** GraphQL refusing `createCommitOnBranch` on a branch covered by a ruleset. It answers 200, with a type that also means a missing permission. */
export const GRAPHQL_RULESET = {
  data: { createCommitOnBranch: null },
  errors: [
    {
      type: "FORBIDDEN",
      path: ["createCommitOnBranch"],
      locations: [{ line: 1, column: 46 }],
      message:
        "Repository rule violations found\n\nChanges must be made through a pull request.\n\n",
    },
  ],
};
