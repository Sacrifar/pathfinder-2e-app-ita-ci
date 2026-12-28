import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types/character';
import { getFeats } from '../data/pf2e-loader';
import { foundryOptionLabelTranslationsIt } from '../data/translations';
import { parseFeatChoices } from './featChoiceParsing';
import { getChoiceOptions } from './featChoiceOptions';
import { calculateWeaponDamage, getWeaponAttackBonus } from './pf2e-math';
import { getMindWeapon, getMindWeaponDamageType, getMindWeaponMetal, getMindProjectileWeapon, isMindWeapon, MIND_WEAPON_ID, MIND_WEAPON_RANGED_ID } from './mindSmithWeapon';
import { listFeatDailyPicks, setFeatDailyPick } from './featDailyPicks';
import { recalculateCharacter } from './characterRecalculator';
import { withArchetypeFeats } from './__fixtures__/archetypeFeats';

const dedication = getFeats().find(f => f.name === 'Mind Smith Dedication')!;

// slot 'archetype': i talenti sono attivi solo con Archetipo Gratuito acceso: lo accende l'helper insieme alla Dedizione. `allowInactive` (ultimo
// parametro, default false) solo per il caso che prova apposta il talento sopra il livello della scheda (mk(1, …) con la Dedizione di livello 2)
const mk = (level: number, choices: string[] | undefined, over: Partial<Character> = {}, featLevel = 2, useSlug = false, allowInactive = false): Character => withArchetypeFeats({
    ...createEmptyCharacter(),
    level,
    abilityScores: { str: 16, dex: 16, con: 10, int: 10, wis: 10, cha: 10 },
    weaponProficiencies: [
        { category: 'simple', proficiency: 'trained' },
        { category: 'martial', proficiency: 'trained' },
        { category: 'unarmed', proficiency: 'legendary' },
    ],
    ...over,
} as Character, [{ feat: dedication.name, level: featLevel, idForm: useSlug ? 'slug' : 'raw', ...(choices ? { choices } : {}) }], { allowInactive });

describe('B110 M1: arma mentale del Mind Smith', () => {
    it('la Dedizione offre una scelta: la forma (4 opzioni); il tipo di danno è giornaliero (SR18, pannello situazionale)', () => {
        const choices = parseFeatChoices(dedication);
        expect(choices.map(c => c.flag)).toEqual(['mindWeaponShape']);
        expect(choices[0].options?.map(o => o.value)).toEqual(['d4', 'd6', 'd8', 'd10']);
        // ogni etichetta ha l'italiano
        for (const o of choices[0].options ?? []) expect(foundryOptionLabelTranslationsIt[o.label as string]).toBeTruthy();
    });

    it('con «1d8» e «tagliente» espone un attacco «Arma mentale» d8 tagliente, arma marziale gruppo spade', () => {
        const w = getMindWeapon(mk(5, ['d8', 'slashing']))!;
        expect(w).toMatchObject({ id: MIND_WEAPON_ID, name: 'Mind Weapon', nameIt: 'Arma mentale', category: 'martial', group: 'sword', damage: '1d8', damageType: 'slashing', hands: 1, range: null });
        expect(w.traits).toEqual([]);
        expect(isMindWeapon(w)).toBe(true);
    });

    it('le quattro forme di base: dado, tratti e mani', () => {
        const shape = (v: string) => { const w = getMindWeapon(mk(5, [v, 'bludgeoning']))!; return [w.damage, w.traits, w.hands, w.group]; };
        expect(shape('d4')).toEqual(['1d4', ['agile', 'finesse'], 1, 'club']);
        expect(shape('d6')).toEqual(['1d6', ['finesse'], 1, 'club']);
        expect(shape('d8')).toEqual(['1d8', [], 1, 'club']);
        expect(shape('d10')).toEqual(['1d10', ['reach'], 2, 'club']);
    });

    it('tipo di danno e gruppo vanno insieme: contundente/randelli, perforante/lance, tagliente/spade', () => {
        const g = (t: string) => { const w = getMindWeapon(mk(5, ['d6', t]))!; return [w.damageType, w.group]; };
        expect(g('bludgeoning')).toEqual(['bludgeoning', 'club']);
        expect(g('piercing')).toEqual(['piercing', 'spear']);
        expect(g('slashing')).toEqual(['slashing', 'sword']);
    });

    it('il talento salvato con lo slug (migrateFeatIds) funziona come con il rawId', () => {
        expect(getMindWeapon(mk(5, ['d10', 'piercing'], {}, 2, true))).toMatchObject({ damage: '1d10', group: 'spear' });
    });

    it('senza la forma non c\'è attacco; senza tipo di danno vale contundente (il pick giornaliero ha sempre un valore)', () => {
        expect(getMindWeapon(mk(5, undefined))).toBeNull();
        expect(getMindWeapon(mk(5, ['']))).toBeNull();
        expect(getMindWeapon(mk(5, ['d8']))).toMatchObject({ damageType: 'bludgeoning', group: 'club' });
        expect(getMindWeapon({ level: 5, feats: [] })).toBeNull();
    });

    it('sotto il livello della Dedizione l\'attacco sparisce e la scelta resta salvata', () => {
        const c = mk(1, ['d8', 'slashing'], {}, 2, false, true);
        expect(getMindWeapon(c)).toBeNull();
        expect(c.feats[0].choices).toEqual(['d8', 'slashing']);
        expect(getMindWeapon({ ...c, level: 2 })).toMatchObject({ damage: '1d8', damageType: 'slashing' });
    });

    it('colpire e danno come arma marziale: Forza 16 (+3), addestrato L5 (5+2=7) → +10; danno 1d8+3', () => {
        const c = mk(5, ['d8', 'slashing']);
        const w = getMindWeapon(c)!;
        expect(getWeaponAttackBonus(c, w)).toBe(10);
        expect(calculateWeaponDamage(c, w, false)).toBe('1d8 + 3');
    });

    it('la competenza è quella delle armi marziali, non quella a mani nude (qui leggendaria)', () => {
        const c = mk(10, ['d8', 'slashing']);
        expect(getWeaponAttackBonus(c, getMindWeapon(c)!)).toBe(3 + 10 + 2); // Forza + livello + addestrato
        const expert = { ...c, weaponProficiencies: c.weaponProficiencies.map(p => (p.category === 'martial' ? { ...p, proficiency: 'expert' as const } : p)) };
        expect(getWeaponAttackBonus(expert, getMindWeapon(expert)!)).toBe(3 + 10 + 4);
    });

    it('con accurata (1d6) colpisce con la Destrezza se più alta della Forza', () => {
        const c = mk(5, ['d6', 'piercing'], { abilityScores: { str: 10, dex: 18, con: 10, int: 10, wis: 10, cha: 10 } });
        expect(getWeaponAttackBonus(c, getMindWeapon(c)!)).toBe(4 + 7);
        const plain = mk(5, ['d8', 'piercing'], { abilityScores: { str: 10, dex: 18, con: 10, int: 10, wis: 10, cha: 10 } });
        expect(getWeaponAttackBonus(plain, getMindWeapon(plain)!)).toBe(0 + 7); // 1d8 senza accurata: Forza
    });

    it('nessuna runa: la chiave del Mind Smith non è modellata', () => {
        const w = getMindWeapon(mk(5, ['d8', 'slashing']))!;
        expect((w as { baseRunes?: unknown }).baseRunes).toBeUndefined();
    });
});

// SR18: Mental Forge (due tratti), Malleable Mental Forge (tratti giornalieri), tipo di danno giornaliero
const forgeFeat = getFeats().find(f => f.id === 'mental-forge')!;
const malleableFeat = getFeats().find(f => f.id === 'malleable-mental-forge')!;
const ded = (over: Record<string, unknown> = {}) => ({ featId: dedication.id, level: 2, source: 'archetype' as const, slotType: 'archetype' as const, choices: ['d8'], ...over });
const forge = (choices: string[] | undefined, level = 4) => ({ featId: forgeFeat.id, level, source: 'archetype' as const, slotType: 'archetype' as const, choices });
const malleable = (choiceMap?: Record<string, string>, level = 8) => ({ featId: malleableFeat.id, level, source: 'archetype' as const, slotType: 'archetype' as const, choiceMap });
const withFeats = (level: number, feats: unknown[]): Character => ({ ...mk(level, undefined), feats } as Character);

const envisionFeat = getFeats().find(f => f.id === 'metallic-envisionment')!;
const projectilesFeat = getFeats().find(f => f.id === 'mind-projectiles')!;
const envision = (choices: string[] | undefined, level = 12) => ({ featId: envisionFeat.id, level, source: 'archetype' as const, slotType: 'archetype' as const, choices });
const projectiles = (level = 8) => ({ featId: projectilesFeat.id, level, source: 'archetype' as const, slotType: 'archetype' as const });

describe('B110 M3: Visione Metallica e Proiettili Mentali', () => {
    it('Metallic Envisionment offre la scelta ferro freddo / argento, con etichette in italiano', () => {
        const choices = parseFeatChoices(envisionFeat);
        expect(choices.map(c => c.flag)).toEqual(['metallicEnvisionmentMaterial']);
        expect(choices[0].options?.map(o => o.value)).toEqual(['cold-iron', 'silver']);
        for (const o of choices[0].options ?? []) expect(foundryOptionLabelTranslationsIt[o.label as string]).toBeTruthy();
    });

    it('il metallo scelto diventa il materiale dell\'arma mentale; senza il talento (o sopra il livello) non c\'e\' materiale', () => {
        expect(getMindWeapon(withFeats(12, [ded(), envision(['silver'])]))?.materials).toEqual(['silver']);
        expect(getMindWeapon(withFeats(12, [ded(), envision(['cold-iron'])]))?.materials).toEqual(['cold-iron']);
        expect(getMindWeaponMetal(withFeats(12, [ded()]))).toBeUndefined();
        expect(getMindWeapon(withFeats(12, [ded()]))?.materials).toBeUndefined();
        // builder: sotto il livello 12 il talento resta nella scheda ma non ha effetto
        const low = withFeats(11, [ded(), envision(['silver'])]);
        expect(getMindWeapon(low)?.materials).toBeUndefined();
        expect(getMindWeapon({ ...low, level: 12 })?.materials).toEqual(['silver']);
        // scelta non valida: nessun materiale
        expect(getMindWeaponMetal(withFeats(12, [ded(), envision(['adamantine'])]))).toBeUndefined();
    });

    it('Mind Projectiles: secondo attacco a distanza 30 ft, 1d6, stesso tipo e gruppo; la mischia resta', () => {
        const c = withFeats(8, [ded({ choices: ['d10', 'piercing'] }), projectiles()]);
        const ranged = getMindProjectileWeapon(c)!;
        expect(ranged).toMatchObject({ id: MIND_WEAPON_RANGED_ID, damage: '1d6', range: 30, damageType: 'piercing', group: 'spear', category: 'martial', rangeIsMax: true });
        expect(getMindWeapon(c)?.rangeIsMax).toBeUndefined();
        expect(isMindWeapon(ranged)).toBe(true);
        expect(getMindWeapon(c)).toMatchObject({ id: MIND_WEAPON_ID, damage: '1d10', range: null });
    });

    it('Mind Projectiles: a distanza si colpisce con la Destrezza e il danno non somma la Forza', () => {
        const c = withFeats(8, [ded({ choices: ['d8', 'slashing'] }), projectiles()]);
        const dexy = { ...c, abilityScores: { str: 18, dex: 14, con: 10, int: 10, wis: 10, cha: 10 } } as Character;
        const w = getMindProjectileWeapon(dexy)!;
        expect(getWeaponAttackBonus(dexy, w)).toBe(2 + 8 + 2); // Des + livello + addestrato
        expect(calculateWeaponDamage(dexy, w, false)).toBe('1d6');
    });

    it('Mind Projectiles: nessun attacco senza il talento, senza arma mentale o sopra il livello; porta con se\' il metallo', () => {
        expect(getMindProjectileWeapon(withFeats(8, [ded()]))).toBeNull();
        expect(getMindProjectileWeapon(withFeats(8, [projectiles()]))).toBeNull();
        expect(getMindProjectileWeapon(withFeats(7, [ded(), projectiles()]))).toBeNull();
        expect(getMindProjectileWeapon(withFeats(12, [ded(), projectiles(), envision(['silver'])]))?.materials).toEqual(['silver']);
    });
});

describe('B110 M2: Mental Forge e Malleable Mental Forge', () => {
    it('Mental Forge: la Forgia offre due scelte con le stesse 5 opzioni (modular è un tratto solo)', () => {
        const choices = parseFeatChoices(forgeFeat);
        expect(choices.map(c => c.flag)).toEqual(['mentalForgeTrait1', 'mentalForgeTrait2']);
        for (const c of choices) {
            expect(c.options?.map(o => o.value)).toEqual(['grapple', 'modular', 'nonlethal', 'shove', 'trip']);
            for (const o of c.options ?? []) expect(foundryOptionLabelTranslationsIt[o.label as string]).toBeTruthy();
        }
    });

    it('la seconda scelta di Mental Forge non può ripetere la prima', () => {
        const [first, second] = parseFeatChoices(forgeFeat);
        expect(second.distinctFromFlags).toEqual(['mentalForgeTrait1']);
        expect(getChoiceOptions(first)).toHaveLength(5);
        expect(getChoiceOptions(second, undefined, { mentalForgeTrait1: 'trip' })).toEqual(['grapple', 'modular', 'nonlethal', 'shove']);
    });

    it('due tratti scelti entrano nei tratti dell\'attacco, dopo quelli della forma', () => {
        const w = getMindWeapon(withFeats(5, [ded({ choices: ['d6'] }), forge(['trip', 'modular'])]))!;
        expect(w.traits).toEqual(['finesse', 'trip', 'modular']);
        expect(getMindWeapon(withFeats(5, [ded(), forge(['grapple', 'nonlethal'])]))!.traits).toEqual(['grapple', 'nonlethal']);
    });

    it('un salvataggio con modular-b/-p/-s dà il tratto modular; valori non validi o doppi non entrano', () => {
        for (const old of ['modular-b', 'modular-p', 'modular-s']) expect(getMindWeapon(withFeats(5, [ded(), forge(['trip', old])]))!.traits).toEqual(['trip', 'modular']);
        expect(getMindWeapon(withFeats(5, [ded(), forge(['shove', 'reach'])]))!.traits).toEqual(['shove']);
        // un doppione già salvato non duplica il tratto (la scelta ora non lo permette più)
        expect(getMindWeapon(withFeats(5, [ded(), forge(['shove', 'shove'])]))!.traits).toEqual(['shove']);
        // anche la scelta giornaliera di Malleable con la vecchia forma
        expect(getMindWeapon(withFeats(8, [ded(), forge(['grapple', 'trip']), malleable({ malleableForgeTrait1: 'modular-s' })]))!.traits).toEqual(['modular', 'trip']);
    });

    it('i talenti con l\'_id Foundry (non lo slug) funzionano come con lo slug', () => {
        const raw = { dedication: 'juikoiIA0Jy8PboY', forge: 'yantkiDNmsT5ONZX', malleable: 'PccekOihIbRWdDky' };
        expect(dedication.rawId).toBe(raw.dedication);
        expect(forgeFeat.rawId).toBe(raw.forge);
        expect(malleableFeat.rawId).toBe(raw.malleable);
        const c = withFeats(8, [ded({ featId: raw.dedication }), forge(['grapple', 'trip']), malleable({ malleableForgeTrait2: 'shove' })].map((f, i) => ({ ...f, featId: Object.values(raw)[i] })));
        expect(getMindWeapon(c)!.traits).toEqual(['grapple', 'shove']);
        expect(listFeatDailyPicks(c).filter(p => p.flag.startsWith('malleable') || p.flag === 'mindWeaponDamage').map(p => p.flag)).toEqual(['mindWeaponDamage', 'malleableForgeTrait1', 'malleableForgeTrait2']);
        const changed = setFeatDailyPick(c, raw.dedication, 'mindWeaponDamage', 'piercing');
        expect(getMindWeapon(changed)).toMatchObject({ damageType: 'piercing', group: 'spear' });
    });

    it('sotto il livello del talento i tratti non compaiono, ma la scelta resta salvata', () => {
        const c = withFeats(3, [ded(), forge(['grapple', 'trip'])]);
        expect(getMindWeapon(c)!.traits).toEqual([]);
        expect(c.feats[1].choices).toEqual(['grapple', 'trip']);
        expect(getMindWeapon({ ...c, level: 4 })!.traits).toEqual(['grapple', 'trip']);
    });

    it('Malleable Mental Forge: le scelte giornaliere sostituiscono quelle di Mental Forge, slot per slot', () => {
        const base = [ded(), forge(['grapple', 'trip'])];
        expect(getMindWeapon(withFeats(8, [...base, malleable({ malleableForgeTrait1: 'shove', malleableForgeTrait2: 'nonlethal' })]))!.traits).toEqual(['shove', 'nonlethal']);
        // un solo slot sostituito: l'altro resta quello di Mental Forge
        expect(getMindWeapon(withFeats(8, [...base, malleable({ malleableForgeTrait2: 'modular' })]))!.traits).toEqual(['grapple', 'modular']);
        // nessuna scelta giornaliera: invariato
        expect(getMindWeapon(withFeats(8, [...base, malleable({})]))!.traits).toEqual(['grapple', 'trip']);
        // valore non valido ignorato
        expect(getMindWeapon(withFeats(8, [...base, malleable({ malleableForgeTrait1: 'reach' })]))!.traits).toEqual(['grapple', 'trip']);
    });

    it('Malleable sotto il livello 8: i tratti restano quelli di Mental Forge e la scelta giornaliera resta salvata', () => {
        const c = withFeats(7, [ded(), forge(['grapple', 'trip']), malleable({ malleableForgeTrait1: 'shove' })]);
        expect(getMindWeapon(c)!.traits).toEqual(['grapple', 'trip']);
        expect(c.feats[2].choiceMap).toEqual({ malleableForgeTrait1: 'shove' });
    });

    it('il pannello situazionale offre i due tratti giornalieri e il cambio ricalcola in modo stabile', () => {
        const c = withFeats(8, [ded(), forge(['grapple', 'trip']), malleable()]);
        const picks = listFeatDailyPicks(c).filter(p => p.featName === 'Malleable Mental Forge');
        expect(picks.map(p => p.flag)).toEqual(['malleableForgeTrait1', 'malleableForgeTrait2']);
        // ogni slot offre le 5 opzioni meno il tratto che l'altro slot ha ora (Forgia: grapple + trip)
        expect(picks.map(p => p.options)).toEqual([['grapple', 'modular', 'nonlethal', 'shove'], ['modular', 'nonlethal', 'shove', 'trip']]);
        expect(picks.every(p => p.kind === 'daily' && !p.noPickIsDefault && p.value === undefined)).toBe(true);
        expect(picks.every(p => p.options.every(o => p.optionLabels?.[o]?.en && p.optionLabels?.[o]?.it))).toBe(true);
        const changed = setFeatDailyPick(c, malleableFeat.id, 'malleableForgeTrait1', 'shove');
        expect(getMindWeapon(changed)!.traits).toEqual(['shove', 'trip']);
        expect(listFeatDailyPicks(changed).find(p => p.flag === 'malleableForgeTrait1')!.value).toBe('shove');
        // ricalcolo stabile: due passaggi danno lo stesso risultato e non perdono le scelte
        const once = recalculateCharacter(changed);
        const twice = recalculateCharacter(once);
        expect(getMindWeapon(once)!.traits).toEqual(['shove', 'trip']);
        expect(getMindWeapon(twice)!.traits).toEqual(['shove', 'trip']);
        expect(twice.feats.find(f => f.featId === malleableFeat.id)!.choiceMap).toEqual({ malleableForgeTrait1: 'shove' });
        // tornare a «nessuna scelta» ripristina il tratto di Mental Forge
        expect(getMindWeapon(setFeatDailyPick(changed, malleableFeat.id, 'malleableForgeTrait1', ''))!.traits).toEqual(['grapple', 'trip']);
    });

    it('Malleable: scelto un tratto in uno slot, l\'altro non lo offre e l\'arma non perde tratti', () => {
        // Forgia grapple + trip, Malleable slot 1 = trip: lo slot 2 (che sarebbe trip) passa a grapple, l'arma resta con due tratti
        const c = withFeats(8, [ded(), forge(['grapple', 'trip']), malleable({ malleableForgeTrait1: 'trip' })]);
        expect(getMindWeapon(c)!.traits).toEqual(['trip', 'grapple']);
        const [p1, p2] = listFeatDailyPicks(c).filter(p => p.flag.startsWith('malleable'));
        expect(p1.value).toBe('trip');
        expect(p1.options).toEqual(['modular', 'nonlethal', 'shove', 'trip']); // meno grapple, il tratto dell'altro slot
        expect(p2.options).not.toContain('trip');
        expect(p2.value).toBeUndefined();
        expect(getMindWeapon(recalculateCharacter(c))!.traits).toEqual(['trip', 'grapple']);
    });

    it('il tipo di danno giornaliero compare nel pannello solo con la forma scelta', () => {
        const noShape = withFeats(5, [ded({ choices: undefined })]);
        expect(listFeatDailyPicks(noShape).some(p => p.flag === 'mindWeaponDamage')).toBe(false);
        expect(listFeatDailyPicks(withFeats(5, [ded()])).some(p => p.flag === 'mindWeaponDamage')).toBe(true);
    });

    it('vecchio salvataggio con la chiave `mind-smith-dedication_mindWeaponDamage_1` in choiceMap', () => {
        const c = withFeats(5, [ded({ choices: ['d8', 'bludgeoning'], choiceMap: { 'mind-smith-dedication_mindWeaponDamage_1': 'slashing' } })]);
        expect(getMindWeaponDamageType(c)).toBe('slashing');
        expect(getMindWeapon(c)).toMatchObject({ damageType: 'slashing', group: 'sword' });
        // la scelta del pannello (chiave nuda) vince sulla vecchia
        const picked = setFeatDailyPick(c, dedication.id, 'mindWeaponDamage', 'piercing');
        expect(getMindWeaponDamageType(picked)).toBe('piercing');
    });

    it('senza Malleable (o sotto il suo livello) il pannello non offre i tratti', () => {
        expect(listFeatDailyPicks(withFeats(8, [ded(), forge(['grapple', 'trip'])])).some(p => p.flag.startsWith('malleable'))).toBe(false);
        expect(listFeatDailyPicks(withFeats(7, [ded(), forge(['grapple', 'trip']), malleable()])).some(p => p.flag.startsWith('malleable'))).toBe(false);
    });

    it('tipo di danno giornaliero: pick del pannello, con ripiego sul vecchio salvataggio e poi contundente', () => {
        const d = (extra: Record<string, unknown>) => withFeats(5, [ded(extra)]);
        expect(getMindWeaponDamageType(d({}))).toBe('bludgeoning');
        // vecchio salvataggio: secondo valore di choices
        expect(getMindWeaponDamageType(d({ choices: ['d8', 'piercing'] }))).toBe('piercing');
        const picked = setFeatDailyPick(d({ choices: ['d8', 'piercing'] }), dedication.id, 'mindWeaponDamage', 'slashing');
        expect(getMindWeapon(picked)).toMatchObject({ damageType: 'slashing', group: 'sword' });
        const pick = listFeatDailyPicks(picked).find(p => p.flag === 'mindWeaponDamage')!;
        expect(pick).toMatchObject({ kind: 'daily', noPickIsDefault: true, value: 'slashing', options: ['bludgeoning', 'piercing', 'slashing'] });
        expect(getMindWeaponDamageType(recalculateCharacter(picked))).toBe('slashing');
        // valore non valido: contundente
        expect(getMindWeaponDamageType(setFeatDailyPick(d({}), dedication.id, 'mindWeaponDamage', 'fire'))).toBe('bludgeoning');
    });
});
