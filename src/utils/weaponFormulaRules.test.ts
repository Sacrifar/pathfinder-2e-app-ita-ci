/**
 * Formule `@weapon.*` nelle regole dei talenti e degli effetti: il valore (dadi dell'arma, dadi di striking, potenza) si legge dall'arma del
 * Colpo, nel punto in cui il Colpo e' noto (getWeaponOptionalModifiers); fuori da un Colpo la regola resta inerte e non si applica mai al buio.
 * Fang Sharpener (Goblin 1, Lost Omens Character Guide): «Whenever you score a critical hit with your jaws unarmed attack, your target takes
 * 1 persistent bleed damage per weapon damage die» (FlatModifier critical, damageType bleed, value `@weapon.system.damage.dice`; il testo Foundry
 * dice solo «bleed damage», vale il libro): sanguinamento PERSISTENTE, un promemoria con il numero, mai nel totale del tiro.
 */
import { describe, expect, it } from 'vitest';
import { createEmptyCharacter, type Character, type CharacterFeat } from '../types';
import { ancestries } from '../data';
import { getFeats, getHeritages, getWeapons } from '../data/pf2e-loader';
import { getDeities } from '../data/deities';
import { getClassIdByName } from '../data/classMetadata';
import { recalculateCharacter } from './characterRecalculator';
import { getRequiredDedications } from './dedicationRequirements';
import { getRuleGrantedStrikes } from './grantedUnarmedStrikes';
import { getWeaponOptionalModifiers, mergePersistentReminders } from './weaponOptionalModifiers';
import type { OptionalRollModifier } from './situationalEffects';
import { collectSituationalEffects, getOptionalRollModifiers, listOptionalRollModifiers } from './situationalEffects';
import { setSituationToggle } from './situationalToggles';
import { resolveWeaponFormula, usesWeaponFormula } from './weaponFormula';
import { getFistWeapon } from './fistStrike';
import { getClassFeatureStrikeFlat } from './classFeatureStrikes';
import { calculateWeaponDamage } from './pf2e-math';
import { buildPredicateWeapon } from './weaponOptionalModifiers';
import { weaponAtomOutcome } from './weaponPredicateFilter';

const featEntry = (name: string, slotType: CharacterFeat['slotType'] = 'ancestry'): CharacterFeat => {
    const f = getFeats().find(x => x.name === name);
    if (!f) throw new Error(`feat ${name} not found`);
    return { featId: f.rawId || f.id, level: Number(f.level) || 1, source: slotType === 'class' ? 'class' : 'ancestry', slotType };
};
const goblin = (heritage: string, level: number, feats: string[]): Character => {
    const a = ancestries.find(x => x.name === 'Goblin')!;
    const h = getHeritages().find(x => x.name === heritage)!;
    return recalculateCharacter({ ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level, ancestryId: a.id, heritageId: h.id, feats: feats.map(n => featEntry(n)) } as Character);
};
const jaws = (c: Character) => getRuleGrantedStrikes(c).find(w => w.id.endsWith('-jaws'))!;
const strikingRune = (rune: string | undefined) => (rune ? ({ strikingRune: rune } as never) : undefined);
const ticksOf = (c: Character, weapon: Parameters<typeof getWeaponOptionalModifiers>[1], source: string, rune?: string) =>
    getWeaponOptionalModifiers(c, weapon, strikingRune(rune), undefined, 'k').filter(m => m.source === source);

/** La voce di classe del talento, preceduta dalla Dedizione che un talento d'archetipo richiede: senza, il talento non ha effetto e la prova sarebbe vuota. */
const withDedication = (f: ReturnType<typeof getFeats>[number]): CharacterFeat[] => {
    const [dedication] = f.traits.includes('archetype') && !f.name.endsWith(' Dedication') ? getRequiredDedications(f) : [];
    return [...(dedication ? [featEntry(dedication, 'class')] : []), featEntry(f.name, 'class')];
};

/** Personaggio di livello 20 col solo talento (e la sua Dedizione; classe e ascendenza dai suoi tratti, altrimenti Guerriero) e le spunte del talento accese. */
const withFeat = (name: string, level = 20): Character => {
    const f = getFeats().find(x => x.name === name)!;
    const traits = (f.traits ?? []).map(t => t.toLowerCase());
    const anc = ancestries.find(a => traits.includes(a.name.toLowerCase()));
    let c = recalculateCharacter({ ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level, ancestryId: anc?.id, feats: withDedication(f) } as Character);
    for (const g of collectSituationalEffects(c).groups) if (g.toggle && g.effects.some(e => e.source.name === name)) c = recalculateCharacter(setSituationToggle(c, g.toggle, true));
    return c;
};
const longsword = () => getWeapons().find(w => w.name === 'Longsword')!;
const rune = (strikingRune?: string, potencyRune?: number) => ({ strikingRune, potencyRune } as never);
const ticks = (c: Character, weapon: Parameters<typeof getWeaponOptionalModifiers>[1], source: string, runes?: unknown) =>
    getWeaponOptionalModifiers(c, weapon, runes as never, undefined, 'k').filter(m => m.source === source);

describe('altre regole `@weapon.*` dei talenti: la stessa strada, un dado di arma alla volta', () => {
    it('Undead Slayer (Dhampir 5): +1 per dado dell\'arma contro i non morti (condizione sul bersaglio), 1 dado senza rune, 2 con striking', () => {
        const c = withFeat('Undead Slayer');
        // il livello 5 del talento: due spunte (non morti, vampiri), la prima con 1 dado
        expect(ticks(c, longsword(), 'Undead Slayer').map(m => [m.bonus, m.conditions])).toEqual([[1, ['target:mode:undead']], [2, ['target:mode:undead', 'target:trait:vampire']]]);
        expect(ticks(c, longsword(), 'Undead Slayer', rune('striking')).map(m => m.bonus)).toEqual([2, 4]);
        expect(ticks(c, longsword(), 'Undead Slayer', rune('majorStriking')).map(m => m.bonus)).toEqual([4, 8]);
    });

    it('Undead Slayer: contro i vampiri il valore raddoppia (AdjustModifier multiply 2 con target:trait:vampire): una seconda spunta, alternativa alla prima', () => {
        const c = withFeat('Undead Slayer');
        const [undead, vampire] = ticks(c, longsword(), 'Undead Slayer', rune('striking'));
        expect(vampire.name).toBe('Undead Slayer (×2)');
        expect(vampire.bonus).toBe(undead.bonus * 2);
        expect(vampire.bonusType).toBe(undead.bonusType);
        // le due non si sommano: armare una spegne l'altra
        expect(undead.exclusiveWith).toContain(vampire.id);
        expect(vampire.exclusiveWith).toContain(undead.id);
    });

    it('un talento sopra il livello del personaggio non dà nulla (Undead Slayer e` di livello 5)', () => {
        expect(ticks(withFeat('Undead Slayer', 4), longsword(), 'Undead Slayer')).toHaveLength(0);
        expect(ticks(withFeat('Undead Slayer', 5), longsword(), 'Undead Slayer')).toHaveLength(2);
    });

    it('con la progressione automatica i dadi dell\'arma vengono dal livello (4, 12, 19: striking 1, 2, 3)', () => {
        const base = withFeat('Undead Slayer');
        const dice = (level: number) => ticks({ ...base, level, variantRules: { automaticBonusProgression: true } } as Character, longsword(), 'Undead Slayer')[0].bonus;
        expect([dice(5), dice(12), dice(19)]).toEqual([2, 3, 4]);
    });

    it('Quietus Strikes (Duskwalker 9): 1 o 2 secondo la potenza (`runes.potency`), con la rune e con la progressione automatica', () => {
        const c = withFeat('Quietus Strikes');
        const undead = (r?: unknown) => ticks(c, longsword(), 'Quietus Strikes', r).find(m => m.conditions.includes('target:mode:undead'))!.bonus;
        expect([undead(), undead(rune(undefined, 1)), undead(rune(undefined, 2)), undead(rune(undefined, 3))]).toEqual([1, 1, 1, 2]);
        const abp = { ...c, level: 16, variantRules: { ...c.variantRules, automaticBonusProgression: true } } as Character;
        expect(ticks(abp, longsword(), 'Quietus Strikes').find(m => m.conditions.includes('target:mode:living'))!.bonus).toBe(2);
    });

    it('Ivy Playhouse Strike: un valore negativo (-1 per dado) passa i filtri e resta negativo', () => {
        const c = withFeat('Ivy Playhouse Strike');
        expect(ticks(c, longsword(), 'Ivy Playhouse Strike', rune('striking')).map(m => m.bonus)).toEqual([-2]);
    });

    it('Commitment to Justice: 3 per dado (moltiplicatore), con la spunta del talento accesa', () => {
        const c = withFeat('Commitment to Justice');
        expect(ticks(c, longsword(), 'Commitment to Justice').map(m => m.bonus)).toEqual([3]);
        expect(ticks(c, longsword(), 'Commitment to Justice', rune('greaterStriking')).map(m => m.bonus)).toEqual([9]);
    });

    it('da un effetto di libreria acceso, senza predicato (Serene Mutagen minore, 5xgapIXn5DwbXHKh): -1 per dado ai danni dei Colpi si applica da solo al danno base, non e\' una spunta', () => {
        const base = recalculateCharacter({ ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level: 20 } as Character);
        const c = recalculateCharacter({ ...base, activeEffects: [{ id: 'e1', effectId: '5xgapIXn5DwbXHKh' }] } as Character);
        const mutagen = (m: { source: string }) => /Serene Mutagen/.test(m.source);
        // nessuna spunta opzionale, su nessuna arma
        expect(getWeaponOptionalModifiers(c, longsword(), rune('striking'), undefined, 'k').filter(mutagen)).toHaveLength(0);
        expect(getWeaponOptionalModifiers(c, getFistWeapon(c) as never, undefined, undefined, 'k').filter(mutagen)).toHaveLength(0);
        // ... ma il danno base cala di 1 per dado dell'arma (2 dadi con striking: -2), a effetto spento no
        const flat = (ch: Character, damageDice: number, strikingBonus: number) =>
            getClassFeatureStrikeFlat(ch, { name: 'Longsword', traits: [], range: null, damageDice, strikingBonus });
        expect([flat(c, 1, 0), flat(c, 2, 1), flat(c, 4, 3)]).toEqual([-1, -2, -4]);
        expect(flat(base, 2, 1)).toBe(0);
        // e il danno che la scheda mostra e tira (pf2e-math) lo contiene: stessa spada, con e senza l'effetto
        const damageOf = (ch: Character) => calculateWeaponDamage(ch, longsword(), false, { runes: { strikingRune: 'striking' } });
        expect([damageOf(base), damageOf(c)]).toEqual(['2d8 + 9', '2d8 + 7']);
    });

    it('un selettore di gruppo (Crossbow Crack Shot: balestre) vale solo per le armi di quel gruppo', () => {
        // Guns & Gears Remastered p. 111: prima ricarica del round, prossimo Colpo con quella balestra impugnata.
        const crossbow = getWeapons().find(w => w.name === 'Crossbow')!;
        const held = recalculateCharacter({ ...withFeat('Crossbow Crack Shot'), equipment: [{
            id: crossbow.id, name: crossbow.name, bulk: crossbow.bulk, instanceId: 'k', quantity: 1, wielded: { hands: 2 },
        }] });
        expect(ticks(held, crossbow, 'Crossbow Crack Shot')).toHaveLength(0);
        const c = recalculateCharacter(setSituationToggle(held, 'crossbow-crack-shot', true));
        expect(ticks(c, crossbow, 'Crossbow Crack Shot').map(m => m.bonus)).toEqual([1]);
        expect(getWeaponOptionalModifiers(c, crossbow, undefined, undefined, 'other').filter(m => m.source === 'Crossbow Crack Shot')).toHaveLength(0);
        expect(ticks(c, longsword(), 'Crossbow Crack Shot')).toHaveLength(0);
    });

    it('la spunta del talento spenta: nessun tick (Commitment to Justice non e\' mai sempre attivo)', () => {
        const f = getFeats().find(x => x.name === 'Commitment to Justice')!;
        const c = recalculateCharacter({ ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level: 20, feats: withDedication(f) } as Character);
        expect(ticks(c, longsword(), 'Commitment to Justice')).toHaveLength(0);
    });

    it('un `@weapon` che la scheda non conosce (Burn It!: `@weapon.level`) non da mai un tick, mai con un valore 0', () => {
        const c = withFeat('Burn It!');
        expect(getWeaponOptionalModifiers(c, longsword(), undefined, undefined, 'k').filter(m => m.source === 'Burn It!')).toHaveLength(0);
    });

    it('i talenti con un tick proprio per arma (Advantageous Assault, Dual-Handed Assault) non ne hanno un secondo generico', () => {
        const twoHand = getWeapons().find(w => (w.traits ?? []).some(t => /^two-hand-d\d+$/.test(t)))!;
        for (const [name, weapon, hands] of [['Advantageous Assault', longsword(), 1], ['Dual-Handed Assault', twoHand, 1]] as const) {
            const mods = getWeaponOptionalModifiers(withFeat(name), weapon, rune('striking'), undefined, 'k', { hands }).filter(m => m.source === name || m.name.startsWith(name));
            expect(mods.length).toBeGreaterThan(0);
            expect(mods.every(m => m.id.includes('fighter:'))).toBe(true);
        }
    });

    it('fuori da un Colpo nessun talento con `@weapon` da una spunta: liste generali e tiri non di Colpo', () => {
        for (const name of ['Undead Slayer', 'Commitment to Justice', 'Ivy Playhouse Strike']) {
            const c = withFeat(name);
            expect(listOptionalRollModifiers(c).filter(m => m.source === name)).toHaveLength(0);
            expect(getOptionalRollModifiers(c, 'damage').filter(m => m.source === name)).toHaveLength(0);
            expect(getOptionalRollModifiers(c, 'skill-athletics').filter(m => m.source === name)).toHaveLength(0);
        }
    });
});

describe('la regola di un\'arma (Chaplain\'s Cudgel) vale solo per quell\'arma', () => {
    const cudgel = () => getWeapons().find(w => w.name === "Chaplain's Cudgel")!;
    const equipped = (): Character => {
        const w = cudgel();
        // l'«inchino» richiede una divinita' (`disabledIf: not deity`)
        const deity = getDeities().find(d => d.sanctification?.modal === 'must')!;
        const c = recalculateCharacter({ ...createEmptyCharacter(), classId: getClassIdByName('Cleric')!, level: 10, deityId: deity.id, equipment: [{ id: w.id, name: w.name, bulk: 0, wielded: { hands: 1 } }] } as Character);
        // le due spunte dell'arma, accese (inchino a un potere superiore, incantesimo a due azioni)
        return recalculateCharacter(['chaplains-cudgel:bow-to-a-higher-power', 'chaplains-cudgel:two-action-spell'].reduce((ch, t) => setSituationToggle(ch, t, true), c));
    };
    const cudgelTicks = (c: Character, weapon: Parameters<typeof getWeaponOptionalModifiers>[1]) =>
        getWeaponOptionalModifiers(c, weapon, rune('striking'), undefined, 'k').filter(m => m.source === "Chaplain's Cudgel");

    it('con il Cudgel impugnato: la spunta compare sul Cudgel, non sul pugno ne\' sulla spada lunga', () => {
        const c = equipped();
        // +1 per dado dell'arma con striking = 2 (1d6 + 1 striking), bonus di stato (la regola dice `type: status`)
        expect(cudgelTicks(c, cudgel()).map(m => [m.bonus, m.bonusType, m.selectors.includes('damage')])).toEqual([[2, 'status', true]]);
        expect(cudgelTicks(c, getFistWeapon(c) as never)).toHaveLength(0);
        expect(cudgelTicks(c, longsword())).toHaveLength(0);
        // l'atomo `item:id:` non e' una condizione da confermare
        expect(cudgelTicks(c, cudgel()).every(m => m.conditions.every(a => !a.startsWith('item:id:')))).toBe(true);
    });
});

describe('Drake Rifle: il danno persistente «1d4 + un dado per dado dell\'arma» e` UN promemoria, mai nel totale', () => {
    const rifle = (name: string) => getWeapons().find(w => w.name === name)!;
    const equippedRifle = (name: string): Character => {
        const w = rifle(name);
        return recalculateCharacter({ ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level: 12, equipment: [{ id: w.id, name: w.name, bulk: 0, wielded: { hands: 2 } }] } as Character);
    };
    const mods = (name: string, runes?: unknown) => getWeaponOptionalModifiers(equippedRifle(name), rifle(name), runes as never, undefined, 'k').filter(m => m.source === name);

    it('fuoco con striking (2 dadi): un solo promemoria sul critico «+1d4+2 persistent fire», senza valore, dadi ne\' tipo da sommare', () => {
        const [m, ...rest] = mods('Drake Rifle (Fire)', rune('striking'));
        expect(rest).toHaveLength(0);
        expect([m.bonus, m.dice, m.damageType, m.critical]).toEqual([0, undefined, undefined, true]);
        expect(m.degreeNote).toBe("+1d4+2 persistent fire damage on a critical hit, taken at the end of the target's turns: not part of this roll's total");
        expect(m.degreeNoteIt).toContain('+1d4+2 danni persistenti da fuoco con un colpo critico');
    });

    it('senza rune (1 dado) e col tipo di ogni fucile: +1d4+1, acido per quello acido', () => {
        expect(mods('Drake Rifle (Fire)')[0].degreeNote).toContain('+1d4+1 persistent fire damage');
        expect(mods('Drake Rifle (Acid)', rune('greaterStriking'))[0].degreeNote).toContain('+1d4+3 persistent acid damage');
    });
});

describe('Chimera\'s Claw (testa di drago): il piatto persistente numerico e\' un promemoria, mai nel totale', () => {
    const claw = () => getWeapons().find(w => w.name === "Chimera's Claw")!;
    it('«+2 persistent poison» come promemoria sui colpi non critici (la regola e` `critical: false`), nessun valore da sommare', () => {
        const w = claw();
        const c = recalculateCharacter({ ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level: 12, equipment: [{ id: w.id, name: w.name, bulk: 0, wielded: { hands: 1 }, ruleChoices: { chimerasClaw: 'dragon-head' } }] } as Character);
        const mods = getWeaponOptionalModifiers(c, w, undefined, undefined, 'k').filter(m => m.source === w.name && m.degreeNote);
        expect(mods).toHaveLength(1);
        const [m] = mods;
        expect([m.bonus, m.dice, m.damageType, m.critical]).toEqual([0, undefined, undefined, false]);
        // vale solo sui colpi non critici: nessun raddoppio da mostrare
        expect(m.degreeNote).toBe("+2 persistent poison damage, taken at the end of the target's turns: not part of this roll's total");
        expect(m.degreeNoteIt).toBe('+2 danni persistenti da veleno, subiti a fine turno del bersaglio: non fanno parte del totale di questo tiro');
        // le altre teste non lo hanno
        const cat = recalculateCharacter({ ...c, equipment: [{ ...c.equipment[0], ruleChoices: { chimerasClaw: 'cat-head' } }] } as Character);
        expect(getWeaponOptionalModifiers(cat, w, undefined, undefined, 'k').filter(x => x.source === w.name && x.degreeNote)).toHaveLength(0);
    });
});

describe('mergePersistentReminders: il critico raddoppia i persistenti che valgono su ogni colpo, non quelli «solo sul critico»', () => {
    const piece = (extra: Partial<OptionalRollModifier>): OptionalRollModifier => ({ id: 'p', name: 'Arma', bonus: 0, bonusType: 'untyped', selectors: ['damage'], conditions: [], source: 'Arma', persistent: true, ...extra });

    // Revisione F1: sul critico si tira UNA volta il persistente e il totale si moltiplica (Player Core, «Doubling and Halving Damage»), non si raddoppiano i dadi: la nota dice ×2 / ×3
    it('su ogni colpo (nessun flag critico): «+1d4+2 … (×2 con un colpo critico)», tiro a parte che moltiplica', () => {
        const [m] = mergePersistentReminders([piece({ persistentDice: '1d4', damageType: 'fire' }), piece({ id: 'q', bonus: 2 })], 'fire');
        expect(m.degreeNote).toContain('+1d4+2 persistent fire damage (×2 on a critical hit');
        expect(m.degreeNoteIt).toContain('+1d4+2 danni persistenti da fuoco (×2 con un colpo critico');
        expect([m.bonus, m.dice, m.damageType]).toEqual([0, undefined, undefined]);
        expect(m.persistentRoll).toEqual({ base: '1d4+2', multiplies: true, damageType: 'fire', criticalOnly: false, nonCriticalOnly: false });
    });

    it('su ogni colpo: la nota dice anche il Triplo (×3), in inglese e in italiano', () => {
        const [m] = mergePersistentReminders([piece({ persistentDice: '1d4', damageType: 'fire' }), piece({ id: 'q', bonus: 2 })], 'fire');
        expect(m.degreeNote).toContain('(×2 on a critical hit, ×3 with Triple)');
        expect(m.degreeNoteIt).toContain('(×2 con un colpo critico, ×3 con il Triplo)');
    });

    it('solo sul critico: nessun raddoppio (e` gia\' il suo effetto critico)', () => {
        const [m] = mergePersistentReminders([piece({ persistentDice: '1d4', damageType: 'fire', critical: true }), piece({ id: 'q', bonus: 2, critical: true })], 'fire');
        expect(m.degreeNote).toBe("+1d4+2 persistent fire damage on a critical hit, taken at the end of the target's turns: not part of this roll's total");
    });

    it('solo se non critico: nessun raddoppio ne\' menzione del critico; il tipo manca → quello dell\'arma', () => {
        const [m] = mergePersistentReminders([piece({ bonus: 3, critical: false })], 'acid');
        expect(m.degreeNote).toBe("+3 persistent acid damage, taken at the end of the target's turns: not part of this roll's total");
    });
});

describe('Pivot Strike: `item:base:staff` e\' falso per un Colpo senz\'armi, non sconosciuto', () => {
    it('il pugno non riceve la spunta del bastone; un bastone si', () => {
        const c = withFeat('Pivot Strike');
        const staff = getWeapons().find(w => w.baseItem === 'staff')!;
        expect(ticks(c, getFistWeapon(c) as never, 'Pivot Strike')).toHaveLength(0);
        expect(ticks(c, staff, 'Pivot Strike').length).toBeGreaterThan(0);
    });

    it('la modifica e\' limitata al Colpo senz\'armi: un\'arma comune senza base item resta «sconosciuto»', () => {
        const c = withFeat('Pivot Strike');
        const fist = buildPredicateWeapon(c, getFistWeapon(c) as never, undefined);
        expect(weaponAtomOutcome('item:base:staff', fist)).toBe('fail');
        const custom = { name: 'Arma strana', traits: [], range: null, category: 'martial' };
        expect(weaponAtomOutcome('item:base:staff', custom)).toBe('unknown');
        // il nome uguale prova comunque: un Colpo senz'armi che si chiama come la base resta «pass»
        expect(weaponAtomOutcome('item:base:fist', { ...fist, name: 'Fist' })).toBe('pass');
    });
});

describe('guardia: ogni sorgente con `@weapon` compare al massimo una volta per arma e regola', () => {
    const weaponsToTry = () => {
        const byGroup = (g: string) => getWeapons().find(w => String(w.group).toLowerCase() === g)!;
        return [longsword(), byGroup('crossbow'), byGroup('firearm'), getWeapons().find(w => w.baseItem === 'staff')!];
    };
    const dupesOf = (c: Character, source: string, out: string[]) => {
        const fist = getFistWeapon(c) as never;
        for (const w of [...weaponsToTry(), fist]) {
            for (const hands of [1, 2] as const) {
                const seen = new Set<string>();
                for (const m of getWeaponOptionalModifiers(c, w, rune('striking'), undefined, 'k', { hands }).filter(x => x.source === source || x.name.startsWith(source))) {
                    const sig = `${m.id}|${m.bonus}|${m.critical}|${m.conditions.join('&')}|${m.selectors.join(',')}`;
                    if (seen.has(sig)) out.push(`${source} su ${(w as { name: string }).name}: ${sig}`);
                    seen.add(sig);
                }
            }
        }
    };

    it('talenti: nessuna spunta due volte (stesso id, valore, condizioni e selettori) su spada, balestra, arma da fuoco, bastone e pugno (Strangle, Loose Cannon e i selettori di gruppo compresi)', () => {
        const dupes: string[] = [];
        for (const f of getFeats()) {
            const hit = ((f.rules ?? []) as Array<Record<string, unknown>>).filter(r => r.key === 'FlatModifier' && usesWeaponFormula(r.value));
            if (hit.length === 0) continue;
            dupesOf(withFeat(f.name), f.name, dupes);
        }
        expect(dupes).toEqual([]);
    });

    it('armi e oggetti: ogni arma con una regola `@weapon` non da spunte a un\'altra arma e non le ripete su se stessa', () => {
        const dupes: string[] = [];
        const owners = getWeapons().filter(w => ((w.rules ?? []) as Array<Record<string, unknown>>).some(r => r.key === 'FlatModifier' && usesWeaponFormula(r.value)));
        expect(owners.length).toBeGreaterThan(0);
        for (const w of owners) {
            const c = recalculateCharacter({ ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level: 20, equipment: [{ id: w.id, name: w.name, bulk: 0, wielded: { hands: 1 } }] } as Character);
            dupesOf(c, w.name, dupes);
            for (const other of weaponsToTry().filter(o => o.id !== w.id)) {
                if (getWeaponOptionalModifiers(c, other, rune('striking'), undefined, 'k').some(m => m.source === w.name)) dupes.push(`${w.name} compare su ${other.name}`);
            }
        }
        expect(dupes).toEqual([]);
    });
});

describe('resolveWeaponFormula', () => {
    it('sostituisce i dadi, lo striking e la potenza; un token che la scheda non conosce lascia la formula non risolta (mai 0)', () => {
        expect(resolveWeaponFormula('@weapon.system.damage.dice', { damageDice: 3 })).toBe('3');
        expect(resolveWeaponFormula('2*@weapon.system.damage.dice', { damageDice: 2 })).toBe('2*2');
        expect(resolveWeaponFormula('min(1+@weapon.system.runes.striking,4)', { damageDice: 3, strikingBonus: 2 })).toBe('min(1+2,4)');
        expect(resolveWeaponFormula('ternary(gte(@weapon.system.runes.potency,3),2,1)', { damageDice: 1, potency: 3 })).toBe('ternary(gte(3,3),2,1)');
        expect(resolveWeaponFormula('max(floor(@weapon.level/4), 1)', { damageDice: 1 })).toBeUndefined();
        expect(resolveWeaponFormula('@weapon.system.splashDamage.value', { damageDice: 1 })).toBeUndefined();
        expect(usesWeaponFormula('@weapon.system.damage.dice')).toBe(true);
        expect(usesWeaponFormula(2)).toBe(false);
    });
});

describe('Fang Sharpener: sanguinamento sul critico pari ai dadi dell\'arma', () => {
    const c = goblin('Razortooth Goblin', 20, ['Fang Sharpener']);

    it('1, 2 e 3 dadi (fauci 1d8 senza rune, con striking, con striking maggiore): promemoria solo-critico «N sanguinamento persistente», mai un numero nel totale', () => {
        for (const [rune, dice] of [[undefined, 1], ['striking', 2], ['greaterStriking', 3]] as const) {
            const [m, ...rest] = ticksOf(c, jaws(c), 'Fang Sharpener', rune);
            expect(rest).toHaveLength(0);
            expect(m.critical).toBe(true);
            expect(m.selectors).toContain('damage');
            // persistente: nessun valore, nessun dado, nessun tipo di danno da sommare al tiro; il numero sta nella nota (EN e IT)
            expect([m.bonus, m.dice, m.damageType]).toEqual([0, undefined, undefined]);
            // il numero e' gia' moltiplicato per i dadi dell'arma (nessun «per dado»), e «solo sul critico» e' il suo effetto critico: non si raddoppia
            expect(m.degreeNote).toBe(`+${dice} persistent bleed damage on a critical hit, taken at the end of the target's turns: not part of this roll's total`);
            expect(m.degreeNoteIt).toBe(dice === 1
                ? '+1 danno persistente da sanguinamento con un colpo critico, subito a fine turno del bersaglio: non fa parte del totale di questo tiro'
                : `+${dice} danni persistenti da sanguinamento con un colpo critico, subiti a fine turno del bersaglio: non fanno parte del totale di questo tiro`);
        }
    });

    it('con la progressione automatica i dadi vengono dal livello (striking 1/2/3 a 4/12/19), senza rune', () => {
        const dice = (level: number) => {
            const abp = { ...goblin('Razortooth Goblin', level, ['Fang Sharpener']), variantRules: { automaticBonusProgression: true } } as Character;
            return ticksOf(abp, jaws(abp), 'Fang Sharpener')[0].degreeNote!.match(/^\+(\d+) /)![1];
        };
        expect([dice(3), dice(4), dice(12), dice(19)]).toEqual(['1', '2', '3', '4']);
    });

    it('anche le fauci Irongut (slug irongut-jaws, 1d4); mai su un\'altra arma', () => {
        const iron = goblin('Irongut Goblin', 5, ['Fang Sharpener']);
        expect(ticksOf(iron, jaws(iron), 'Fang Sharpener')).toHaveLength(1);
        const longsword = getWeapons().find(w => w.name === 'Longsword')!;
        expect(ticksOf(c, longsword, 'Fang Sharpener')).toHaveLength(0);
    });

    it('senza il talento non c\'è nulla; sotto il suo livello nemmeno', () => {
        expect(ticksOf(goblin('Razortooth Goblin', 5, []), jaws(goblin('Razortooth Goblin', 5, [])), 'Fang Sharpener')).toHaveLength(0);
    });

    it('fuori da un Colpo la regola resta inerte: nessuna spunta nelle liste generali, mai con un valore 0', () => {
        expect(listOptionalRollModifiers(c).filter(m => m.source === 'Fang Sharpener')).toHaveLength(0);
        expect(getOptionalRollModifiers(c, 'damage').filter(m => m.source === 'Fang Sharpener')).toHaveLength(0);
        expect(getOptionalRollModifiers(c, 'skill-athletics').filter(m => m.source === 'Fang Sharpener')).toHaveLength(0);
    });
});
