import type { FC } from 'react';
import { ExplorerSection } from '../explorer-section';
import { ActionBar } from './action-bar';
import { TemplatesTree } from './tree';

export const TemplatesExplorer: FC = () => (
  <ExplorerSection collection="templates">
    <ActionBar />
    <TemplatesTree />
  </ExplorerSection>
);
