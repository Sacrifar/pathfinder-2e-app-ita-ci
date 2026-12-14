import { describe, expect, it } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { getFeatById, getWeapons } from '../data/pf2e-loader';
import { getClassIdByName } from '../data/classMetadata';
import { recalculateCharacter } from './characterRecalculator';
import { getEquippedStrikeItems } from './strikeData';
import { getWeaponOptionalModifiers } from './weaponOptionalModifiers';
import { getFistWeapon } from './fistStrike';
import { collectSituationalEffects } from './situationalEffects';
import { chosenFeats } from './__fixtures__/chosenFeats';

/**
 * Stasian Smash (Sterling Dynamo, 8°; Access: Ustalav): «Make a dynamo Strike. On a success, the Strike deals an additional 1d12 electricity damage
 * to the target, as well as 1d4 electricity damage to up to two other foes within 10 feet … If you critically fail your dynamo Strike, you take 1d12
 * electricity damage. This counts as two attacks for MAP. At 18th level 2d12 / 2d4.» Spunta sul solo Colpo della dinamo (dadi veri sul bersaglio;
 * schizzi, danno a te e MAP come promemoria).
 */
const DEDICATION = 'sterling-dynamo-dedication';
const SMASH = 'stasian-smash';
const build = (level: number, withSmash = true): Character =>
    recalculateCharacter({
        ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level,
        feats: [
            { featId: getFeatById(DEDICATION)!.rawId!, level: 2, source: 'archetype' as const, choices: ['feature:dynamo:manual-power'] },
            ...(withSmash ? [{ featId: getFeatById(SMASH)!.rawId!, level: 8, source: 'archetype' as const }] : []),
        ],
    } as unknown as Character);

const dynamoWeapon = (c: Character) => (getEquippedStrikeItems(c, getWeapons()) as unknown as Array<{ weaponData: { name: string } }>).find(s => s.weaponData.name === 'Sterling Dynamo')!.weaponData as never;
const ticks = (c: Character, w: never, runes?: { strikingRune?: string }) => getWeaponOptionalModifiers(c, w, runes as never, undefined, 'test:dynamo');
const smash = (mods: ReturnType<typeof ticks>) => mods.find((m: { id: string }) => m.id.includes('stasian-smash'));

describe('Stasian Smash: spunta sul Colpo della dinamo', () => {
    it('Colpo della dinamo: +1d12 elettricità (dadi veri), promemoria schizzi 1d4, fallimento critico, due attacchi', () => {
        const c = build(10);
        const m = smash(ticks(c, dynamoWeapon(c)))!;
        expect(m, 'la spunta manca sul Colpo della dinamo').toBeDefined();
        expect(m.dice).toBe('1d12');
        expect(m.diceType).toBe('electricity');
        expect(m.selectors).toEqual(['damage']);
        expect(m.reminderText).toMatch(/1d4/);
        expect(m.reminderText).toMatch(/two other foes within 10 feet/);
        expect(m.reminderText).toMatch(/critically fail/);
        expect(m.reminderText).toMatch(/two attacks/);
        expect(m.reminderTextIt).toMatch(/1d4/);
        expect(m.reminderTextIt).toMatch(/3 m/);
        expect(m.reminderTextIt).toMatch(/due attacchi/);
    });

    it('dal 18° 2d12 sul bersaglio e 2d4 agli altri; il danno a sé al fallimento critico resta 1d12', () => {
        const c = build(18);
        const m = smash(ticks(c, dynamoWeapon(c)))!;
        expect(m.dice).toBe('2d12');
        expect(m.reminderText).toMatch(/2d4/);
        expect(m.reminderText).toMatch(/1d12/);
    });

    it('non su altri Colpi: il Pugno, un\'arma impugnata, un\'arma a distanza', () => {
        const c = build(10);
        expect(smash(ticks(c, getFistWeapon(c) as never))).toBeUndefined();
        expect(smash(ticks(c, getWeapons().find(w => w.name === 'Shortsword') as never))).toBeUndefined();
        expect(smash(ticks(c, getWeapons().find(w => w.name === 'Shortbow') as never))).toBeUndefined();
    });

    it('non senza il talento, né sotto il suo livello (8°)', () => {
        const noFeat = build(10, false);
        expect(smash(ticks(noFeat, dynamoWeapon(noFeat)))).toBeUndefined();
        const low = build(6);
        expect(chosenFeats(low.feats)).toHaveLength(2); // il talento resta nella scheda
        expect(smash(ticks(low, dynamoWeapon(low)))).toBeUndefined();
    });

    it('nessun doppione sul Colpo stesso: un solo modificatore di Stasian Smash (anche con la RollOption forzata), nessun 1d12 in più da solo', () => {
        const mentions = (c: Character) => ticks(c, dynamoWeapon(c)).filter((m: { id: string; name?: string; source?: string }) => /stasian/i.test(`${m.id} ${m.name ?? ''} ${m.source ?? ''}`));
        const c = build(10);
        const idOf = (cc: Character) => mentions(cc).map((m: { id: string }) => m.id.split('|').pop()); // l'id porta il prefisso del contesto del tiro
        expect(idOf(c)).toEqual(['strike-stasian-smash']);
        const forced = { ...c, activeToggles: ['stasian-smash'] } as Character;
        expect(idOf(forced)).toEqual(['strike-stasian-smash']);
        // nessun altro modificatore con dadi di elettricità (la DamageDice di Foundry non si aggancia da sola al Colpo)
        const electric = (cc: Character) => ticks(cc, dynamoWeapon(cc)).filter((m: { dice?: string; diceType?: string }) => m.diceType === 'electricity');
        expect(electric(forced)).toHaveLength(1);
        expect(electric(c)).toHaveLength(1);
    });

    it('nessun doppione nel pannello situazionale: la RollOption «stasian-smash» non compare come spunta generale', () => {
        const c = build(10);
        // il pannello situazionale non deve offrire una seconda spunta per lo stesso effetto (la spunta vive sul tiro del Colpo)
        expect(JSON.stringify(collectSituationalEffects(c))).not.toMatch(/stasian-smash/);
    });
});
