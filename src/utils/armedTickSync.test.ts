import { afterEach, describe, expect, it } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character, EquippedItem } from '../types';
import { ancestries, classes } from '../data';
import { getGear, getWeapons } from '../data/pf2e-loader';
import { getEffectLibrary } from '../data/effectLibrary';
import { it as itDict } from '../i18n/it';
import { buildSpellRollData } from '../components/desktop/spells/buildSpellRollData';
import { toggleItemInvestment } from '../components/desktop/InvestToggleLogic';
import { getSpells } from '../data/pf2e-loader';
import { recalculateCharacter } from './characterRecalculator';
import { activateEffect } from './effectActivation';
import { movedToSection } from './inventoryData';
import { getOptionalRollModifiers, listOptionalRollModifiers, type OptionalRollModifier } from './situationalEffects';
import { applyArmedModifiers, beginWeaponWindow, clearArmedModifiers, finishCastModifiers, getArmedModifiers, scopedModifierId, setArmedModifier, syncWeaponScope } from './optionalRollStore';
import { resetArmedTickSync, syncArmedTicks } from './armedTickSync';
import { setSituationToggle } from './situationalToggles';
import { stowWeaponCopy, wieldExistingWeapon } from './weaponInventory';
import { getEquippedStrikeItems } from './strikeData';
import { buildWeaponStrikeViews } from './weaponStrikeView';
import { itemKey } from './equipmentInstance';

/* Una spunta accesa il cui oggetto non è più dov'era (riposto, tolto, non più investito) restava accesa senza una casella: finiva sul
 * tiro seguente. Gli identificativi finiscono con la posizione della regola tra quelle attive, quindi anche un cambio che non la
 * riguarda poteva lasciarla orfana. La scheda riallinea le spunte accese a ogni cambio del personaggio (useSpentEffects.ts). */

const item = (name: string) => getWeapons().find(w => w.name === name) ?? getGear().find(g => g.name === name)!;
const entry = (name: string, extra: Partial<EquippedItem>): EquippedItem => ({ id: item(name).id, instanceId: `i-${name}`, name, bulk: 0, ...extra } as EquippedItem);
const sheet = (equipment: EquippedItem[], extra: Partial<Character> = {}): Character => recalculateCharacter({
    ...createEmptyCharacter(), id: 'pg-uno', level: 20, ancestryId: ancestries.find(a => a.name === 'Human')!.id,
    classId: classes.find(c => c.name === 'Fighter')!.id, equipment, ...extra,
} as Character);
const wielded = (name: string, extra: Partial<EquippedItem> = {}) => entry(name, { wielded: { hands: 1 }, ...extra });
const tickOf = (character: Character, selector: string, source: string): OptionalRollModifier => {
    const tick = getOptionalRollModifiers(character, selector).find(m => m.source === source);
    if (!tick) throw new Error(`nessuna spunta di ${source} su ${selector}`);
    return tick;
};
/** Il personaggio cambia sulla scheda aperta: la scheda riallinea le spunte accese, come fa l'hook a ogni cambio */
const open = (character: Character) => { syncArmedTicks(character); return character; };
/** La carta di un'arma come la vede la finestra dei dadi: la sua chiave e le spunte delle sue viste (in mischia e da lancio) */
const card = (character: Character, weaponName: string) => {
    const found = getEquippedStrikeItems(character, getWeapons()).find(i => i.weaponData.name === weaponName);
    if (!found) throw new Error(`nessuna carta di ${weaponName}`);
    const views = buildWeaponStrikeViews(character, found.weaponData, found as unknown as EquippedItem, found.isTwoHanded, () => '');
    return { scope: itemKey(found), ticks: [...(views.view.optionalModifiers ?? []), ...(views.thrown?.optionalModifiers ?? [])] };
};
const onCard = (character: Character, weaponName: string, source: string): OptionalRollModifier => {
    const tick = card(character, weaponName).ticks.find(m => m.source === source);
    if (!tick) throw new Error(`sulla carta di ${weaponName} manca la spunta di ${source}: ${card(character, weaponName).ticks.map(m => m.source).join(', ')}`);
    return tick;
};
const change = (character: Character, update: (c: Character) => Character) => open(recalculateCharacter(update(character)));
const stow = (character: Character, name: string) => change(character, c => ({ ...c, equipment: c.equipment.map(e => (e.name === name ? movedToSection(e, 'stowed', 'zaino') : e)) }));

afterEach(() => { clearArmedModifiers(); resetArmedTickSync(); });

describe('spunte accese e oggetti che non ci sono più', () => {
    it('arma riposta: la spunta si spegne e il tiro seguente non la somma', () => {
        const before = open(sheet([wielded('Spellcutter')]));
        setArmedModifier(tickOf(before, 'will', 'Spellcutter'), true);
        stow(before, 'Spellcutter');
        expect(getArmedModifiers()).toEqual([]);
        expect(applyArmedModifiers('will', 10).modifier).toBe(10);
    });

    it('oggetto indossato tolto: la spunta si spegne', () => {
        const before = open(sheet([entry('Nostalgic Pot', { worn: true })]));
        setArmedModifier(tickOf(before, 'will', 'Nostalgic Pot'), true);
        change(before, c => ({ ...c, equipment: [] }));
        expect(getArmedModifiers()).toEqual([]);
    });

    it('investitura tolta: la spunta si spegne', () => {
        const before = open(sheet([wielded('Fiendbreaker (Heroic)', { invested: true })]));
        setArmedModifier(tickOf(before, 'skill-religion', 'Fiendbreaker (Heroic)'), true);
        change(before, c => {
            const result = toggleItemInvestment(c, 'i-Fiendbreaker (Heroic)');
            if (result.status !== 'toggled') throw new Error(result.status);
            return result.character;
        });
        expect(getArmedModifiers()).toEqual([]);
    });

    it('un cambio che sposta la spunta nell’elenco non la lascia orfana: resta accesa, con la sua casella', () => {
        const before = open(sheet([wielded('Spellcutter')]));
        const armed = tickOf(before, 'will', 'Spellcutter');
        setArmedModifier(armed, true);
        // un effetto della libreria con delle regole: nell'elenco delle regole attive viene prima degli oggetti
        const effect = getEffectLibrary().find(e => e.name === 'Spell Effect: Heroism') ?? getEffectLibrary().find(e => /Heroism/.test(e.name))!;
        const after = change(before, c => activateEffect(c, { id: 'eff-1', effectId: effect.id } as never));
        const offered = tickOf(after, 'will', 'Spellcutter');
        expect(offered.id).not.toBe(armed.id);
        expect(getArmedModifiers().filter(m => m.source === 'Spellcutter').map(m => m.id)).toEqual([offered.id]);
        expect(applyArmedModifiers('will', 10).modifier).toBe(14);
    });

    it('la spunta che resta prende il numero di adesso (runa di potenza cambiata)', () => {
        const before = open(sheet([wielded('Soulcutter', { runes: { potencyRune: 3 } })]));
        setArmedModifier(tickOf(before, 'will', 'Soulcutter'), true);
        change(before, c => ({ ...c, equipment: [{ ...c.equipment[0], runes: { potencyRune: 2 } }] }));
        expect(getArmedModifiers().map(m => m.bonus)).toEqual([2]);
    });

    it('un cambio che non la riguarda (PF) non la tocca', () => {
        const before = open(sheet([wielded('Spellcutter')]));
        setArmedModifier(tickOf(before, 'ac', 'Spellcutter'), true);
        change(before, c => ({ ...c, hitPoints: { ...c.hitPoints, current: 3 } }));
        expect(getArmedModifiers().map(m => m.source)).toEqual(['Spellcutter']);
    });

    it('aprendo un’altra scheda nessuna spunta resta accesa, neppure con lo stesso oggetto', () => {
        const first = open(sheet([wielded('Spellcutter')]));
        setArmedModifier(tickOf(first, 'ac', 'Spellcutter'), true);
        open(sheet([wielded('Spellcutter')], { id: 'pg-due' }));
        expect(getArmedModifiers()).toEqual([]);
    });

    it('vale per ogni spunta, non solo per quelle degli oggetti: condizione tolta, spunta spenta', () => {
        const before = open(sheet([], { conditions: [{ id: 'deafened' }] } as Partial<Character>));
        const tick = listOptionalRollModifiers(before).find(m => m.source === 'Deafened' && m.selectors.includes('skill-*'))!;
        setArmedModifier(tick, true);
        change(before, c => ({ ...c, conditions: [] }));
        expect(getArmedModifiers()).toEqual([]);
    });

    // Il Pugno ha una spunta presa dall'elenco della scheda (il veleno delle Fasce dell'Anfisbena), con la posizione nell'identificativo
    const handwraps = () => open(recalculateCharacter(setSituationToggle(sheet([entry('Amphisbaena Handwraps', { worn: true, invested: true })]), 'twin-venom-strike', true)));

    it('sulla carta di un’arma: dopo un cambio che sposta l’elenco la spunta resta accesa sulla sua casella e la finestra la tiene', () => {
        const before = handwraps();
        const armed = onCard(before, 'Fist', 'Amphisbaena Handwraps');
        setArmedModifier(armed, true);
        const effect = getEffectLibrary().find(e => e.name === 'Spell Effect: Heroism') ?? getEffectLibrary().find(e => /Heroism/.test(e.name))!;
        const after = change(before, c => activateEffect(c, { id: 'eff-1', effectId: effect.id } as never));
        const shown = onCard(after, 'Fist', 'Amphisbaena Handwraps');
        expect(shown.id).not.toBe(armed.id);
        expect(getArmedModifiers().map(m => m.id)).toEqual([shown.id]);
        beginWeaponWindow(card(after, 'Fist').scope, card(after, 'Fist').ticks);
        expect(getArmedModifiers().map(m => m.id)).toEqual([shown.id]);
    });

    it('sulla carta di un’arma: se la fonte non c’è più la spunta si spegne', () => {
        const before = handwraps();
        setArmedModifier(onCard(before, 'Fist', 'Amphisbaena Handwraps'), true);
        change(before, c => ({ ...c, equipment: [] }));
        expect(getArmedModifiers()).toEqual([]);
    });

    // QA E1-6: accesa sulla carta, «Riponi», impugnata di nuovo: la spunta tornava accesa, anche se nel frattempo il bonus non valeva
    const sequences: Array<[string, string, string[]]> = [
        ['Deflecting Branch', 'Backswing', []],
        ['Oathbow', 'Oathbow', ['target:oathbow']],
    ];
    it.each(sequences)('%s: spunta «%s» sulla carta, «Riponi», impugnata di nuovo: è spenta', (weaponName, source, toggles) => {
        const base = sheet([wielded(weaponName)]);
        const before = open(toggles.length ? recalculateCharacter(toggles.reduce((c, atom) => setSituationToggle(c, atom, true), base)) : base);
        const armed = onCard(before, weaponName, source);
        setArmedModifier(armed, true);
        const key = `i-${weaponName}`;
        const stowed = change(before, c => ({ ...c, equipment: stowWeaponCopy(c.equipment, key) }));
        expect(getArmedModifiers()).toEqual([]);
        const again = change(stowed, c => ({ ...c, equipment: wieldExistingWeapon(c.equipment, item(weaponName).id, 1)! }));
        expect(onCard(again, weaponName, source).id).toBe(armed.id);
        expect(getArmedModifiers()).toEqual([]);
    });

    it('sulla carta: la riga del bersaglio spenta toglie anche la spunta del suo d6, che non torna accesa riaccendendola', () => {
        const before = open(recalculateCharacter(setSituationToggle(sheet([wielded('Oathbow')]), 'target:oathbow', true)));
        setArmedModifier(onCard(before, 'Oathbow', 'Oathbow'), true);
        const off = change(before, c => setSituationToggle(c, 'target:oathbow', false));
        expect(getArmedModifiers()).toEqual([]);
        change(off, c => setSituationToggle(c, 'target:oathbow', true));
        expect(getArmedModifiers()).toEqual([]);
    });

    it('sulla carta: un cambio che non riguarda la spunta non la tocca, né quella di un’altra arma', () => {
        const before = open(sheet([wielded('Deflecting Branch'), wielded('Spellcutter')]));
        setArmedModifier(onCard(before, 'Deflecting Branch', 'Backswing'), true);
        const hurt = change(before, c => ({ ...c, hitPoints: { ...c.hitPoints, current: 5 } }));
        change(hurt, c => ({ ...c, equipment: stowWeaponCopy(c.equipment, 'i-Spellcutter') }));
        expect(getArmedModifiers().map(m => m.source)).toEqual(['Backswing']);
    });

    it('la finestra di un’arma non riaggancia la spunta a quella vicina che ne ha preso il numero', () => {
        const tick = (position: number, condition: string): OptionalRollModifier =>
            ({ id: scopedModifierId('spada', `item:x:FlatModifier:${position}`), name: 'X', source: 'X', bonus: 1, bonusType: 'status', selectors: ['damage'], conditions: [condition] });
        setArmedModifier(tick(5, 'seconda'), true);
        syncWeaponScope('spada', [tick(5, 'prima'), tick(6, 'seconda')]);
        expect(getArmedModifiers().map(m => [m.id, m.conditions])).toEqual([[tick(6, 'seconda').id, ['seconda']]]);
    });

    // La carta sparita porta via anche una spunta che le sue viste rifatte non elencano (aggiunta dalla finestra durante il Colpo)
    it('una carta sparita spegne tutte le sue spunte, anche quelle che le sue viste non elencano; quelle di altre finestre restano', () => {
        const before = open(sheet([wielded('Deflecting Branch')]));
        const made = (scope: string): OptionalRollModifier => ({ id: scopedModifierId(scope, 'fatta-a-mano'), name: 'A mano', source: 'A mano', bonus: 1, bonusType: 'status', selectors: ['damage'], conditions: [] });
        setArmedModifier(made('i-Deflecting Branch'), true);
        setArmedModifier(made('spell:inno'), true);
        change(before, c => ({ ...c, equipment: stowWeaponCopy(c.equipment, 'i-Deflecting Branch') }));
        expect(getArmedModifiers().map(m => m.id)).toEqual([made('spell:inno').id]);
    });

    it('le spunte che esistono solo nella finestra di un incantesimo finiscono con la finestra', () => {
        const heal = getSpells().find(s => s.name === 'Heal')!;
        const character = open(sheet([wielded('Staff of Healing')], { classId: classes.find(c => c.name === 'Cleric')!.id }));
        const { spellData } = buildSpellRollData({
            character, spell: heal, heightenedLevel: 3, castSource: 'slot', variantActions: { [heal.id]: 2 }, focusSpellIdSet: new Set(), language: 'it',
            mainStats: { keyAbility: 'wis', keyMod: 4, spellAttack: 9, spellDC: 19 }, t: k => (itDict as Record<string, string>)[k] ?? k, getName: s => s.name,
            spellRequiresAttackRoll: () => false, bloodragerCastDrained: () => undefined,
        });
        const general = new Set(listOptionalRollModifiers(character).map(m => m.id));
        const windowOnly = (spellData.optionalModifiers ?? []).filter(m => !general.has(m.id) && !m.id.startsWith('weapon:'));
        expect(windowOnly.map(m => m.source)).toContain('Staff of Healing');
        for (const tick of windowOnly) setArmedModifier(tick, true);
        finishCastModifiers();
        expect(getArmedModifiers()).toEqual([]);
    });
});
