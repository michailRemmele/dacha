export type Published<T> = T extends object
  ? { readonly [K in keyof T]: Published<T[K]> }
  : T;
