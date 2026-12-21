/**
 * @file A line that sends the owner to GitHub to create the repository that will hold the notes, for
 * a first run where none exists yet. Mokaye does not create it itself, because that would need a much
 * wider permission than the app has.
 */

import { NEW_REPO_URL } from "@/lib/content-repo/install-url";

/**
 * Renders the invitation to create a repository, followed by what to do next.
 * @param props - The component props.
 * @param props.next - What to do once the repository exists, completing the sentence "then ...".
 * @returns The line.
 */
export const CreateRepoLink = ({ next }: { next: string }) => (
  <p className="text-[14px]">
    No repository for your notes yet?{" "}
    <a
      href={NEW_REPO_URL}
      target="_blank"
      rel="noopener noreferrer"
      className="text-primary underline-offset-2 hover:underline"
    >
      Create a private one on GitHub
    </a>
    , then {next}.
  </p>
);
