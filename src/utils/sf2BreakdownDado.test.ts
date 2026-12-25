/**
 * sf2 breakdown-dado: il riepilogo del danno sulla scheda (calculateDamageBreakdown + formatDamageInline: la riga del Colpo, la stampa, l'anteprima delle
 * opzioni) deve dare lo stesso dado e lo stesso bonus fisso del tiro (calculateWeaponDamage, quello che la finestra dadi usa).
 *
 * Differenze trovate (prima della correzione):
 *  - dado: il riepilogo non applicava Shield Warfare ed Everstand Stance (Boss/Punte/Bash dello scudo) che il tiro applica;
 *  - dadi con la progressione automatica dei bonus: il riepilogo usava floor(livello / 6), il tiro la tabella di GM Core (Devastating Attacks: due dadi
 *    dal 4°, tre dal 12°, quattro dal 19°): livelli 4, 5 e 18 diversi;
 *  - bonus fisso: i bonus piatti delle capacita' di classe (Arcane Cascade...) non entravano in `total` (ma stavano nella riga). `total` somma ANCHE
 *    il danno extra personalizzato piatto, come prima: la finestra dadi lo aggiunge al tiro, quindi e' il piatto che si tira davvero.
 * «Bonus fisso» = il piatto del danno del Colpo che si tira: il modificatore dello stesso tipo e la precisione (categoria del danno del Colpo). Dal lotto H1 il
 * piatto di un ALTRO tipo (la forza dell'Arcane Cascade, il Furore di un istinto spirituale) non e' piu' nel bonus fisso: la riga lo elenca per tipo, il tiro lo riporta
 * a parte (`typedExtras`); il danno extra personalizzato e i dadi extra delle rune non ne fanno parte.
 */
import { describe, expect, it } from 'vitest';
import { createEmptyCharacter, type Character, type CharacterFeat, type EquippedItem, type WeaponCustomization } from '../types';
import { getFeats, getShields, getWeapons, type LoadedWeapon } from '../data/pf2e-loader';
import { classes } from '../data';
import { getClassIdByName } from '../data/classMetadata';
import { getClassIdByName as getSpecClassId } from '../data/classSpecializations';
import { recalculateCharacter } from './characterRecalculator';
import { getEquippedStrikeItems, getStrikeLine } from './strikeData';
import { getStrikeTraits } from './championSanctification';
import { calculateWeaponDamage } from './pf2e-math';
import { startRaging } from './barbarianRage';

const weapon = (name: string): LoadedWeapon => {
    const w = getWeapons().find(x => x.name === name);
    if (!w) throw new Error(`weapon ${name} not found`);
    return w;
};
const featEntry = (name: string): CharacterFeat => {
    const f = getFeats().find(x => x.name === name);
    if (!f) throw new Error(`feat ${name} not found`);
    return { featId: f.rawId || f.id, level: Number(f.level) || 1, source: 'class', slotType: 'class' };
};
const build = (cls: string, level: number, featNames: string[] = [], over: Partial<Character> = {}): Character =>
    recalculateCharacter({ ...createEmptyCharacter(), classId: getClassIdByName(cls)!, level, feats: featNames.map(featEntry), ...over } as Character);
const abp = (c: Character): Character => ({ ...c, variantRules: { automaticBonusProgression: true } } as Character);
const shieldId = getShields()[0].id;
const scores = (over: Partial<Character['abilityScores']>) => ({ ...createEmptyCharacter().abilityScores, ...over });

/** Il Colpo come lo vede la scheda (riga + scomposizione) e come lo tira la finestra dadi, con la stessa arma impugnata, le stesse rune e opzioni. */
function strike(c: Character, w: LoadedWeapon, hands: 1 | 2, runes?: EquippedItem['runes'], customization?: WeaponCustomization) {
    const entry: EquippedItem = { id: w.id, name: w.name, bulk: 0, wielded: { hands }, ...(runes ? { runes } : {}), ...(customization ? { customization } : {}) };
    const withItem = { ...c, equipment: [...c.equipment, entry] };
    const item = getEquippedStrikeItems(withItem, getWeapons()).find(i => (i as { id?: string }).id === w.id)!;
    const line = getStrikeLine(withItem, item, { language: 'en', t: k => k });
    // la finestra dadi (WeaponsPanel.handleOpenWeaponDiceBox): i tratti del Colpo con la presa e le rune risolte della riga
    const weaponData = item.weaponData;
    const traits = getStrikeTraits(weaponData.traits, c, weaponData, { hands, improvised: customization?.improvised });
    const rolled = calculateWeaponDamage(c, { ...weaponData, traits }, hands === 2, { runes: line.weaponRunes as never, customization });
    return { shown: line.damageText, total: line.damageBreakdown.total, rolled };
}

/** "2d8 + 3" / "1d6 - 1" / "1d8" -> dadi e piatto con segno */
const parseRoll = (s: string) => {
    const m = /^(\d+d\d+)(?:\s*([+-])\s*(\d+))?$/.exec(s.trim())!;
    return { dice: m[1], fixed: m[2] ? (m[2] === '-' ? -1 : 1) * Number(m[3]) : 0 };
};
/** "2d8+1 slashing +2 precision +1 force +1d6 fire" -> dadi dell'arma e tutto il piatto (modificatore + altri tipi + precisione); i dadi extra restano fuori */
const parseShown = (s: string) => {
    const first = /^(\d+d\d+)([+-]\d+)?/.exec(s)!;
    let fixed = first[2] ? Number(first[2]) : 0;
    for (const m of s.slice(first[0].length).matchAll(/\s([+-]\d+)(?![\dd])\s+[a-z]/g)) fixed += Number(m[1]);
    return { dice: first[1], fixed };
};
const same = (c: Character, w: LoadedWeapon, hands: 1 | 2, runes?: EquippedItem['runes'], customization?: WeaponCustomization) => {
    const s = strike(c, w, hands, runes, customization);
    return { roll: parseRoll(s.rolled), shown: parseShown(s.shown), total: parseRoll(s.total), raw: s };
};
const STRIKING = (rune: string) => ({ strikingRune: rune }) as EquippedItem['runes'];

describe('riepilogo = tiro: i casi che prima divergevano (valori letterali dal tiro)', () => {
    const shielded = (feats: string[], stance: boolean) => build('Fighter', 1, stance ? [...feats, 'Everstand Stance'] : feats, { equippedShield: shieldId, ...(stance ? { activeFighterStance: 'everstand-stance' } : {}) });
    // Player Core, Increasing Die Size: «You can't increase your weapon damage die size more than once» (prima d10 con entrambi)
    it('Boss dello scudo, Guerriero 1: d6 di base, d8 con Everstand Stance, anche insieme a Shield Warfare', () => {
        expect(same(shielded([], false), weapon('Shield Boss'), 1).roll.dice).toBe('1d6');
        const stance = same(shielded([], true), weapon('Shield Boss'), 1);
        expect([stance.roll.dice, stance.shown.dice]).toEqual(['1d8', '1d8']);
        const both = same(shielded(['Shield Warfare'], true), weapon('Shield Boss'), 1);
        expect([both.roll.dice, both.shown.dice]).toEqual(['1d8', '1d8']);
        expect(both.raw.shown).toMatch(/^1d8(\+\d+)? bludgeoning/);
    });
    it('Bash dello scudo con Shield Warfare: d6 (non d4)', () => {
        const c = build('Fighter', 1, ['Shield Warfare'], { equippedShield: shieldId });
        const r = same(c, weapon('Shield Bash'), 1);
        expect([r.roll.dice, r.shown.dice]).toEqual(['1d6', '1d6']);
    });
    it('progressione automatica dei bonus: due dadi dal 4°, tre dal 12°, quattro dal 19° (livelli 4, 5 e 18 erano sbagliati)', () => {
        const expected: Record<number, string> = { 1: '1d8', 3: '1d8', 4: '2d8', 5: '2d8', 6: '2d8', 11: '2d8', 12: '3d8', 18: '3d8', 19: '4d8', 20: '4d8' };
        for (const [level, dice] of Object.entries(expected)) {
            const r = same(abp(build('Fighter', Number(level))), weapon('Longsword'), 1);
            expect([r.roll.dice, r.shown.dice], `livello ${level}`).toEqual([dice, dice]);
        }
    });
    it('Magus in Arcane Cascade: la forza della cascata (+1) e\' a parte: la riga la elenca, il tiro e il `total` del riepilogo no', () => {
        // Lotto H1 (old expectation: roll 2, shown 2, total 2, the force flat summed into the slashing total): the flat damage of ANOTHER type is a value of its own with its type
        // (resistances, weaknesses and immunities work per damage type: Player Core, «Damage Rolls»): the roll and the `total` carry Strength only, the line lists «+1 force» as well
        const magus = { ...recalculateCharacter({ ...createEmptyCharacter(), classId: classes.find(x => x.name === 'Magus')!.id, level: 5 } as Character), activeToggles: ['self:effect:arcane-cascade'] } as Character;
        const r = same(magus, weapon('Longsword'), 1);
        expect(r.roll.fixed).toBe(1);
        expect(r.shown.fixed).toBe(2);
        expect(r.total.fixed).toBe(1);
    });
});

describe('riepilogo = tiro: stesso dado, stesso bonus fisso e stesso `total` su un insieme di armi e personaggi', () => {
    const exemplar = recalculateCharacter({ ...createEmptyCharacter(), classId: getSpecClassId('Exemplar')!, level: 1 } as Character);
    const magusStudy = recalculateCharacter({ ...createEmptyCharacter(), classId: classes.find(x => x.name === 'Magus')!.id, level: 5, classSpecializationId: 'study_twisting-tree' } as Character);
    const str18 = (c: Character) => ({ ...c, abilityScores: scores({ str: 18 }) }) as Character;
    const cases: Array<[string, Character, string, 1 | 2, EquippedItem['runes']?, WeaponCustomization?, string?]> = [
        ['bastarda 1H', build('Fighter', 5), 'Bastard Sword', 1],
        ['bastarda 2H', build('Fighter', 5), 'Bastard Sword', 2],
        ['Lancia 1H', build('Fighter', 5), 'Lance', 1],
        ['Lancia 2H', build('Fighter', 5), 'Lance', 2],
        ['Lancia 1H striking', build('Fighter', 5), 'Lance', 1, STRIKING('striking')],
        // dado atteso come valore letterale (il confronto col tiro, da solo, e' vero per costruzione)
        ['bastone con Humble Strikes 1H', exemplar, 'Staff', 1, undefined, undefined, '1d6'],
        ['bastone con Humble Strikes 2H', exemplar, 'Staff', 2, undefined, undefined, '1d10'],
        ['bastone Magus Albero Contorto 1H', magusStudy, 'Staff', 1, undefined, undefined, '1d6'],
        ['bastone Magus Albero Contorto 2H', magusStudy, 'Staff', 2, undefined, undefined, '1d8'],
        ['greater striking', build('Fighter', 12), 'Longsword', 1, STRIKING('greaterStriking'), undefined, '3d8'],
        ['specializzazione nelle armi', build('Fighter', 7), 'Longsword', 1],
        ['bonus personalizzato +3', build('Fighter', 3), 'Longsword', 1, undefined, { bonusDamage: 3 }],
        ['Forza 18', str18(build('Fighter', 3)), 'Longsword', 1],
        ['Forza 18 arma a distanza', str18(build('Fighter', 3)), 'Shortbow', 1],
        ['Forza 18 arma propulsiva', str18(build('Fighter', 3)), 'Sling', 1],
        ['Canaglia (Ladro), Destrezza', build('Rogue', 3, [], { classSpecializationId: 'racket_thief', abilityScores: scores({ str: 10, dex: 18 }) }), 'Rapier', 1],
        ['bonus di stato +2', { ...build('Fighter', 3), buffs: [{ id: 'b', name: 'B', type: 'status', bonus: 2, selector: 'damage', source: 'x', active: true }] } as unknown as Character, 'Longsword', 1],
        ['Spossato 2 con Forza 18', { ...str18(build('Fighter', 3)), conditions: [{ id: 'enfeebled', value: 2 }] } as unknown as Character, 'Longsword', 1],
        ['Furia, spada lunga', startRaging(build('Barbarian', 5)), 'Longsword', 1],
        ['Furia, pugnale agile', startRaging(build('Barbarian', 5)), 'Dagger', 1],
        ['Furia, arma a distanza', startRaging(build('Barbarian', 5)), 'Shortbow', 1],
        ['Everstand Stance, spada lunga (non uno scudo)', build('Fighter', 5, [], { equippedShield: shieldId, activeFighterStance: 'everstand-stance' }), 'Longsword', 1],
        ['progressione automatica livello 12', abp(build('Fighter', 12)), 'Bastard Sword', 2],
    ];
    for (const [label, character, name, hands, runes, custom, literalDice] of cases) {
        it(label, () => {
            const r = same(character, weapon(name), hands, runes, custom);
            if (literalDice) {
                expect(r.roll.dice, 'dado del tiro (valore letterale)').toBe(literalDice);
                expect(r.shown.dice, 'dado della riga (valore letterale)').toBe(literalDice);
            }
            expect(r.shown.dice, 'dado e numero di dadi').toBe(r.roll.dice);
            expect(r.shown.fixed, 'bonus fisso della riga').toBe(r.roll.fixed);
            expect(r.total, '`total` della scomposizione').toEqual(r.roll);
        });
    }
});

describe('B9: presa a due mani coerente fra riga del pannello, scomposizione e tiro', () => {
    it.each([[1, '1d8'], [2, '1d12']] as const)('Spada Bastarda impugnata a %s mani: dado %s in riga, scomposizione e tiro', (hands, dice) => {
        const r = same(build('Fighter', 1), weapon('Bastard Sword'), hands);
        expect([r.roll.dice, r.shown.dice, r.total.dice]).toEqual([dice, dice, dice]);
    });
});

describe('il danno extra personalizzato resta fuori dal bonus fisso (il tiro lo lascia alla finestra) e si vede a parte', () => {
    it('dadi e piatto extra di un altro tipo: il riepilogo ha il resto invariato e li mostra apart', () => {
        const c = build('Fighter', 3);
        const plain = same(c, weapon('Longsword'), 1);
        const withExtra = strike(c, weapon('Longsword'), 1, undefined, { extraDamage: [{ amount: '+2', damageType: 'fire' }, { amount: '1d6', damageType: 'cold' }] } as WeaponCustomization);
        expect(withExtra.rolled).toBe(plain.raw.rolled);
        expect(withExtra.shown).toContain('+2 fire');
        expect(withExtra.shown).toContain('+1d6 cold');
        expect(withExtra.shown.startsWith(plain.raw.shown.split(' ')[0])).toBe(true);
    });
    it('un piatto extra dello STESSO tipo dell\'arma: la riga lo somma al modificatore principale (1d8+3), come il tiro vero della finestra dadi (1d8 + 1 + 2: aggiunge il piatto extra al danno completo, WeaponsPanel `fullDamage`); `calculateWeaponDamage` da solo, senza il piatto extra, dà 1d8 + 1', () => {
        const c = build('Fighter', 3);
        const r = strike(c, weapon('Longsword'), 1, undefined, { extraDamage: [{ amount: '+2', damageType: 'slashing' }] } as WeaponCustomization);
        expect(r.rolled).toBe('1d8 + 1'); // la sola base: il piatto extra la finestra lo aggiunge dopo
        expect(r.shown).toMatch(/^1d8\+3 slashing/); // = 1d8 + 1 + 2, il tiro vero
        expect(r.total).toBe('1d8 + 3'); // `total`: il piatto che si tira davvero (base 1 + extra 2); comunque non visibile (nessun componente disegna `total`: DamageBreakdown.tsx, codice morto, tolto nel fix F3)
    });
});
