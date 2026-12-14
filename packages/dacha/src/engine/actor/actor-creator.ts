import type { ComponentConstructor } from '../component';
import type { ResolvedActorDefinition } from '../template/resolve';
import { Transform, type TransformConfig } from '../../contrib/components/transform';
import { Actor } from './actor';

/** @internal Builds actors from effective configurations. */
export class ActorCreator {
  private components: Map<string, ComponentConstructor>;

  constructor(components: ComponentConstructor[]) {
    this.components = new Map(
      components.map((component) => [component.componentName, component]),
    );
  }

  create(config: ResolvedActorDefinition): Actor {
    const transform = config.components.find(
      (component) => component.name === Transform.componentName,
    );
    const actor = new Actor({
      id: config.id,
      name: config.name,
      templateId: config.templateId,
      transform: transform?.config as unknown as TransformConfig,
    });
    for (const child of config.children) {
      actor.appendChild(this.create(child));
    }
    for (const { name, config: fields } of config.components) {
      if (name === Transform.componentName) {
        continue;
      }
      const Component = this.components.get(name);
      if (Component) {
        actor.setComponent(new Component(structuredClone(fields)));
      } else {
        console.warn(`Component not found: ${name}`);
      }
    }
    return actor;
  }
}
