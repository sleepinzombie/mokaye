/**
 * @file The shapes the merge passes around: the two sides' metadata, a file split into its parts,
 * and the results of merging a body and a whole path.
 */

/** Who wrote one side of a merge, shown in the conflict markers. */
export type Meta = {
  /** Name of the device, such as `iPhone`. */
  device: string;
  /** When that version was written, as an ISO timestamp. */
  at: string;
};

/** A file split into its front matter and body. */
export type Doc = {
  front: Record<string, unknown>;
  body: string;
};

/** The outcome of merging the bodies of a file. */
export type BodyResult = {
  /** The merged body. */
  text: string;
  /** How many regions still need a person to choose. */
  conflicts: number;
};

/** The outcome of merging one path. */
export type MergeResult = {
  /** Whether the path ends up written or deleted, or cannot be merged without a person. */
  action: "write" | "delete" | "clash";
  /** The merged file, empty for a delete, and this device's own for a clash. */
  text: string;
  /** How many conflict regions the merged file contains. */
  conflicts: number;
};

/** Which side of a conflict to keep. */
export type Choice = "first" | "second" | "both";
