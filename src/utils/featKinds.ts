/**
 * Tab of a class / archetype / skill feat picker: the slot's own feats ('base'), Dedications, the other feats of an
 * archetype and everything that belongs to a class archetype (its Dedication and the feats of that archetype).
 */
export type FeatKind = 'base' | 'dedication' | 'archetype' | 'classArchetype';
export const FEAT_KINDS: readonly FeatKind[] = ['base', 'dedication', 'archetype', 'classArchetype'];
