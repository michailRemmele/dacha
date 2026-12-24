import type { FC } from 'react';
import { ActionBar } from './action-bar';
import { ScenesTree } from './tree';
import * as styles from './scene-tree.module.css';

export const ScenesExplorer: FC = () => (
  <>
    <ActionBar />
    <ScenesTree className={styles.tree} />
  </>
);
