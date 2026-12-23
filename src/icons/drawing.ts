import type { IconDefinition } from './types';

/** Authored paths only. Coordinates use a 24-unit grid and a uniform round stroke. */
export function outline(d: string, compact?: string): IconDefinition {
  const path = (data: string) => `<path d="${data}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>`;
  return compact ? { body: path(d), compactBody: path(compact) } : { body: path(d) };
}
