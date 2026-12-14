import type { Point, TemplateDefinition } from 'dacha';
import { ROOT_SCOPE } from '../../../consts/scopes';
import type { CommanderStore } from '../../../store';
import { ActorEdits } from '../../../actor-config/edit-list';
import { resolveHierarchyDestination } from '../../../actor-config/hierarchy-destination';
import { buildActorConfig } from '../../../utils/build-actor-config';
import { getUniqueName } from '../../../utils/get-unique-name';

export function placeTemplate(
  store: CommanderStore,
  templateId: string,
  childrenPath: string[],
  offset: Point,
): void {
  const read = (path: string[]): unknown => store.get(path);
  const template = store.get(['templates', 'id:' + templateId]) as
    TemplateDefinition | undefined;
  const destination = resolveHierarchyDestination(read, childrenPath);
  if (!template || !destination) {
    return;
  }

  const instance = buildActorConfig(template);
  instance.name = getUniqueName(template.name, destination.visibleChildren);
  instance.overrides[''] = {
    components: { Transform: { offset: { x: offset.x, y: offset.y } } },
  };

  const edits = new ActorEdits(read);
  edits.append(destination.savedListPath, [instance]);
  store.dispatch({ scope: ROOT_SCOPE, commands: edits.commands });
}
