/**
 * @file The three steps of setting up a repository, shown at the top of each setup screen so the owner
 * can see where they are.
 */

import { Steps } from "@/components/ui/steps/steps";

/** The steps, in order. */
const SETUP_STEPS = ["Choose", "Set up", "Download"] as const;

/** Which of the steps a screen belongs to. */
export type SetupStep = "choose" | "set-up" | "download";

const INDEX: Record<SetupStep, number> = { choose: 0, "set-up": 1, download: 2 };

/**
 * Renders the steps with one of them under way.
 * @param props - The component props.
 * @param props.step - The step the screen belongs to.
 * @returns The steps.
 */
export const SetupSteps = ({ step }: { step: SetupStep }) => (
  <Steps label="Setting up your notes" steps={SETUP_STEPS} current={INDEX[step]} />
);
