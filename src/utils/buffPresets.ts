/**
 * Voci preimpostate di «+Bonus» (BuffBrowser). La durata e' quella dell'incantesimo (`spell`), in round (1 minuto = 10);
 * `expiry: 'daily'` = fino alle prossime preparazioni giornaliere (cade col riposo). Il test le confronta con i dati.
 * Inno di Coraggio (tiri per colpire, danni, TS contro la paura) e' un effetto della libreria («Effetti»), non una voce qui.
 */
import type { Buff } from '../types/character';

export const BUFF_PRESETS: (Omit<Buff, 'id'> & { key: string; spell: string })[] = [
    { name: 'Bless', key: 'bless', spell: 'Bless', bonus: 1, type: 'status', selector: 'attack', duration: 10 },
    { name: 'Mystic Armor', key: 'mageArmor', spell: 'Mystic Armor', bonus: 1, type: 'item', selector: 'ac', source: 'Spell', expiry: 'daily' },
    { name: 'Heroism (saves)', key: 'heroismSaves', spell: 'Heroism', bonus: 1, type: 'status', selector: 'all-saves', source: 'Spell', duration: 100 },
    { name: 'Heroism (attack)', key: 'heroismAttack', spell: 'Heroism', bonus: 1, type: 'status', selector: 'attack', source: 'Spell', duration: 100 },
];
