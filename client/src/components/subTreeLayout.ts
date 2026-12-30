// Where the nodes of the small game tree are drawn, and which one an arrow key leads to.
import type { SubTree, TreeNode } from '@gomoku/ai/game-playing';

/** The width a leaf takes, and the heights of the three rows. */
const SLOT = 46;
const ROWS = [34, 128, 226];

/** A node of the tree and its place in the drawing. */
export interface PlacedNode {
  node: TreeNode;
  /** 0 for the root */
  depth: number;
  x: number;
  y: number;
  /** the moves from the root to here */
  path: number[];
  /** the path as a text, for keys */
  id: string;
  parent?: PlacedNode;
}

/** The whole drawing. */
export interface TreeLayout {
  width: number;
  /** the root, then its replies, then the leaves, each row from left to right */
  nodes: PlacedNode[];
}

/** The leaves stand side by side, and every other node over the middle of what is below it. */
export function layOut(tree: SubTree): TreeLayout {
  let slots = 0;
  /** The middle of the next free slot. */
  const nextSlot = () => (slots++ + 1 / 2) * SLOT;
  const place = (node: TreeNode, parent?: PlacedNode): PlacedNode => {
    const depth = parent ? parent.depth + 1 : 0;
    const path = parent ? [...parent.path, node.move] : [];
    return { node, depth, x: 0, y: ROWS[depth], path, id: path.join('-'), parent };
  };

  const root = place(tree.root);
  const leaves: PlacedNode[] = [];
  const replies = tree.root.children.map((child) => {
    const reply = place(child, root);
    const own = child.children.map((leaf) => ({ ...place(leaf, reply), x: nextSlot() }));
    leaves.push(...own);
    reply.x = own.length ? (own[0].x + own[own.length - 1].x) / 2 : nextSlot();
    return reply;
  });
  const width = Math.max(slots, 1) * SLOT;
  root.x = width / 2;
  return { width, nodes: [root, ...replies, ...leaves] };
}

/** Finds the node that a key leads to from the one with an index. */
type Step = (nodes: readonly PlacedNode[], index: number) => number;

/** The index of the next node for every key that moves the focus; -1 or beyond the end is nowhere. */
export const STEPS: Readonly<Partial<Record<string, Step>>> = {
  ArrowLeft: (_, index) => index - 1,
  ArrowRight: (_, index) => index + 1,
  ArrowUp: (nodes, index) =>
    Math.max(
      0,
      nodes.findIndex((node) => node === nodes[index].parent),
    ),
  ArrowDown: (nodes, index) => nodes.findIndex((node) => node.parent === nodes[index]),
  Home: () => 0,
  End: (nodes) => nodes.length - 1,
};
