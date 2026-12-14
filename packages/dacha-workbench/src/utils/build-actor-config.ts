import { uuid } from './uuid'
import type { TemplateDefinition, TemplatedActorDefinition } from 'dacha'

export const buildActorConfig = (template: TemplateDefinition): TemplatedActorDefinition => ({
  id: uuid(),
  templateId: template.id,
  name: template.name,
  overrides: {},
})
