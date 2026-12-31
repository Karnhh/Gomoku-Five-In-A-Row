// The fonts that shown text needs, for the parts of a page that measure text.

/** The font of an element, as the canvas and `document.fonts` take it. */
export const fontOf = (style: CSSStyleDeclaration) =>
  `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;

/**
 * Calls `measure` when the fonts of these texts are there, or known not to come: until then the browser
 * shows spare fonts, which are wider or narrower. Returns a function that stops the waiting. (The event
 * "loadingdone" is no use for this: Safari 27 does not send it when the fonts come late.)
 */
export function whenFontsArrive(texts: readonly HTMLElement[], measure: () => void): () => void {
  let waiting = true;
  const fonts = texts.map((text) => document.fonts.load(fontOf(getComputedStyle(text)), text.textContent ?? ''));
  void Promise.allSettled(fonts).then(() => {
    if (waiting) measure();
  });
  return () => {
    waiting = false;
  };
}
