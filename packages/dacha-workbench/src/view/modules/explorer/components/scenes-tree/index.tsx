import type { FC } from 'react';
import { ExplorerSection } from '../explorer-section';
import { ActionBar } from './action-bar';
import { ScenesTree } from './tree';
import * as styles from './scene-tree.module.css';

export const ScenesExplorer: FC = () => (
  <ExplorerSection collection="scenes">
    <ActionBar />
    <ScenesTree className={styles.tree} />
  </ExplorerSection>
);
