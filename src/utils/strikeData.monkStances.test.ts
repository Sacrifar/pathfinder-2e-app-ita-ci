import { describe, expect, it } from 'vitest';
import { getEffectByName } from '../data/effectLibrary';
import { getAncestries, getHeritages, getWeapons } from '../data/pf2e-loader';
import { classe, talento } from '../pages/personaggioTestUtils';
import { createEmptyCharacter, type Character, type EquippedItem } from '../types';
import { computeBattleFormView } from './battleFormView';
import { createActiveEffect } from './effectInstances';
import { setStrikeStance, STANCE_STRIKES } from './grantedUnarmedStrikes';
import { prepareStoredCharacter } from './prepareStoredCharacter';
import { getStrikeRows } from './printStrikes';
import { getEquippedStrikeItems, getStrikeLine } from './strikeData';
import { buildWeaponStrikeViews } from './weaponStrikeView';

const monk = (...feats: Character['feats']): Character => ({
    ...createEmptyCharacter(), classId: classe('Monk'), level: 20, feats,
});
const items = (c: Character) => getEquippedStrikeItems(c, getWeapons());
const cards = (c: Character) => items(c).map(i => getStrikeLine(c, i, { language: 'en', t: k => k }));
const privileges = ['magical', 'mat-cold-iron', 'mat-silver', 'mat-adamantine'];
const badges = (c: Character) => cards(c).map(line => line.traitBadges.map(b => b.key).filter(k => privileges.includes(k)));

describe('Privilegi del Monaco sulla carta del Colpo', () => {
    it('Radici e Rampicanti hanno una sola portata di 9 m anche con Portata Senza Sforzo', () => {
        const c = setStrikeStance({
            ...monk(talento("Forest's Heart", 16), talento('Effortless Reach', 18)), classId: classe('Animist'),
        }, 'stance:forests-heart', true);
        for (const level of [16, 18, 17]) {
            const pg = { ...c, level };
            const [line] = cards(pg);
            expect(line.weapon.id).toBe('stance-forest-roots');
            expect.soft(line.reachFt).toBe(30);
            expect.soft(line.weapon.traits.filter(t => t.startsWith('reach'))).toEqual(['reach-30']);
            for (const [language, label] of [['it', 'Portata 9 m'], ['en', 'Reach 30 ft']] as const) {
                const [row] = getStrikeRows(pg, { language });
                expect.soft(row.traits.filter(t => /^(Portata|Reach)/.test(t))).toEqual([label]);
            }
        }
        expect(cards(setStrikeStance(c, 'stance:forests-heart', false))[0].reachFt).toBe(10);
    });

    it('Zanna di Cobra mostra Velenoso in italiano e Venomous in inglese', () => {
        const c = setStrikeStance(monk(talento('Cobra Stance', 4)), 'stance:cobra-stance', true);
        expect(getStrikeRows(c, { language: 'en' })[0].traits).toContain('Venomous');
        expect(getStrikeRows(c, { language: 'it' })[0].traits).toContain('Velenoso');
    });

    it('Pugni di Diamante migliora il critico del becco del Tengu Dentecanino senza alzare il d6', () => {
        const c = {
            ...monk(talento('Diamond Fists', 18)),
            ancestryId: getAncestries().find(a => a.name === 'Tengu')!.id,
            heritageId: getHeritages().find(h => h.name === 'Dogtooth Tengu')!.id,
        };
        for (const level of [17, 18, 17, 18]) {
            const pg = { ...c, level };
            const item = items(pg).find(i => i.id.endsWith('-beak'))!;
            const line = getStrikeLine(pg, item, { language: 'it', t: k => k });
            const view = buildWeaponStrikeViews(pg, item.weaponData, item, false, () => '').view;
            const die = level === 18 ? 'd10' : 'd8';
            expect.soft(line.damageText).toMatch(/^1d6/);
            expect.soft(view.damage).toMatch(/^1d6/);
            expect.soft(line.strikeTraits.filter(t => t.startsWith('deadly-'))).toEqual([`deadly-${die}`]);
            expect.soft(line.strikeTraits.includes('forceful')).toBe(level === 18);
            expect.soft(view.criticalDice).toBe(`+1${die}`);
        }
    });

    it('Tigre e Pugno seguono le soglie anche scendendo di livello e risalendo', () => {
        const c = monk(talento('Tiger Stance', 1));
        for (const [level, count] of [[2, 0], [3, 1], [8, 1], [9, 3], [16, 3], [17, 4], [2, 0], [17, 4]]) {
            const on = setStrikeStance({ ...c, level }, 'stance:tiger-stance', true);
            const off = setStrikeStance(on, 'stance:tiger-stance', false);
            expect(items(on).map(i => i.id)).toEqual(['stance-tiger-claw']);
            expect(items(off).map(i => i.id)).toEqual(['fist']);
            expect(badges(off)).toEqual([privileges.slice(0, count)]);
            expect.soft(badges(on), 'Tigre L' + level).toEqual([privileges.slice(0, count)]);
        }
    });

    it.each(STANCE_STRIKES)('$name conserva i tratti propri e applica una sola volta i privilegi', stance => {
        const c = setStrikeStance(monk(talento(stance.grantedBy, 1)), stance.toggle, true);
        const lines = cards(c);
        expect(lines.map(l => l.weapon.id)).toEqual(stance.exclusive === false ? ['fist', stance.strike.id] : [stance.strike.id]);
        const line = lines.find(l => l.weapon.id === stance.strike.id)!;
        expect(line.weapon.damage).toBe(stance.strike.damage);
        expect(line.strikeTraits).toEqual(expect.arrayContaining(stance.strike.traits));
        expect(badges(c)).toEqual(lines.map(() => privileges));
    });

    it('Sky and Heaven da carta effetto, anche in stampa IT ed EN', () => {
        const effect = getEffectByName('Sky and Heaven Stance')!;
        const c = prepareStoredCharacter({ ...monk(), activeEffects: [createActiveEffect(effect, 'sky')] });
        expect(getStrikeRows(c, { language: 'it' })).toMatchObject([{
            name: 'Taglio Celeste', traits: expect.arrayContaining(['Magico', 'Ferro freddo', 'Argento', 'Adamantio']),
        }]);
        expect(getStrikeRows(c, { language: 'en' })).toMatchObject([{
            name: 'Skyward Slash', traits: expect.arrayContaining(['Magical', 'Cold Iron', 'Silver', 'Adamantine']),
        }]);
        expect(badges(c)).toEqual([privileges]);
    });

    it.each([
        ['Tiger Stance', '1d8'], ['Mountain Stance', '1d10'], ['Cobra Stance', '1d6'],
    ])('%s dalla finestra del Monaco: Diamond Fists guarda i tratti originari, un solo dado sul critico', (stanceName, damage) => {
        const c = {
            ...monk(talento(stanceName, 1), talento('Diamond Fists', 18), talento('Effortless Reach', 18),
                talento('Deadly Strikes', 20), talento('Golden Body', 20)),
            activeMonkStance: { stanceId: stanceName.toLowerCase().replace(/ /g, '-'), stanceName },
        };
        const [item] = items(c);
        const line = cards(c)[0];
        expect(line.weapon.damage).toBe(damage);
        expect(line.reachFt).toBe(10);
        expect(line.strikeTraits.filter(t => t === 'reach' || t === 'forceful' || t.startsWith('deadly-')).sort())
            .toEqual(['deadly-d12', 'forceful', 'reach']);
        const view = buildWeaponStrikeViews(c, item.weaponData, item, false, () => '').view;
        expect(view.damage.startsWith(damage)).toBe(true);
        expect(view.criticalDice).toBe('+1d12');
        expect(badges(c)).toEqual([privileges]);
    });

    it('Montagna con talenti salvati come slug: il dado cresce solo al 18° e torna a d8 al 17°', () => {
        const c = setStrikeStance(monk(talento('Mountain Stance', 1),
            { ...talento('Diamond Fists', 18), featId: 'diamond-fists' }), 'stance:mountain-stance', true);
        for (const level of [17, 18, 17, 18]) {
            const [line] = cards({ ...c, level });
            expect(line.weapon.damage).toBe(level === 18 ? '1d10' : '1d8');
            expect(line.strikeTraits.includes('deadly-d10')).toBe(level === 18);
        }
    });

    it('l’arma ordinaria non riceve i privilegi, anche dopo aver riaperto e spento la posizione', () => {
        const sword = getWeapons().find(w => w.name === 'Longsword')!;
        const entry: EquippedItem = { id: sword.id, instanceId: 'sword', name: sword.name, bulk: 1, wielded: { hands: 1 } };
        const c = monk({ ...talento('Tiger Stance', 1), featId: 'tiger-stance' }, talento('Monastic Weaponry', 2));
        const on = prepareStoredCharacter(setStrikeStance({ ...c, equipment: [entry] }, 'stance:tiger-stance', true));
        const off = setStrikeStance(on, 'stance:tiger-stance', false);
        expect(items(off).map(i => i.id)).toEqual(['fist', sword.id]);
        expect(badges(off)).toEqual([privileges, []]);
        expect(badges(on)).toEqual([privileges]);
    });

    it('la Dinamo conserva il proprio argento una sola volta dopo il passaggio dalla Gru', () => {
        const c = monk(talento('Crane Stance', 1),
            { ...talento('Sterling Dynamo Dedication', 2), choices: ['feature:dynamo:manual-power'] });
        const on = setStrikeStance(c, 'stance:crane-stance', true);
        const off = setStrikeStance(on, 'stance:crane-stance', false);
        expect(items(off).map(i => i.name)).toEqual(['Fist', 'Sterling Dynamo']);
        for (const keys of badges(off)) expect(keys.sort()).toEqual([...privileges].sort());
    });

    it('Guerriero con Artiglio e Barbaro in Furia bestiale senza privilegi del Monaco', () => {
        const fighter = { ...monk(talento('Clawdancer Dedication', 2)), classId: classe('Fighter') };
        expect(badges(setStrikeStance(fighter, 'stance:claw-stance', true))).toEqual([[]]);
        const barbarian: Character = {
            ...monk(), classId: classe('Barbarian'), classSpecializationId: 'instinct_animal',
            barbarianInstinctChoice: { animal: 'bear' }, activeRage: { damageBonus: 2, tempHP: 0, acPenalty: 0 },
        };
        // Bestial Rage excludes weapons. The ordinary Fist stays d4, without Monk privileges.
        expect(items(barbarian).map(i => i.weaponData.damage)).toEqual(['1d4', '1d12', '1d8']);
        expect(badges(barbarian)).toEqual([[], [], []]);
    });

    it('la seconda classe Monaco conta solo se la variante è attiva', () => {
        const c = setStrikeStance({ ...monk(talento('Crane Stance', 1)), classId: classe('Fighter'), secondaryClassId: classe('Monk') }, 'stance:crane-stance', true);
        expect(badges(c)).toEqual([[]]);
        expect(badges({ ...c, variantRules: { ...c.variantRules, dualClass: true } })).toEqual([privileges]);
    });

    it('i Colpi della forma di battaglia restano quelli della forma', () => {
        const c = monk(talento('Tiger Stance', 1));
        const bear = (pg: Character) => computeBattleFormView(pg, { formId: 'gQnDKDeBTtjwOWAk', rank: 2, source: 'spell' })!.strikes;
        const before = bear(c);
        expect(before.length).toBeGreaterThan(0);
        const on = setStrikeStance(c, 'stance:tiger-stance', true);
        cards(on);
        expect(bear(on)).toEqual(before);
    });
});
