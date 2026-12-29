import { render } from '@testing-library/react';
import type { ReactElement } from 'react';
import type { AssetDefinition } from 'dacha';

jest.mock('../../../../../../utils/format-widget-name', () => ({
  formatWidgetName: (name: string): string => name,
}));

jest.mock('../../../../../components', () => ({
  Icon: (props: { icon: ReactElement }): ReactElement => (
    <span>{props.icon}</span>
  ),
}));

jest.mock('@gravity-ui/icons', () => ({
  FileCode: (): ReactElement => <span>file-icon</span>,
  Folder: (): ReactElement => <span>folder-icon</span>,
  FolderOpen: (): ReactElement => <span>open-folder-icon</span>,
  Star: (): ReactElement => <span>star-icon</span>,
}));

import type { ExplorerDataNode } from '../../../../../../types/tree-node';
import { parseAssets } from '../utils';

const assets: AssetDefinition[] = [
  { id: 'a1', name: 'Hero', kind: 'texture', data: {} },
  { id: 'a2', name: 'Coin', kind: 'texture', data: {} },
  { id: 'a3', name: 'Sword', kind: 'item', data: {} },
];

describe('parseAssets', () => {
  it('groups assets by kind into non-selectable folder nodes', () => {
    const nodes = parseAssets(assets, []);

    expect(nodes.map((node) => node.key)).toEqual([
      'kind:texture',
      'kind:item',
    ]);
    expect(nodes[0].title).toBe('texture');
    expect(nodes[0].selectable).toBe(false);
    expect(typeof nodes[0].icon).toBe('function');
  });

  it('creates asset leaf nodes with the correct reference', () => {
    const nodes = parseAssets(assets, []);
    const textureChildren = (nodes[0].children ?? []) as ExplorerDataNode[];

    expect(textureChildren).toHaveLength(2);
    expect(textureChildren[0].key).toBe(JSON.stringify(['asset', 'a1']));
    expect(textureChildren[0].title).toBe('Hero');
    expect(textureChildren[0].value).toEqual({ kind: 'asset', id: 'a1' });
    expect(textureChildren[0].isLeaf).toBe(true);
  });

  it('uses the icon from the asset schema and falls back for unknown kinds', () => {
    const nodes = parseAssets(assets, [
      {
        name: 'item',
        schema: { icon: 'Star' },
        namespace: 'project',
        class: class Item {},
      },
    ]);
    expect(nodes[0].assetKind).toBeUndefined();
    expect(nodes[1].assetKind).toBe('item');

    const icons = nodes.map((node) => node.children?.[0].icon as ReactElement);
    const { container } = render(
      <>
        {icons[0]}
        {icons[1]}
      </>,
    );
    expect(container.textContent).toBe('file-iconstar-icon');
  });
});
