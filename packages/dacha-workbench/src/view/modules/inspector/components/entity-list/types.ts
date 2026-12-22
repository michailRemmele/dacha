import type { ActorRef } from '../../../../../project';
import type { SchemasDataEntry } from '../../../../providers';

export interface Entity {
  id: string;
  label: string;
  data:
    | SchemasDataEntry
    | (Partial<SchemasDataEntry> & Pick<SchemasDataEntry, 'name'>);
}

export interface ComponentTarget {
  kind: 'component';
  actor: ActorRef;
}

export type EntityTarget = ComponentTarget | { kind: 'system' };
