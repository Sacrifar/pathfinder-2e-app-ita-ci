/** BE-11, Student of Archery: the ranged weapon of the text has its box, and the proficiency and the critical specialization reach that weapon only. */
import { describe, expect, it } from 'vitest';
import { createEmptyCharacter, type Character, type EquippedItem } from '../types';
import { getEquippedStrikeItems, getStrikeLine } from './strikeData';
import { classes, ancestries, backgrounds } from '../data';
import { getWeapons } from '../data/pf2e-loader';
import { it as italian } from '../i18n/it';
import { getFeaturePlanChoices } from './featurePlanChoices';
import { recalculateCharacter } from './characterRecalculator';
import { getWeaponProficiencyIndexForWeapon } from './weaponFamiliarity';
import { hasGrantedCriticalSpecialization } from './grantedCritSpec';
import { getRangePenaltyRules } from './weaponRange';

const labels = { t: (key: string) => italian[key] || key, language: 'it' as const, getName: (e: { name: string; nameIt?: string }) => e.nameIt || e.name };
const sheet = (className: string, weapon?: string, level = 1): Character => recalculateCharacter({
    ...createEmptyCharacter(), level, ancestryId: ancestries.find(a => a.name === 'Human')!.id,
    classId: classes.find(c => c.name === className)!.id, backgroundId: backgrounds.find(b => b.name === 'Student Of Archery' || b.name === 'Student of Archery')!.id,
    ...(weapon ? { backgroundChoices: { weapon } } : {}),
});
const weapon = (name: string) => getWeapons().find(w => w.name === name)!;
const rank = (c: Character, name: string) => getWeaponProficiencyIndexForWeapon(c, weapon(name));
const box = (c: Character) => getFeaturePlanChoices(c, labels).find(s => s.id === 'background-weapon');

describe('BE-11: Studente di Tiro con l’Arco', () => {
    it('casella dell’arma a distanza, senza armi da mischia né archi compositi', () => {
        const slot = box(sheet('Fighter'))!;
        expect(slot).toBeTruthy();
        expect(slot.value).toBe('');
        const values = slot.options.map(o => o.value);
        expect(values).toContain('longbow');
        expect(values).toContain('sling');
        // «from simple ones like slings or javelins to less common weapons like pistols or rifles»
        expect(values).toEqual(expect.arrayContaining(['javelin', 'shortbow', 'hand-crossbow', 'flintlock-pistol', 'flintlock-musket', 'shuriken']));        expect(values).not.toContain('longsword');
        expect(values).not.toContain('composite-longbow');
        expect(slot.options.every(o => !!o.label)).toBe(true);
        expect(slot.select(sheet('Fighter'), 'longbow').backgroundChoices).toEqual({ weapon: 'longbow' });
    });

    it('senza scelta nessuna arma marziale o avanzata guadagna competenza', () => {
        const wizard = sheet('Wizard');
        expect(rank(wizard, 'Longbow')).toBe(0);
        expect(rank(wizard, 'Longsword')).toBe(0);
    });

    it('arma marziale scelta: come semplice; le altre marziali no', () => {
        const wizard = sheet('Wizard', 'longbow');
        expect(rank(wizard, 'Longbow')).toBe(rank(wizard, 'Sling'));
        expect(rank(wizard, 'Longbow')).toBeGreaterThan(0);
        expect(rank(wizard, 'Shortbow')).toBe(0);
        expect(rank(wizard, 'Longsword')).toBe(0);
    });

    it('arma avanzata scelta: come marziale (Guerriero)', () => {
        const offered = new Set(box(sheet('Fighter'))!.options.map(o => o.value));
        const advanced = getWeapons().find(w => w.category === 'advanced' && !!w.baseItem && offered.has(w.baseItem) && w.name.toLowerCase().replace(/ /g, '-') === w.baseItem)!;
        expect(advanced).toBeTruthy();
        const without = sheet('Fighter');
        const chosen = sheet('Fighter', advanced.baseItem);
        expect(rank(without, advanced.name)).toBeLessThan(rank(without, 'Longbow'));
        expect(rank(chosen, advanced.name)).toBe(rank(chosen, 'Longbow'));
    });

    it('nessuna penalità nel secondo incremento di gittata, solo con l’arma scelta', () => {
        const ignored = (choice: string | undefined, name: string) => getRangePenaltyRules(sheet('Wizard', choice), weapon(name)).ignoreUpTo;
        expect(ignored('longbow', 'Longbow')).toBe(2);
        expect(ignored('longbow', 'Shortbow')).toBe(0);
        expect(ignored(undefined, 'Longbow')).toBe(0);
    });

    // what the player sees: the Strike line of the bow in the inventory (its data come from the item, base included)
    it('riga del Colpo di un Mago con l’arco in mano: bonus, critico dal 5° e gittata', () => {
        const strike = (choice: string | undefined, level: number) => {
            const bow = weapon('Longbow');
            const base = sheet('Wizard', choice, level);
            const c = recalculateCharacter({ ...base, equipment: [{ id: bow.id, instanceId: 'bow', name: bow.name, bulk: bow.bulk, wielded: { hands: 2 }, runes: {} } as EquippedItem] });
            const item = getEquippedStrikeItems(c, getWeapons()).find(i => i.weaponData.name === 'Longbow')!;
            const line = getStrikeLine(c, item, { language: 'en', t: (k: string) => k });
            return { attack: line.baseAttackBonus, crit: line.critSpecEnabled, ignored: getRangePenaltyRules(c, line.weapon).ignoreUpTo };
        };
        const untrained = strike(undefined, 5);
        const chosen = strike('longbow', 5);
        // trained at level 5: +2 and the level
        expect(chosen.attack - untrained.attack).toBe(7);
        expect([untrained.crit, untrained.ignored]).toEqual([false, 0]);
        expect([chosen.crit, chosen.ignored]).toEqual([true, 2]);
        expect(strike('longbow', 4).crit).toBe(false);
    });

    it('specializzazione critica dal 5° livello, solo sull’arma scelta', () => {
        const crit = (level: number, choice: string | undefined, name: string) => hasGrantedCriticalSpecialization(sheet('Wizard', choice, level), weapon(name));
        expect(crit(4, 'longbow', 'Longbow')).toBe(false);
        expect(crit(5, 'longbow', 'Longbow')).toBe(true);
        expect(crit(5, 'longbow', 'Shortbow')).toBe(false);
        expect(crit(5, undefined, 'Longbow')).toBe(false);
    });
});
