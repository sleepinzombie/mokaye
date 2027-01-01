/**
 * @file The buttons of the page list's top bar: publishing everything that waits, and starting a page.
 */

import { CloudUpload, Plus } from "lucide-react";

import { Button } from "@/components/ui/button/button";

/** The changes that wait to be published. */
export type PublishAll = { count: number; busy: boolean; onPublishAll: () => void };

/**
 * Renders the buttons.
 * @param props - The component props.
 * @param props.onNew - Called to start a new page.
 * @param props.publish - The changes that wait.
 * @returns The buttons.
 */
export const PagesActions = ({ onNew, publish }: { onNew: () => void; publish?: PublishAll }) => (
  <>
    {publish && publish.count > 0 && (
      <Button
        size="sm"
        icon={CloudUpload}
        busy={publish.busy}
        // A phone's top bar has no room for it, and the sync panel has the same button.
        className="max-lg:hidden"
        onClick={publish.onPublishAll}
      >
        Publish all ({publish.count})
      </Button>
    )}
    <Button variant="primary" size="sm" icon={Plus} onClick={onNew}>
      New page
    </Button>
  </>
);
