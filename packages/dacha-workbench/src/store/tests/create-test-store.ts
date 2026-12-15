import type { GameDefinition } from 'dacha';
import { Editor } from '../../editor';
import { CommanderStore } from '../commander-store';

// Command and widget tests often supply only the branch under test.
export function createTestStore(data: object): CommanderStore {
  return new CommanderStore(new Editor(data as GameDefinition));
}
