/**
 * @file Moves the block that holds the cursor up or down past its neighbour.
 */

import { TextSelection } from "@milkdown/kit/prose/state";
import type { EditorView } from "@milkdown/kit/prose/view";

/**
 * Moves the block holding the cursor past its previous or next sibling. Inside a list the unit is
 * the list item; elsewhere it is the top-level block. The cursor stays in the moved block.
 * @param view - The editor view.
 * @param direction - -1 to move up, 1 to move down.
 */
export const moveBlock = (view: EditorView, direction: -1 | 1): void => {
  const { state } = view;
  const { $from } = state.selection;
  let depth = 1;
  for (let d = $from.depth; d > 0; d--) {
    if ($from.node(d).type.name === "list_item") {
      depth = d;
      break;
    }
  }
  const parent = $from.node(depth - 1);
  const target = $from.index(depth - 1) + direction;
  if (target < 0 || target >= parent.childCount) return;

  const node = $from.node(depth);
  const sibling = parent.child(target);
  const start = $from.before(depth);
  const end = start + node.nodeSize;
  let { tr } = state;
  let position = state.selection.from;
  if (direction === -1) {
    tr = tr.delete(start, end).insert(start - sibling.nodeSize, node);
    position -= sibling.nodeSize;
  } else {
    tr = tr.insert(end + sibling.nodeSize, node).delete(start, end);
    position += sibling.nodeSize;
  }
  tr.setSelection(TextSelection.near(tr.doc.resolve(position)));
  view.dispatch(tr.scrollIntoView());
};
