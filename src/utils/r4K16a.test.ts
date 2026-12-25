import { describe, it, expect } from 'vitest';
import { createEmptyCharacter, type Character, type CharacterFeat, type EquippedItem } from '../types';
import { getFeats, getWeapons } from '../data/pf2e-loader';
import { getClassIdByName } from '../data/classMetadata';
import { recalculateCharacter } from './characterRecalculator';
import { getGrantedUnarmedStrikes, isStrikeStanceActive, STANCE_STRIKES, stanceHintKey } from './grantedUnarmedStrikes';
import { it as italian } from '../i18n/it';
import { en as english } from '../i18n/en';
import { getWeaponOptionalModifiers } from './weaponOptionalModifiers';
import { getEquippedStrikeItems, getStrikeLine } from './strikeData';

/**
 * Lotto R4a (K16): Stonebane + Stonestrike Stance, Gird Champion.
 */
const feat = (name: string, level: number, extra: Partial<CharacterFeat> = {}): CharacterFeat => {
    const f = getFeats().find(x => x.name === name);
    if (!f) throw new Error(`feat ${name}`);
    return { featId: f.rawId || f.id, level, source: 'class', slotType: 'class', ...extra } as CharacterFeat;
};
const build = (cls: string, level: number, feats: CharacterFeat[], extra: Partial<Character> = {}): Character =>
    recalculateCharacter({ ...createEmptyCharacter(), classId: getClassIdByName(cls)!, level, feats, ...extra } as unknown as Character);

describe('suggerimento dei pulsanti delle posture', () => {
    it('le posture esclusive dicono «gli unici Colpi», Stonestrike (non esclusiva) dice che il suo Colpo si aggiunge agli altri, in italiano e in inglese', () => {
        const stonestrike = STANCE_STRIKES.find(s => s.toggle === 'stance:stonestrike-stance')!;
        const claw = STANCE_STRIKES.find(s => s.toggle === 'stance:claw-stance')!;
        expect(stanceHintKey(stonestrike)).toBe('weapons.strikeStanceAddsHint');
        expect(stanceHintKey(claw)).toBe('weapons.strikeStanceHint');
        for (const [lang, dict] of [['it', italian], ['en', english]] as const) {
            const t = (k: string) => (dict as Record<string, string>)[k];
            expect(t(stanceHintKey(stonestrike)), lang).toBeTruthy();
            expect(t(stanceHintKey(stonestrike)), lang).not.toBe(t(stanceHintKey(claw)));
        }
        expect((italian as Record<string, string>)['weapons.strikeStanceAddsHint']).toMatch(/si aggiunge/);
        expect((english as Record<string, string>)['weapons.strikeStanceAddsHint']).toMatch(/added to your other Strikes/);
        expect((italian as Record<string, string>)['weapons.strikeStanceAddsHint']).not.toMatch(/unici/);
    });
});

describe('Stone Brawler: Stonestrike Stance e Stonebane', () => {
    const feats = [feat('Stone Brawler Dedication', 2), feat('Stonebane', 10)];
    const stance = { activeToggles: ['stance:stonestrike-stance'] } as Partial<Character>;
    it('la postura NON è esclusiva («allowing you to make stonestrike attacks», senza «only»): il Colpo di pietra sta accanto all\'arma impugnata e al pugno', () => {
        const lw = getWeapons().find(w => w.name === 'Longsword')!;
        const eq = [{ id: lw.id, instanceId: 'w-st', name: lw.name, bulk: 1, quantity: 1, wielded: { hands: 1 as const } }] as unknown as EquippedItem[];
        const c = build('Fighter', 10, feats, { ...stance, equipment: eq });
        const names = getEquippedStrikeItems(c, getWeapons()).map(i => (i as { name?: string }).name);
        expect(names).toContain('Stonestrike');
        expect(names).toContain('Longsword');
        expect(names).toContain('Fist');
        expect(isStrikeStanceActive(c)).toBe(false);
        // una postura esclusiva (Clawdancer: «the only Strikes you can make») continua a togliere le altre
        const claw = build('Fighter', 10, [feat('Clawdancer Dedication', 2)], { activeToggles: ['stance:claw-stance'], equipment: eq });
        expect(isStrikeStanceActive(claw)).toBe(true);
        expect(getEquippedStrikeItems(claw, getWeapons()).map(i => (i as { name?: string }).name)).not.toContain('Longsword');
    });
    it('con la postura attiva c\'è il Colpo Stonestrike: 1d8 contundente, gruppo rissa, forceful/magical/unarmed', () => {
        const strikes = getGrantedUnarmedStrikes(build('Fighter', 10, feats, stance));
        const s = strikes.find(x => x.name === 'Stonestrike')!;
        expect(s).toBeDefined();
        expect(s.damage).toBe('1d8');
        expect(s.damageType).toBe('bludgeoning');
        expect(s.group).toBe('brawling');
        expect(s.traits).toEqual(expect.arrayContaining(['forceful', 'magical', 'unarmed']));
    });
    it('senza la postura o senza la Dedizione nessun Colpo Stonestrike', () => {
        expect(getGrantedUnarmedStrikes(build('Fighter', 10, feats)).some(x => x.name === 'Stonestrike')).toBe(false);
        expect(getGrantedUnarmedStrikes(build('Fighter', 10, [], stance)).some(x => x.name === 'Stonestrike')).toBe(false);
    });
    it('Stonebane: +1d6 sul Colpo, una spunta che dipende dal bersaglio (costrutto o terra), mai sempre attiva; senza il talento nulla', () => {
        const c = build('Fighter', 10, feats, stance);
        const s = getGrantedUnarmedStrikes(c).find(x => x.name === 'Stonestrike')!;
        const tick = getWeaponOptionalModifiers(c, s, undefined, undefined, 'st-1').find(m => m.dice === '1d6')!;
        expect(tick).toBeDefined();
        expect(tick.conditions.join(' ')).toMatch(/target:trait:construct/);
        expect(tick.conditions.join(' ')).toMatch(/target:trait:earth/);
        expect(tick.conditions.join(' ')).not.toMatch(/contruct/);
        const without = build('Fighter', 10, [feat('Stone Brawler Dedication', 2)], stance);
        const s2 = getGrantedUnarmedStrikes(without).find(x => x.name === 'Stonestrike')!;
        expect(getWeaponOptionalModifiers(without, s2, undefined, undefined, 'st-1').some(m => m.dice === '1d6')).toBe(false);
    });
});

describe('Gird Champion (mitico): arma preferita e 1d6 di danno del dominio', () => {
    const longsword = getWeapons().find(w => w.name === 'Longsword')!;
    const dagger = getWeapons().find(w => w.name === 'Dagger')!;
    const items: EquippedItem[] = [longsword, dagger].map((w, i) => ({ id: w.id, instanceId: `w-${i}`, name: w.name, bulk: 1, quantity: 1, wielded: { hands: 1 as const } } as unknown as EquippedItem));
    const gird = (weapon: string, domainDamage?: string): Character => build('Fighter', 16, [
        feat('Godling Dedication', 12, domainDamage ? { choiceMap: { godlingDomainDamage: domainDamage } } : {}),
        feat('Gird Champion', 16, { choices: [weapon] }),
    ], { equipment: items });
    const damageText = (c: Character, name: string) => {
        const item = getEquippedStrikeItems(c, getWeapons()).find(i => (i as { name?: string }).name === name)!;
        return getStrikeLine(c, item, { language: 'en', t: (k: string) => k }).damageText;
    };
    it('sull\'arma scelta: +1d6 spirituale nel danno del Colpo, sull\'altra arma nulla; la specializzazione critica dell\'arma c\'è', () => {
        const c = gird('longsword');
        expect(damageText(c, 'Longsword')).toMatch(/1d6/);
        expect(damageText(c, 'Longsword')).toMatch(/spirit/);
        expect(damageText(c, 'Dagger')).not.toMatch(/1d6|spirit/);
        expect(damageText(c, 'Fist')).not.toMatch(/1d6|spirit/);
    });
    it('il tipo del dominio scelto con la Dedizione Godling (fuoco) al posto dello spirituale', () => {
        const text = damageText(gird('longsword', 'fire'), 'Longsword');
        expect(text).toMatch(/1d6/);
        expect(text).toMatch(/fire/);
        expect(text).not.toMatch(/spirit/);
    });
    it('competenza «semplice» e specializzazione critica dell\'arma preferita (Mago: addestrato nelle semplici, non nelle marziali)', () => {
        const wizard = (withGird: boolean) => build('Wizard', 16, [feat('Godling Dedication', 12), ...(withGird ? [feat('Gird Champion', 16, { choices: ['longsword'] })] : [])], { equipment: items });
        const line = (c: Character, name: string) => {
            const item = getEquippedStrikeItems(c, getWeapons()).find(i => (i as { name?: string }).name === name)!;
            return getStrikeLine(c, item, { language: 'en', t: (k: string) => k });
        };
        const withGird = line(wizard(true), 'Longsword');
        const without = line(wizard(false), 'Longsword');
        expect(withGird.critSpecEnabled).toBe(true);
        expect(without.critSpecEnabled).toBe(false);
        // la competenza dell'arma preferita è quella delle semplici: il bonus all'attacco sale rispetto a «non addestrato nelle marziali»
        expect(withGird.baseAttackBonus).toBeGreaterThan(without.baseAttackBonus);
        // l'altra arma marziale/semplice non cambia
        expect(line(wizard(true), 'Dagger').baseAttackBonus).toBe(line(wizard(false), 'Dagger').baseAttackBonus);
    });
    it('un\'arma specifica con il tipo base longsword ma nome e slug diversi riceve comunque il +1d6 (selettore sul tipo base)', () => {
        const specific = getWeapons().find(w => w.baseItem === 'longsword' && w.name !== 'Longsword');
        expect(specific, 'esiste un\'arma con baseItem longsword e un altro nome').toBeDefined();
        const eq: EquippedItem[] = [{ id: specific!.id, instanceId: 'sp-1', name: specific!.name, bulk: 1, quantity: 1, wielded: { hands: 1 as const } } as unknown as EquippedItem];
        const c = build('Fighter', 16, [feat('Godling Dedication', 12), feat('Gird Champion', 16, { choices: ['longsword'] })], { equipment: eq });
        const item = getEquippedStrikeItems(c, getWeapons()).find(i => (i as { name?: string }).name === specific!.name)!;
        expect(getStrikeLine(c, item, { language: 'en', t: (k: string) => k }).damageText).toMatch(/1d6/);
    });
    it('senza il talento nessun 1d6; con un\'altra arma scelta (pugnale) il danno va al pugnale', () => {
        const c = build('Fighter', 16, [feat('Godling Dedication', 12)], { equipment: items });
        expect(damageText(c, 'Longsword')).not.toMatch(/1d6/);
        const other = gird('dagger');
        expect(damageText(other, 'Dagger')).toMatch(/1d6/);
        expect(damageText(other, 'Longsword')).not.toMatch(/1d6/);
    });
});
