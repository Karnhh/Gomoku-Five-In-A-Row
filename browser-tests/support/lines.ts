// Lines of running text that start or end with the wrong mark. All of it runs inside the page (inPage.ts).
import type { Check } from './inPage.ts';

/** Reads a block letter by letter, as the browser has divided it into lines. */
class LineReader {
  readonly lines: string[] = [];
  readonly faults: string[] = [];
  private readonly range = document.createRange();
  private bottom = -Infinity;
  private middle = -Infinity;

  read(node: Node): void {
    const text = node.textContent ?? '';
    let at = 0;
    let seen = 0; // where the last letter with a place of its own ended
    for (const letter of text) {
      this.range.setStart(node, at);
      at += letter.length;
      this.range.setEnd(node, at);
      const box = this.range.getClientRects()[0] as DOMRect | undefined;
      if (!box?.width || !letter.trim()) continue;
      if (this.isBelow(box)) {
        this.lines.push('');
        // the letters of a Maya word make signs together, so a line never ends within one
        if (seen && /^[ʼａ-ｚ]+$/.test(text.slice(seen - 1, at))) {
          this.faults.push(`a line ends within "${text.slice(0, at)}"`);
        }
      }
      [this.bottom, this.middle] = [box.bottom, box.top + box.height / 2];
      seen = at;
      this.lines[this.lines.length - 1] += letter;
    }
  }

  private isBelow({ top, bottom }: DOMRect): boolean {
    return top > this.middle && bottom > this.bottom + 4;
  }
}

/** Marks that no line may start with, and brackets that none may end with. */
function faultsOfLines(lines: string[]): string[] {
  const starts = /^[、。，．」』）】！？：；・ー々,.!?:;)\]»%ๆฯ।᱾·᛫᛬،؛؟ぁぃぅぇぉっゃゅょァィゥェォッャュョ]/;
  const ends = /[「『（【([]$/;
  return lines.flatMap((line, i) => [
    ...(i > 0 && starts.test(line) ? [`a line starts with "${line.slice(0, 20)}"`] : []),
    ...(i < lines.length - 1 && ends.test(line) ? [`a line ends with "${line.slice(-20)}"`] : []),
  ]);
}

/** Every block of text on the page. */
function look(): string[] {
  const blocks = document.querySelectorAll('h1, h2, h3, p, li, td, th, summary, button, a.btn, .muted');
  const faults = [...blocks].flatMap((block) => {
    const reader = new LineReader();
    const walker = document.createTreeWalker(block, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
      if (!walker.currentNode.parentElement?.closest('svg, code')) reader.read(walker.currentNode);
    }
    return [...reader.faults, ...faultsOfLines(reader.lines)];
  });
  return [...new Set(faults)];
}

/** The check of all lines of a page. */
export const LINES: Check = { look, uses: [LineReader, faultsOfLines] };
