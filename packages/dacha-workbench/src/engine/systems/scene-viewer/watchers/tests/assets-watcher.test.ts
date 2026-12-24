import type { AssetDefinition } from 'dacha';

import { AssetsWatcher } from '../assets-watcher';

const texture = (id: string, src: string): AssetDefinition => ({
  id,
  name: id,
  kind: 'texture',
  data: { src },
});

type AssetsMock = Record<
  'register' | 'unregister' | 'hasKind' | 'acquire' | 'release',
  jest.Mock
>;

const createAssets = (): AssetsMock => ({
  release: jest.fn(),
  register: jest.fn(),
  unregister: jest.fn(),
  hasKind: jest.fn((kind: string) => kind === 'texture'),
  acquire: jest.fn(() => Promise.resolve()),
});

describe('AssetsWatcher', () => {
  it('registers known kinds on creation and skips unknown ones', () => {
    const assets = createAssets();
    const tileset: AssetDefinition = {
      id: 'x',
      name: 'x',
      kind: 'tileset',
      data: {},
    };

    new AssetsWatcher(assets).sync([texture('a', 'a.png'), tileset]);

    expect(assets.register).toHaveBeenCalledTimes(1);
    expect(assets.register).toHaveBeenCalledWith(texture('a', 'a.png'));
  });

  it('ignores changes outside the assets section', () => {
    const assets = createAssets();
    const configs = [texture('a', 'a.png')];
    const watcher = new AssetsWatcher(assets);
    watcher.sync(configs);
    watcher.sync(configs);
    expect(assets.acquire).toHaveBeenCalledTimes(1);

    expect(assets.unregister).not.toHaveBeenCalled();
  });

  it('registers again only configs that changed by reference', () => {
    const assets = createAssets();
    const a = texture('a', 'a.png');
    const watcher = new AssetsWatcher(assets);
    watcher.sync([a, texture('b', 'b.png')]);
    assets.register.mockClear();

    const changed = texture('b', 'c.png');
    watcher.sync([a, changed]);

    expect(assets.register).toHaveBeenCalledTimes(1);
    expect(assets.register).toHaveBeenCalledWith(changed);
  });

  it('unregisters removed assets it registered and nothing else', () => {
    const assets = createAssets();
    const watcher = new AssetsWatcher(assets);
    watcher.sync([texture('a', 'a.png')]);

    watcher.sync([]);

    expect(assets.unregister).toHaveBeenCalledTimes(1);
    expect(assets.unregister).toHaveBeenCalledWith('a');
  });

  it('acquires the full set as one owner on every change', () => {
    const assets = createAssets();
    const watcher = new AssetsWatcher(assets);
    watcher.sync([texture('a', 'a.png'), texture('b', 'b.png')]);
    expect(assets.acquire).toHaveBeenCalledWith(watcher, {
      assets: ['a', 'b'],
    });

    watcher.sync([texture('a', 'c.png')]);

    expect(assets.acquire).toHaveBeenCalledTimes(2);
    expect(assets.acquire).toHaveBeenLastCalledWith(watcher, { assets: ['a'] });
  });
});
