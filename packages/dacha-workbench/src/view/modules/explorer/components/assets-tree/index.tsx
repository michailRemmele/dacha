import type { FC } from 'react';
import { ActionBar } from './action-bar';
import { AssetsTree } from './tree';

export const AssetsExplorer: FC = () => (
  <>
    <ActionBar />
    <AssetsTree />
  </>
);
