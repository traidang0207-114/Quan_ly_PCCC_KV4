import { PC03_TEMPLATE_DEFINITION } from './pc03';
import { ROADMAP_TEMPLATE_DEFINITIONS } from './roadmapTemplates';
import { TemplateDefinition } from './types';

export * from './types';
export * from './pc03';

export const TEMPLATE_REGISTRY: TemplateDefinition[] = [
  PC03_TEMPLATE_DEFINITION,
  ...ROADMAP_TEMPLATE_DEFINITIONS,
];

export function getActiveTemplates(): TemplateDefinition[] {
  return TEMPLATE_REGISTRY.filter((t) => t.status === 'active');
}

export function getRoadmapTemplates(): TemplateDefinition[] {
  return TEMPLATE_REGISTRY.filter((t) => t.status === 'roadmap');
}
