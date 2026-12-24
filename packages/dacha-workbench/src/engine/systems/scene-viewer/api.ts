import type { Actor } from 'dacha';

export class SceneViewerAPI {
  constructor(readonly createTemplatePreview: (templateId: string) => Actor) {}
}
