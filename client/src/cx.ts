/** The class names that apply, such as cx('player', isTurn && 'active'). */
export const cx = (...names: readonly (string | false | null | undefined)[]): string => names.filter(Boolean).join(' ');
