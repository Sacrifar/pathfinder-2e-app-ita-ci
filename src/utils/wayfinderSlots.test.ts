/**
 * Pietre dell'eone incastonate nel Trovastrada (fix-investiti-2). Regole dalla description del Wayfinder:
 * «An invested aeon stone slotted in a wayfinder also grants its resonant power. If you have more than one wayfinder with an invested
 * aeon stone on your person at a given time, destructive interference from their resonance prevents you from gaining benefits from any of them»;
 * «You invest a wayfinder and the aeon stone within it simultaneously, and they count as only one item toward your investiture limit».
 * Bi-Resonant Wayfinder: due posti senza interferenza, «count as two items». Wayfinderfinder: non tiene pietre.
 */
import { describe, expect, it } from 'vitest';
import { createEmptyCharacter, type Character, type EquippedItem } from '../types';
import { getGear, getSpellById } from '../data/pf2e-loader';
import { getClassIdByName } from '../data/classMetadata';
import { recalculateCharacter } from './characterRecalculator';
import { initializeSpellcastingForClass } from './spellcastingInitializer';
import { getItemGrantedSpellEntries } from './itemGrantedSpellList';
import { countInvestedItems } from './grantedItemsActive';
import { getActiveRules } from './activeRules';
import { resonanceOf, setWayfinderStone, stonesIn } from './wayfinderSlots';
import { toggleItemInvestment } from '../components/desktop/InvestToggleLogic';

const item = (name: string, key: string, extra: Partial<EquippedItem> = {}): EquippedItem => {
    const found = getGear().find(i => i.name === name);
    expect(found, name).toBeDefined();
    return { id: found!.id, instanceId: key, name, bulk: 0, quantity: 1, invested: true, ...extra } as EquippedItem;
};
const build = (equipment: EquippedItem[], className = 'Wizard'): Character =>
    recalculateCharacter(initializeSpellcastingForClass({ ...createEmptyCharacter(), classId: getClassIdByName(className)!, level: 12, equipment } as Character));
const spells = (c: Character) => getItemGrantedSpellEntries(c).map(e => getSpellById(e.spellId)?.name).filter(n => n !== 'Light');
const status = (c: Character, key: string) => resonanceOf(c.equipment, c.equipment.find(i => i.instanceId === key)!);

const CRESCENT = 'Aeon Stone (Crescent)'; // Interdizione risonante, a volontà
const QUARTZ = 'Aeon Stone (Clear Quartz Octagon)'; // Rammendare risonante

describe('pietre dell\'eone nel Trovastrada', () => {
    it('senza Trovastrada la pietra non ha il potere risonante; incastonata in un Trovastrada investito sì', () => {
        const alone = build([item(CRESCENT, 'stone')]);
        expect(status(alone, 'stone')).toBe('not-slotted');
        expect(spells(alone)).toEqual([]);
        const slotted = build([item(CRESCENT, 'stone', { affixedTo: 'wf' }), item('Wayfinder', 'wf')]);
        expect(status(slotted, 'stone')).toBe('active');
        expect(spells(slotted)).toEqual(['Forbidding Ward']);
    });

    it('Trovastrada o pietra non investiti: niente potere risonante', () => {
        expect(status(build([item(CRESCENT, 'stone', { affixedTo: 'wf' }), item('Wayfinder', 'wf', { invested: false })]), 'stone')).toBe('not-invested');
        const stoneOut = build([item(CRESCENT, 'stone', { affixedTo: 'wf', invested: false }), item('Wayfinder', 'wf')]);
        expect(status(stoneOut, 'stone')).toBe('not-invested');
        expect(spells(stoneOut)).toEqual([]);
    });

    it('un Trovastrada tiene una pietra sola: la seconda resta fuori (la prima dell\'inventario vale)', () => {
        const c = build([item(CRESCENT, 'a', { affixedTo: 'wf' }), item(QUARTZ, 'b', { affixedTo: 'wf' }), item('Wayfinder', 'wf')]);
        expect([status(c, 'a'), status(c, 'b')]).toEqual(['active', 'no-room']);
        expect(spells(c)).toEqual(['Forbidding Ward']);
    });

    it('Trovastrada Birisonante: due posti, nessuna interferenza fra le sue due pietre', () => {
        const c = build([item(CRESCENT, 'a', { affixedTo: 'bi' }), item(QUARTZ, 'b', { affixedTo: 'bi' }), item('Bi-Resonant Wayfinder', 'bi')]);
        expect([status(c, 'a'), status(c, 'b')]).toEqual(['active', 'active']);
        expect(spells(c)).toEqual(['Forbidding Ward', 'Mending']);
    });

    it('due Trovastrada con una pietra investita ciascuno: interferenza, nessun potere risonante', () => {
        const c = build([
            item(CRESCENT, 'a', { affixedTo: 'wf1' }), item('Wayfinder', 'wf1'),
            item(QUARTZ, 'b', { affixedTo: 'wf2' }), item('Vanishing Wayfinder', 'wf2'),
        ]);
        expect([status(c, 'a'), status(c, 'b')]).toEqual(['interference', 'interference']);
        expect(spells(c)).not.toContain('Forbidding Ward');
        expect(spells(c)).not.toContain('Mending');
        // il secondo Trovastrada senza pietra investita non disturba
        const calm = build([
            item(CRESCENT, 'a', { affixedTo: 'wf1' }), item('Wayfinder', 'wf1'),
            item(QUARTZ, 'b', { affixedTo: 'wf2', invested: false }), item('Vanishing Wayfinder', 'wf2'),
        ]);
        expect(status(calm, 'a')).toBe('active');
    });

    it('interferenza: nessun beneficio da quei Trovastrada e dalle loro pietre (né righe né regole), ma restano negli investiti', () => {
        const interfering = [
            item('Aeon Stone (Eastern Star)', 'a', { affixedTo: 'wf1' }), item('Wayfinder', 'wf1'),
            item('Aeon Stone (Dusty Rose Prism)', 'b', { affixedTo: 'wf2' }), item('Vanishing Wayfinder', 'wf2'),
        ];
        const c = build(interfering);
        const from = new Set(['a', 'b', 'wf1', 'wf2']);
        // niente Luce dei Trovastrada, niente incantesimi della variante, niente Scudo della pietra (che fuori dal Trovastrada lo dà)
        expect(getItemGrantedSpellEntries(c).filter(e => from.has(e.castItemKey ?? ''))).toEqual([]);
        // niente +1 a Diplomazia della Stella d'Oriente
        const fromItems = (ch: Character) => getActiveRules(ch).filter(r => r.source.kind === 'item').map(r => r.source.name);
        expect(fromItems(c)).not.toContain('Aeon Stone (Eastern Star)');
        // contati per il limite: due Trovastrada con la loro pietra = 2
        expect(countInvestedItems(c.equipment)).toBe(2);
        // né nei bonus della scheda (recalcModifiers)
        const buffed = (ch: Character) => JSON.stringify(ch.buffs ?? []).includes('Eastern Star');
        expect(buffed(c)).toBe(false);
        // senza il secondo Trovastrada la Stella d'Oriente dà di nuovo la sua regola
        const alone = build(interfering.slice(0, 2));
        expect(fromItems(alone)).toContain('Aeon Stone (Eastern Star)');
        expect(buffed(alone)).toBe(true);
        // incantesimi conosciuti (recalcSpells): il Ciottolo Levigato in un Trovastrada in interferenza non dà Unto
        const known = (ch: Character) => (ch.spellcasting?.knownSpells ?? []).map(id => getSpellById(id)?.name);
        expect(known(build([
            item('Aeon Stone (Polished Pebble)', 'p', { affixedTo: 'wf1' }), item('Wayfinder', 'wf1'),
            item('Aeon Stone (Dusty Rose Prism)', 'b', { affixedTo: 'wf2' }), item('Vanishing Wayfinder', 'wf2'),
        ]))).not.toContain('Grease');
    });

    it('il Trovatrovastrada non tiene pietre', () => {
        expect(status(build([item(CRESCENT, 'stone', { affixedTo: 'wff' }), item('Wayfinderfinder', 'wff')]), 'stone')).toBe('not-slotted');
    });

    it('la stessa pietra in un altro Trovastrada: si sposta, e il vecchio posto si libera', () => {
        const c = build([item(CRESCENT, 'stone', { affixedTo: 'wf1' }), item('Wayfinder', 'wf1'), item('Shining Wayfinder', 'wf2')]);
        const moved = setWayfinderStone(c, 'wf2', undefined, 'stone');
        expect(stonesIn(moved.equipment, moved.equipment.find(i => i.instanceId === 'wf1')!)).toEqual([]);
        expect(stonesIn(moved.equipment, moved.equipment.find(i => i.instanceId === 'wf2')!).map(i => i.instanceId)).toEqual(['stone']);
        const emptied = setWayfinderStone(moved, 'wf2', 'stone', undefined);
        expect(emptied.equipment.find(i => i.instanceId === 'stone')!.affixedTo).toBeUndefined();
    });

    it('incantesimi conosciuti: Unto della Pietra (Ciottolo Levigato) entra fra i conosciuti solo dal Trovastrada', () => {
        const known = (c: Character) => (c.spellcasting?.knownSpells ?? []).map(id => getSpellById(id)?.name);
        expect(known(build([item('Aeon Stone (Polished Pebble)', 'stone')]))).not.toContain('Grease');
        expect(known(build([item('Aeon Stone (Polished Pebble)', 'stone', { affixedTo: 'wf' }), item('Wayfinder', 'wf')]))).toContain('Grease');
        // tolta dal Trovastrada esce di nuovo
        const slotted = build([item('Aeon Stone (Polished Pebble)', 'stone', { affixedTo: 'wf' }), item('Wayfinder', 'wf')]);
        expect(known(recalculateCharacter(setWayfinderStone(slotted, 'wf', 'stone', undefined)))).not.toContain('Grease');
    });
});

describe('investitura: Trovastrada e pietra contano come un oggetto', () => {
    it('Trovastrada + pietra = 1; Birisonante + due pietre = 2; pietra non investita o fuori dal Trovastrada: contano a parte', () => {
        expect(countInvestedItems([item(CRESCENT, 'a', { affixedTo: 'wf' }), item('Wayfinder', 'wf')])).toBe(1);
        expect(countInvestedItems([item(CRESCENT, 'a', { affixedTo: 'bi' }), item(QUARTZ, 'b', { affixedTo: 'bi' }), item('Bi-Resonant Wayfinder', 'bi')])).toBe(2);
        expect(countInvestedItems([item(CRESCENT, 'a', { affixedTo: 'bi' }), item('Bi-Resonant Wayfinder', 'bi')])).toBe(1);
        expect(countInvestedItems([item(CRESCENT, 'a'), item('Wayfinder', 'wf')])).toBe(2);
        expect(countInvestedItems([item(CRESCENT, 'a', { affixedTo: 'wf', invested: false }), item('Wayfinder', 'wf')])).toBe(1);
        // la seconda pietra di un Trovastrada normale non entra: conta a parte
        expect(countInvestedItems([item(CRESCENT, 'a', { affixedTo: 'wf' }), item(QUARTZ, 'b', { affixedTo: 'wf' }), item('Wayfinder', 'wf')])).toBe(2);
    });

    it('al limite di 10 la pietra si investe ancora se va nel Trovastrada investito; fuori no', () => {
        const others = Array.from({ length: 9 }, (_, i) => item('Accompaniment Cloak', `c${i}`));
        const atLimit = (affixedTo?: string) => build([...others, item('Wayfinder', 'wf'), item(CRESCENT, 'stone', { invested: false, ...(affixedTo ? { affixedTo } : {}) })], 'Fighter');
        expect(countInvestedItems(atLimit('wf').equipment)).toBe(10);
        expect(toggleItemInvestment(atLimit('wf'), 'stone').status).toBe('toggled');
        expect(toggleItemInvestment(atLimit(), 'stone')).toEqual({ status: 'limit', limit: 10 });
    });
});
