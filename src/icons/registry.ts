import { iconGeometry } from './geometry';
import { iconAliases } from './aliases';
import type { IconName } from './names';
import type { IconRegistry } from './types';

const aliasDefinitions = Object.fromEntries(
  Object.entries(iconAliases).map(([name, target]) => [name, iconGeometry[target]]),
) as Pick<IconRegistry, keyof typeof iconAliases>;

export const iconRegistry: IconRegistry = { ...iconGeometry, ...aliasDefinitions };

export function getIconMarkup(name: IconName, compact = false): string {
  const definition = iconRegistry[name];
  return compact ? definition.compactBody ?? definition.body : definition.body;
}

/** Relative sizes use the conventional 16px em. Other CSS units retain full detail. */
export function isCompactIconSize(size: string | number): boolean {
  if (typeof size === 'number') return size > 0 && size <= 16;
  const match = /^(\d*\.?\d+)(px|em|rem)$/.exec(size.trim());
  if (!match) return false;
  const value = Number(match[1]);
  return value > 0 && value <= (match[2] === 'px' ? 16 : 1);
}
