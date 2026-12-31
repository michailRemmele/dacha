import {
  Children,
  createContext,
  isValidElement,
  useState,
  type FC,
  type Key,
  type ReactNode,
} from 'react';

export const NewItemContext = createContext(false);

/** @inline */
export interface NewItemTrackerProps {
  /** List rows with stable React keys. Use IDs so that reordering preserves each row. */
  children: ReactNode;
  /** Change this key when switching lists to treat the current rows as existing items. */
  resetKey?: string;
}

interface SeenItems {
  resetKey?: string;
  isNew: Map<Key, boolean>;
}

const isSameMap = (a: Map<Key, boolean>, b: Map<Key, boolean>): boolean =>
  a.size === b.size &&
  Array.from(a).every(([key, value]) => b.get(key) === value);

/**
 * Open a {@link Section} automatically when a new row appears.
 * Wrap the list of keyed rows in one tracker. Rows present on the first
 * render start collapsed unless you set `defaultOpen`. {@link SortableList}
 * already tracks its rows.
 *
 * @example
 * ```tsx
 * import React from 'react';
 * import { NewItemTracker, Section } from 'dacha-workbench';
 *
 * type Page = { id: string; title: string; text: string };
 *
 * const Pages = ({ pages }: { pages: Page[] }) => (
 *   <NewItemTracker>
 *     {pages.map((page) => (
 *       <Section key={page.id} title={page.title}>
 *         <p>{page.text}</p>
 *       </Section>
 *     ))}
 *   </NewItemTracker>
 * );
 * ```
 *
 * @function
 * @category Lists & Trees
 */
export const NewItemTracker: FC<NewItemTrackerProps> = ({
  children,
  resetKey,
}) => {
  const items = Children.toArray(children);
  const keys = items.map((item) => (isValidElement(item) ? item.key : null));

  const [seen, setSeen] = useState<SeenItems>(() => ({
    resetKey,
    isNew: new Map(
      keys.filter((key) => key !== null).map((key) => [key, false]),
    ),
  }));

  const isReset = seen.resetKey !== resetKey;
  const previous = isReset ? new Map<Key, boolean>() : seen.isNew;

  const isNew = new Map<Key, boolean>();
  keys.forEach((key) => {
    if (key !== null) {
      isNew.set(key, previous.get(key) ?? !isReset);
    }
  });

  if (isReset || !isSameMap(isNew, seen.isNew)) {
    setSeen({ resetKey, isNew });
  }

  return (
    <>
      {items.map((item, index) => {
        const key = keys[index];
        return (
          <NewItemContext.Provider
            key={key ?? index}
            value={key !== null && Boolean(isNew.get(key))}
          >
            {item}
          </NewItemContext.Provider>
        );
      })}
    </>
  );
};
