import type { Assets, AssetDefinition } from 'dacha';

type AssetsLike = Pick<
  Assets,
  'register' | 'unregister' | 'hasKind' | 'acquire' | 'release'
>;

export class AssetsWatcher {
  private previous?: readonly AssetDefinition[];
  private synced = new Map<string, AssetDefinition>();

  constructor(private assets: AssetsLike) {}

  destroy(): void {
    this.assets.release(this);
  }

  sync(configs: readonly AssetDefinition[]): void {
    if (configs === this.previous) {
      return;
    }
    this.previous = configs;
    const next = new Map<string, AssetDefinition>();

    configs.forEach((config) => {
      if (!this.assets.hasKind(config.kind)) {
        return;
      }
      next.set(config.id, config);

      if (this.synced.get(config.id) !== config) {
        this.assets.register(config);
      }
    });

    this.synced.forEach((_config, id) => {
      if (!next.has(id)) {
        this.assets.unregister(id);
      }
    });

    this.synced = next;

    void this.assets.acquire(this, { assets: [...next.keys()] });
  }
}
