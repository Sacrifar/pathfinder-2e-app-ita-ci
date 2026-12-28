/**
 * Innovazione Arma (Guns & Gears): «When you use Overdrive, you can choose to change the additional damage from Overdrive to fire damage».
 * La scelta è una spunta del pannello situazionale (`overdrive-fire-damage`, l'opzione del privilegio), presente solo con un esito di
 * Sovraccarico acceso: con la spunta il danno extra del Colpo è di fuoco (tipo a sé), il totale delle cifre non cambia.
 */
import { describe, expect, it } from 'vitest';
import { createEmptyCharacter, type Character } from '../types';
import { classes } from '../data';
import { getWeapons } from '../data/pf2e-loader';
import { getClassFeatureByName } from '../data/classFeatures';
import { en } from '../i18n/en';
import { it as itDict } from '../i18n/it';
import { recalculateCharacter } from './characterRecalculator';
import { collectSituationalEffects, groupsForPanel } from './situationalEffects';
import { setSituationToggle } from './situationalToggles';
import { getClassFeatureStrikeDamage, splitStrikeFlat } from './classFeatureStrikes';
import { getEquippedStrikeItems, getStrikeLine } from './strikeData';

const FIRE = 'overdrive-fire-damage';
const SUCCESS = 'self:effect:overdrive-success';
const CRITICAL = 'self:effect:overdrive-critical-success';

const longsword = () => getWeapons().find(w => w.name === 'Longsword')!;

const inventor = (innovation: string, toggles: string[] = []): Character => {
    const w = longsword();
    return recalculateCharacter({
        ...createEmptyCharacter(), classId: classes.find(c => c.name === 'Inventor')!.id, level: 10,
        classSpecializationId: getClassFeatureByName(innovation)!.id,
        abilityScores: { str: 14, dex: 14, con: 14, int: 18, wis: 10, cha: 10 }, activeToggles: toggles,
        equipment: [{ id: w.id, instanceId: 'sword', name: w.name, bulk: 1, quantity: 1, wielded: { hands: 1 } }],
    } as Character);
};

const row = (c: Character) => groupsForPanel(collectSituationalEffects(c).groups).find(g => g.toggle === FIRE);
const overdrive = (c: Character) => getClassFeatureStrikeDamage(c, longsword()).flat.filter(f => f.name === 'Overdrive');

describe('Sovraccarico da fuoco (Innovazione Arma)', () => {
    it('la spunta c\'è solo con un esito di Sovraccarico acceso', () => {
        expect(row(inventor('Weapon Innovation'))).toBeUndefined();
        expect(row(inventor('Weapon Innovation', ['self:effect:overdrive-failure']))).toBeUndefined();
        for (const outcome of [SUCCESS, CRITICAL]) expect(row(inventor('Weapon Innovation', [outcome])), outcome).toMatchObject({ on: false });
    });

    it('le altre innovazioni non l\'hanno, e il loro danno non diventa di fuoco nemmeno con l\'opzione salvata', () => {
        for (const innovation of ['Armor Innovation', 'Construct Innovation']) {
            const c = inventor(innovation, [SUCCESS, FIRE]);
            expect(row(c), innovation).toBeUndefined();
            expect(overdrive(c).map(f => f.damageType), innovation).toEqual([undefined]);
        }
    });

    it.each([SUCCESS, CRITICAL])('%s: con la spunta il danno di Sovraccarico è di fuoco, con la stessa cifra', outcome => {
        const plain = inventor('Weapon Innovation', [outcome]);
        const fire = recalculateCharacter(setSituationToggle(plain, FIRE, true));
        expect(row(fire)).toMatchObject({ on: true });
        const [before] = overdrive(plain);
        const [after] = overdrive(fire);
        expect(before.damageType).toBeUndefined();
        expect(after).toMatchObject({ damageType: 'fire', value: before.value });
        expect(splitStrikeFlat(overdrive(fire), 'slashing').other).toEqual([{ damageType: 'fire', value: before.value }]);
    });

    it('il Colpo cambia: il bonus esce dal danno tagliente e compare come fuoco; spenta, torna com\'era', () => {
        const damage = (c: Character) => {
            const item = getEquippedStrikeItems(c, getWeapons()).find(s => s.weaponData.name === 'Longsword')!;
            return getStrikeLine(c, item, { language: 'en', t: (k: string) => k }).damageText;
        };
        const plain = inventor('Weapon Innovation', [SUCCESS]);
        const fire = recalculateCharacter(setSituationToggle(plain, FIRE, true));
        expect(damage(plain)).not.toMatch(/fire/i);
        expect(damage(fire)).toMatch(/fire/i);
        expect(damage(recalculateCharacter(setSituationToggle(fire, FIRE, false)))).toBe(damage(plain));
    });

    it('la riga ha un nome in italiano e in inglese', () => {
        const key = `situational.situation.${FIRE}` as keyof typeof en;
        expect(en[key]).toBeTruthy();
        expect((itDict as Record<string, string>)[key]).toMatch(/Sovraccarico/);
    });
});
