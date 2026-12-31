import type {
  FrameConfig,
  GroupStateConfig,
  IndividualStateConfig,
  SubstateConfig,
  TimelineConfig,
  TransitionConfig,
} from 'dacha/animation';
import type { TFunction } from 'i18next';
import type { Fields } from 'dacha-workbench';

import {
  getByPath,
  findIndexByKey,
} from '../../../../../../../utils/get-by-path';
import { getUniqueName } from '../../../../../../../utils/get-unique-name';
import { uuid } from '../../../../../../../utils/uuid';
import { PICK_MODE, STATE_TYPE } from './const';

type Entry =
  | IndividualStateConfig
  | GroupStateConfig
  | SubstateConfig
  | FrameConfig
  | TransitionConfig;

type EntryEdit =
  { kind: 'remove' } | { kind: 'move' | 'copy'; destination: string[] };

/** A later move can put an original and its copy in the same list. */
const copyEntry = (entry: Entry): Entry => {
  const copy = structuredClone(entry);
  copy.id = uuid();

  if ('transitions' in copy) {
    for (const transition of copy.transitions) {
      transition.id = uuid();
    }
  }

  if ('substates' in copy) {
    for (const substate of copy.substates) {
      substate.id = uuid();
      renewFrameIds(substate.timeline);
    }
  } else if ('timeline' in copy) {
    renewFrameIds(copy.timeline);
  }

  return copy;
};

const renewFrameIds = (timeline: TimelineConfig): void => {
  for (const frame of timeline.frames) {
    frame.id = uuid();
  }
};

export const setInitialState = (fields: Fields, path: string[]): void => {
  fields.edit((draft) => {
    const state = getByPath({ states: draft.get('states') }, path) as
      Entry | undefined;
    if (state && path.length === 2 && path[0] === 'states') {
      draft.set('initialState', state.id);
    }
  });
};

export const addEntry = (
  fields: Fields,
  path: string[],
  t: TFunction,
): void => {
  fields.edit((draft) => {
    const states = structuredClone(draft.get('states'));
    const items = getByPath({ states }, path);
    if (!Array.isArray(items)) {
      return;
    }
    const parent = getByPath({ states }, path.slice(0, -1)) as {
      id: string;
      pickMode: string;
    };
    const id = uuid();
    const timeline = { frames: [], looped: false };
    switch (path.at(-1)) {
      case 'states':
        items.push({
          id,
          name: getUniqueName(
            t('assets.animation.editor.state.new.title'),
            items,
          ),
          type: STATE_TYPE.INDIVIDUAL,
          speed: 1,
          timeline,
          transitions: [],
        });
        break;
      case 'substates':
        items.push({
          id,
          name: getUniqueName(
            t('assets.animation.editor.substate.new.title'),
            items,
          ),
          timeline,
          x: 0,
          ...(parent.pickMode === PICK_MODE.TWO_DIMENSIONAL ? { y: 0 } : {}),
        });
        break;
      case 'frames':
        items.push({ id, fields: [] });
        break;
      case 'transitions':
        items.push({ id, state: parent.id, time: 0, conditions: [] });
        break;
    }
    draft.set('states', states);
  });
};

/** Resolve every selected ID before touching the copy, then publish the whole array once. */
export const editEntries = (
  fields: Fields,
  paths: string[][],
  operation: EntryEdit,
): void => {
  fields.edit((draft) => {
    const states = structuredClone(draft.get('states'));
    const destination =
      operation.kind === 'remove' ? undefined : operation.destination;
    const target = destination && getByPath({ states }, destination);
    if (destination && !Array.isArray(target)) {
      return;
    }

    const entries = [];
    for (const path of paths) {
      if (destination && path.at(-2) !== destination.at(-1)) {
        return;
      }
      const list = getByPath({ states }, path.slice(0, -1));
      if (!Array.isArray(list)) {
        return;
      }
      const index = findIndexByKey(list, path.at(-1)!);
      if (index < 0) {
        return;
      }
      entries.push({ list, entry: list[index] as Entry });
    }

    if (operation.kind !== 'copy') {
      for (const { list, entry } of entries) {
        const index = list.indexOf(entry);
        if (index >= 0) {
          list.splice(index, 1);
        }
      }
    }

    if (operation.kind === 'remove') {
      const initial = draft.get('initialState');
      if (
        entries.some(
          ({ list, entry }) => list === states && entry.id === initial,
        )
      ) {
        draft.set('initialState', '');
      }
    } else if (Array.isArray(target)) {
      for (const source of entries) {
        const entry =
          operation.kind === 'copy' ? copyEntry(source.entry) : source.entry;

        // IDs can match across different branches of the machine.
        if (target.some((item) => item.id === entry.id)) {
          entry.id = uuid();
        }
        if ('name' in entry) {
          entry.name = getUniqueName(entry.name, target);
        }
        target.push(entry);
      }
    }

    draft.set('states', states);
  });
};
