/**
 * Voci concesse INATTIVE (fonte sotto livello / non valida, `grantedInactive`): restano in `character.equipment` con tutto
 * lo stato ma non devono comparire fuori dal ricalcolo in regole, ingombro, conteggio investiti, incantesimi, Strike.
 */

import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character, EquippedItem } from '../types';
import { ancestries, classes } from '../data';
import { getFeats, getGear, getWeapons } from '../data/pf2e-loader';
import { SPELL_GRANTING_ITEMS } from '../data/spellGrantingItems';
import { recalculateCharacter } from './characterRecalculator';
import { getActiveRules } from './activeRules';
import { getBulkStatus } from './encumbrance';
import { getBulkLimitAddends, getItemDexCap, applyApexItem } from './equipmentRules';
import { getItemGrantedSpellEntries } from './itemGrantedSpellList';
import { getInventoryGroups } from './printInventory';
import { getEquippedStrikeItems } from './strikeData';
import { activeEquipment, countInvestedItems, isInactiveGrantedItem } from './grantedItems';

const gear = (name: string) => getGear().find(g => g.name === name)!;
const entry = (id: string, name: string, extra: Partial<EquippedItem> = {}): EquippedItem => ({ id, instanceId: `i-${id}`, name, bulk: 0, ...extra });
const withItems = (items: EquippedItem[]): Character => ({ ...createEmptyCharacter(), level: 5, equipment: items } as Character);
const inactive = (e: EquippedItem): EquippedItem => ({ ...e, grantedInactive: true, grantedBy: 'feat:x' });

describe('voci concesse inattive: fuori da regole, ingombro, investiti, incantesimi, Strike', () => {
    it('helper: activeEquipment / isInactiveGrantedItem / countInvestedItems', () => {
        const a = entry('a', 'A', { invested: true });
        const b = inactive(entry('b', 'B', { invested: true }));
        expect(isInactiveGrantedItem(a)).toBe(false);
        expect(isInactiveGrantedItem(b)).toBe(true);
        expect(activeEquipment([a, b])).toEqual([a]);
        expect(countInvestedItems([a, b])).toBe(1);
        expect(countInvestedItems(undefined)).toBe(0);
    });

    it('regole dell\'oggetto: l\'oggetto inattivo non entra in getActiveRules', () => {
        const g = getGear().find(x => (x.rules ?? []).some(r => r.key === 'FlatModifier') && !(x.traits || []).includes('invested'))!;
        expect(g).toBeTruthy();
        const live = entry(g.id, g.name, { worn: true, invested: true });
        const sources = (c: Character) => getActiveRules(c, ['FlatModifier']).filter(r => r.source.kind === 'item' && r.source.id === g.id);
        expect(sources(withItems([live])).length).toBeGreaterThan(0);
        expect(sources(withItems([inactive(live)])).length).toBe(0);
    });

    it('Bands of Force inattivo: niente tetto di Destrezza; Lifting Belt inattivo: niente limite di Ingombro; apice inattivo: nessun effetto', () => {
        const bands = gear('Bands of Force');
        const worn = entry(bands.id, bands.name, { worn: true, invested: true });
        expect(getItemDexCap(withItems([worn]))).toBeDefined();
        expect(getItemDexCap(withItems([inactive(worn)]))).toBeUndefined();

        const belt = gear('Lifting Belt');
        const beltEntry = entry(belt.id, belt.name, { worn: true, invested: true });
        expect(getBulkLimitAddends(withItems([beltEntry])).max).toBeGreaterThan(0);
        expect(getBulkLimitAddends(withItems([inactive(beltEntry)]))).toEqual({ encumberedAfter: 0, max: 0 });

        const apex = gear('Belt of Giant Strength');
        const scores = { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10 };
        const apexEntry = entry(apex.id, apex.name, { worn: true, invested: true });
        expect(applyApexItem(scores, withItems([apexEntry])).apexItem).toBeTruthy();
        expect(applyApexItem(scores, withItems([inactive(apexEntry)])).apexItem).toBeUndefined();
    });

    it('Tengu Feather Fan inattivo (livello sotto): non pesa nell\'ingombro e non conta come investito', () => {
        const fan = gear('Tengu Feather Fan');
        const base = withItems([entry('rock', 'Pietra', { bulk: 2 })]);
        const fanEntry = entry(fan.id, fan.name, { bulk: 3, invested: true, worn: true });
        const noFan = getBulkStatus(base).currentBulk;
        expect(getBulkStatus({ ...base, equipment: [...base.equipment, fanEntry] }).currentBulk).toBe(noFan + 3);
        const off = { ...base, equipment: [...base.equipment, inactive(fanEntry)] };
        expect(getBulkStatus(off).currentBulk).toBe(noFan);
        expect(getInventoryGroups(off, 'en').invested.count).toBe(0);
        expect(getInventoryGroups({ ...base, equipment: [...base.equipment, fanEntry] }, 'en').invested.count).toBe(1);
    });

    it('incantesimi dell\'oggetto: un oggetto che concede incantesimi, inattivo, non li mostra', () => {
        const [id, def] = Object.entries(SPELL_GRANTING_ITEMS).find(([, d]) => d.choices.length === 1)!;
        expect(def).toBeTruthy();
        const live = entry(id, def.name, { invested: true, worn: true });
        expect(getItemGrantedSpellEntries(withItems([live])).length).toBeGreaterThan(0);
        expect(getItemGrantedSpellEntries(withItems([inactive(live)])).length).toBe(0);
    });

    it('Strike: un\'arma concessa inattiva ma ancora impugnata non da\' una riga di attacco', () => {
        const weapons = getWeapons();
        const w = weapons.find(x => x.name === 'Dagger')!;
        const live = entry(w.id, w.name, { wielded: { hands: 1 } });
        const ids = (c: Character) => getEquippedStrikeItems(c, weapons).map(s => (s as { id?: string }).id);
        expect(ids(withItems([live]))).toContain(w.id);
        expect(ids(withItems([inactive(live)]))).not.toContain(w.id);
    });

    it('ricalcolo completo: la voce inattiva (Tengu Feather Fan investito, L5 -> L3) continua a non pesare ne\' contare', () => {
        const feat = getFeats().find(f => f.name === 'Tengu Feather Fan')!;
        const anc = ancestries.find(a => a.name === 'Tengu')!.id;
        const base = recalculateCharacter({
            ...createEmptyCharacter(), classId: classes.find(c => c.name === 'Fighter')!.id, level: 5, ancestryId: anc,
            feats: [{ featId: feat.id, level: 5, source: 'ancestry', slotType: 'ancestry' }],
        } as Character);
        const fan = base.equipment.find(e => e.name === 'Tengu Feather Fan')!;
        const invested = { ...base, equipment: base.equipment.map(e => (e === fan ? { ...e, invested: true, worn: true, bulk: 4 } : e)) };
        expect(countInvestedItems(invested.equipment)).toBe(1);
        const low = recalculateCharacter({ ...invested, level: 3 });
        expect(low.equipment.find(e => e.name === 'Tengu Feather Fan')?.grantedInactive).toBe(true);
        expect(countInvestedItems(low.equipment)).toBe(0);
        expect(getInventoryGroups(low, 'en').invested.count).toBe(0);
        expect(getBulkStatus(low).currentBulk).toBe(getBulkStatus({ ...low, equipment: [] }).currentBulk);
    });
});
