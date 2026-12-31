// The 2-ply example used in the Chapter 6 slides, searched step by step: by plain
// minimax, or with α–β pruning. The view only has to show step n.
import type { MessageKey, Values } from '../i18n/index.tsx';

/** The leaf values under the MIN nodes A, B and C. */
export const LEAVES: readonly (readonly number[])[] = [
  [3, 12, 8],
  [2, 4, 6],
  [14, 5, 2],
];
/** What the MIN nodes are called. */
export const NAMES = ['A', 'B', 'C'];

/** A MIN node: not reached, being searched, finished, or cut off by α–β. */
type NodeState = 'idle' | 'open' | 'done' | 'cut';

/** A MIN node at one step. */
interface MinNode {
  state: NodeState;
  /** the text inside: '' (not started), '≤3' (in progress) or '3' (final) */
  value: string;
  leaves: ('unseen' | 'seen' | 'pruned')[];
}

/** Everything the view shows at one step of the demo. */
export interface Step {
  nodes: readonly MinNode[];
  /** the text inside the MAX root, like that of a MIN node */
  root: string;
  /** index of the best MIN node found so far, or null */
  best: number | null;
  /** what the step is about: a MIN node or one of its leaves */
  focus: { node: number; leaf?: number } | null;
  /** leaves evaluated so far */
  seen: number;
  /** the search is over */
  isFinished: boolean;
  /** what happens at this step */
  message: { key: MessageKey; values?: Values };
}

/** Runs the search once and records every step. */
class Recorder {
  readonly steps: Step[] = [];
  private readonly prunes: boolean;
  private readonly nodes: MinNode[] = LEAVES.map((leaves) => ({
    state: 'idle',
    value: '',
    leaves: leaves.map(() => 'unseen'),
  }));
  private root = '';
  /** the best value found so far, which is also α, and the node it comes from */
  private best: { node: number; value: number } | null = null;
  private seen = 0;

  constructor(prunes: boolean) {
    this.prunes = prunes;
  }

  /** All steps from the start to the answer. */
  run(): Step[] {
    this.record(null, { key: 'learn.minimaxStart' });
    for (const node of LEAVES.keys()) this.search(node);
    if (this.best) this.conclude(this.best);
    return this.steps;
  }

  /** Adds a step that shows everything as it is now. */
  private record(focus: Step['focus'], message: Step['message'], isFinished = false): void {
    this.steps.push({
      nodes: this.nodes.map((node) => ({ ...node, leaves: [...node.leaves] })),
      root: this.root,
      best: this.best?.node ?? null,
      focus,
      seen: this.seen,
      isFinished,
      message,
    });
  }

  /** One MIN node: its leaves from left to right, until α–β can tell that the rest changes nothing. */
  private search(node: number): void {
    const state = this.nodes[node];
    state.state = 'open';
    let least = Infinity;
    for (const [leaf, value] of LEAVES[node].entries()) {
      state.leaves[leaf] = 'seen';
      this.seen++;
      least = Math.min(least, value);
      state.value = `≤${least}`;
      const look = { leaf: value, node: NAMES[node], most: least };
      // with pruning, a node that is not the first is compared with the best one after every leaf but the last
      const rival = this.prunes && leaf < LEAVES[node].length - 1 ? this.best : null;
      const cuts = rival !== null && least <= rival.value;
      this.record(
        { node, leaf },
        rival && !cuts
          ? { key: 'learn.minimaxKeepLooking', values: { ...look, best: NAMES[rival.node], value: rival.value } }
          : { key: 'learn.minimaxLeaf', values: look },
      );
      if (cuts) {
        this.cut(node, leaf + 1, least, rival);
        return;
      }
    }
    this.finish(node, least);
  }

  /** The other leaves of a node cannot change the answer any more. */
  private cut(node: number, from: number, most: number, rival: { node: number; value: number }): void {
    const state = this.nodes[node];
    state.state = 'cut';
    state.leaves.fill('pruned', from);
    const [first, second = ''] = LEAVES[node].slice(from);
    const left = LEAVES[node].length - from;
    const values = { node: NAMES[node], most, best: NAMES[rival.node], value: rival.value, left, first, second };
    this.record({ node }, { key: 'learn.minimaxPrune', values });
    this.showRoot(node, rival.value);
  }

  /** All leaves of a node have been seen. */
  private finish(node: number, most: number): void {
    const state = this.nodes[node];
    state.state = 'done';
    state.value = `${most}`;
    const previous = this.best;
    const isBetter = !previous || most > previous.value;
    const best = isBetter ? { node, value: most } : previous;
    this.best = best;
    this.showRoot(node, best.value);
    const values = { node: NAMES[node], most, value: best.value, pruning: this.prunes ? 'yes' : 'no' };
    this.record(
      { node },
      isBetter
        ? { key: 'learn.minimaxBetter', values }
        : { key: 'learn.minimaxNoBetter', values: { ...values, best: NAMES[previous.node] } },
    );
  }

  /** Until the last node is done, the root is worth at least this much. */
  private showRoot(node: number, value: number): void {
    this.root = node < LEAVES.length - 1 ? `≥${value}` : `${value}`;
  }

  /** The last step: the answer. */
  private conclude({ node, value }: { node: number; value: number }): void {
    const answer = { best: NAMES[node], value };
    this.record(
      null,
      this.prunes
        ? { key: 'learn.minimaxPrunedEnd', values: { ...answer, seen: this.seen } }
        : { key: 'learn.minimaxEnd', values: answer },
      true,
    );
  }
}

/** The steps of the demo, with α–β pruning or without. */
export const minimaxSteps = (alphaBeta: boolean): Step[] => new Recorder(alphaBeta).run();
