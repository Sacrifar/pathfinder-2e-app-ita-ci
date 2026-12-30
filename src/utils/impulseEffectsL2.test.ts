import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { ActiveEffect, Character } from '../types';
import { ancestries } from '../data';
import { effectNameIt, getEffectByName, getEffectLibrary, type EffectDef } from '../data/effectLibrary';
import { getArmor, getFeats } from '../data/pf2e-loader';
import { equipArmorFromInventory } from './defenseEquip';
import { getClassIdByName } from '../data/classMetadata';
import { loadContentTranslations } from '../data/i18n';
import { recalculateCharacter } from './characterRecalculator';
import { getBuffBonus } from './conditionModifiers';
import { getAC, getArmorCardAcBonus } from './sheetStats';
import { getArmorClassBreakdown } from './armorClassBreakdown';
import { setStrikeStance } from './grantedUnarmedStrikes';
import { getSuggestedEffects } from './effectSuggestions';
import { createActiveEffect, effectItemLevel, instantiateEffect, visibleEffectChoices } from './effectInstances';
import { initialEffectRank } from './effectPickerRank';
import { activateEffect } from './effectActivation';
import { setSituationToggle } from './situationalToggles';
import { getClassFeatureByName } from '../data/classFeatures';

// Lotto 2 «Impulsi del Cinetista»: `@item.origin.level` = livello del creatore dell'effetto. Le voci con quella formula sono
// «rankable + rankIsLevel» (il numero scelto è il livello, 1..20) e il selettore parte dal livello della scheda se si possiede la fonte.

const kineticist = getClassIdByName('Kineticist')!;
const human = ancestries.find(a => a.name === 'Human')!.id;
const featEntry = (name: string, level: number) => {
    const feat = getFeats().find(f => f.name === name);
    if (!feat) throw new Error(`feat ${name} missing`);
    return { featId: feat.rawId ?? feat.id, level, source: 'class', intBonusSkills: {} } as unknown as Character['feats'][number];
};
const build = (level: number, feats: Array<[string, number]> = [], extra: Partial<Character> = {}): Character =>
    recalculateCharacter({
        ...createEmptyCharacter(), classId: kineticist, ancestryId: human, level,
        feats: feats.map(([n, l]) => featEntry(n, l)), ...extra,
    } as Character);
const effect = (name: string): EffectDef => {
    const def = getEffectByName(name);
    if (!def) throw new Error(`effect ${name} missing`);
    return def;
};
const on = (name: string, rank?: number, choices?: Record<string, string>): ActiveEffect =>
    createActiveEffect(effect(name), `inst-${name}`, { rank, choices });
const withEffect = (c: Character, name: string, rank?: number, choices?: Record<string, string>): Character =>
    recalculateCharacter(activateEffect(c, on(name, rank, choices)));
const suggested = (c: Character) => getSuggestedEffects(c).map(s => s.def.name);
/** Resistenza di un tipo data da un effetto (la più alta), 0 se assente */
const resist = (c: Character, type: string): number =>
    Math.max(0, ...c.resistances.filter(r => r.type === type && r.source?.kind === 'effect').map(r => Number(r.value)));

describe('Lotto 2 impulsi: @item.origin.level (livello del creatore)', () => {
    it('le cinque voci con la formula sono rankable e il numero scelto è un livello (1..20)', () => {
        for (const name of ['Fresh Produce', "Ocean's Balm", 'Spike Skin', 'Kindle Inner Flames', "Orchard's Endurance"]) {
            const def = effect(name);
            expect(def.rankable, name).toBe(true);
            expect(def.rankIsLevel, name).toBe(true);
            expect(def.maxRank, name).toBe(20);
        }
    });

    it('Fresh Produce: rango 7 → resistenza al vuoto 8; rango 1 → 2; rango 20 → 20', () => {
        const base = build(7, [['Fresh Produce', 1]]);
        expect(resist(withEffect(base, 'Fresh Produce', 7), 'void')).toBe(8);
        expect(resist(withEffect(build(1, [['Fresh Produce', 1]]), 'Fresh Produce', 1), 'void')).toBe(2);
        expect(resist(withEffect(build(20, [['Fresh Produce', 1]]), 'Fresh Produce', 20), 'void')).toBe(20);
        expect(resist(base, 'void')).toBe(0);
    });

    it("Ocean's Balm: resistenza al fuoco floor((max(1,livello)-1)/2)+2: L1 → 2, L7 → 5, L10 → 6", () => {
        for (const [level, expected] of [[1, 2], [7, 5], [10, 6]] as const) {
            expect(resist(withEffect(build(level, [["Ocean's Balm", 1]]), "Ocean's Balm", level), 'fire'), `L${level}`).toBe(expected);
        }
    });

    it('«Level (+N)» del testo: Fresh Produce +2 di resistenza ogni 2 livelli (L1 2, L3 4), Ocean\'s Balm +1 ogni 2 livelli (L1 2, L3 3)', () => {
        expect(resist(withEffect(build(3, [['Fresh Produce', 1]]), 'Fresh Produce'), 'void')).toBe(4);
        expect(resist(withEffect(build(3, [["Ocean's Balm", 1]]), "Ocean's Balm"), 'fire')).toBe(3);
    });

    // Testo del talento: «resistance 4 ... Level (+2) The resistance and damage each increase by 2» (la formula Foundry max(4, floor(L/2)) lo contraddice: errata)
    it('Spike Skin: resistenza fisica 4 + 2 ogni 2 livelli oltre l\'8°: L8 4, L9 4, L10 6, L14 10, L20 16; eccezione adamantio', () => {
        for (const [level, expected] of [[8, 4], [9, 4], [10, 6], [14, 10], [20, 16]] as const) {
            expect(resist(withEffect(build(level, [['Spike Skin', 8]]), 'Spike Skin'), 'physical'), `L${level}`).toBe(expected);
        }
        const at10 = withEffect(build(10, [['Spike Skin', 8]]), 'Spike Skin');
        expect(at10.resistances.find(r => r.type === 'physical' && r.source?.kind === 'effect')?.exceptions).toEqual(['adamantine']);
    });

    it('Spike Skin L10 con il livello della scheda (selettore di partenza) → resistenza fisica 6', () => {
        const c = build(10, [['Spike Skin', 8]]);
        const def = effect('Spike Skin');
        expect(initialEffectRank(def, c)).toBe(10);
        expect(resist(withEffect(c, 'Spike Skin', initialEffectRank(def, c)), 'physical')).toBe(6);
    });

    it("Orchard's Endurance: 5 contundente e perforante fino al rango 17, 7 dal 18", () => {
        const at14 = withEffect(build(14, [["Orchard's Endurance", 14]]), "Orchard's Endurance", 14);
        expect(resist(at14, 'bludgeoning')).toBe(5);
        expect(resist(at14, 'piercing')).toBe(5);
        const at18 = withEffect(build(18, [["Orchard's Endurance", 14]]), "Orchard's Endurance", 18);
        expect(resist(at18, 'bludgeoning')).toBe(7);
        expect(resist(at18, 'piercing')).toBe(7);
        expect(resist(at18, 'slashing')).toBe(0);
    });

    it('Kindle Inner Flames: +1 di stato a Riflessi e Acrobatica fino al rango 11, +2 dal 12', () => {
        const at11 = withEffect(build(11, [['Kindle Inner Flames', 8]]), 'Kindle Inner Flames', 11);
        expect(getBuffBonus(at11.buffs, 'reflex')).toBe(1);
        expect(getBuffBonus(at11.buffs, 'skill-acrobatics' as never)).toBe(1);
        const at12 = withEffect(build(12, [['Kindle Inner Flames', 8]]), 'Kindle Inner Flames', 12);
        expect(getBuffBonus(at12.buffs, 'reflex')).toBe(2);
        expect(getBuffBonus(at12.buffs, 'skill-acrobatics' as never)).toBe(2);
    });

    it('il rango non scende sotto il livello minimo della voce né sale oltre 20', () => {
        const spike = effect('Spike Skin');
        expect(effectItemLevel(spike, { rank: 3 })).toBe(8);
        expect(effectItemLevel(spike, { rank: 99 })).toBe(20);
        // `@item.origin.level` sostituita: nessuna formula grezza nelle regole istanziate
        expect(JSON.stringify(instantiateEffect(on('Spike Skin', 14))!.rules)).not.toContain('@item');
    });
});

describe('Lotto 2 impulsi: suggerimento e selettore di partenza', () => {
    it('suggerito solo con il talento (a livello sufficiente); selettore parte dal livello della scheda se lo si possiede', () => {
        const owner = build(12, [['Kindle Inner Flames', 8], ["Orchard's Endurance", 14]]);
        expect(suggested(owner)).toContain('Kindle Inner Flames');
        // Orchard's Endurance è un talento di 14° livello: a L12 il talento è sopra il livello attuale
        expect(suggested(build(12, [["Orchard's Endurance", 14]]))).not.toContain("Orchard's Endurance");
        expect(suggested(build(14, [["Orchard's Endurance", 14]]))).toContain("Orchard's Endurance");
        expect(suggested(build(12))).not.toContain('Kindle Inner Flames');
        expect(initialEffectRank(effect('Kindle Inner Flames'), owner)).toBe(12);
        // chi non possiede la fonte (alleato che riceve l'effetto) parte dal minimo offerto
        expect(initialEffectRank(effect('Kindle Inner Flames'), build(12))).toBe(8);
        // il livello della scheda sotto il minimo non scende sotto il minimo
        expect(initialEffectRank(effect('Spike Skin'), build(8, [['Spike Skin', 8]]))).toBe(8);
    });

    it('la fonte è il talento omonimo', () => {
        for (const [name, feat] of [['Fresh Produce', 'Fresh Produce'], ["Ocean's Balm", "Ocean's Balm"], ['Spike Skin', 'Spike Skin']] as const) {
            expect(getEffectByName(name)!.sources, name).toEqual([{ kind: 'feat', name: feat }]);
        }
    });
});

describe('Lotto 2 impulsi: Body of Air (Vapor Form a livello)', () => {
    const owner = (level: number) => build(level, [['Body of Air', 14]]);

    it('Cinetista L14 con il talento: suggerito (fonte: Body of Air); attivo → resistenza fisica 8, volo 10 ft', () => {
        const c = owner(14);
        expect(suggested(c)).toContain('Body of Air');
        expect(getSuggestedEffects(c).find(s => s.def.name === 'Body of Air')).toMatchObject({ sourceType: 'feat', sourceNames: ['Body of Air'] });
        const eff = withEffect(c, 'Body of Air', 14);
        expect(resist(eff, 'physical')).toBe(8);
        expect(eff.speed.fly).toBe(10);
        // immunità al danno di precisione
        expect(JSON.stringify(eff.immunities)).toContain('precision');
        expect(resist(c, 'physical')).toBe(0);
        expect(c.speed.fly ?? 0).toBe(0);
    });

    it('a L17 la resistenza è 11 (8 + livello − 14)', () => {
        expect(resist(withEffect(owner(17), 'Body of Air', 17), 'physical')).toBe(11);
        expect(resist(withEffect(owner(20), 'Body of Air', 20), 'physical')).toBe(14);
    });

    it('il selettore parte dal livello della scheda se si possiede il talento', () => {
        expect(initialEffectRank(effect('Body of Air'), owner(17))).toBe(17);
        expect(initialEffectRank(effect('Body of Air'), build(17))).toBe(14);
    });

    it('senza il talento, o con il talento sopra il livello attuale, non è suggerito', () => {
        expect(suggested(build(14))).not.toContain('Body of Air');
        expect(suggested(build(13, [['Body of Air', 14]]))).not.toContain('Body of Air');
    });

    // Testo: «You lose any item bonus to your AC». Foundry: AdjustModifier suppress, selector ac, predicato bonus:type:item
    it('attivo toglie il bonus di oggetto alla CA (ABP +2 a L14, bonus di oggetto da buff, Mountain-style), disattivato la CA torna', () => {
        const none = {} as never;
        const base = build(14, [['Body of Air', 14]], { variantRules: { automaticBonusProgression: true } as Character['variantRules'] });
        const x = getAC(base, none);
        const on = withEffect(base, 'Body of Air', 14);
        expect(getAC(on, none)).toBe(x - 2);
        const off = recalculateCharacter({ ...on, activeEffects: [] });
        expect(getAC(off, none)).toBe(x);
        // bonus di oggetto da un buff
        const buffed = { ...base, buffs: [{ id: 'b', name: 'Item AC', bonus: 3, type: 'item', selector: 'ac', source: 'custom' }] } as unknown as Character;
        const y = getAC(buffed, none);
        expect(y).toBe(x + 1);
        expect(getAC(withEffect(buffed, 'Body of Air', 14), none)).toBe(x - 2);
    });

    // Vapor Form: «loses any item bonus to AC and all other effects and bonuses from armor, and it uses its proficiency modifier for
    // unarmored defense»: niente bonus dell'armatura, potenza, «Bonus CA» manuale, cap alla Destrezza dell'armatura; competenza di «Senza armatura»
    // (Des impostata DOPO il ricalcolo: build() la ricostruirebbe dal piano e il cap non entrerebbe mai nel calcolo)
    const wornBreastplate = (dex: number, extraEntry: Record<string, unknown> = {}) => {
        const breastplate = getArmor().find(a => a.name === 'Breastplate')!;
        const entry = { id: breastplate.id, instanceId: 'bp', name: breastplate.name, bulk: 2, runes: { potencyRune: 1 }, ...extraEntry } as unknown as Character['equipment'][number];
        const base = recalculateCharacter(equipArmorFromInventory(build(14, [['Body of Air', 14]], { equipment: [entry] }), breastplate, 'bp'));
        const withDex = (c: Character) => ({ ...c, abilityScores: { str: 10, dex, con: 10, int: 10, wis: 10, cha: 10 } }) as Character;
        return { breastplate, base: withDex(base), on: withDex(withEffect(base, 'Body of Air', 14)), withDex };
    };

    it('Des 18 sopra il tetto del Breastplate (+1): spento la Des vale 1, con la forma 4 (tetto ignorato); spento tutto torna', () => {
        const none = {} as never;
        const { breastplate, base, on } = wornBreastplate(18);
        expect(breastplate.acBonus).toBe(4);
        expect(breastplate.dexCap).toBe(1);
        const unarmored = on.armorProficiencies.find(p => p.category === 'unarmored')!.proficiency;
        expect(unarmored).toBe('expert'); // Cinetista L14: Esperto in «Senza armatura»
        // spento: Des limitata dal tetto (+1), armatura +4, potenza +1, competenza dell'armatura
        const armorRank = { trained: 2, expert: 4, master: 6, legendary: 8 }[base.armorClass.proficiency as 'trained'];
        const armorProf = armorRank === undefined ? 0 : 14 + armorRank; // il Cinetista non è addestrato nell'armatura media
        expect(getAC(base, none)).toBe(10 + 1 + 4 + 1 + armorProf);
        expect(getAC(on, none)).toBe(10 + 4 + 14 + 4); // Des +4 intera, nessun +4 armatura / +1 potenza
        expect(on.armorClass.dexCap).toBe(breastplate.dexCap); // il valore salvato non cambia: è dell'armatura, ma non entra nel calcolo
        expect(getAC({ ...on, activeEffects: [] }, none)).toBe(getAC(base, none));
    });

    it('M2: il «Bonus CA» manuale dell\'armatura (customization.bonusAC) non conta con la forma (decisione 2026-11-20, supera quella del 2026-11-17), conta spenta', () => {
        const none = {} as never;
        const { base, on } = wornBreastplate(10, { customization: { bonusAC: 3 } });
        expect(getAC(on, none)).toBe(10 + 0 + 14 + 4); // niente +3 manuale
        const noManual = wornBreastplate(10).on;
        expect(getAC(on, none)).toBe(getAC(noManual, none));
        // spenta, il bonus manuale c'è: 3 in più di un'armatura senza bonus manuale
        expect(getAC(base, none) - getAC(wornBreastplate(10).base, none)).toBe(3);
        const bd = getArmorClassBreakdown(on, getArmor().find(a => a.name === 'Breastplate')!, { potencyRune: 1, bonusAC: 3 });
        expect(bd.manualBonus).toBe(0);
    });

    it('KO-01: con la forma la CA usa «Senza armatura» invece dell\'armatura (Des +3, Esperto L14 → 31), a schermo, nel dettaglio e dopo il ricalcolo', () => {
        const none = {} as never;
        const { breastplate, base, withDex } = wornBreastplate(16);
        // un'armatura senza competenza: senza la forma conta quella (0), con la forma solo «Senza armatura»
        const untrainedWorn = withDex({ ...base, armorClass: { ...base.armorClass, proficiency: 'untrained' } } as Character);
        const on = withDex(withEffect(untrainedWorn, 'Body of Air', 14));
        const expected = 10 + 3 + 14 + 4; // 31
        expect(getAC(on, none)).toBe(expected);
        const bd = getArmorClassBreakdown(on, breastplate, { potencyRune: 1 });
        expect(bd.proficiencyRank).toBe('expert');
        expect(bd.total).toBe(expected);
        expect([bd.armorBonus, bd.itemBonus, bd.manualBonus]).toEqual([0, 0, 0]);
        // sale col livello (competenza = livello + 4 per Esperto)
        const l17 = withDex(withEffect(recalculateCharacter({ ...untrainedWorn, level: 17 }), 'Body of Air', 17));
        expect(getAC(l17, none)).toBe(10 + 3 + 17 + 4);
    });

    it("una penalità d'oggetto alla CA resta (Foundry sopprime solo bonus:type:item); card armatura e anteprima del modale mostrano 0", () => {
        const none = {} as never;
        const breastplate = getArmor().find(a => a.name === 'Breastplate')!;
        const entry = { id: breastplate.id, instanceId: 'bp', name: breastplate.name, bulk: 2, runes: { potencyRune: 1 } } as unknown as Character['equipment'][number];
        const base = recalculateCharacter(equipArmorFromInventory(build(14, [['Body of Air', 14]], { equipment: [entry] }), breastplate, 'bp'));
        const penalised = { ...base, buffs: [{ id: 'p', name: 'Item penalty', bonus: -1, type: 'item', selector: 'ac', source: 'custom' }] } as unknown as Character;
        const on = withEffect(penalised, 'Body of Air', 14);
        expect(getAC(on, none)).toBe(getAC(withEffect(base, 'Body of Air', 14), none) - 1);
        // card dell'armatura (pannello Difesa) e anteprima del modale armatura
        expect(getArmorCardAcBonus(base, breastplate)).toBe(4 + 1);
        expect(getArmorCardAcBonus(withEffect(base, 'Body of Air', 14), breastplate)).toBe(0);
        const b = getArmorClassBreakdown(withEffect(base, 'Body of Air', 14), breastplate, { potencyRune: 1 });
        expect([b.armorBonus, b.itemBonus]).toEqual([0, 0]);
        const b0 = getArmorClassBreakdown(base, breastplate, { potencyRune: 1 });
        expect([b0.armorBonus, b0.itemBonus]).toEqual([4, 1]);
        // con la forma: niente 4 + 1 dell'armatura, ma la competenza «Senza armatura» (Esperto) al posto di quella dell'armatura (Esperta, leggera)
        expect(b.total).toBe(10 + b.dex + 14 + 4);
    });

    it('Mountain Stance + Body of Air: il +4 di oggetto della postura sparisce, la perdita di Des della postura resta', () => {
        const none = {} as never;
        const abilityScores = { str: 10, dex: 18, con: 10, int: 10, wis: 10, cha: 10 };
        // la Des si imposta dopo il ricalcolo (getAC la legge dalla scheda; il ricalcolo la ricostruirebbe dai potenziamenti)
        const base = { ...build(14, [['Body of Air', 14], ['Mountain Stance', 1]]), abilityScores } as Character;
        const stance = setStrikeStance(base, 'stance:mountain-stance', true);
        const plain = getAC(base, none);
        const stanceOn = getAC(stance, none);
        const dexLoss = Math.max(0, Math.floor((base.abilityScores.dex - 10) / 2)); // il modificatore di Des, limitato a 0 dalla postura
        expect(dexLoss).toBeGreaterThan(0);
        expect(stanceOn).toBe(plain + 4 - dexLoss);
        expect(getAC({ ...withEffect(stance, 'Body of Air', 14), abilityScores }, none)).toBe(plain - dexLoss);
    });

    it('B1: Mountain Stance con la forma e un\'armatura col tetto +1: la perdita di Des è calcolata sul tetto reale (nessuno), cioè tutta la Des', () => {
        const none = {} as never;
        const breastplate = getArmor().find(a => a.name === 'Breastplate')!;
        const entry = { id: breastplate.id, instanceId: 'bp', name: breastplate.name, bulk: 2 } as unknown as Character['equipment'][number];
        const abilityScores = { str: 10, dex: 18, con: 10, int: 10, wis: 10, cha: 10 };
        const base = build(14, [['Body of Air', 14], ['Mountain Stance', 1]], { equipment: [entry] });
        // La corazza si indossa dopo l'ingresso nella posizione, che richiede di essere senza armatura.
        const wear = (c: Character) => recalculateCharacter(equipArmorFromInventory(c, breastplate, 'bp'));
        const formOnly = { ...withEffect(wear(base), 'Body of Air', 14), abilityScores } as Character;
        const withStance = { ...withEffect(wear(setStrikeStance(base, 'stance:mountain-stance', true)), 'Body of Air', 14), abilityScores } as Character;
        // la forma ignora il tetto del Breastplate (+1): la Des conta +4, la postura la porta a 0 → −4 (con il tetto dell'armatura sarebbe −1)
        expect(getAC(withStance, none)).toBe(getAC(formOnly, none) - 4);
    });

    it('senza bonus di oggetto la CA non cambia; un bonus di circostanza/status resta', () => {
        const none = {} as never;
        const base = build(14, [['Body of Air', 14]]);
        const status = { ...base, buffs: [{ id: 's', name: 'Status AC', bonus: 1, type: 'status', selector: 'ac', source: 'custom' }, { id: 'c', name: 'Circ AC', bonus: 2, type: 'circumstance', selector: 'ac', source: 'custom' }] } as unknown as Character;
        expect(getAC(withEffect(base, 'Body of Air', 14), none)).toBe(getAC(base, none));
        expect(getAC(withEffect(status, 'Body of Air', 14), none)).toBe(getAC(status, none));
    });

    it("l'id è proprio (non collide con altri effetti) e il rango scende mai sotto 14", () => {
        const def = effect('Body of Air');
        expect(getEffectLibrary().filter(e => e.id === def.id)).toHaveLength(1);
        expect(effectItemLevel(def, { rank: 5 })).toBe(14);
    });
});

describe('Lotto 2 impulsi: Thermal Nimbus (freddo o fuoco, valore = livello)', () => {
    const nimbus = 'Thermal Nimbus';

    it('ha una scelta freddo/fuoco e il numero è il livello del creatore', () => {
        const def = effect(nimbus);
        expect(def.rankable && def.rankIsLevel).toBe(true);
        expect(visibleEffectChoices(def, undefined).map(c => c.options.map(o => o.value))).toEqual([['cold', 'fire']]);
    });

    it('scelta «fuoco», livello 10 → resistenza al fuoco 10, nessuna al freddo', () => {
        const eff = withEffect(build(10, [[nimbus, 4]]), nimbus, 10, { thermalNimbus: 'fire' });
        expect(resist(eff, 'fire')).toBe(10);
        expect(resist(eff, 'cold')).toBe(0);
    });

    it('scelta «freddo», livello 10 → resistenza al freddo 10', () => {
        const eff = withEffect(build(10, [[nimbus, 4]]), nimbus, 10, { thermalNimbus: 'cold' });
        expect(resist(eff, 'cold')).toBe(10);
        expect(resist(eff, 'fire')).toBe(0);
    });

    it('con la giunzione di resistenza del fuoco e l\'aura cinetica accesa la resistenza al fuoco sale a 2 × livello (non si somma al ramo base)', () => {
        const junction = { 5: { choice: 'expand_the_portal', junctionIds: ['fire_gate_elemental_resistance'] } };
        const kin = (extra: Partial<Character>) => build(10, [[nimbus, 4]], { classSpecializationId: getClassFeatureByName('Fire Gate')!.id, kineticistJunctions: junction, ...extra } as Partial<Character>);
        const noAura = withEffect(kin({}), nimbus, 10, { thermalNimbus: 'fire' });
        expect(resist(noAura, 'fire')).toBe(10);
        const aura = recalculateCharacter(setSituationToggle(withEffect(kin({}), nimbus, 10, { thermalNimbus: 'fire' }), 'self:effect:kinetic-aura', true));
        expect(resist(aura, 'fire')).toBe(20);
        // senza la giunzione (o con il freddo: la giunzione del fuoco non aggiunge nulla al freddo) il ramo con aura non si applica
        const noJunction = recalculateCharacter(setSituationToggle(withEffect(build(10, [[nimbus, 4]]), nimbus, 10, { thermalNimbus: 'fire' }), 'self:effect:kinetic-aura', true));
        expect(resist(noJunction, 'fire')).toBe(10);
        const cold = recalculateCharacter(setSituationToggle(withEffect(kin({}), nimbus, 10, { thermalNimbus: 'cold' }), 'self:effect:kinetic-aura', true));
        expect(resist(cold, 'cold')).toBe(10);
    });

    it('suggerito con il talento; il selettore parte dal livello della scheda', () => {
        const c = build(10, [[nimbus, 4]]);
        expect(suggested(c)).toContain(nimbus);
        expect(initialEffectRank(effect(nimbus), c)).toBe(10);
    });
});

// Correttivo (revisione): un effetto `rankIsLevel` che il personaggio crea con la propria fonte segue il livello CORRENTE della scheda
// (builder: il livello sale e scende); sotto il livello minimo resta in lista ma non applica regole; chi non ne è il creatore tiene il rango scelto.
describe('Lotto 2 impulsi: il livello segue la scheda per le istanze proprie', () => {
    const nimbus = 'Thermal Nimbus';
    const at = (c: Character, level: number): Character => recalculateCharacter({ ...c, level });

    it('Thermal Nimbus attivato a L10: scheda a L12 → resistenza 12; scheda a L3 (sotto il talento) → nessuna resistenza, effetto ancora presente; di nuovo L10 → 10', () => {
        const on10 = withEffect(build(10, [[nimbus, 4]]), nimbus, 10, { thermalNimbus: 'fire' });
        expect(resist(on10, 'fire')).toBe(10);
        const up = at(on10, 12);
        expect(resist(up, 'fire')).toBe(12);
        const down = at(up, 3);
        expect(resist(down, 'fire')).toBe(0);
        expect(down.activeEffects).toHaveLength(1);
        expect(resist(at(down, 10), 'fire')).toBe(10);
    });

    it('Spike Skin attivato a L10 e scheda a L14 → 10; a L7 (sotto il talento di 8° livello) → niente', () => {
        const c = withEffect(build(10, [['Spike Skin', 8]]), 'Spike Skin');
        expect(resist(at(c, 14), 'physical')).toBe(10);
        expect(resist(at(c, 7), 'physical')).toBe(0);
    });

    it('chi non possiede il talento (effetto scelto a mano) tiene il rango scelto, anche se il livello cambia', () => {
        const hand = withEffect(build(12), 'Spike Skin', 14);
        expect(resist(hand, 'physical')).toBe(10);
        expect(resist(at(hand, 20), 'physical')).toBe(10);
    });

    it('un effetto ricevuto da un alleato (fromAlly) tiene il livello offerto', () => {
        const c = build(12, [['Spike Skin', 8]]);
        const received = { ...on('Spike Skin', 14), fromAlly: { uid: 'u1', key: 'k', name: 'Mario' } } as ActiveEffect;
        expect(resist(recalculateCharacter(activateEffect(c, received)), 'physical')).toBe(10);
    });

    it('Aura Junction (Water) del cinetista con la giunzione: segue il livello scheda; a L4 (sotto il 5°) non dà nulla', () => {
        const junction = { 5: { choice: 'expand_the_portal', junctionIds: ['water_gate_aura_junction'] } };
        const kin = (level: number) => build(level, [], { kineticistGateMode: 'single', kineticistJunctions: junction } as Partial<Character>);
        const c = withEffect(kin(8), 'Aura Junction (Water)', 8);
        expect(resist(c, 'fire')).toBe(4);
        expect(resist(at(c, 12), 'fire')).toBe(6);
        expect(resist(at(c, 4), 'fire')).toBe(0);
    });
});

describe('Lotto 2 impulsi: nomi italiani', () => {
    it('ogni voce ha un nome italiano', async () => {
        await loadContentTranslations();
        for (const name of ['Fresh Produce', "Ocean's Balm", 'Spike Skin', 'Kindle Inner Flames', "Orchard's Endurance", 'Thermal Nimbus', 'Body of Air']) {
            expect(effectNameIt(effect(name)), name).toBeTruthy();
        }
    });
});
