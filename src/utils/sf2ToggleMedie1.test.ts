/**
 * sf2 toggle medie, lotto 1: Opportune Opening, Tumble Behind (Ladro) e We Are One (Beast Lord): «il bersaglio e' Impreparato contro il Colpo»
 * (Foundry: EphemeralEffect Off-Guard sul tiro per colpire). Spunta sul tiro dell'arma, mai sempre attiva.
 */
import { describe, expect, it } from 'vitest';
import { createEmptyCharacter, type Character, type CharacterFeat } from '../types';
import { getFeats, getWeapons } from '../data/pf2e-loader';
import { getClassIdByName } from '../data/classMetadata';
import { recalculateCharacter } from './characterRecalculator';
import { getWeaponOptionalModifiers } from './weaponOptionalModifiers';
import { getFistWeapon } from './fistStrike';
import { clearArmedModifiers, getArmedForScope, setArmedModifier } from './optionalRollStore';
import { localizeSourceName } from './sourceNameLabel';

const featEntry = (name: string): CharacterFeat => {
    const f = getFeats().find(x => x.name === name);
    if (!f) throw new Error(`feat ${name} not found`);
    return { featId: f.rawId || f.id, level: Number(f.level) || 1, source: 'class', slotType: 'class' };
};
const build = (cls: string, level: number, featNames: string[]): Character =>
    recalculateCharacter({ ...createEmptyCharacter(), classId: getClassIdByName(cls)!, level, feats: featNames.map(featEntry) } as Character);
const weapon = (name: string) => getWeapons().find(w => w.name === name)!;
const ticks = (c: Character, w: ReturnType<typeof weapon>) => getWeaponOptionalModifiers(c, w, undefined, undefined, `test:${w.id}`);
const offGuard = (c: Character, w: ReturnType<typeof weapon>, id: string) => ticks(c, w).find(m => m.id.includes(id));

describe('Impreparato contro il Colpo: tick sul tiro per colpire (equivale a -2 alla CA del bersaglio)', () => {
    it('Opportune Opening (Blackjacket 10, reazione): solo Colpo in mischia', () => {
        const c = build('Fighter', 10, ['Blackjacket Dedication', 'Opportune Opening']);
        const m = offGuard(c, weapon('Shortsword'), 'opportune-opening')!;
        expect(m).toBeDefined();
        expect([m.bonus, m.bonusType, m.selectors]).toEqual([2, 'untyped', ['attack']]);
        expect(m.reminderText).toMatch(/off-guard/);
        expect(m.reminderTextIt).toMatch(/Impreparato/);
        expect(offGuard(c, weapon('Shortbow'), 'opportune-opening')).toBeUndefined();
        expect(offGuard(c, getFistWeapon(c), 'opportune-opening')).toBeDefined();
    });
    it('Tumble Behind (Ladro 1): il prossimo attacco, anche a distanza', () => {
        const c = build('Rogue', 1, ['Tumble Behind (Rogue)']);
        for (const w of [weapon('Shortsword'), weapon('Shortbow')]) {
            const m = offGuard(c, w, 'tumble-behind')!;
            expect(m).toBeDefined();
            expect([m.bonus, m.bonusType]).toEqual([2, 'untyped']);
        }
    });
    it('We Are One (Beast Lord 14): il primo Colpo del round', () => {
        const c = build('Fighter', 14, ['We Are One']);
        const m = offGuard(c, weapon('Shortsword'), 'we-are-one')!;
        expect(m).toBeDefined();
        expect([m.bonus, m.bonusType, m.selectors]).toEqual([2, 'untyped', ['attack']]);
    });
    it('sono alternative («bersaglio Impreparato» e' + "' uno solo): armarne due ne lascia una sola, totale +2", () => {
        // (Guerriero: il Ladro ha anche Surprise Attack, un'altra spunta della stessa famiglia, provata in strikeActionTicks.offGuard.test.ts)
        const c = build('Fighter', 14, ['Tumble Behind (Rogue)', 'We Are One', 'Blackjacket Dedication', 'Opportune Opening']);
        const w = weapon('Shortsword');
        const scope = `test:${w.id}`;
        const all = ticks(c, w).filter(m => m.id.includes('strike-off-guard-'));
        expect(all).toHaveLength(3);
        clearArmedModifiers();
        try {
            all.forEach(m => setArmedModifier(m, true));
            const armedNow = getArmedForScope(scope).filter(m => m.id.includes('strike-off-guard-'));
            expect(armedNow).toHaveLength(1);
            expect(armedNow.reduce((s, m) => s + m.bonus, 0)).toBe(2);
            // riarmare la prima sostituisce quella armata
            setArmedModifier(all[0], true);
            expect(getArmedForScope(scope).filter(m => m.id.includes('strike-off-guard-')).map(m => m.id)).toEqual([all[0].id]);
        } finally {
            clearArmedModifiers();
        }
    });
    it('i nomi hanno la traduzione italiana (nome del talento esatto)', () => {
        const c = build('Fighter', 14, ['Tumble Behind (Rogue)', 'We Are One', 'Blackjacket Dedication', 'Opportune Opening']);
        const names = Object.fromEntries(ticks(c, weapon('Shortsword')).filter(m => m.id.includes('strike-off-guard-')).map(m => [m.id.split('strike-off-guard-')[1], localizeSourceName(m.name, 'it')]));
        expect(names).toEqual({ 'opportune-opening': 'Apertura Opportuna', 'tumble-behind': 'Capriola alle Spalle (Canaglia)', 'we-are-one': 'Siamo Uno' });
    });
    it('senza il talento nessuna delle tre spunte', () => {
        const c = build('Fighter', 14, ['Blackjacket Dedication']);
        const ids = ticks(c, weapon('Shortsword')).map(m => m.id).join(' ');
        expect(ids).not.toMatch(/opportune-opening|tumble-behind|we-are-one/);
    });
});
