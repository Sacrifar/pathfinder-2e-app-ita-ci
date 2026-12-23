/**
 * N08 (fix 1G): i numeri delle forme di battaglia che il Foundry sbaglia e che i manuali dicono (Impossible Magic p. 122, 130-134; Player Core
 * p. 344 per Monstrosity Form). Le correzioni stanno in data/errataSystem.ts (fixKnownBattleForm). Qui si prova cio' che la scheda Forma mostra.
 */
import { describe, expect, it } from 'vitest';
import { createEmptyCharacter, type Character } from '../types/character';
import { getBattleForms } from '../data/battleForms';
import { getBattleFormMinRank } from '../data/battleFormMinRank';
import { computeBattleFormView, type BattleFormView } from './battleFormView';
import { activateBattleForm } from './battleFormState';
import { getBattleFormFamilyOptions, getBattleFormRankOptions } from './battleFormTab';
import { getClassIdByName } from '../data/classMetadata';

function wizard(level = 19): Character {
    return {
        ...createEmptyCharacter(), level,
        abilityScores: { str: 10, dex: 10, con: 10, int: 18, wis: 10, cha: 10 },
        hitPoints: { current: 100, max: 100, temporary: 0 },
    } as Character;
}

const defOf = (name: string) => {
    const def = getBattleForms().find(f => f.name === name);
    if (!def) throw new Error(`forma assente: ${name}`);
    return def;
};

function view(name: string, rank: number, choices: Record<string, string> = {}): BattleFormView {
    return computeBattleFormView(wizard(), { formId: defOf(name).id, rank, choices, source: 'spell' })!;
}

const strike = (v: BattleFormView, slug: string) => {
    const s = v.strikes.find(x => x.slug === slug);
    if (!s) throw new Error(`Colpo assente: ${slug} (${v.strikes.map(x => x.slug).join(', ')})`);
    return s;
};

describe('N08: Angel Form (Impossible Magic p. 122)', () => {
    const pick = (key: string) => ({ 'angel-form': key });

    it.each([
        ['balisse', ['scimitar']],
        ['choral', ['fist', 'piercing-hymn']],
        ['kuribu', ['composite-shortbow', 'fist']],
        ['tennin', ['fist']],
    ])('%s al 9° rango: bonus ai danni +20 su ogni Colpo; al 7° resta +12', (key, slugs) => {
        for (const slug of slugs) {
            expect(strike(view('Angel Form', 9, pick(key)), slug).damage.modifier).toBe(20);
            expect(strike(view('Angel Form', 7, pick(key)), slug).damage.modifier).toBe(12);
        }
    });

    it('Tennin al 7° e 8° rango ha 40 PF temporanei, al 9° 60', () => {
        expect(view('Angel Form', 7, pick('tennin')).tempHp?.granted).toBe(40);
        expect(view('Angel Form', 8, pick('tennin')).tempHp?.granted).toBe(40);
        expect(view('Angel Form', 9, pick('tennin')).tempHp?.granted).toBe(60);
    });
});

describe('N08: Daemon Form (Impossible Magic p. 130)', () => {
    const pick = (key: string) => ({ 'daemon-form': key });

    it.each(['lacridaemon', 'leukodaemon', 'meladaemon', 'venedaemon'])('%s: 20 PF temporanei', key => {
        expect(view('Daemon Form', 6, pick(key)).tempHp?.granted).toBe(20);
    });

    it('Meladaemon: fauci 2d10+12 e artiglio 1d6+12 tagliente', () => {
        const v = view('Daemon Form', 6, pick('meladaemon'));
        expect(strike(v, 'jaws').damage.formula).toBe('2d10+12');
        expect(strike(v, 'claw').damage.formula).toBe('1d6+12');
        expect(strike(v, 'claw').damage.damageType).toBe('slashing');
    });
});

describe('N08: Demon Form (Impossible Magic p. 130-131)', () => {
    const pick = (key: string) => ({ 'demon-form': key });

    it('Abrikandilu: i detriti scagliati sono a distanza (6 m), contundenti, 2d6+12', () => {
        const debris = strike(view('Demon Form', 6, pick('abrikandilu')), 'hurled debris');
        expect(debris.range).toEqual({ incrementFt: 20, maxFt: 120 });
        expect(debris.damage.formula).toBe('2d6+12');
        expect(debris.damage.damageType).toBe('bludgeoning');
        // «hurled debris (range increment 20 feet, unholy)»: nessun tratto unarmed
        expect(debris.traits).toEqual(['unholy']);
    });

    it('Brimorak: Spada Fiammeggiante e zoccolo con bonus ai danni +12', () => {
        const v = view('Demon Form', 6, pick('brimorak'));
        expect(strike(v, 'longsword').damage.modifier).toBe(12);
        expect(strike(v, 'hoof').damage.modifier).toBe(12);
    });

    it('Velocità: 30 per Brimorak e Kithangian, 25 per Abrikandilu e Vloriak', () => {
        expect(view('Demon Form', 6, pick('brimorak')).speeds).toEqual({ land: 30 });
        expect(view('Demon Form', 6, pick('kithangian')).speeds).toEqual({ land: 30 });
        expect(view('Demon Form', 6, pick('abrikandilu')).speeds).toEqual({ land: 25 });
        expect(view('Demon Form', 6, pick('vloriak')).speeds).toEqual({ land: 25 });
    });
});

describe('N08: Devil Form (Impossible Magic p. 132)', () => {
    const pick = (key: string) => ({ 'devil-form': key });

    it.each(['coarti', 'levaloch', 'sarglagon', 'vordine'])('%s: ogni Colpo ha attacco di forma +20 e bonus ai danni +12', key => {
        const v = view('Devil Form', 6, pick(key));
        expect(v.strikes.map(s => s.formBonus)).toEqual(v.strikes.map(() => 20));
        expect(v.strikes.map(s => s.damage.modifier)).toEqual(v.strikes.map(() => 12));
    });

    it('Vordine: solo Velocità 25 (niente scalata)', () => {
        expect(view('Devil Form', 6, pick('vordine')).speeds).toEqual({ land: 25 });
    });
});

describe('N08: Dinosaur Form (Player Core)', () => {
    it('Deinonico Velocità 40, Stegosauro 30', () => {
        expect(view('Dinosaur Form (Deinonychus)', 4).speeds).toEqual({ land: 40 });
        expect(view('Dinosaur Form (Stegosaurus)', 4).speeds).toEqual({ land: 30 });
    });

    it('Stegosauro: la coda è perforante', () => {
        expect(strike(view('Dinosaur Form (Stegosaurus)', 4), 'tail').damage.damageType).toBe('piercing');
    });
});

describe('N08: Element Embodied (Impossible Magic p. 134)', () => {
    it.each([
        ['Air', 'acrobatics'], ['Fire', 'acrobatics'], ['Metal', 'acrobatics'],
        ['Earth', 'athletics'], ['Water', 'athletics'], ['Wood', 'athletics'],
    ])('%s: %s +36', (element, skill) => {
        const v = view(`Element Embodied (${element})`, 10);
        expect(v.skills.find(s => s.id === skill)?.formMod).toBe(36);
    });

    // «Your attack modifier is +34, and your damage bonus is +15»; per elemento i dadi del testo
    it.each([
        ['Air', { gust: '3d12+15', 'lightning-lash': '3d10+15' }],
        ['Earth', { fist: '3d12+15', rock: '3d8+15' }],
        ['Fire', { tendril: '3d10+15', 'fire-mote': '3d8+15' }],
        ['Metal', { blade: '3d12+15', 'metal-shard': '3d8+15' }],
        ['Water', { wave: '3d12+15', 'water-spout': '3d8+15' }],
        ['Wood', { branch: '3d10+15', seed: '3d8+15' }],
    ])('%s: danni di ogni Colpo, in mischia e a distanza', (element, expected) => {
        const v = view(`Element Embodied (${element})`, 10);
        expect(Object.fromEntries(v.strikes.map(s => [s.slug, s.damage.formula]))).toEqual(expected);
    });

    it('il persistente 2d6 del Viticcio resta', () => {
        expect(strike(view('Element Embodied (Fire)', 10), 'tendril').extras).toContainEqual(expect.objectContaining({ kind: 'persistent', formula: '2d6' }));
    });
});

describe('N08: Monstrosity Form (Kaiju)', () => {
    it('è una forma di 9° rango (valori del 9° rango) e si attiva al 17° livello', () => {
        const def = defOf('Monstrosity Form (Kaiju)');
        expect(def.rank).toBe(9);
        expect(getBattleFormMinRank(def.id)).toBe(9);
        const on = activateBattleForm(wizard(17), { formId: def.id, rank: 9 });
        expect(on.battleForm?.formId).toBe(def.id);
        const v = computeBattleFormView(on, on.battleForm!)!;
        expect(v.ac?.base).toBe(22 + 17);
        expect(v.tempHp?.granted).toBe(25);
    });

    it('il Druido con Monstrosity Shape e Heart of the Kaiju la trova con Forma Selvaggia, anche senza avere l\'incantesimo', () => {
        const druid: Character = {
            ...wizard(20), classId: getClassIdByName('Druid')!,
            feats: ['untamed-form', 'monstrosity-shape', 'heart-of-the-kaiju'].map(featId => ({ featId, level: 20, source: 'class' as const, slotType: 'class' as const })),
        };
        const family = getBattleFormFamilyOptions(druid).families.find(f => f.family === 'Monstrosity Form')!;
        expect(family.sources).toContain('untamed-form');
        const kaiju = family.forms.find(f => f.variant === 'Kaiju')!;
        expect(getBattleFormRankOptions(druid, kaiju, 'untamed-form').length).toBeGreaterThan(0);
    });

    it('si offre solo con Heart of the Kaiju (slug o _id Foundry), non a chi ha solo Monstrosity Form', () => {
        const caster = (feats: Character['feats']): Character => ({
            ...wizard(20), feats,
            spellcasting: { ...(createEmptyCharacter().spellcasting ?? {}), knownSpells: ['8AMvNVOUEtxBCDvJ'] } as unknown as Character['spellcasting'],
        });
        const variants = (c: Character) => getBattleFormFamilyOptions(c).families.find(f => f.family === 'Monstrosity Form')!.forms.map(f => f.variant ?? '');
        expect(variants(caster([]))).toEqual(['']);
        for (const featId of ['heart-of-the-kaiju', '1ul2dasQBdlaMEC5']) {
            expect(variants(caster([{ featId, level: 20, source: 'class', slotType: 'class' }]))).toContain('Kaiju');
        }
    });
});
