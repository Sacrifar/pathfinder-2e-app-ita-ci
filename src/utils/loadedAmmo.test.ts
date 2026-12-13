/**
 * Munizione caricata (lotto D8, punto 2). Dalle description: Awakened Silver / Cold Iron / Adamantine Shot: «The shot is a high-grade silver (cold iron, adamantine) bullet»;
 * Ghost Ammunition: «This ammunition has the benefits of the Ghost Touch property rune». Materiale, tratto e runa valgono solo per il Colpo dell'arma in cui la munizione e'
 * caricata: scelta della carta, mai sempre attiva.
 */
import { describe, expect, it } from 'vitest';
import { createEmptyCharacter, type Character, type EquippedItem } from '../types';
import { getGear, getWeapons } from '../data/pf2e-loader';
import { getClassIdByName } from '../data/classMetadata';
import { recalculateCharacter } from './characterRecalculator';
import { getEquippedStrikeItems } from './strikeData';
import { ammoFitsLauncher, ammoLauncherGroups, applyLoadedAmmo, compatibleAmmoOptions, getLoadedAmmo, getLoadedAmmoProperties, isLauncher, isStrikeAmmo, setLoadedAmmo } from './loadedAmmo';

const weapon = (name: string) => {
    const w = getWeapons().find(x => x.name === name);
    if (!w) throw new Error(`weapon ${name} not found`);
    return w;
};
const gear = (name: string) => {
    const g = getGear().find(x => x.name === name);
    if (!g) throw new Error(`gear ${name} not found`);
    return g;
};
const wielded = (name: string, instanceId: string): EquippedItem => ({ id: weapon(name).id, instanceId, name, bulk: 1, quantity: 1, wielded: { hands: 1 as const } });
const ammo = (name: string, instanceId: string, quantity = 5): EquippedItem => ({ id: gear(name).id, instanceId, name, bulk: 0, quantity });
const build = (equipment: EquippedItem[], loadedAmmo?: Record<string, string>): Character =>
    recalculateCharacter({ ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level: 18, equipment, ...(loadedAmmo ? { loadedAmmo } : {}) } as unknown as Character);
const strike = (c: Character, instanceId: string) => getEquippedStrikeItems(c, getWeapons()).find(i => (i as { instanceId?: string }).instanceId === instanceId)!.weaponData;

const kit = [wielded('Sling', 'w-sling'), wielded('Longbow', 'w-bow'), wielded('Flintlock Pistol', 'w-gun'), ammo('Awakened Silver Shot', 'a-silver'), ammo('Awakened Adamantine Shot', 'a-adam', 1), ammo('Ghost Ammunition', 'a-ghost', 3)];

describe('munizione caricata', () => {
    it('i quattro oggetti con regole proprie sono munizioni da caricare; un\'altra munizione no', () => {
        for (const name of ['Awakened Adamantine Shot', 'Awakened Cold Iron Shot', 'Awakened Silver Shot', 'Ghost Ammunition']) expect(isStrikeAmmo(gear(name)), name).toBe(true);
        expect(isStrikeAmmo(gear('Arrows'))).toBe(false);
    });

    it('caricata nell\'arma: solo il Colpo di quell\'arma prende il materiale; le altre armi no', () => {
        // «Ammunition round»: i colpi Awakened sono munizioni da arma da fuoco
        const c = build(kit, { 'w-gun': 'a-silver' });
        expect(strike(c, 'w-gun').materials ?? []).toEqual(['silver']);
        expect(strike(c, 'w-sling').materials ?? []).toEqual([]);
        expect(strike(c, 'w-bow').materials ?? []).toEqual([]);
    });

    it('non caricata (nessuna scelta): nessun Colpo prende il materiale, anche con la munizione nell\'inventario', () => {
        const c = build(kit);
        for (const id of ['w-sling', 'w-bow', 'w-gun']) expect(strike(c, id).materials ?? [], id).toEqual([]);
    });

    it('Ghost Ammunition: la runa Tocco Spettrale solo sull\'arma in cui e\' caricata, anche un arco', () => {
        const c = build(kit, { 'w-bow': 'a-ghost' });
        expect(strike(c, 'w-bow').ruleRunes ?? []).toEqual(['ghostTouch']);
        expect(strike(c, 'w-sling').ruleRunes ?? []).toEqual([]);
    });

    it('la riga «Ammunition» della description decide: round = solo armi da fuoco (non arco, non fionda), any = ogni lanciatore', () => {
        const bow = weapon('Longbow');
        expect(isLauncher(bow)).toBe(true);
        for (const name of ['Awakened Adamantine Shot', 'Awakened Cold Iron Shot', 'Awakened Silver Shot']) {
            expect(ammoLauncherGroups(gear(name)), name).toEqual(new Set(['firearm']));
            expect(ammoFitsLauncher(gear(name), bow), name).toBe(false);
            expect(ammoFitsLauncher(gear(name), weapon('Sling')), name).toBe(false);
            expect(ammoFitsLauncher(gear(name), weapon('Flintlock Pistol')), name).toBe(true);
        }
        expect(ammoLauncherGroups(gear('Ghost Ammunition'))).toBe('any');
        expect(ammoFitsLauncher(gear('Ghost Ammunition'), bow)).toBe(true);
        expect(ammoFitsLauncher(gear('Ghost Ammunition'), weapon('Sling'))).toBe(true);
        const c = build(kit);
        expect(compatibleAmmoOptions(c, bow)).toEqual(['a-ghost']);
        expect(compatibleAmmoOptions(c, weapon('Sling'))).toEqual(['a-ghost']);
        expect(compatibleAmmoOptions(c, weapon('Flintlock Pistol')).sort()).toEqual(['a-adam', 'a-ghost', 'a-silver']);
        // un'arma da mischia non ha munizioni
        expect(compatibleAmmoOptions(c, weapon('Longsword'))).toEqual([]);
    });

    it('una scelta incompatibile (munizione «round» scelta per un arco o una fionda) non da\' nulla', () => {
        const c = build(kit, { 'w-bow': 'a-silver', 'w-sling': 'a-adam' });
        expect(strike(c, 'w-bow').materials ?? []).toEqual([]);
        expect(strike(c, 'w-sling').materials ?? []).toEqual([]);
    });

    it('munizione finita o tolta: la scelta resta salvata e non fa nulla', () => {
        const c = build(kit, { 'w-gun': 'a-silver' });
        const without = recalculateCharacter({ ...c, equipment: c.equipment.filter(e => e.instanceId !== 'a-silver') } as Character);
        expect(without.loadedAmmo).toEqual({ 'w-gun': 'a-silver' });
        expect(getLoadedAmmo(without, 'w-gun')).toBeUndefined();
        expect(strike(without, 'w-gun').materials ?? []).toEqual([]);
        // la quantita' a zero conta come finita
        const empty = recalculateCharacter({ ...c, equipment: c.equipment.map(e => (e.instanceId === 'a-silver' ? { ...e, quantity: 0 } : e)) } as Character);
        expect(getLoadedAmmo(empty, 'w-gun')).toBeUndefined();
    });

    it('setLoadedAmmo carica, cambia e scarica senza toccare le scelte delle altre armi', () => {
        const c = setLoadedAmmo(setLoadedAmmo(build(kit), 'w-sling', 'a-ghost'), 'w-gun', 'a-adam');
        expect(c.loadedAmmo).toEqual({ 'w-sling': 'a-ghost', 'w-gun': 'a-adam' });
        expect(setLoadedAmmo(c, 'w-sling', '').loadedAmmo).toEqual({ 'w-gun': 'a-adam' });
        expect(strike(recalculateCharacter(c), 'w-gun').materials ?? []).toEqual(['adamantine']);
    });

    it('proprieta\' e Colpo: applyLoadedAmmo aggiunge senza duplicare e senza toccare l\'arma', () => {
        const c = build(kit, { 'w-gun': 'a-silver' });
        const base = weapon('Flintlock Pistol');
        const props = getLoadedAmmoProperties(c, 'w-gun', base);
        expect(props).toEqual({ traits: [], materials: ['silver'], runes: [] });
        const once = applyLoadedAmmo(c, { ...base, materials: ['silver'] }, 'w-gun');
        expect(once.materials).toEqual(['silver']);
        expect(base.materials ?? []).toEqual([]);
    });
});
