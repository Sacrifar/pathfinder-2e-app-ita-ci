import { outline } from './drawing';

/**
 * Tipi di danno senza un'icona già nel set. Gli altri riusano le icone esistenti
 * (vedi DAMAGE_TYPE_ICON in damageTypes.ts).
 */
export const damageIcons = {
  'damage-untyped': outline(
    'M20 12A8 8 0 1 1 4 12 8 8 0 1 1 20 12ZM4 20 20 4M19 16 21 17M16 19 17 21',
    'M20 12A8 8 0 1 1 4 12 8 8 0 1 1 20 12ZM4 20 20 4',
  ),
  'damage-slashing': outline('M3 5Q6 12 12 21M9 3Q11 10 17 17M15 2Q17 7 21 11'),
  'damage-cold': outline(
    'M12 2V22M4 7 20 17M4 17 20 7M9 4 12 7 15 4M9 20 12 17 15 20M4 11 7.2 9V5M16.8 5V9L20 11M4 13 7.2 15V19M16.8 19V15L20 13',
    'M12 2V22M3 7 21 17M3 17 21 7',
  ),
  'damage-acid': outline(
    'M9 2C7 6 3 10 3 13A6 5 0 0 0 15 13C15 10 11 6 9 2ZM21 5A2 2 0 1 1 17 5 2 2 0 1 1 21 5ZM19 12H19.1M2 20H7L9 22 12 20H22',
    'M9 2C7 6 3 10 3 13A6 5 0 0 0 15 13C15 10 11 6 9 2ZM2 19H6L10 22 14 19H22',
  ),
  'damage-sonic': outline(
    'M3 9H7L12 5V19L7 15H3ZM16 8C18 10 18 14 16 16M19 3C23 8 23 16 19 21',
    'M3 9H7L12 5V19L7 15H3ZM19 3C23 8 23 16 19 21',
  ),
  'damage-force': outline(
    'M21 3 19 9 13 11 15 5ZM12 6 3 15M11 12 4 19M17 13 12 18',
    'M21 3 19 9 13 11 15 5ZM12 6 3 15M16 13 8 21',
  ),
  'damage-void': outline(
    'M18 8A6 6 0 1 1 6 8 6 6 0 1 1 18 8ZM12 8H12.1M8 13C8 17 6 18 7 22M12 14C12 16 13 18 12 20M16 13C16 17 18 18 17 21',
    'M18 8A6 6 0 1 1 6 8 6 6 0 1 1 18 8ZM8 13C8 15 6 16 7 18M16 13C16 16 18 17 17 19',
  ),
};
