/**
 * @file Renders the screens for the screenshots to static HTML files, using the app's own components
 * and the made-up content in `fixtures.ts`. It runs under Vitest, which gives it the app's import
 * alias, and is started by `scripts/screenshots/run.mjs`, which needs a built app first because the
 * pages link the built stylesheet and fonts.
 *
 * The pages are written into the build's chunk folder, so the stylesheet's relative font addresses
 * resolve and the pictures use the same typeface as the app.
 */

import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

import { createElement, type ReactElement, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, it, vi } from "vitest";

// The page the render pretends to be on, read by the components that follow the address.
const where = vi.hoisted(() => ({ path: "/" }));

vi.mock("next/navigation", async (importOriginal) => ({
  ...(await importOriginal<typeof import("next/navigation")>()),
  /**
   * The address of the page being rendered.
   * @returns The path.
   */
  usePathname: () => where.path,
  /**
   * The parameters of the address being rendered.
   * @returns None.
   */
  useSearchParams: () => new URLSearchParams(),
  /**
   * The router, which nobody drives in a picture.
   * @returns An empty router.
   */
  useRouter: () => ({}),
}));

// The tree the sidebar shows, which the real hook reads from the device. Without one there is none.
const tree = vi.hoisted(() => ({ current: null as null | object }));

vi.mock("@/hooks/use-sidebar-tree", () => ({
  /**
   * Gives the tree a picture asks for.
   * @returns The pages the sidebar shows.
   */
  useSidebarTree: () => tree.current,
}));

// A still picture cannot wait for code that loads on demand, so it is given the tree itself.
vi.mock("@/components/shell/lazy-sidebar-tree", async () => ({
  LazySidebarTree: (await import("@/components/shell/sidebar-tree")).SidebarTree,
}));

// Whether the update notice shows, which the real hook decides from the service worker.
const worker = vi.hoisted(() => ({
  updateReady: false,
  /**
   * Does nothing, because nobody clicks in a picture.
   */
  applyUpdate: () => {},
}));

vi.mock("@/hooks/use-service-worker", () => ({
  /**
   * Reports whether a new version is waiting.
   * @returns The state the notice reads.
   */
  useServiceWorker: () => worker,
}));

// What the pill shows, which the real hook reads from the device. Without a state there is no pill.
const sync = vi.hoisted(() => ({ current: null as null | object }));

// What waits in the Inbox, which the real hook counts on the device.
const inbox = vi.hoisted(() => ({ count: 2 }));

vi.mock("@/hooks/use-inbox-count", () => ({
  /**
   * Gives the count the pictures show.
   * @returns How many notes wait.
   */
  useInboxCount: () => inbox.count,
}));

vi.mock("@/hooks/use-sync-status", () => ({
  /**
   * Gives the state a picture asks for.
   * @returns The state the pill reads.
   */
  useSyncStatus: () => sync.current,
}));

// A still picture cannot wait for code that loads on demand, so it is given the panel itself.
vi.mock("@/components/shell/lazy-sync", async () => ({
  LazySyncSheet: (await import("@/components/shell/sync-sheet")).SyncSheet,
}));

import OfflinePage from "@/app/offline/page";
import { AppShell } from "@/components/shell/app-shell";
import { StaleNotice } from "@/components/shell/stale-notice";
import { SignInScreen } from "@/components/shell/sign-in-screen";
import { MissingPage } from "@/features/pages/missing-page";
import { publishProblem } from "@/lib/sync/problem";
import { CaptureSheet } from "@/components/shell/capture-sheet";
import { Toast } from "@/components/ui/toast/toast";
import { Sheet } from "@/components/ui/sheet/sheet";
import { IconPicker } from "@/features/pages/icon-picker";
import { MovePicker } from "@/features/pages/move-picker";
import { PageMenu } from "@/features/pages/page-menu";
import { PageView } from "@/features/pages/page-view";
import { ParentPrompt } from "@/features/pages/parent-prompt";
import { PagesView } from "@/features/pages/pages-view";
import { InboxView } from "@/features/pages/inbox-view";
import { TrashNotice } from "@/features/pages/trash-notice";
import { DeleteConfirm } from "@/features/pages/delete-confirm";
import { TrashView } from "@/features/pages/trash-view";
import { SourceView } from "@/features/pages/source-view";
import { ChooseScreen } from "@/features/repo-setup/choose-screen";
import { ErrorScreen } from "@/features/repo-setup/error-screen";
import { InstallScreen } from "@/features/repo-setup/install-screen";
import { ProblemScreen } from "@/features/repo-setup/problem-screen";
import { PullFailedScreen } from "@/features/repo-setup/pull-failed-screen";
import { PullScreen } from "@/features/repo-setup/pull-screen";
import { SetupScreen } from "@/features/repo-setup/setup-screen";
import { SettingsView, type SettingsViewProps } from "@/features/settings/settings-view";
import { accountProps, confirmable } from "@/features/settings/settings-state";
import { AuthContext } from "@/hooks/use-auth";
import type { RepoSummary } from "@/lib/content-repo/summary";
import { DEFAULT_ACCENT, THEMES, type ThemeName, type Width } from "@/lib/theme/appearance";

import { ComponentsGallery } from "./gallery";
import { LOGIN, PULL_TARGET, REPOS } from "./fixtures";
import {
  CONFLICTED_ROWS,
  MOVE_TARGETS,
  TREE_ROWS,
  FAVOURITE_ROWS,
  PAGE_FILE,
  PAGE_ROWS,
  PAGE_TITLE,
  UNPUBLISHED_ROWS,
} from "./page-fixtures";
import { REPO_SUMMARY, UNSENT_SUMMARY } from "./settings-fixtures";
import { SYNC_STATES } from "./sync-fixtures";

/** Two pages in the Trash, one of them due to be deleted. */
const TRASH_ROWS = [
  { id: "a", title: "Bike repairs", icon: "🚲", moved: "Yesterday", subpages: 2, due: false },
  { id: "b", title: "Old packing list", icon: null, moved: "3 Nov", subpages: 0, due: true },
];

/** Two notes in the Inbox. */
const INBOX_ROWS = [
  { id: "a", path: "inbox/a.md", text: "Buy oat milk on the way home", captured: "14:05" },
  {
    id: "b",
    path: "inbox/b.md",
    text: "Ideas for the garden:\nraised bed by the wall, and herbs near the door",
    captured: "Yesterday",
  },
];

const CHUNKS = path.join(".next", "static", "chunks");

/**
 * Does nothing, for the buttons of a picture that nobody clicks.
 */
const NOOP = (): void => {};

/**
 * A page with a sheet in front of it, as its menu opens.
 * @param props - The component props.
 * @param props.title - The sheet's heading.
 * @param props.children - What the sheet holds.
 * @returns The page.
 */
const SheetPage = ({ title, children }: { title: string; children: ReactNode }) => (
  <PageView title={PAGE_TITLE} status="Saved on this device" onMenu={NOOP}>
    <SourceView text={PAGE_FILE} onChange={NOOP} />
    <Sheet title={title} onClose={NOOP}>
      {children}
    </Sheet>
  </PageView>
);

/** The custom properties the fonts are given, one class each, which the page's root element needs. */
const FONT_VARIABLES = [
  "--font-geist-sans",
  "--font-geist-serif",
  "--font-newsreader",
  "--font-geist-mono",
];

/**
 * Finds the built stylesheets and the classes that set the font variables. The build splits the styles
 * over several files, and the page needs all of them.
 * @returns The stylesheets' file names, and the class names for the fonts.
 */
const builtAssets = (): { css: string[]; fonts: string } => {
  const css = readdirSync(CHUNKS).filter((name) => name.endsWith(".css"));
  const text = css.map((name) => readFileSync(path.join(CHUNKS, name), "utf8")).join("\n");
  const classes = FONT_VARIABLES.map(
    (variable) => new RegExp(`\\.([\\w-]+)\\{${variable}:`).exec(text)?.[1],
  );
  if (css.length === 0 || classes.some((name) => !name)) {
    throw new Error("Build the app first: the stylesheets or their font classes were not found.");
  }
  return { css, fonts: classes.join(" ") };
};

/**
 * Builds a page that loads the bundle `run.mjs` makes from `editor-entry.tsx`, and its styles. Next.js's own components
 * read settings from `process.env`, which the app's build fills in and this bundle does not, so it is given an empty one.
 * @param show - What the bundle shows: the editor alone, the editor on a short page, or a page with its title.
 * @returns The HTML.
 */
const bundled = (
  show: "editor" | "menu" | "page" | "conflict" | "day" | "day-past" | "day-empty" | "note",
): string =>
  `<link rel="stylesheet" href="shot-editor.css"><div id="root" data-page="${show}"></div><script>window.process = { env: {} }</script><script src="shot-editor.js"></script>`;

/** The theme and mode a page is drawn in. */
type Variant = { theme: ThemeName; mode: "light" | "dark"; width: Width };

/**
 * Builds the state of an action that asks first, for a picture of it.
 * @param confirming - Whether it is asking.
 * @returns The state, with buttons that do nothing.
 */
const asking = (confirming: boolean) => confirmable(confirming, false, null, NOOP, NOOP, NOOP);

/**
 * Builds the Settings screen with the repository section filled in, because the real section reads
 * the local database, which the static render does not have. The appearance shows the theme and mode
 * the page is drawn in, as the real screen would.
 * @param summary - The repository to show.
 * @param confirming - Whether the second click of Disconnect is being asked for.
 * @param variant - The theme and mode the page is drawn in.
 * @param device - The device's name, when the picture is about it.
 * @returns The Settings screen.
 */
const settingsPage = (
  summary: RepoSummary,
  confirming: boolean,
  variant: Variant,
  device?: SettingsViewProps["device"],
): ReactElement =>
  createElement(SettingsView, {
    device,
    appearance: {
      mode: variant.mode,
      theme: variant.theme,
      accent: DEFAULT_ACCENT[variant.theme],
      dark: variant.mode === "dark",
      width: variant.width,
      setMode: NOOP,
      setTheme: NOOP,
      setAccent: NOOP,
      setWidth: NOOP,
    },
    loaded: true,
    summary,
    account: accountProps(LOGIN, false, null, NOOP),
    disconnect: asking(confirming),
    wipe: asking(false),
  });

/**
 * Renders a screen with the update notice showing.
 * @param render - Renders the screen.
 * @returns The HTML.
 */
const withUpdateNotice = (render: () => string): string => {
  worker.updateReady = true;
  try {
    return render();
  } finally {
    worker.updateReady = false;
  }
};

/**
 * Renders a screen inside the app's shell, as it is when someone is signed in.
 * @param screen - The screen's content.
 * @param pathname - The address the screen is shown at.
 * @returns The HTML of the shell and the screen.
 */
const inShell = (screen: ReactElement, pathname: string): string => {
  where.path = pathname;
  return renderToStaticMarkup(
    createElement(
      AuthContext.Provider,
      { value: { status: "signed-in", login: LOGIN } },
      createElement(AppShell, null, screen),
    ),
  );
};

/**
 * Renders the screen a stranger sees, which fills the window and has no shell around it.
 * @returns The HTML of the screen.
 */
const signedOut = (): string => {
  where.path = "/";
  return renderToStaticMarkup(createElement(SignInScreen));
};

/**
 * Wraps a screen in a complete document, in one theme and colour mode, with the attributes the app's
 * own script sets before the first paint.
 * @param body - The HTML of the screen.
 * @param variant - The theme and the colour mode.
 * @param variant.theme - `paper` or `studio`.
 * @param variant.mode - `light` or `dark`.
 * @param width - The content width the page is drawn at.
 * @param assets - The built stylesheets and font classes.
 * @param assets.css - The stylesheets' file names.
 * @param assets.fonts - The classes that set the font variables.
 * @returns The document.
 */
const pageDocument = (
  body: string,
  { theme, mode }: { theme: ThemeName; mode: "light" | "dark" },
  width: Width,
  assets: { css: string[]; fonts: string },
): string =>
  `<!doctype html><html lang="en" data-theme="${theme}" data-accent="${DEFAULT_ACCENT[theme]}" data-width="${width}" class="${assets.fonts}${mode === "dark" ? " dark" : ""}"><head><meta charset="utf-8"><title>Mokaye</title><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">${assets.css.map((name) => `<link rel="stylesheet" href="${name}">`).join("")}</head><body>${body}</body></html>`;

/**
 * Says which content width a view is drawn at: the views named for one, or comfortable.
 * @param name - The view's name.
 * @returns The width.
 */
const widthOf = (name: string): Width =>
  name.endsWith("-wide") ? "wide" : name.endsWith("-full") ? "full" : "comfortable";

/**
 * Renders every screen as HTML, as it looks in one theme and mode.
 * @param variant - The theme and mode the screens are drawn in.
 * @returns The HTML of each screen, by its name.
 */
const pagesFor = (variant: Variant): Record<string, string> => ({
  choose: inShell(createElement(ChooseScreen, { repos: [...REPOS], onPick: NOOP }), "/"),
  install: inShell(createElement(InstallScreen, { appSlug: "mokaye", onRetry: NOOP }), "/"),
  setup: inShell(
    createElement(SetupScreen, {
      repo: REPOS[0]!,
      state: "starter",
      failure: null,
      canChoose: true,
      onSetUp: NOOP,
      onRetry: NOOP,
      onBack: NOOP,
    }),
    "/",
  ),
  "setup-readonly": inShell(
    createElement(SetupScreen, {
      repo: { ...REPOS[0]!, canWrite: false },
      state: "empty",
      failure: null,
      canChoose: true,
      onSetUp: NOOP,
      onRetry: NOOP,
      onBack: NOOP,
    }),
    "/",
  ),
  "setup-protected": inShell(
    createElement(SetupScreen, {
      repo: REPOS[0]!,
      state: "starter",
      failure: "protected",
      canChoose: true,
      onSetUp: NOOP,
      onRetry: NOOP,
      onBack: NOOP,
    }),
    "/",
  ),
  "setup-failed": inShell(
    createElement(SetupScreen, {
      repo: REPOS[0]!,
      state: "empty",
      failure: "forbidden",
      canChoose: false,
      onSetUp: NOOP,
      onRetry: NOOP,
      onBack: NOOP,
    }),
    "/",
  ),
  pull: inShell(
    createElement(PullScreen, { target: PULL_TARGET, progress: { done: 142, total: 214 } }),
    "/",
  ),
  "pull-failed": inShell(
    createElement(PullFailedScreen, { target: PULL_TARGET, signedOut: false, onRetry: NOOP }),
    "/",
  ),
  problem: inShell(
    createElement(ProblemScreen, {
      repo: REPOS[0]!,
      state: "foreign",
      canChoose: true,
      onBack: NOOP,
      onRetry: NOOP,
    }),
    "/",
  ),
  error: inShell(createElement(ErrorScreen, { signedOut: false, onRetry: NOOP }), "/"),
  settings: inShell(settingsPage(REPO_SUMMARY, false, variant), "/settings"),
  "update-notice": withUpdateNotice(() =>
    inShell(settingsPage(REPO_SUMMARY, false, variant), "/settings"),
  ),
  offline: inShell(createElement(OfflinePage), "/offline"),
  "settings-confirm": inShell(settingsPage(REPO_SUMMARY, true, variant), "/settings"),
  "settings-unsent": inShell(settingsPage(UNSENT_SUMMARY, false, variant), "/settings"),
  "sign-in": signedOut(),
  components: renderToStaticMarkup(createElement(ComponentsGallery)),
  pages: inShell(createElement(PagesView, { pages: PAGE_ROWS, onNew: NOOP, onOpen: NOOP }), "/"),
  "pages-empty": inShell(createElement(PagesView, { pages: [], onNew: NOOP, onOpen: NOOP }), "/"),
  page: bundled("page"),
  note: bundled("note"),
  today: bundled("day"),
  "today-past": bundled("day-past"),
  "today-empty": bundled("day-empty"),
  "page-conflict": bundled("conflict"),
  "pages-unpublished": inShell(
    <PagesView
      pages={UNPUBLISHED_ROWS}
      onNew={NOOP}
      onOpen={NOOP}
      publish={{ count: 2, busy: false, onPublishAll: NOOP }}
    />,
    "/library",
  ),
  "pages-tree": withTree(() =>
    inShell(<PagesView pages={TREE_ROWS} onNew={NOOP} onOpen={NOOP} />, "/library"),
  ),
  "pages-favourites": withTree(() =>
    inShell(
      <PagesView pages={TREE_ROWS} favourites={FAVOURITE_ROWS} onNew={NOOP} onOpen={NOOP} />,
      "/library",
    ),
  ),
  "pages-trashed": withTree(
    () =>
      inShell(
        <PagesView
          pages={TREE_ROWS}
          trashed={2}
          toast={
            <Toast
              message="Moved “Bike repairs” to Trash"
              action="Undo"
              onAction={NOOP}
              onClose={NOOP}
            />
          }
          onNew={NOOP}
          onOpen={NOOP}
        />,
        "/library",
      ),
    2,
  ),
  trash: inShell(<TrashView pages={TRASH_ROWS} onRestore={NOOP} onDelete={NOOP} />, "/trash"),
  "trash-delete": inShell(
    <>
      <TrashView pages={TRASH_ROWS} onRestore={NOOP} onDelete={NOOP} />
      <DeleteConfirm
        title="Bike repairs"
        subpages={2}
        unsent="none"
        onDelete={NOOP}
        onClose={NOOP}
      />
    </>,
    "/trash",
  ),
  "page-trashed": inShell(
    <PageView title={PAGE_TITLE} status="Not published" onMenu={NOOP}>
      <div className="px-4 py-3">
        <TrashNotice under={false} onRestore={NOOP} />
      </div>
      <SourceView text={PAGE_FILE} onChange={NOOP} />
    </PageView>,
    "/page",
  ),
  capture: inShell(
    <>
      <PagesView pages={TREE_ROWS} onNew={NOOP} onOpen={NOOP} />
      <CaptureSheet
        text="Buy oat milk on the way home"
        to="inbox"
        onChange={NOOP}
        onChoose={NOOP}
        onSave={NOOP}
        onClose={NOOP}
      />
    </>,
    "/library",
  ),
  captured: inShell(
    <PagesView
      pages={TREE_ROWS}
      toast={<Toast message="Saved to Inbox" action="Undo" onAction={NOOP} onClose={NOOP} />}
      onNew={NOOP}
      onOpen={NOOP}
    />,
    "/library",
  ),
  inbox: inShell(<InboxView notes={INBOX_ROWS} onDelete={NOOP} />, "/inbox"),
  "inbox-empty": inShell(<InboxView notes={[]} onDelete={NOOP} />, "/inbox"),
  "pages-conflict": inShell(
    <PagesView pages={CONFLICTED_ROWS} onNew={NOOP} onOpen={NOOP} />,
    "/library",
  ),
  "pages-unmerged": inShell(
    <PagesView
      pages={UNPUBLISHED_ROWS}
      onNew={NOOP}
      onOpen={NOOP}
      publish={{ count: 2, busy: false, onPublishAll: NOOP }}
      problem={publishProblem("unmerged")}
    />,
    "/library",
  ),
  "page-unpublished": inShell(
    <PageView
      title={PAGE_TITLE}
      status="Not published"
      onMenu={NOOP}
      publish={{ busy: false, onPublish: NOOP }}
    >
      <SourceView text={PAGE_FILE} onChange={NOOP} />
    </PageView>,
    "/page",
  ),
  "page-menu": inShell(
    <SheetPage title="Page actions">
      <PageMenu
        onTrash={NOOP}
        favourite={false}
        onFavourite={NOOP}
        readable
        hasIcon
        onIcon={NOOP}
        canAdd
        canUp
        canDown={false}
        source={false}
        onAddSubpage={NOOP}
        onMove={NOOP}
        onUp={NOOP}
        onDown={NOOP}
        onToggleSource={NOOP}
      />
    </SheetPage>,
    "/page",
  ),
  "page-move": inShell(
    <SheetPage title="Move to">
      <MovePicker targets={MOVE_TARGETS} atTop={false} onPick={NOOP} />
    </SheetPage>,
    "/page",
  ),
  "page-parent": inShell(
    <PageView title={PAGE_TITLE} status="Saved on this device" onMenu={NOOP}>
      <SourceView text={PAGE_FILE} onChange={NOOP} />
      <ParentPrompt parents={["pages/parent.md"]} onSend={NOOP} onClose={NOOP} />
    </PageView>,
    "/page",
  ),
  "page-icon": inShell(
    <SheetPage title="Page icon">
      <IconPicker icon="✈️" onPick={NOOP} />
    </SheetPage>,
    "/page",
  ),
  "page-missing": inShell(createElement(MissingPage), "/page"),
  "page-source": inShell(
    <PageView title={PAGE_TITLE} status="Saved on this device" onMenu={NOOP}>
      <SourceView text={PAGE_FILE} onChange={NOOP} />
    </PageView>,
    "/page",
  ),
  editor: bundled("editor"),
  "editor-menu": bundled("menu"),
  "editor-wide": bundled("editor"),
  "editor-full": bundled("editor"),
  "settings-wide": inShell(
    settingsPage(REPO_SUMMARY, false, { ...variant, width: "wide" }),
    "/settings",
  ),
  "settings-full": inShell(
    settingsPage(REPO_SUMMARY, false, { ...variant, width: "full" }),
    "/settings",
  ),
});

/**
 * Draws something with the tree in the sidebar.
 * @param draw - Draws the page.
 * @param trashed - How many pages are in the Trash; the favourites are left out then.
 * @returns The HTML.
 */
const withTree = (draw: () => string, trashed = 0): string => {
  tree.current = {
    items: [...TREE_ROWS],
    favourites: trashed ? [] : [...FAVOURITE_ROWS],
    trashed,
    waiting: 0,
  };
  try {
    return draw();
  } finally {
    tree.current = null;
  }
};

/**
 * Draws something with the pill in a given state.
 * @param status - The state.
 * @param open - Whether the panel is in the page too.
 * @param draw - Draws the page.
 * @returns The HTML.
 */
const withSync = (status: object, open: boolean, draw: () => string): string => {
  sync.current = { status, open, setOpen: NOOP, publishAll: NOOP, check: NOOP };
  try {
    return draw();
  } finally {
    sync.current = null;
  }
};

/**
 * Builds the pictures of the pill, its panel, the reminder and the device's name.
 * @param variant - The theme and mode.
 * @returns Each view's HTML.
 */
const syncPages = (variant: Variant): Record<string, string> => {
  const list = createElement(PagesView, {
    pages: UNPUBLISHED_ROWS,
    onNew: NOOP,
    onOpen: NOOP,
    publish: { count: 2, busy: false, onPublishAll: NOOP },
  });
  return {
    ...Object.fromEntries(
      Object.entries(SYNC_STATES).map(([name, status]) => [
        name,
        withSync(status, true, () => inShell(list, "/library")),
      ]),
    ),
    "sync-list": withSync(SYNC_STATES["sync-waiting"]!, false, () => inShell(list, "/library")),
    "sync-page": withSync(SYNC_STATES["sync-waiting"]!, false, () =>
      inShell(
        <PageView
          title={PAGE_TITLE}
          status="Not published"
          onMenu={NOOP}
          publish={{ busy: false, onPublish: NOOP }}
        >
          <SourceView text={PAGE_FILE} onChange={NOOP} />
        </PageView>,
        "/page",
      ),
    ),
    "sync-stale": withSync(SYNC_STATES["sync-waiting"]!, false, () =>
      inShell(
        <div className="flex min-h-0 flex-1 flex-col">
          {list}
          <StaleNotice count={2} onShow={NOOP} onClose={NOOP} />
        </div>,
        "/library",
      ),
    ),
    "sync-device": inShell(
      settingsPage(REPO_SUMMARY, false, variant, {
        name: "iPhone",
        onChange: NOOP,
        onDone: NOOP,
      }),
      "/settings",
    ),
  };
};

describe("screenshot pages", () => {
  it("renders every screen, in light and dark", () => {
    const assets = builtAssets();
    for (const theme of THEMES) {
      for (const mode of ["light", "dark"] as const) {
        const variant: Variant = { theme, mode, width: "comfortable" };
        for (const [name, body] of Object.entries({
          ...pagesFor(variant),
          ...syncPages(variant),
        })) {
          writeFileSync(
            path.join(CHUNKS, `shot-${name}-${theme}-${mode}.html`),
            pageDocument(body, { theme, mode }, widthOf(name), assets),
          );
        }
      }
    }
  });
});
