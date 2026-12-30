type Translations = Record<string, string | Record<string, unknown>>;

/** Data that Workbench makes available to widgets after loading the project. */
export interface Extension {
  events: string[];
  locales: Record<string, Translations>;
  modules: unknown[];
}
