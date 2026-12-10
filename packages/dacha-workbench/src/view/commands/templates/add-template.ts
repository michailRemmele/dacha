import { addActor } from '../scenes/add-actor';
import type { ThunkFn } from '../../hooks/use-commander';

export const addTemplate = (parentPath?: string[]): ThunkFn =>
  addActor(
    parentPath ? parentPath.concat('children') : ['templates'],
    'explorer.templates.actionBar.template.new.title',
  );
