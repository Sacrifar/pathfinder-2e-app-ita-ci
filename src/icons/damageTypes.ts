import type { IconName } from './names';

/** Tipo di danno PF2e (slug inglese di Foundry) → icona. Per uso futuro nelle formule. */
export const DAMAGE_TYPE_ICON: Record<string, IconName> = {
  bludgeoning: 'hammer',
  piercing: 'spear',
  slashing: 'damage-slashing',
  fire: 'fire',
  cold: 'damage-cold',
  electricity: 'lightning',
  acid: 'damage-acid',
  sonic: 'damage-sonic',
  force: 'damage-force',
  vitality: 'sun',
  void: 'damage-void',
  spirit: 'ghost',
  mental: 'brain',
  poison: 'poison',
  bleed: 'blood',
  untyped: 'damage-untyped',
  precision: 'target',
};
