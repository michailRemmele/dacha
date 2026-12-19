import { persistentStorage } from '../persistent-storage';

function getStorageKey(id: string): string {
  return `canvas.debugVisualizer.layers.${id}`;
}

export function isDebugLayerEnabled(id: string): boolean {
  return persistentStorage.get<boolean>(getStorageKey(id), false);
}

export function setDebugLayerEnabled(id: string, enabled: boolean): void {
  persistentStorage.set(getStorageKey(id), enabled);
}
