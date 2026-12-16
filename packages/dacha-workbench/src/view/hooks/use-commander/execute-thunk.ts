import type { ActorRef } from '../../../project';
import { applyCommand } from '../../../store/commands';
import { createActorConfigView } from '../../../actor-config';
import type { CommanderStore } from '../../../store';
import type { CommandContext, DispatchFn, ThunkFn } from '.';

export function executeThunk(
  store: CommanderStore,
  scope: string,
  action: ThunkFn,
  context: CommandContext,
  path?: string[],
  actor?: ActorRef,
): void {
  store.batch(scope, (draft) => {
    const get = (key: string[]): unknown => draft.find(key);
    const view = createActorConfigView(get, actor, path);
    const read = view?.get ?? get;
    const send: DispatchFn = (step) => {
      if (typeof step === 'function') {
        return step(send, read, context);
      }
      const commands = view?.toStoreCommands(step) ?? [step];
      for (const command of commands) {
        applyCommand(draft, command);
      }
    };
    return action(send, read, context);
  });
}
