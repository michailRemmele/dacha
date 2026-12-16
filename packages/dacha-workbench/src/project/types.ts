/**
 * Marks data shared with a snapshot. Copy it before using it as mutable input.
 */
export type Published<T> = T extends object
  ? { readonly [K in keyof T]: Published<T[K]> }
  : T;
