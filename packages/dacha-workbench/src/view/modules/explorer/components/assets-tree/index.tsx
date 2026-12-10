import type { FC } from 'react';
import { ExplorerSection } from '../explorer-section';
import { ActionBar } from './action-bar';
import { AssetsTree } from './tree';

export const AssetsExplorer: FC = () => (
  <ExplorerSection collection="assets">
    <ActionBar />
    <AssetsTree />
  </ExplorerSection>
);
