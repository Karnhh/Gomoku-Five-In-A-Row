// Checks that run inside a page.
import type { Page } from '@playwright/test';

/** Looks for faults and says what they are. The page gets nothing but the functions named here. */
export interface Check {
  look: () => string[];
  /** The functions and classes that `look` and the others call by their names. */
  uses: readonly { readonly name: string }[];
}

/** What a check finds on the page as it is now. */
export const faultsIn = (page: Page, { look, uses }: Check): Promise<string[]> =>
  page.evaluate(`(() => {\n${uses.map(String).join('\n')}\nreturn (${look})();\n})()`);
