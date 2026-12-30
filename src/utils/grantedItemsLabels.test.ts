import { describe, it, expect, vi } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character, CharacterFeat, EquippedItem } from '../types';
import { ancestries, classes } from '../data';
import { getFeats } from '../data/pf2e-loader';
import { recalculateCharacter } from './characterRecalculator';
import {
    confirmGrantedRemoval, getGrantedSource, grantedInactiveLevel, grantedRemovalConfirmKey, grantedSourceName, inactiveUseButtonProps,
    pickEquippableCopy, wieldActiveWeaponCopy,
} from './grantedItemsLabels';

const ancestry = (name: string) => ancestries.find(a => a.name === name)!.id;
const feat = (name: string) => getFeats().find(f => f.name === name)!;
const ancestryFeat = (name: string, level: number): CharacterFeat => ({ featId: feat(name).id, level, source: 'ancestry', slotType: 'ancestry' });
const build = (anc: string, feats: CharacterFeat[], extra: Partial<Character> = {}): Character =>
    recalculateCharacter({ ...createEmptyCharacter(), classId: classes.find(c => c.name === 'Fighter')!.id, level: 1, ancestryId: ancestry(anc), feats, ...extra } as Character);
const t = (key: string) => ({
    'grantedItem.confirmSell': 'SELL {items}',
    'grantedItem.confirmDelete': 'DELETE {items}',
    'grantedItem.inactiveCannotUse': 'CANNOT',
}[key] ?? key);

describe('etichette degli oggetti concessi', () => {
    it('Clan Pistol: la fonte è il talento (nome inglese; senza fonte nessun nome)', () => {
        const ch = build('Dwarf', [ancestryFeat('Clan Pistol', 1)]);
        const pistol = ch.equipment.find(e => e.name === 'Clan Pistol')!;
        expect(getGrantedSource(pistol)).toMatchObject({ kind: 'feat', name: 'Clan Pistol' });
        expect(grantedSourceName(pistol, 'en')).toBe('Clan Pistol');
        expect(grantedSourceName({ grantedBy: 'feat:non-esiste' }, 'en')).toBeUndefined();
        expect(grantedSourceName({}, 'en')).toBeUndefined();
    });

    it('voce inattiva per livello: il livello è quello del talento; per fonte non valida (ascendenza cambiata) nessun livello', () => {
        const ch = build('Tengu', [ancestryFeat('Tengu Feather Fan', 5)], { level: 5 });
        const low = recalculateCharacter({ ...ch, level: 3 });
        const fan = low.equipment.find(e => e.name === 'Tengu Feather Fan')!;
        expect(fan.grantedInactive).toBe(true);
        expect(grantedInactiveLevel(low, fan)).toBe(5);
        // attiva: nessun livello
        const up = recalculateCharacter({ ...low, level: 5 });
        expect(grantedInactiveLevel(up, up.equipment.find(e => e.name === 'Tengu Feather Fan')!)).toBeUndefined();
        // ascendenza cambiata: inattiva ma il talento è sotto livello
        const dwarf = build('Dwarf', [ancestryFeat('Clan Pistol', 1)]);
        const human = recalculateCharacter({ ...dwarf, ancestryId: ancestry('Human') });
        const pistol = human.equipment.find(e => e.name === 'Clan Pistol')!;
        expect(pistol.grantedInactive).toBe(true);
        expect(grantedInactiveLevel(human, pistol)).toBeUndefined();
    });

    it('vendita / eliminazione: chiede conferma solo per una voce concessa, e rinuncia se l\'utente dice no', () => {
        const granted = { name: 'Clan Pistol', grantedBy: 'feat:x' };
        const manual: { name: string; grantedBy?: string } = { name: 'Rope' };
        expect(grantedRemovalConfirmKey(manual, 'sell')).toBeUndefined();
        expect(grantedRemovalConfirmKey(granted, 'sell')).toBe('grantedItem.confirmSell');
        expect(grantedRemovalConfirmKey(granted, 'delete')).toBe('grantedItem.confirmDelete');
        const ask = vi.fn((_message: string) => false);
        expect(confirmGrantedRemoval([manual], 'sell', t, ask, 'en')).toBe(true);
        expect(ask).not.toHaveBeenCalled();
        expect(confirmGrantedRemoval([granted], 'sell', t, ask, 'en')).toBe(false);
        expect(ask).toHaveBeenCalledTimes(1);
        expect(ask.mock.calls[0]![0]).toContain('SELL Clan Pistol');
        const yes = vi.fn((_message: string) => true);
        expect(confirmGrantedRemoval([manual, granted], 'delete', t, yes, 'en')).toBe(true);
        expect(yes.mock.calls[0]![0]).toContain('DELETE Clan Pistol');
        expect(yes.mock.calls[0]![0]).not.toContain('Rope');
    });

    it('pulsanti d\'uso: disabilitati con spiegazione se la voce è inattiva, altrimenti invariati', () => {
        expect(inactiveUseButtonProps({ grantedInactive: true }, t, 'Wield')).toEqual({ disabled: true, title: 'CANNOT' });
        expect(inactiveUseButtonProps({}, t, 'Wield')).toEqual({ disabled: false, title: 'Wield' });
        expect(inactiveUseButtonProps(undefined, t)).toEqual({ disabled: false, title: undefined });
    });
});

const entry = (id: string, instanceId: string, extra: Partial<EquippedItem> = {}): EquippedItem => ({ id, instanceId, name: id, bulk: 1, invested: false, worn: false, ...extra });

describe('impugnare / indossare una voce inattiva', () => {
    it('wieldActiveWeaponCopy: con la sola copia inattiva non fa nulla (si aggiunge una copia nuova), con una copia attiva impugna quella', () => {
        const inactive = entry('pistol', 'a', { grantedBy: 'feat:x', grantedInactive: true });
        expect(wieldActiveWeaponCopy([inactive], 'pistol', 1)).toBeUndefined();
        const active = entry('pistol', 'b');
        const result = wieldActiveWeaponCopy([inactive, active], 'pistol', 1)!;
        expect(result[0].wielded).toBeUndefined();
        expect(result[1].wielded).toEqual({ hands: 1 });
        expect(wieldActiveWeaponCopy([], 'pistol', 1)).toBeUndefined();
    });

    it('pickEquippableCopy: solo copie inattive → bloccato; inattiva + attiva → sceglie l\'attiva; nessuna copia → libero', () => {
        const inactive = entry('tough-skin', 'a', { grantedBy: 'feat:x', grantedInactive: true });
        const active = entry('tough-skin', 'b');
        expect(pickEquippableCopy([inactive], 'tough-skin')).toEqual({ blocked: true });
        expect(pickEquippableCopy([inactive, active], 'tough-skin')).toEqual({ blocked: false, entryKey: 'b' });
        expect(pickEquippableCopy([active], 'tough-skin')).toEqual({ blocked: false });
        expect(pickEquippableCopy([], 'tough-skin')).toEqual({ blocked: false });
    });
});
