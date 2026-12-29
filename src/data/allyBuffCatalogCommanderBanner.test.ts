/**
 * Lotto C1c, seconda parte: Stendardo del Comandante (privilegio) e Stendardo Glorioso offerti agli alleati.
 * Non esiste uno stato «piantato»: il testo del privilegio dice che lo stendardo vale in possesso o piantato («you gain the same basic benefits»);
 * piantarlo cambia solo origine e area (30 ft di emanazione -> 40 ft di esplosione). L'offerta segue la spunta `commanders-banner` («sospendi/riprendi»).
 */
import { describe, expect, it } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { ancestries, classes } from '../data';
import { getAllyBuffEntry } from './allyBuffCatalog';
import { recalculateCharacter } from '../utils/characterRecalculator';
import { setSituationToggle } from '../utils/situationalToggles';
import { listOptionalRollModifiers } from '../utils/situationalEffects';
import { acceptAllyOffer } from '../utils/allyEffects';
import { getAllyOffers } from '../utils/allyOffers';
import type { ReceivedOffer } from '../utils/allyOffers';

const commander = classes.find(c => c.name === 'Commander')!;
const fighter = classes.find(c => c.name === 'Fighter')!;
const human = ancestries.find(a => a.name === 'Human')!;
const BASE = 'aura:commander:commanders-banner';
const GLORIOUS = 'aura:commander:glorious-banner';

const giver = (level: number, extra: Partial<Character> = {}): Character =>
    recalculateCharacter({ ...createEmptyCharacter(), classId: commander.id, level, ...extra } as Character);
const withBanner = (c: Character, on: boolean) => recalculateCharacter(setSituationToggle(c, 'commanders-banner', on));
const keys = (c: Character) => getAllyOffers(c).map(o => o.key);
const ally = (): Character => recalculateCharacter({ ...createEmptyCharacter(), classId: fighter.id, level: 20, ancestryId: human.id } as Character);
const receive = (from: Character, key: string): Character =>
    recalculateCharacter(acceptAllyOffer(ally(), { ...getAllyOffers(from).find(o => o.key === key)!, fromUid: 'u-cmd', fromName: 'Cmd' } as ReceivedOffer));
// Solo i bonus di stato: l'alleato Guerriero ha di suo altri modificatori opzionali contro la paura
const optional = (c: Character, selector: string) => listOptionalRollModifiers(c).filter(m => m.bonusType === 'status' && m.selectors.includes(selector)).map(m => [m.bonus, m.bonusType]);
const glorious = [{ featId: 'glorious-banner', level: 20, source: 'class' }] as unknown as Character['feats'];

describe('stendardo del Comandante offerto agli alleati', () => {
    it('metri e nomi: nessuna distanza in piedi, nome del privilegio dai dati', () => {
        for (const key of [BASE, GLORIOUS]) {
            const e = getAllyBuffEntry(key)!;
            expect(e, key).toBeDefined();
            expect(e.rangeIt, key).not.toMatch(/\b(ft|feet|piedi)\b/i);
            expect(e.rangeIt, key).toContain('piantato');
        }
        expect(getAllyBuffEntry(BASE)!.nameIt).toBe('Stendardo del Comandante');
        expect(getAllyBuffEntry(GLORIOUS)!.nameIt).toBe('Stendardo Glorioso');
    });

    it('con la spunta spenta nessuna offerta, accesa l\'offerta c\'e\' (solo i Comandanti)', () => {
        const base = giver(5);
        // lo stendardo parte acceso (lotto 3D-fix): sospeso, l'offerta sparisce
        expect(keys(base)).toContain(BASE);
        expect(keys(withBanner(base, false))).not.toContain(BASE);
        expect(keys(withBanner(base, true))).toContain(BASE);
        expect(keys(withBanner(base, false))).not.toContain(BASE);
        const notCommander = recalculateCharacter(setSituationToggle({ ...createEmptyCharacter(), classId: fighter.id, level: 5 } as Character, 'commanders-banner', true));
        expect(keys(notCommander)).not.toContain(BASE);
    });

    it('l\'alleato riceve +1 di stato a Volonta\' solo come modificatore opzionale contro la paura', () => {
        const got = receive(withBanner(giver(5), true), BASE);
        expect(optional(got, 'will')).toEqual([[1, 'status']]);
        expect(got.buffs.some(b => b.selector === 'will')).toBe(false);
        expect(optional(got, 'ac')).toEqual(optional(ally(), 'ac')); // la CA non cambia: l'offerta base e' solo Volonta'
    });

    it('Stendardo Glorioso: dal 20 sostituisce la voce base (a 19 resta la base), +1 a CA/Tempra/Riflessi e +2 a Volonta\' contro la paura', () => {
        const at19 = withBanner(giver(19, { feats: glorious }), true);
        expect(keys(at19)).toContain(BASE);
        expect(keys(at19)).not.toContain(GLORIOUS);
        const at20 = withBanner(giver(20, { feats: glorious }), true);
        expect(keys(at20)).toContain(GLORIOUS);
        expect(keys(at20)).not.toContain(BASE);
        expect(keys(withBanner(giver(20, { feats: glorious }), false))).not.toContain(GLORIOUS);
        const got = receive(at20, GLORIOUS);
        expect(got.buffs.filter(b => ['ac', 'fortitude', 'reflex'].includes(b.selector)).map(b => [b.selector, b.bonus, b.type]).sort())
            .toEqual([['ac', 1, 'status'], ['fortitude', 1, 'status'], ['reflex', 1, 'status']]);
        expect(optional(got, 'will')).toEqual([[2, 'status']]);
    });
});
