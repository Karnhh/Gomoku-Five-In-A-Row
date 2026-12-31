/**
 * Squeezes a text of a drawing that is wider than its box, such as a long word for "cut". Give it as the
 * `ref` of the <text>, with the text as its `key`, so that a new text is measured again.
 */
export const fitText = (width: number) => (text: SVGTextElement | null) => {
  if (!text || text.getComputedTextLength() <= width) return;
  text.setAttribute('textLength', String(width));
  text.setAttribute('lengthAdjust', 'spacingAndGlyphs');
};
