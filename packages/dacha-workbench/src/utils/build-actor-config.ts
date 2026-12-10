import { uuid } from './uuid'
import type { TemplateConfig, TemplatedActorConfig } from 'dacha'

export const buildActorConfig = (template: TemplateConfig): TemplatedActorConfig => ({
  id: uuid(),
  templateId: template.id,
  name: template.name,
  overrides: {},
})
