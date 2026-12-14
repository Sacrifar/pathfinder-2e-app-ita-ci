/**
 * Sacred Form (Player Core 2): «If you have a deity, you can have the weapon take the form of your deity's favored weapon and use its
 * damage die size, damage type, and traits. If the favored weapon is a simple weapon with 1d4 or 1d6 damage die, the weapon damage dice are
 * one size larger than normal... You can also use your attack modifier with this favored weapon if it's higher than that given by the spell.»
 * Damage bonus +8 (+6 ranged), at the 8th rank +15 (+12 ranged) and 10-foot reach (15 with a reach favored weapon).
 */
import { describe, expect, it } from 'vitest';
import { createEmptyCharacter, type Character } from '../types/character';
import { getBattleForms } from '../data/battleForms';
import { getDeities } from '../data/deities';
import { getAncestries, getWeapons } from '../data/pf2e-loader';
import { getClassIdByName } from '../data/classMetadata';
import { computeBattleFormView, type BattleFormViewStrike } from './battleFormView';
import { HANDWRAPS_ID } from './fistStrike';
import { getSacredFormWeaponOptions, getSacredFormWeaponPick } from './battleFormSacredWeapon';

const def = () => getBattleForms().find(f => f.family === 'Sacred Form')!;
const deity = (name: string) => getDeities().find(d => d.name === name)!.id;
const weapon = (name: string) => getWeapons().find(w => w.name === name)!;

/** Livello 15, Forza 10 e Destrezza 10, nessuna competenza: l'attacco proprio non supera mai quello della forma */
function cleric(deityName: string | undefined, pick?: string, overrides: Partial<Character> = {}): Character {
    return {
        ...createEmptyCharacter(),
        level: 15,
        abilityScores: { str: 10, dex: 10, con: 10, int: 10, wis: 18, cha: 10 },
        hitPoints: { current: 100, max: 100, temporary: 0 },
        ...(deityName ? { deityId: deity(deityName) } : {}),
        ...(pick ? { sacredFormWeapon: pick } : {}),
        ...overrides,
    } as Character;
}

const view = (character: Character, rank = 6) => computeBattleFormView(character, { formId: def().id, rank, source: 'spell' })!;
const strikes = (character: Character, rank = 6): BattleFormViewStrike[] => view(character, rank).strikes;
const melee = (character: Character, rank = 6) => strikes(character, rank).find(s => s.slug === 'sacred-armament')!;
const thrown = (character: Character, rank = 6) => strikes(character, rank).find(s => s.slug === 'sacred-armament-thrown');

describe('Sacred Form: scelta dell\'arma preferita', () => {
    it('le opzioni sono le armi preferite della divinità; senza divinità non ce ne sono', () => {
        expect(getSacredFormWeaponOptions(cleric('Iomedae')).map(o => o.id)).toEqual(['longsword']);
        expect(getSacredFormWeaponOptions(cleric('Iomedae'))[0].name).toBe('Longsword');
        expect(getSacredFormWeaponOptions(cleric(undefined))).toEqual([]);
    });

    it('le armi senza dati d\'arma (fauci) o senza dado (cerbottana) non si offrono', () => {
        expect(getSacredFormWeaponOptions(cleric('Apsu')).map(o => o.id)).not.toContain('jaws');
        expect(getSacredFormWeaponOptions(cleric('Picoperi')).map(o => o.id)).not.toContain('blowgun');
    });

    it('su tutte le divinità restano fuori solo le armi preferite che il loader non ha con un dado', () => {
        const missing = new Set<string>();
        for (const d of getDeities()) {
            const offered = new Set(getSacredFormWeaponOptions(cleric(d.name)).map(o => o.id));
            for (const w of d.favoredWeapons) if (!offered.has(w.id)) missing.add(w.id);
        }
        expect([...missing].sort()).toEqual(['alchemical-bomb', 'blowgun', 'claw', 'fangs', 'jaws', 'nails', 'shuriken-drone']);
    });

    it('senza scelta la vista è identica a quella di chi non ha divinità (armamento generico)', () => {
        expect(strikes(cleric('Iomedae'))).toEqual(strikes(cleric(undefined)));
        expect(melee(cleric('Iomedae')).damage).toMatchObject({ dice: 3, die: 'd6', modifier: 8 });
    });

    it('la scelta salvata vale solo finché la divinità ha quell\'arma, e non si cancella (builder)', () => {
        const changed = cleric('Erastil', 'longsword');
        expect(getSacredFormWeaponPick(changed)).toBeUndefined();
        expect(strikes(changed)).toEqual(strikes(cleric(undefined)));
        expect(changed.sacredFormWeapon).toBe('longsword');
        expect(getSacredFormWeaponPick(cleric('Iomedae', 'longsword'))?.id).toBe('longsword');
        expect(getSacredFormWeaponPick(cleric(undefined, 'longsword'))).toBeUndefined();
    });
});

describe('Sacred Form: dadi, tipo, tratti e bonus dell\'arma preferita', () => {
    it('spada lunga (marziale d8): 3d8+8 taglienti, tratti dell\'arma, +1d6 spirituale, attacco +21', () => {
        const s = melee(cleric('Iomedae', 'longsword'));
        expect(s.damage).toMatchObject({ dice: 3, die: 'd8', damageType: 'slashing', modifier: 8, formula: '3d8+8', totalFormula: '3d8+8+1d6' });
        expect(s.traits).toEqual(weapon('Longsword').traits);
        expect(s.extras).toMatchObject([{ kind: 'always', formula: '1d6', damageType: 'spirit' }]);
        expect(s.attack).toBe(21);
        expect(s.weapon).toMatchObject({ id: 'longsword', name: 'Longsword' });
        expect(s.range).toBeUndefined();
        expect(thrown(cleric('Iomedae', 'longsword'))).toBeUndefined();
    });

    it('arma semplice d4 o d6: un dado di taglia in più; lo spirituale resta 1d6', () => {
        expect(melee(cleric('Pharasma', 'dagger')).damage).toMatchObject({ die: 'd6', formula: '3d6+8' });
        expect(melee(cleric('Asmodeus', 'mace')).damage).toMatchObject({ die: 'd8', formula: '3d8+8', totalFormula: '3d8+8+1d6' });
        expect(melee(cleric('Nethys', 'staff')).damage.die).toBe('d6');
    });

    it('un\'arma marziale d6 o una semplice d8 tengono il loro dado', () => {
        expect(melee(cleric('Sarenrae', 'scimitar')).damage.die).toBe('d6');
        expect(strikes(cleric('Abadar', 'crossbow'))[0].damage.die).toBe('d8');
    });

    it('arco lungo: +6 a distanza (+12 all\'8° rango), incremento di gittata dell\'arma, nessuna portata', () => {
        const s = melee(cleric('Erastil', 'longbow'));
        expect(s.damage).toMatchObject({ die: 'd8', damageType: 'piercing', modifier: 6, formula: '3d8+6', totalFormula: '3d8+6+1d6' });
        expect(s.range).toEqual({ incrementFt: 100, maxFt: 600 });
        expect(s.traits).toEqual(weapon('Longbow').traits);
        const high = melee(cleric('Erastil', 'longbow'), 8);
        expect(high.damage).toMatchObject({ modifier: 12 });
        expect(high.formBonus).toBe(28);
        expect(high.traits.some(t => t.startsWith('reach'))).toBe(false);
    });

    it('pugnale: Colpo in mischia a +8 e Colpo da lancio a +6 con incremento 10 piedi; all\'8° rango +15 e +12', () => {
        const c = cleric('Pharasma', 'dagger');
        expect(strikes(c).map(s => s.slug)).toEqual(['sacred-armament', 'sacred-armament-thrown']);
        expect(melee(c).range).toBeUndefined();
        expect(thrown(c)!.damage).toMatchObject({ die: 'd6', modifier: 6, totalFormula: '3d6+6+1d6' });
        expect(thrown(c)!.range).toEqual({ incrementFt: 10, maxFt: 60 });
        expect(thrown(c)!.weapon).toMatchObject({ id: 'dagger', thrown: true });
        expect(melee(c, 8).damage.modifier).toBe(15);
        expect(thrown(c, 8)!.damage.modifier).toBe(12);
        expect(thrown(c, 8)!.traits.some(t => t.startsWith('reach'))).toBe(false);
    });

    it('portata all\'8° rango: 3 m (reach-10) senza il tratto, 4,5 m (reach-15) con un\'arma a portata; prima resta quella dell\'arma', () => {
        expect(melee(cleric('Shelyn', 'glaive')).traits).toContain('reach');
        const glaive = melee(cleric('Shelyn', 'glaive'), 8).traits;
        expect(glaive).toContain('reach-15');
        expect(glaive).not.toContain('reach');
        expect(melee(cleric('Iomedae', 'longsword'), 8).traits).toContain('reach-10');
        expect(melee(cleric('Iomedae', 'longsword')).traits.some(t => t.startsWith('reach'))).toBe(false);
    });

    it('chi è già Grande non diventa più grande: la portata non cambia', () => {
        const large = cleric('Iomedae', 'longsword', { ancestryId: getAncestries().find(a => a.name === 'Centaur')!.id });
        expect(view(large, 8).needsSpace).toBe(false);
        expect(melee(large, 8).traits.some(t => t.startsWith('reach'))).toBe(false);
    });

    it('Spaventato 1 abbassa attacco e danno dell\'arma preferita come ogni statistica della forma', () => {
        const scared = cleric('Iomedae', 'longsword', { conditions: [{ id: 'frightened', value: 1 }] } as unknown as Partial<Character>);
        expect(melee(scared).attack).toBe(20);
        expect(melee(scared).damage.modifier).toBe(8);
    });

    it('il pugno di Irori è un attacco senz\'armi: tiene il dado del proprio pugno (non è un\'arma semplice)', () => {
        const s = melee(cleric('Irori', 'fist'));
        expect(s.damage).toMatchObject({ die: 'd4', damageType: 'bludgeoning', modifier: 8 });
        expect(s.traits).toContain('unarmed');
    });
});

describe('Sacred Form: modificatore di attacco proprio con l\'arma preferita', () => {
    const strong = (extra: Partial<Character> = {}) => cleric('Iomedae', 'longsword', {
        abilityScores: { str: 22, dex: 10, con: 10, int: 10, wis: 10, cha: 10 },
        weaponProficiencies: [{ category: 'martial', proficiency: 'master' }],
        ...extra,
    } as Partial<Character>);

    it('più alto (+27) di quello della forma (+21): si usa il proprio, il danno resta quello della forma', () => {
        const s = melee(strong());
        expect(s).toMatchObject({ formBonus: 21, ownBonus: 27, usesOwn: true, attack: 27 });
        expect(s.damage.modifier).toBe(8);
    });

    it('la runa di potenza dell\'arma preferita impugnata conta; quella nello zaino no', () => {
        const sword = { id: weapon('Longsword').id, name: 'Longsword', instanceId: 'sw1', runes: { potencyRune: 2 }, quantity: 1, bulk: 1 };
        expect(melee(strong({ equipment: [{ ...sword, wielded: true }] } as unknown as Partial<Character>)).ownBonus).toBe(29);
        expect(melee(strong({ equipment: [sword] } as unknown as Partial<Character>)).ownBonus).toBe(27);
    });

    it('l\'armamento generico resta a +21 anche con un Pugno più alto: il proprio modificatore vale solo con l\'arma preferita', () => {
        const brawler = strong({ weaponProficiencies: [{ category: 'martial', proficiency: 'master' }, { category: 'unarmed', proficiency: 'master' }] } as Partial<Character>);
        for (const c of [{ ...brawler, sacredFormWeapon: undefined }, { ...brawler, deityId: undefined }]) {
            expect(melee(c)).toMatchObject({ usesOwn: false, attack: 21 });
        }
        expect(melee(brawler)).toMatchObject({ usesOwn: true, attack: 27 });
        expect(melee(brawler, 8)).toMatchObject({ usesOwn: false, attack: 28 });
        // All'8° rango: con le Fasce +2 il Pugno (+29) supera il +28, ma l'armamento generico resta quello della forma
        const wraps = { id: HANDWRAPS_ID, name: 'Handwraps of Mighty Blows', instanceId: 'hw1', runes: { potencyRune: 2 }, quantity: 1, bulk: 0, worn: true, invested: true };
        const generic = { ...brawler, sacredFormWeapon: undefined, equipment: [wraps] } as unknown as Character;
        expect(melee(generic, 8)).toMatchObject({ usesOwn: false, attack: 28 });
    });

    it('più basso: vale quello della forma', () => {
        expect(melee(cleric('Iomedae', 'longsword'))).toMatchObject({ usesOwn: false, attack: 21 });
    });

    it('conta anche la copia indossata', () => {
        const sword = { id: weapon('Longsword').id, name: 'Longsword', instanceId: 'sw1', runes: { potencyRune: 2 }, quantity: 1, bulk: 1, worn: true };
        expect(melee(strong({ equipment: [sword] } as unknown as Partial<Character>)).ownBonus).toBe(29);
    });

    it('nel Colpo da lancio il modificatore proprio è quello a distanza (Destrezza), con la runa del pugnale impugnato', () => {
        const thrower = (extra: Partial<Character> = {}) => cleric('Pharasma', 'dagger', {
            abilityScores: { str: 10, dex: 22, con: 10, int: 10, wis: 10, cha: 10 },
            weaponProficiencies: [{ category: 'simple', proficiency: 'master' }],
            ...extra,
        } as Partial<Character>);
        expect(thrown(thrower())).toMatchObject({ formBonus: 21, ownBonus: 27, usesOwn: true, attack: 27 });
        const dagger = { id: weapon('Dagger').id, name: 'Dagger', instanceId: 'dg1', runes: { potencyRune: 2 }, quantity: 1, bulk: 0, wielded: true };
        expect(thrown(thrower({ equipment: [dagger] } as unknown as Partial<Character>))!.ownBonus).toBe(29);
        // Con la sola Forza il lancio non guadagna nulla
        const brute = thrower({ abilityScores: { str: 22, dex: 10, con: 10, int: 10, wis: 10, cha: 10 } });
        expect(melee(brute).ownBonus).toBe(27);
        expect(thrown(brute)).toMatchObject({ usesOwn: false, attack: 21 });
    });

    it('pugno del Monaco: dado d6 e rune delle Fasce dei Colpi Possenti investite', () => {
        const monk = (equipment: unknown[] = []) => cleric('Irori', 'fist', { classId: getClassIdByName('Monk'), equipment } as unknown as Partial<Character>);
        const wraps = { id: HANDWRAPS_ID, name: 'Handwraps of Mighty Blows', instanceId: 'hw1', runes: { potencyRune: 2 }, quantity: 1, bulk: 0, worn: true, invested: true };
        expect(melee(monk()).damage.die).toBe('d6');
        expect(melee(monk([wraps])).ownBonus - melee(monk()).ownBonus).toBe(2);
    });
});

describe('Sacred Form: taglia', () => {
    const of = (ancestry: string) => cleric(undefined, undefined, { ancestryId: getAncestries().find(a => a.name === ancestry)!.id });

    it('«of the same size as you»: fino al 7° rango la forma ha la taglia del PG, senza chiedere spazio', () => {
        for (const [ancestry, size] of [['Halfling', 'small'], ['Human', 'medium'], ['Centaur', 'large']] as const) {
            for (const rank of [6, 7]) expect(view(of(ancestry), rank), `${ancestry} ${rank}`).toMatchObject({ size, needsSpace: false });
        }
    });

    it('all\'8° rango Medio o più piccolo diventa Grande; chi è già Grande resta com\'è, senza portata in più', () => {
        for (const ancestry of ['Halfling', 'Human']) {
            expect(view(of(ancestry), 8), ancestry).toMatchObject({ size: 'large', needsSpace: true });
            expect(melee(of(ancestry), 8).traits, ancestry).toContain('reach');
        }
        expect(view(of('Centaur'), 8)).toMatchObject({ size: 'large', needsSpace: false });
        expect(melee(of('Centaur'), 8).traits).not.toContain('reach');
    });
});

describe('Sacred Form: Sincretismo', () => {
    const syncretist = (doctrine: string, featId = 'syncretism') => cleric('Iomedae', 'longbow', {
        classSpecializationId: doctrine,
        feats: [{ featId, level: 1, source: 'class', choices: [deity('Erastil'), 'favored-weapon'] }],
    } as unknown as Partial<Character>);

    it('un Chierico non di Chiostro offre anche l\'arma preferita della seconda divinità (slug e _id del talento)', () => {
        for (const featId of ['syncretism', 'yVC5pVZaWczYWGTa']) {
            expect(getSacredFormWeaponOptions(syncretist('doctrine_warpriest', featId)).map(o => o.id)).toEqual(['longsword', 'longbow']);
        }
        expect(melee(syncretist('doctrine_warpriest')).weapon).toMatchObject({ id: 'longbow' });
    });

    it('il Chierico di Chiostro no: la scelta salvata si ignora', () => {
        expect(getSacredFormWeaponOptions(syncretist('doctrine_cloistered')).map(o => o.id)).toEqual(['longsword']);
        expect(melee(syncretist('doctrine_cloistered')).weapon).toBeUndefined();
    });
});
