import { useState, useEffect, useRef } from 'react';
import type { DataNode } from 'antd/lib/tree';

import { persistentStorage } from '../../../../persistent-storage';
import { arraysEqual } from '../../../../utils/arrays-equal';
import { findPathById } from '../../../../utils/find-path-by-id';

interface TreeKeys {
  expandedKeys: string[];
  setExpandedKeys(keys: string[]): void;
  expand(key: string): void;
}

const getSavedKeys = (storageKey: string): string[] =>
  persistentStorage.get<string[] | undefined>(storageKey) ?? [];

/** Reveal a new inspection path once, then respect manual collapses along it. */
export const useTreeKeys = (
  tree: DataNode[] | undefined,
  inspectedKey?: string,
  storageKey?: string,
): TreeKeys => {
  const [expandedKeys, setExpandedKeys] = useState<string[]>(() =>
    storageKey ? getSavedKeys(storageKey) : [],
  );
  const previousPath = useRef<string[]>([]);

  useEffect(() => {
    if (!tree) {
      return;
    }

    const path =
      inspectedKey !== undefined
        ? findPathById(tree, inspectedKey, (node) => String(node.key))
        : [];
    const reveal = !arraysEqual(previousPath.current, path);
    previousPath.current = path;

    // A collapsed branch still owns the expansion state of its descendants.
    const missing = new Set(expandedKeys);
    const stack = [...tree];

    while (stack.length && missing.size) {
      const node = stack.pop()!;
      missing.delete(String(node.key));
      if (node.children) {
        stack.push(...node.children);
      }
    }

    const next = new Set(expandedKeys.filter((key) => !missing.has(key)));
    if (reveal) {
      for (const key of path.slice(0, -1)) {
        next.add(key);
      }
    }

    const nextKeys = [...next];
    if (!arraysEqual(expandedKeys, nextKeys)) {
      setExpandedKeys(nextKeys);
    }
  }, [tree, inspectedKey]);

  useEffect(() => {
    if (storageKey && !arraysEqual(getSavedKeys(storageKey), expandedKeys)) {
      persistentStorage.set(storageKey, expandedKeys);
    }
  }, [storageKey, expandedKeys]);

  const expand = (key: string): void => {
    setExpandedKeys((keys) => (keys.includes(key) ? keys : [...keys, key]));
  };

  return { expandedKeys, setExpandedKeys, expand };
};
