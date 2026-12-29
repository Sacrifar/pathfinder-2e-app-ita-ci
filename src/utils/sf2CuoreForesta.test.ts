/**
 * sf2 cuore-foresta: Radici e Rampicanti (Animista, Forest's Heart, livello 16): «Attacks made with these unarmed attacks don't gain additional damage from
 * striking runes, but can benefit from the item bonus to attack rolls and property runes of Handwraps of Mighty Blows you wear.»
 * Foundry (src/data/module/item/weapon/document.ts, preparazione dell'arma): i dadi di striking, della runa O della progressione automatica, si
 * aggiungono SOLO se i dadi propri dell'arma sono uno (`inherentDiceNumber === 1`): le radici (4d8) non li prendono ne' dalla runa ne' dalla progressione.
 * La riga della scheda lo rispettava gia' (eccezione locale); il TIRO (calculateWeaponDamage) no: `6d8` con greater striking o con la progressione.
 * Prove sul percorso vero: persona con la posizione, Fasce investite, getEquippedStrikeItems -> getStrikeLine -> tiro con le rune risolte della riga.
 * Nota: Forest's Heart e' un talento di 16° livello; la progressione ha li' il livello a tre dadi (striking 2).
 */
import { describe, expect, it } from 'vitest';
import { createEmptyCharacter, type Character, type EquippedItem } from '../types';
import { getFeats, getWeapons } from '../data/pf2e-loader';
import { getClassIdByName } from '../data/classMetadata';
import { recalculateCharacter } from './characterRecalculator';
import { getEquippedStrikeItems, getStrikeLine } from './strikeData';
import { getStrikeTraits } from './championSanctification';
import { calculateWeaponDamage } from './pf2e-math';
import { HANDWRAPS_ID, getFistWeapon, resolveUnarmedRunes } from './fistStrike';
import { calculateDamageBreakdown, formatDamageInline } from './damageBreakdown';

const heart = getFeats().find(f => f.name === "Forest's Heart")!;
const handwraps = (runes: object): EquippedItem => ({ id: HANDWRAPS_ID, name: 'Handwraps of Mighty Blows', bulk: 0.1, invested: true, runes } as unknown as EquippedItem);
const animist = (over: Partial<Character> = {}, stance = true): Character =>
    recalculateCharacter({
        ...createEmptyCharacter(), classId: getClassIdByName('Animist')!, level: 16,
        feats: [{ featId: heart.rawId || heart.id, level: 16, source: 'class', slotType: 'class' }],
        ...(stance ? { activeToggles: ['stance:forests-heart'] } : {}),
        ...over,
    } as Character);
const abp = (c: Character): Character => ({ ...c, variantRules: { automaticBonusProgression: true } } as Character);

/** Il Colpo `id` come la scheda (riga) e come lo tira la finestra dadi, con le rune risolte della riga */
function strike(c: Character, id: string) {
    const item = getEquippedStrikeItems(c, getWeapons()).find(i => (i as { id?: string }).id === id)!;
    expect(item, `il Colpo ${id} c'e'`).toBeDefined();
    const line = getStrikeLine(c, item, { language: 'en', t: k => k });
    const weaponData = item.weaponData;
    const traits = getStrikeTraits(weaponData.traits, c, weaponData, { hands: 1 });
    const rolled = calculateWeaponDamage(c, { ...weaponData, traits }, false, { runes: line.weaponRunes as never });
    return { line, rolled, dice: /^(\d+d\d+)/.exec(rolled)![1], shownDice: /^(\d+d\d+)/.exec(line.damageText)![1] };
}
const ROOTS = 'stance-forest-roots';
const GREATER = { potencyRune: 2, strikingRune: 'greaterStriking' };

describe('Cuore della Foresta: le radici non prendono i dadi di striking, nel tiro come nella riga', () => {
    it('Fasce con greater striking: 4d8 nel tiro e nella riga (il tiro dava 6d8)', () => {
        const c = animist({ equipment: [handwraps(GREATER)] });
        const r = strike(c, ROOTS);
        expect(r.shownDice).toBe('4d8');
        expect(r.dice).toBe('4d8');
    });
    it('progressione automatica dei bonus a 16° livello (tre dadi): 4d8 nel tiro e nella riga (Foundry: i dadi propri sono piu\' di uno)', () => {
        const r = strike(abp(animist()), ROOTS);
        expect(r.shownDice).toBe('4d8');
        expect(r.dice).toBe('4d8');
    });
    it('anche con le Fasce con rune e la progressione insieme', () => {
        const r = strike(abp(animist({ equipment: [handwraps(GREATER)] })), ROOTS);
        expect([r.shownDice, r.dice]).toEqual(['4d8', '4d8']);
    });
    it('quello che il talento lascia: bonus di attacco delle Fasce e rune di proprieta\' contano ancora', () => {
        const plain = strike(animist(), ROOTS);
        // la runa di proprieta' e' una spunta della scheda (activeConditionalDamage): accesa, la riga mostra il suo danno
        const wrapped = strike(animist({ activeConditionalDamage: ['flaming'], equipment: [handwraps({ potencyRune: 2, strikingRune: 'greaterStriking', propertyRunes: ['flaming'] })] }), ROOTS);
        expect(wrapped.line.baseAttackBonus - plain.line.baseAttackBonus).toBe(2);
        expect(wrapped.line.damageText).toContain('1d6 fire');
        expect(plain.line.damageText).not.toContain('fire');
    });
    it('gli altri Colpi dello stesso personaggio prendono i dadi di striking: il Pugno (Fasce greater striking, e progressione)', () => {
        const noStance = animist({ equipment: [handwraps(GREATER)] }, false);
        const fist = strike(noStance, 'fist');
        expect([fist.shownDice, fist.dice]).toEqual(['3d4', '3d4']);
        const fistAbp = strike(abp(animist({}, false)), 'fist');
        expect([fistAbp.shownDice, fistAbp.dice]).toEqual(['3d4', '3d4']);
    });
    it('il Pugno prende i dadi di striking anche con la posizione attiva: l\'esclusione e\' delle radici, non del personaggio', () => {
        // con la posizione le radici sostituiscono i Colpi della lista: il Pugno non c'e' tra le righe, ma il suo calcolo (tiro e riepilogo) resta quello di sempre
        const withStance = (c: Character) => {
            expect(getEquippedStrikeItems(c, getWeapons()).map(i => (i as { id?: string }).id)).toEqual([ROOTS]); // la posizione e' davvero attiva
            const fist = getFistWeapon(c);
            const runes = resolveUnarmedRunes(c, fist, undefined);
            const traits = getStrikeTraits(fist.traits, c, fist, { hands: 1 });
            const rolled = calculateWeaponDamage(c, { ...fist, traits }, false, { runes: runes as never });
            const item = { id: fist.id, name: fist.name, bulk: 0, runes } as unknown as EquippedItem;
            return [/^(\d+d\d+)/.exec(rolled)![1], /^(\d+d\d+)/.exec(formatDamageInline(calculateDamageBreakdown(c, fist, false, item)))![1]];
        };
        expect(withStance(animist({ equipment: [handwraps(GREATER)] }))).toEqual(['3d4', '3d4']);
        expect(withStance(abp(animist()))).toEqual(['3d4', '3d4']);
    });
});
