import type { FC } from 'react';

import { List } from './list';
import { ActionBar } from './action-bar';

export const StateList: FC<{ className?: string }> = ({ className }) => (
  <div className={className}>
    <ActionBar />
    <List />
  </div>
);
