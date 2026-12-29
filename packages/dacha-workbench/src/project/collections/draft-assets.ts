import type { AssetDefinition, Field } from 'dacha';
import { buildInitialState } from '../../schema/initial-state';
import type { Draft } from '../../store/store';
import { getUniqueName } from '../../utils/get-unique-name';
import { uuid } from '../../utils/uuid';
import type { Project } from '../project';
import { allocateCopies } from '../copy';
import { DraftEntities } from './draft-entities';

/**
 * Creates assets from schema defaults and redirects links between assets copied
 * together.
 */
export class DraftAssets extends DraftEntities<AssetDefinition> {
  constructor(
    changes: Draft,
    private readProject: () => Project,
  ) {
    super(changes, 'assets');
  }

  create(kind: string, fields: Field[]): string {
    return this.append({
      id: uuid(),
      name: getUniqueName(kind, this.all),
      kind,
      data: buildInitialState(fields),
    });
  }

  copy(ids: readonly string[]): string[] {
    return this.changes.guard(() => {
      const { copies, ids: assetIds } = allocateCopies<AssetDefinition>(
        ids.map((id) => this.get(id)),
        this.all,
      );
      const { walker } = this.readProject().schemas;
      walker.visit({ assets: copies }, ({ type, id }) =>
        type === 'asset' ? assetIds.get(id) : undefined,
      );
      return copies.map((asset) => this.append(asset));
    });
  }
}
