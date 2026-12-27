/**
 * @file The shapes of GitHub's replies. The messages of a refused commit are the ones GitHub gave when
 * checked against a real repository, recorded on issue 125 of this project. Change them here when a new
 * check shows something else.
 */

/**
 * Builds a JSON reply.
 * @param body - The body.
 * @param status - The HTTP status.
 * @returns The response.
 */
export const json = (body: unknown, status = 200): Response =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });

/**
 * Builds a failed REST reply.
 * @param status - The HTTP status.
 * @param message - GitHub's message.
 * @returns The response.
 */
export const restError = (status: number, message: string): Response =>
  json({ message, status: String(status) }, status);

/**
 * Builds the reply GitHub gives when it gives up on a slow request.
 * @returns A 504 with no body.
 */
export const timedOut = (): Response => new Response("", { status: 504 });

/**
 * Builds a refused `createCommitOnBranch`, which GitHub sends with a 200.
 * @param type - The error type.
 * @param message - GitHub's message.
 * @returns The response.
 */
export const refused = (type: string, message: string): Response =>
  json({
    data: { createCommitOnBranch: null },
    errors: [{ type, path: ["createCommitOnBranch"], message }],
  });

/**
 * Builds the reply to input GitHub does not accept, which has no error type and no data.
 * @returns The response for a path that appears twice in one commit.
 */
export const repeatedPath = (): Response =>
  json({
    errors: [
      {
        message:
          "Variable $input of type CreateCommitOnBranchInput! was provided invalid value for fileChanges (Paths must be unique across additions and deletions. At least one path was included more than once.)",
      },
    ],
  });
