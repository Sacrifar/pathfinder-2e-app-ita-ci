/**
 * Gli effetti con la scelta dell'arma nel selettore (`{item|flags…rulesSelections.<flag>}-damage`): la scelta è l'`instanceId` di una voce di inventario e l'effetto vale
 * per il Colpo di quella voce, e solo per quello.
 */
import { describe, it, expect, afterEach } from 'vitest';
import { createEmptyCharacter, type Character, type EquippedItem } from '../types';
import { ancestries } from '../data';
import { getFeats, getWeapons } from '../data/pf2e-loader';
import { getEffectLibrary, type EffectDef } from '../data/effectLibrary';
import { getClassIdByName } from '../data/classMetadata';
import { recalculateCharacter } from './characterRecalculator';
import { createActiveEffect, defaultEffectChoices, effectChoicesComplete } from './effectInstances';
import { activateEffect } from './effectActivation';
import { hasWeaponChoice, withWeaponOptions } from './weaponChoiceEffects';
import { buildWeaponStrikeViews } from './weaponStrikeView';
import { getEquippedStrikeItems, getStrikeLine } from './strikeData';
import { persistentStrikeButtons } from './persistentStrikeRolls';
import { listOptionalRollModifiers } from './situationalEffects';
import { clearArmedModifiers } from './optionalRollStore';
import { HANDWRAPS_ID, FIST_WEAPON_ID } from './fistStrike';

afterEach(() => clearArmedModifiers());

const weaponNamed = (name: string) => {
    const w = getWeapons().find(x => x.name === name);
    if (!w) throw new Error(`weapon ${name} not found`);
    return w;
};
const entry = (name: string, instanceId: string, extra: Partial<EquippedItem> = {}): EquippedItem => {
    const w = weaponNamed(name);
    return { id: w.id, instanceId, name: w.name, bulk: 0, quantity: 1, wielded: { hands: 1 }, ...extra } as unknown as EquippedItem;
};
const make = (equipment: EquippedItem[], level = 12): Character => recalculateCharacter({
    ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level, ancestryId: ancestries.find(a => a.name === 'Human')!.id, equipment,
} as Character);

const effectNamed = (name: string): EffectDef => {
    const def = getEffectLibrary().find(e => e.name === name);
    if (!def) throw new Error(`effect ${name} not in the library`);
    return def;
};
/** La versione di un cuore magico come la salva l'interfaccia: il riferimento al compendio */
const item = (name: string) => `Compendium.pf2e.equipment-srd.Item.${name}`;

/** Accende l'effetto sull'arma `instanceId`, con le altre scelte date (le restanti: il primo valore, come propone la finestra) */
const switchOn = (c: Character, name: string, instanceId: string, picks: Record<string, string> = {}, rank?: number): Character => {
    const def = effectNamed(name);
    for (const [flag, value] of Object.entries(picks)) {
        if (!def.choices.some(x => x.flag === flag && x.options.some(o => o.value === value))) throw new Error(`${name}: ${flag}=${value} non è tra le scelte`);
    }
    const choices = { ...defaultEffectChoices(def), ...picks };
    for (const choice of def.choices) if (choice.weapon) choices[choice.flag] = instanceId;
    const effect = createActiveEffect(def, `fx-${name}`, { choices, ...(rank !== undefined ? { rank } : {}) });
    return recalculateCharacter({ ...c, activeEffects: [...(c.activeEffects ?? []), effect] });
};

/** Il Colpo come lo mostra la scheda */
const strike = (c: Character, instanceId: string) => {
    const item = getEquippedStrikeItems(c, getWeapons()).find(i => ((i as { instanceId?: string }).instanceId ?? i.id) === instanceId);
    if (!item) throw new Error(`no Strike for ${instanceId}`);
    return { item, ...buildWeaponStrikeViews(c, item.weaponData, item as unknown as EquippedItem, false, () => '').view };
};
const signature = (c: Character, instanceId: string): string => {
    const v = strike(c, instanceId);
    return JSON.stringify({
        attack: v.attackBonus, damage: v.damage, dice: v.extraTypedDice, flat: v.extraTypedDamage, type: v.item.weaponData.damageType,
        mods: (v.optionalModifiers ?? []).map(m => [m.name, m.dice, m.bonus, m.persistentRoll?.base, m.splash]),
        notes: (v.outcomeNotes ?? []).map(n => n.text),
    });
};
const buttons = (c: Character, instanceId: string) => persistentStrikeButtons(strike(c, instanceId).optionalModifiers ?? []).map(b => `${b.kind} ${b.formula} ${b.damageType}`);
const ticks = (c: Character, instanceId: string, source: string) => (strike(c, instanceId).optionalModifiers ?? []).filter(m => m.source === source);

describe('effetti con la scelta dell\'arma: valgono per l\'arma scelta e solo per quella', () => {
    const CANDIDATES = ['Longsword', 'Dagger', 'Composite Longbow', 'Crossbow', 'Club'];
    const defs = () => getEffectLibrary().filter(hasWeaponChoice);

    it('la libreria ha le voci con la scelta dell\'arma', () => {
        expect(defs().length).toBeGreaterThanOrEqual(45);
    });

    /** Effetti che chiedono un'arma con una runa o un tratto particolare: provati a parte qui sotto; quelli sui soli attacchi senz'armi in weaponChoiceEffects.lasciatiFuori.test.ts */
    const PROVED_APART = new Set(['Conduct Energy', 'Energizing Rune', 'Drop of Convergent Waters', 'Mutate Weapon']);

    it('ogni voce cambia il Colpo dell\'arma scelta e lascia uguale la sua copia', () => {
        const all = make(CANDIDATES.map(n => entry(n, n)), 20);
        // Una scheda per tipo d'arma, con due copie: «-a» riceve l'effetto, «-b» no
        const sheets = new Map<string, { sheet: Character; before: Map<string, string> }>();
        const sheetOf = (name: string) => {
            const known = sheets.get(name) ?? (() => {
                const sheet = make([entry(name, `${name}-a`), entry(name, `${name}-b`)], 20);
                return { sheet, before: new Map([`${name}-a`, `${name}-b`].map(id => [id, signature(sheet, id)])) };
            })();
            sheets.set(name, known);
            return known;
        };
        const wrong: string[] = [];
        for (const def of defs().filter(d => !PROVED_APART.has(d.name))) {
            const name = withWeaponOptions(def, all, 'en', 'gone').choices.find(c => c.weapon)!.options[0]?.value;
            if (!name) { wrong.push(`${def.name}: nessuna arma proposta`); continue; }
            const { sheet: base, before } = sheetOf(name);
            const filled = withWeaponOptions(def, base, 'en', 'gone');
            const weaponChoice = filled.choices.find(c => c.weapon)!;
            const pick = `${name}-a`;
            const choices = { ...defaultEffectChoices(filled), [weaponChoice.flag]: pick };
            if (!effectChoicesComplete(filled, choices)) { wrong.push(`${def.name}: scelte incomplete`); continue; }
            const on = switchOn(base, def.name, pick);
            const twin = `${name}-b`;
            if (signature(on, pick) === before.get(pick)) wrong.push(`${def.name}: l'arma scelta non cambia`);
            if (signature(on, twin) !== before.get(twin)) wrong.push(`${def.name}: cambia anche l'altra arma`);
        }
        expect(wrong).toEqual([]);
    }, 240_000);

    it('nessuna voce con la scelta dell\'arma mette righe nel pannello situazionale', () => {
        const base = make([entry('Longsword', 'sword')], 20);
        const before = listOptionalRollModifiers(base).map(m => m.name).sort();
        const extra: string[] = [];
        for (const def of defs()) {
            const after = listOptionalRollModifiers(switchOn(base, def.name, 'sword')).filter(m => m.selectors.every(s => s === 'attack' || s === 'damage' || s.includes('{')));
            for (const m of after) if (!before.includes(m.name)) extra.push(`${def.name}: ${m.name}`);
        }
        expect(extra).toEqual([]);
    });
});

describe('cuori magici: il danno persistente è un pulsante sull\'arma scelta', () => {
    const base = () => make([entry('Longsword', 'sword'), entry('Dagger', 'knife'), entry('Composite Longbow', 'bow')]);

    it.each([
        ['Sanguine Fang - Weapon', 'sanguine-fang', 'Sanguine Fang', '1d4'],
        ['Sanguine Fang - Weapon', 'sanguine-fang', 'Sanguine Fang (Greater)', '1d6'],
        ['Sanguine Fang - Weapon', 'sanguine-fang', 'Sanguine Fang (Major)', '2d6'],
        ['Thorn Triad - Weapon', 'thorn-triad', 'Thorn Triad', '1d4'],
        ['Thorn Triad - Weapon', 'thorn-triad', 'Thorn Triad (Major)', '1d8'],
    ])('%s (%s: %s) → %s sanguinamento persistente', (name, flag, grade, dice) => {
        const on = switchOn(base(), name, 'sword', { [flag]: item(grade) });
        expect(buttons(on, 'sword')).toEqual([`base ${dice} bleed`, `critical ${dice} bleed`, `triple ${dice} bleed`]);
        expect(buttons(on, 'knife')).toEqual([]);
        expect(strike(on, 'sword').damage).toBe(strike(base(), 'sword').damage);
    });

    // Treasure Vault (Remastered) p. 124 e la description: 1d6, superiore 2d6, maggiore 3d6 (l'effetto Foundry dice 1, 1, 2)
    it.each([
        ['Beastmaster\'s Sigil', '1d6'],
        ['Beastmaster\'s Sigil (Greater)', '2d6'],
        ['Beastmaster\'s Sigil (Major)', '3d6'],
    ])('Sigillo del Signore delle Bestie (%s): %s di sanguinamento solo con un critico, da confermare (bersaglio adiacente all\'evocato)', (grade, dice) => {
        const on = switchOn(base(), 'Beastmaster\'s Sigil - Ranged Weapon', 'bow', { 'beastmasters-sigil': item(grade) });
        expect(buttons(on, 'bow')).toEqual([`criticalOnly ${dice} bleed`]);
        expect(ticks(on, 'bow', 'Beastmaster\'s Sigil - Ranged Weapon').map(m => m.conditions)).toEqual([['adjacent-sigil-summon']]);
    });

    it('Cristallo di Brina: 1d4 freddo nel danno di ogni Colpo con quell\'arma', () => {
        const on = switchOn(base(), 'Rime Crystal - Weapon', 'sword', { 'rime-crystal': item('Rime Crystal') });
        expect(strike(on, 'sword').damage).toContain('+1d4');
        expect(strike(on, 'sword').extraTypedDice).toContainEqual({ damageType: 'cold', dice: '1d4' });
        expect(strike(on, 'knife').damage).toBe(strike(base(), 'knife').damage);
    });

    it('l\'arma rimossa dall\'inventario: la scelta resta salvata e non fa niente', () => {
        const on = switchOn(base(), 'Rime Crystal - Weapon', 'sword');
        const gone = recalculateCharacter({ ...on, equipment: on.equipment.filter(e => e.instanceId !== 'sword') });
        expect(gone.activeEffects?.[0].choices?.rimeCrystalWeapon).toBe('sword');
        expect(signature(gone, 'knife')).toBe(signature(base(), 'knife'));
        const back = recalculateCharacter({ ...gone, equipment: on.equipment });
        expect(strike(back, 'sword').extraTypedDice).toContainEqual({ damageType: 'cold', dice: '1d4' });
    });
});

describe('bonus, rune e tipo di danno dell\'arma scelta', () => {
    const base = (extra: Partial<EquippedItem> = {}) => make([entry('Longsword', 'sword', extra), entry('Dagger', 'knife'), entry('Club', 'club')]);
    const attackOf = (c: Character, id: string) => strike(c, id).attackBonus;

    it('Mutageno del Sangue di Guerra (superiore): +3 di oggetto, non si somma alla runa di potenza', () => {
        const plain = switchOn(base(), 'War Blood Mutagen (Greater)', 'sword');
        expect(attackOf(plain, 'sword') - attackOf(base(), 'sword')).toBe(3);
        expect(attackOf(plain, 'knife')).toBe(attackOf(base(), 'knife'));
        const runed = base({ runes: { potencyRune: 2 } as EquippedItem['runes'] });
        expect(attackOf(switchOn(runed, 'War Blood Mutagen (Greater)', 'sword'), 'sword') - attackOf(runed, 'sword')).toBe(1);
    });

    it('Moneta Valorosa: +1 di circostanza a colpire e al danno', () => {
        const on = switchOn(base(), 'Valorous Coin', 'sword');
        expect(attackOf(on, 'sword') - attackOf(base(), 'sword')).toBe(1);
        const flat = (d: string) => Number(/([+-]\d+)$/.exec(d.replace(/\s/g, ''))?.[1] ?? 0);
        expect(flat(strike(on, 'sword').damage) - flat(strike(base(), 'sword').damage)).toBe(1);
    });

    it('Moneta Valorosa: PF temporanei pari al livello quando si accende', () => {
        const def = effectNamed('Valorous Coin');
        const effect = createActiveEffect(def, 'fx-coin', { choices: { ...defaultEffectChoices(def), [def.choices.find(c => c.weapon)!.flag]: 'sword' } });
        expect(recalculateCharacter(activateEffect(base(), effect)).hitPoints?.temporary).toBe(12);
    });

    it('Ondata dell\'Arma di grado 5: +1 a colpire e 2d6 spirituale', () => {
        const on = switchOn(base(), 'Weapon Surge', 'sword', {}, 5);
        expect(attackOf(on, 'sword') - attackOf(base(), 'sword')).toBe(1);
        expect(strike(on, 'sword').extraTypedDice).toContainEqual({ damageType: 'spirit', dice: '2d6' });
    });

    it('Shillelagh: la mazza diventa +1 di colpo potente; il terzo dado è una spunta', () => {
        const on = switchOn(base(), 'Shillelagh', 'club');
        expect(attackOf(on, 'club') - attackOf(base(), 'club')).toBe(1);
        expect(strike(on, 'club').damage).toContain('2d6');
        expect(ticks(on, 'club', 'Shillelagh').map(m => m.dice)).toEqual(['1d6']);
        expect(attackOf(on, 'sword')).toBe(attackOf(base(), 'sword'));
    });

    it('Furia del Sole: 1d4 fuoco e 1 spirituale', () => {
        const on = switchOn(base(), 'Sun\'s Fury', 'sword');
        expect(strike(on, 'sword').extraTypedDice).toContainEqual({ damageType: 'fire', dice: '1d4' });
        expect(strike(on, 'sword').extraTypedDamage).toContainEqual({ damageType: 'spirit', value: 1 });
    });

    it('Arma dell\'Araldo: il danno dell\'arma diventa spirituale, con 2d4 spirituale in più', () => {
        const on = switchOn(base(), 'Herald\'s Weapon', 'sword');
        expect(strike(on, 'sword').item.weaponData.damageType).toBe('spirit');
        expect(strike(on, 'sword').extraTypedDice).toContainEqual({ damageType: 'spirit', dice: '2d4' });
        expect(strike(on, 'knife').item.weaponData.damageType).toBe('piercing');
    });

    it('Contrappeso Possente: danno contundente pari ai dadi dell\'arma', () => {
        const runed = base({ runes: { strikingRune: 'greaterStriking' } as EquippedItem['runes'] });
        const on = switchOn(runed, 'Mighty Counterweight', 'sword');
        expect(strike(on, 'sword').extraTypedDamage).toContainEqual({ damageType: 'bludgeoning', value: 3 });
    });

    it('Conduct Energy: con la runa conduttrice, 1d8 del tipo scelto e 1d8 persistente solo con un critico', () => {
        const runed = base({ runes: { propertyRunes: ['conducting'] } as unknown as EquippedItem['runes'] });
        const on = switchOn(runed, 'Conduct Energy', 'sword', { damageType: 'fire' });
        expect(strike(on, 'sword').extraTypedDice).toContainEqual({ damageType: 'fire', dice: '1d8' });
        expect(buttons(on, 'sword')).toEqual(['criticalOnly 1d8 fire']);
    });

    it('Runa Energizzante: proposta solo l\'arma che ce l\'ha, 1d8 del tipo scelto', () => {
        const runed = base({ runes: { propertyRunes: ['energizing'] } as unknown as EquippedItem['runes'] });
        const choice = withWeaponOptions(effectNamed('Energizing Rune'), runed, 'en', 'gone').choices.find(c => c.weapon)!;
        expect(choice.options.map(o => o.value)).toEqual(['sword']);
        const on = switchOn(runed, 'Energizing Rune', 'sword', { energyType: 'cold' });
        expect(strike(on, 'sword').extraTypedDice).toContainEqual({ damageType: 'cold', dice: '1d8' });
    });

    it('Pietra del Rancore (superiore): +5 contro il bersaglio, come spunta', () => {
        const on = switchOn(base(), 'Grudgestone', 'sword', { grudgestone: item('Grudgestone (Greater)') });
        expect(ticks(on, 'sword', 'Grudgestone').map(m => m.bonus)).toEqual([5]);
        expect(ticks(on, 'knife', 'Grudgestone')).toEqual([]);
    });

    it('Pietra dell\'Uccisore: una sola condizione, il tratto scelto', () => {
        const on = switchOn(base(), 'Slayer\'s Stone', 'sword', { 'slayers-stone': 'dragon' });
        expect(ticks(on, 'sword', 'Slayer\'s Stone').map(m => [m.dice, m.conditions])).toEqual([['1d6', ['target:trait:dragon']]]);
    });

    it('Tossina della Coda: veleno persistente pari al livello', () => {
        expect(buttons(switchOn(base(), 'Tail Toxin', 'sword'), 'sword')).toEqual(['base 12 poison', 'critical 12 poison', 'triple 12 poison']);
    });

    it('Fiamme Funerarie: il fuoco persistente è un pulsante, non dado nel danno', () => {
        const on = switchOn(base(), 'Funeral Flames', 'club', {}, 3);
        expect(strike(on, 'club').damage).not.toContain('2d6');
        // Lo infligge il Congedo dopo il colpo, non il Colpo: nessun importo ×2 o ×3, né per il fuoco né per quello contro i non morti
        expect(buttons(on, 'club')).toEqual(['base 2d6 fire', 'base 2d8 fire']);
        expect(ticks(on, 'club', 'Funeral Flames').map(m => m.degreeNote).join(' ')).not.toContain('×2');
        expect(attackOf(on, 'club') - attackOf(base(), 'club')).toBe(1);
    });

    it('Fiamme Funerarie su un\'arma Misericordiosa: il fuoco resta, lo infligge il Congedo e non l\'arma', () => {
        const merciful = make([entry('Club', 'club', { runes: { potencyRune: 1, propertyRunes: ['merciful'] } } as Partial<EquippedItem>)]);
        expect(buttons(switchOn(merciful, 'Funeral Flames', 'club', {}, 3), 'club')).toEqual(['base 2d6 fire', 'base 2d8 fire']);
    });

    it('Disarmare (successo): -2 a colpire solo con l\'arma indebolita', () => {
        const on = switchOn(base(), 'Disarm (Success)', 'sword');
        expect(attackOf(on, 'sword') - attackOf(base(), 'sword')).toBe(-2);
        expect(attackOf(on, 'knife')).toBe(attackOf(base(), 'knife'));
    });

    it('Cartuccia Energizzata: il danno diventa del tipo scelto, il persistente è un pulsante del solo critico', () => {
        const c = make([entry('Crossbow', 'xbow'), entry('Dagger', 'knife')]);
        const on = switchOn(c, 'Energized Cartridge', 'xbow', { energy: 'fire' });
        expect(strike(on, 'xbow').item.weaponData.damageType).toBe('fire');
        expect(buttons(on, 'xbow')).toEqual(['criticalOnly 1d6 fire']);
        expect(buttons(on, 'knife')).toEqual([]);
    });

    it('Sangue della Mano Sinistra: 1d4 veleno persistente', () => {
        expect(buttons(switchOn(base(), 'Left-Hand Blood', 'sword'), 'sword')).toEqual(['base 1d4 poison', 'critical 1d4 poison', 'triple 1d4 poison']);
    });

    it.each([
        ['Weapon Surge', {}, ['sanctified']],
        ['Herald\'s Weapon', {}, ['sanctified']],
        ['Funeral Flames', {}, ['versatile-fire']],
    ] as Array<[string, Record<string, string>, string[]]>)('%s aggiunge il tratto alla sola arma scelta', (name, picks, traits) => {
        const on = switchOn(base(), name, 'club', picks);
        for (const trait of traits) {
            expect(strike(on, 'club').item.weaponData.traits).toContain(trait);
            expect(strike(on, 'knife').item.weaponData.traits).not.toContain(trait);
        }
    });

    it('Bagliore Prezioso: il materiale scelto sulla sola arma scelta', () => {
        const material = effectNamed('Precious Gleam').choices.find(c => !c.weapon)!;
        const value = material.options[0].value;
        const on = switchOn(base(), 'Precious Gleam', 'sword', { [material.flag]: value });
        expect(strike(on, 'sword').item.weaponData.materials).toContain(value);
        expect(strike(on, 'knife').item.weaponData.materials ?? []).not.toContain(value);
    });

    it('Sangue e Spirito: sacro o sacrilego come scelto col talento', () => {
        const feat = getFeats().find(f => f.name === 'Blood and Spirit')!;
        for (const pick of ['holy', 'unholy']) {
            const c = recalculateCharacter({ ...base(), feats: [{ featId: feat.rawId || feat.id, level: 5, source: 'ancestry', choices: [pick] }] } as Character);
            const traits = strike(switchOn(c, 'Blood and Spirit', 'sword'), 'sword').item.weaponData.traits;
            expect(traits).toContain(pick);
            expect(traits).not.toContain(pick === 'holy' ? 'unholy' : 'holy');
        }
    });

    it('Armamenti Celestiali: la specializzazione critica sulla sola arma scelta', () => {
        const wizard = recalculateCharacter({ ...base(), classId: getClassIdByName('Wizard')! });
        const on = switchOn(wizard, 'Celestial Armaments', 'sword');
        const critSpec = (c: Character, id: string) => getStrikeLine(c, getEquippedStrikeItems(c, getWeapons()).find(i => (i as { instanceId?: string }).instanceId === id)!,
            { t: (k: string) => k, language: 'en' } as unknown as Parameters<typeof getStrikeLine>[2]).critSpecEffect;
        expect(critSpec(on, 'sword')).toBeTruthy();
        expect(critSpec(wizard, 'sword')).toBeFalsy();
        expect(critSpec(on, 'knife')).toBeFalsy();
    });

    it('le Fasciature dei Colpi Potenti valgono per i Colpi senz\'armi, non per le armi', () => {
        const c = make([entry('Longsword', 'sword'), { id: HANDWRAPS_ID, instanceId: 'wraps', name: 'Handwraps of Mighty Blows', bulk: 0, quantity: 1, invested: true } as unknown as EquippedItem]);
        const on = switchOn(c, 'Rime Crystal - Weapon', 'wraps');
        expect(strike(on, FIST_WEAPON_ID).extraTypedDice).toContainEqual({ damageType: 'cold', dice: '1d4' });
        expect(strike(on, 'sword').damage).toBe(strike(c, 'sword').damage);
    });
});
