/**
 * @file Loads the code of an open page: the title, saving and merging. The list does without it, and so does the sign-in
 * screen at the same address, so it is fetched on its own.
 */

/**
 * Loads the component. The list calls this too, so the code is there before a page is opened.
 * @returns The component.
 */
export const loadPageScreen = () =>
  import("@/features/pages/page-screen").then((module) => module.PageScreen);
