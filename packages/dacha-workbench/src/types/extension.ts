/** @inline */
type Translations = Record<string, string | Record<string, unknown>>;

/** @inline */
export interface Extension {
  /** Event names from the game and engine. */
  events: string[];
  /** Translations keyed by language. */
  locales: Record<string, Translations>;
  /** Loaded project modules. Check their exports before using them. */
  modules: unknown[];
}
