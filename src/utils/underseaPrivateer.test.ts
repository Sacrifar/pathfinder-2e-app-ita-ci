import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character, EquippedItem } from '../types';
import { getWeapons } from '../data/pf2e-loader';
import { getEquippedStrikeItems, getStrikeLine } from './strikeData';
import { getClassIdByName } from '../data/classMetadata';
import { recalculateCharacter } from './characterRecalculator';
import { setSituationToggle } from './situationalToggles';
import { getWeaponProficiencyRankForWeapon } from './weaponFamiliarity';
import {
    UNDERSEA_PRIVATEER_TOGGLE, hasUnderseaPrivateerDedication, hasUnderseaPrivateerCritSpec, isUnderseaPrivateerCritSpecOn,
} from './underseaPrivateer';

const longsword = { category: 'martial', group: 'sword', name: 'Longsword', traits: [] } as never;
const dagger = { category: 'simple', group: 'knife', name: 'Dagger', traits: [] } as never;
// La Dedizione occupa uno slot di classe (non quello dell'Archetipo Gratuito): resta attiva con qualsiasi variante (featSlotUsage.ts)
const feat = (featId: string, level = 2) => ({ featId, level, source: 'class', slotType: 'class' });

/** Guerriero (esperto nelle armi marziali già dal liv 1) o Mago (addestrato nelle semplici, non addestrato nelle marziali). */
const build = (cls: 'Fighter' | 'Wizard', level: number, featId: string | null = 'undersea-privateer-dedication'): Character =>
    recalculateCharacter({
        ...createEmptyCharacter(), classId: getClassIdByName(cls)!, level,
        feats: featId ? [feat(featId)] : [],
    } as Character);

describe('Undersea Privateer: specializzazione critica in acqua (Dedizione, liv 2)', () => {
    it('il talento si riconosce per slug e per _id e vale solo dal suo livello', () => {
        expect(hasUnderseaPrivateerDedication(build('Fighter', 5))).toBe(true);
        expect(hasUnderseaPrivateerDedication(build('Fighter', 5, 'VKpPMt0W3eVGnjB3'))).toBe(true);
        expect(hasUnderseaPrivateerDedication(build('Fighter', 5, null))).toBe(false);
        // invariante del builder: sotto il livello del talento (2) non conta, ma il talento resta nella scheda
        const low = build('Fighter', 1);
        expect(low.feats?.some(f => f.featId === 'undersea-privateer-dedication')).toBe(true);
        expect(hasUnderseaPrivateerDedication(low)).toBe(false);
    });

    it('esperto nell\'arma: la riga esiste e con la spunta accesa dà la specializzazione critica', () => {
        const c = build('Fighter', 5);
        expect(hasUnderseaPrivateerCritSpec(c, longsword)).toBe(true);
        expect(isUnderseaPrivateerCritSpecOn(c, longsword)).toBe(false);
        const on = setSituationToggle(c, UNDERSEA_PRIVATEER_TOGGLE, true);
        expect(isUnderseaPrivateerCritSpecOn(on, longsword)).toBe(true);
        expect(isUnderseaPrivateerCritSpecOn(setSituationToggle(on, UNDERSEA_PRIVATEER_TOGGLE, false), longsword)).toBe(false);
    });

    it('non esperto: nessuna riga e nessun effetto, anche con la spunta rimasta accesa (grado 0 con la spada lunga)', () => {
        const c = setSituationToggle(build('Wizard', 5), UNDERSEA_PRIVATEER_TOGGLE, true);
        expect(getWeaponProficiencyRankForWeapon(c, longsword)).toBe(0);
        expect(hasUnderseaPrivateerCritSpec(c, longsword)).toBe(false);
        expect(isUnderseaPrivateerCritSpecOn(c, longsword)).toBe(false);
    });

    it('addestrato soltanto (grado 2, arma semplice del Mago): la soglia è «esperto», quindi nessuna riga', () => {
        const c = setSituationToggle(build('Wizard', 5), UNDERSEA_PRIVATEER_TOGGLE, true);
        expect(getWeaponProficiencyRankForWeapon(c, dagger)).toBe(2);
        expect(hasUnderseaPrivateerCritSpec(c, dagger)).toBe(false);
        expect(isUnderseaPrivateerCritSpecOn(c, dagger)).toBe(false);
    });

    it('senza il talento una spunta rimasta accesa non fa nulla', () => {
        const c = setSituationToggle(build('Fighter', 5, null), UNDERSEA_PRIVATEER_TOGGLE, true);
        expect(hasUnderseaPrivateerCritSpec(c, longsword)).toBe(false);
        expect(isUnderseaPrivateerCritSpecOn(c, longsword)).toBe(false);
    });

    it('sul Colpo reale: l\'effetto compare in critSpecEffect solo con la spunta accesa, senza accendere critSpecEnabled', () => {
        const w = getWeapons().find(x => x.name === 'Longsword')!;
        const line = (c: Character) => {
            const entry: EquippedItem = { id: w.id, name: w.name, bulk: 0, wielded: { hands: 1 } };
            const withItem = { ...c, equipment: [...c.equipment, entry] };
            const item = getEquippedStrikeItems(withItem, getWeapons()).find(i => (i as { id?: string }).id === w.id)!;
            return getStrikeLine(withItem, item, { language: 'en', t: k => k });
        };
        const c = build('Fighter', 5);
        expect(line(c).critSpecEffect).toBeNull();
        const on = recalculateCharacter(setSituationToggle(c, UNDERSEA_PRIVATEER_TOGGLE, true));
        expect(line(on).critSpecEffect).toBeTruthy();
        expect(line(on).critSpecEnabled).toBe(false);
        // senza il talento la stessa spunta non produce nulla
        const noFeat = recalculateCharacter(setSituationToggle(build('Fighter', 5, null), UNDERSEA_PRIVATEER_TOGGLE, true));
        expect(line(noFeat).critSpecEffect).toBeNull();
    });

    it('livello 1 (sotto il livello del talento): nulla anche con la spunta accesa', () => {
        const c = setSituationToggle(build('Fighter', 1), UNDERSEA_PRIVATEER_TOGGLE, true);
        expect(isUnderseaPrivateerCritSpecOn(c, longsword)).toBe(false);
    });
});
