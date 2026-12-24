/** Le voci preimpostate di «+Bonus» contro i dati degli incantesimi: durata, bonus e nome italiano. */
import { beforeAll, describe, expect, it } from 'vitest';
import { getSpells } from '../data/pf2e-loader';
import { loadContentTranslations } from '../data/i18n';
import { getContentNameIt } from '../data/translations';
import { it as itStrings } from '../i18n/it';
import { en } from '../i18n/en';
import { BUFF_PRESETS } from './buffPresets';
import { expireTemporaryBuffs } from './longRest';
import { applyCombatResetEffects, applyTurnStartEffects, tickTurnEffects } from './turnEffects';
import { createEmptyCharacter } from '../types';
import type { Buff, Character } from '../types/character';

beforeAll(async () => { await loadContentTranslations(); }, 90_000);

const spellOf = (name: string) => getSpells().find(s => s.name === name)!;
/** Durata scritta nell'incantesimo, come deve stare sulla voce */
const expected = (duration: string): { duration?: number; expiry?: string } => {
    if (duration === 'until your next daily preparations') return { expiry: 'daily' };
    const match = /^(\d+) (round|minute)s?$/.exec(duration);
    if (!match) throw new Error(`durata non gestita: ${duration}`);
    return { duration: Number(match[1]) * (match[2] === 'minute' ? 10 : 1) };
};

describe('preimpostati di «+Bonus»', () => {
    it.each(BUFF_PRESETS)('$key: la durata e\' quella dell\'incantesimo', preset => {
        const want = expected(spellOf(preset.spell).duration);
        expect({ duration: preset.duration, expiry: preset.expiry }).toEqual({ duration: want.duration, expiry: want.expiry });
    });

    it.each(BUFF_PRESETS)('$key: il bonus e il suo tipo sono quelli del testo', preset => {
        expect(spellOf(preset.spell).description).toContain(`+${preset.bonus} ${preset.type} bonus`);
    });

    it.each(BUFF_PRESETS)('$key: il nome e\' quello dell\'incantesimo, in italiano e in inglese', preset => {
        const key = `buff.preset.${preset.key}`;
        expect((en as Record<string, string>)[key].startsWith(preset.spell)).toBe(true);
        expect((itStrings as Record<string, string>)[key].startsWith(getContentNameIt('spell', preset.spell)!)).toBe(true);
    });

    it('Armatura Mistica non ha round: resta a fine turno, a inizio turno e se il GM azzera l\'iniziativa', () => {
        const { key, spell: _spell, ...armor } = BUFF_PRESETS.find(p => p.expiry === 'daily')!;
        const character = { ...createEmptyCharacter(), buffs: [{ ...armor, id: key }] } as Character;
        const after = applyCombatResetEffects(applyTurnStartEffects(tickTurnEffects(applyTurnStartEffects(tickTurnEffects(character)))));
        expect(after.buffs).toEqual(character.buffs);
    });

    it('col riposo cadono i bonus a tempo e quelli «fino alle preparazioni giornaliere»', () => {
        const buffs: Buff[] = BUFF_PRESETS.map(({ key, spell: _spell, ...rest }) => ({ ...rest, id: key }));
        const fisso: Buff = { id: 'fisso', name: 'Fisso', bonus: 1, type: 'status', selector: 'ac' };
        expect(expireTemporaryBuffs([...buffs, fisso])).toEqual([fisso]);
    });
});
