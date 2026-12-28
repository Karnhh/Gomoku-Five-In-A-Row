/** The last item. Array.prototype.at is missing in Safari before 15.4, and the site opens from Safari 14 on. */
export const lastOf = <Item>(items: readonly Item[]): Item | undefined => items[items.length - 1];
