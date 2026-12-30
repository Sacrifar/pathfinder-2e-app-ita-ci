// Lotto 1H (N11): le regole delle capacità di stirpe che la stirpe elenca (o che un talento concede) devono agire sulla scheda
import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character, CharacterFeat, EquippedItem } from '../types';
import { ancestries, classes } from '../data';
import { getFeats, getHeritages, getWeapons } from '../data/pf2e-loader';
import { recalculateCharacter } from './characterRecalculator';
import { getBulkStatus } from './encumbrance';
import { collectSituationalEffects, getOptionalRollModifiers, listOptionalRollModifiers } from './situationalEffects';
import { getEquippedStrikeItems, getStrikeLine } from './strikeData';
import { readSheet } from './__reference__/readSheet';
import { getRuleGrantedStrikes } from './grantedUnarmedStrikes';
import { getStrikeRows } from './printStrikes';
import { loadContentTranslations } from '../data/i18n';
import { it as italian } from '../i18n/it';
import { resolveAtomEntityName } from '../hooks/useRollAtomFormatter';
import { formatRollAtoms } from './rollAtomLabel';
import type { RollAtomsJoin } from './rollAtomTree';

const fighter = classes.find(c => c.name === 'Fighter')!;
const ancestry = (name: string) => ancestries.find(a => a.name === name)!.id;
const feat = (name: string, level = 1): CharacterFeat => {
    const f = getFeats().find(x => x.name === name)!;
    return { featId: f.rawId || f.id, level, source: 'class' };
};
const build = (ancestryName: string, extra: Partial<Character> = {}): Character =>
    recalculateCharacter({ ...createEmptyCharacter(), classId: fighter.id, level: 1, ancestryId: ancestry(ancestryName), ...extra } as Character);

/** Le spunte sul tiro di un privilegio: valore e tipo, sul tiro con quel selettore */
const ticks = (c: Character, selector: string, source: string) =>
    getOptionalRollModifiers(c, selector).filter(m => m.source === source).map(m => m.bonus);

/** Il modificatore come lo mostra la scheda */
const skill = (c: Character, name: string) => readSheet(c).skills[name];

describe('Centauro, Robust: i limiti di Ingombro salgono di 2', () => {
    it('limite di ingombro e massimo', () => {
        const centaur = getBulkStatus(build('Centaur'));
        const human = getBulkStatus(build('Human'));
        const str = (c: Character) => Math.floor((c.abilityScores.str - 10) / 2);
        expect(centaur.encumberedBulk).toBe(5 + str(build('Centaur')) + 2);
        expect(centaur.maxBulk).toBe(10 + str(build('Centaur')) + 2);
        expect(human.maxBulk).toBe(10 + str(build('Human')));
    });
});

describe('Folletto, Magical Strikes: i Colpi sono magici', () => {
    const strikes = (ancestryName: string) => {
        const dagger = getWeapons().find(w => w.name === 'Dagger')!;
        const entry: EquippedItem = { id: dagger.id, instanceId: 'd', name: 'Dagger', bulk: dagger.bulk, wielded: { hands: 1 }, runes: {} };
        const c = build(ancestryName, { equipment: [entry] });
        return getEquippedStrikeItems(c, getWeapons()).map(item => getStrikeLine(c, item, { language: 'en', t: (k: string) => k }));
    };
    it('anche il pugno e l\'arma impugnata', () => {
        const lines = strikes('Sprite');
        expect(lines.length).toBeGreaterThanOrEqual(2);
        for (const line of lines) expect(JSON.stringify(line)).toContain('"magical"');
        for (const line of strikes('Human')) expect(JSON.stringify(line)).not.toContain('"magical"');
    });
});

describe('gradi di successo sui tiri salvezza', () => {
    it.each([
        ['Merfolk', 'Aquatic Grace', { success: 'one-degree-better' }],
        ['Shoony', 'Blunt Snout', { all: 'one-degree-better' }],
    ])('%s, %s: spunta sul tiro', (name, source, record) => {
        const c = build(name as string);
        for (const save of ['fortitude', 'reflex', 'will']) {
            const found = getOptionalRollModifiers(c, save).filter(m => m.source === source);
            expect(found.map(m => m.degreeRule)).toEqual([record]);
        }
        expect(getOptionalRollModifiers(build('Human'), 'fortitude').filter(m => m.source === source)).toEqual([]);
    });
});

describe('bonus condizionati: spunta sul tiro, mai nei totali', () => {
    it.each([
        ['Android', 'Constructed', 'fortitude', 1],
        ['Android', 'Constructed', 'will', 1],
        ['Fleshwarp', 'Unusual Anatomy', 'fortitude', 1],
        ['Halfling', 'Keen Eyes', 'perception', 2],
        ['Kashrishi', 'Empathic Sense', 'perception', 2],
        ['Poppet', 'Constructed (Poppet)', 'reflex', 1],
        ['Tripkee', 'Natural Climber', 'skill-athletics', 2],
        ['Android', 'Emotionally Unaware', 'perception', -1],
    ])('%s, %s su %s', (name, source, selector, value) => {
        expect(ticks(build(name as string), selector as string, source as string)).toEqual([value]);
        expect(ticks(build('Human'), selector as string, source as string)).toEqual([]);
    });

    // Ancestry Guide, Fleshwarp: «+1 circumstance bonus to saves against diseases and poisons»: tutti i tiri salvezza (il dato Foundry diceva Tempra)
    it.each(['fortitude', 'reflex', 'will'])('Fleshwarp, Unusual Anatomy: anche su %s', save => {
        expect(ticks(build('Fleshwarp'), save, 'Unusual Anatomy')).toEqual([1]);
    });

    it('Scheletro: Benefici Base una volta sola, anche con la Dedizione Ghoul', () => {
        expect(ticks(build('Skeleton'), 'fortitude', 'Basic Undead Benefits')).toEqual([1]);
        expect(ticks(build('Skeleton', { level: 4, feats: [feat('Ghoul Dedication', 2)] }), 'fortitude', 'Basic Undead Benefits')).toEqual([1]);
    });

    it('Benefici Avanzati dal talento di 6°: +2 (malattie e veleni) e +1 (paralisi e sonno); sotto il livello niente', () => {
        const feats = [feat('Ghoul Dedication', 2), feat('Grave Strength', 6)];
        expect(ticks(build('Human', { level: 6, feats }), 'will', 'Advanced Undead Benefits').sort()).toEqual([1, 2]);
        expect(ticks(build('Human', { level: 5, feats }), 'will', 'Advanced Undead Benefits')).toEqual([]);
        expect(ticks(build('Human', { level: 5, feats }), 'will', 'Basic Undead Benefits')).toEqual([1]);
        expect(ticks(build('Human', { level: 1, feats }), 'will', 'Basic Undead Benefits')).toEqual([]);
    });
});

describe('capacità di un\'altra cartella', () => {
    it('Player Core 2, Kholo, Bite (txt 1135–1136): il tratto gnoll identifica il morso nella cartella kobold', () => {
        const c = build('Kholo');
        expect(getRuleGrantedStrikes(c)).toMatchObject([{ damage: '1d6', damageType: 'piercing', group: 'brawling', traits: ['unarmed'] }]);
        expect(getStrikeRows(c, { language: 'en' }).filter(r => /1d6.*piercing/.test(r.damage))).toHaveLength(1);
        expect(getRuleGrantedStrikes(build('Kobold'))).toEqual(getRuleGrantedStrikes(build('Human')));
    });

    it('Strongjaw Kobold conserva le proprie fauci accurate una sola volta', () => {
        const c = build('Kobold', { heritageId: getHeritages().find(h => h.name === 'Strongjaw Kobold')!.id });
        expect(getRuleGrantedStrikes(c)).toMatchObject([{ damage: '1d6', damageType: 'piercing', group: 'brawling', traits: expect.arrayContaining(['finesse', 'unarmed']) }]);
        expect(getStrikeRows(c, { language: 'en' }).filter(r => /1d6.*piercing/.test(r.damage))).toHaveLength(1);
    });
});

describe('Benefici dei Non Morti contro malattie e veleni', () => {
    // «Your bonus against disease and poison increases to +2»: il bonus sale, non se ne aggiunge un secondo
    const rows = (c: Character) => getOptionalRollModifiers(c, 'fortitude')
        .filter(m => /Undead Benefits/.test(m.source) && m.conditions.includes('disease')).map(m => [m.source, m.bonus, m.bonusType]);
    const feats = [feat('Ghoul Dedication', 2), feat('Grave Strength', 6)];
    it.each(['Human', 'Skeleton'])('%s con i Benefici Avanzati: una sola spunta, da +2', name => {
        expect(rows(build(name, { level: 6, feats }))).toEqual([['Advanced Undead Benefits', 2, 'circumstance']]);
    });
    it('scendendo sotto il 6° torna la spunta da +1 (il talento resta sul personaggio)', () => {
        expect(rows(build('Human', { level: 5, feats }))).toEqual([['Basic Undead Benefits', 1, 'circumstance']]);
    });
});

describe('le spunte in italiano', () => {
    const t = (key: string) => (italian as Record<string, string>)[key] || key;
    const label = (m: { conditions: string[]; source: string; conditionsJoin?: RollAtomsJoin }) => formatRollAtoms(m.conditions,
        { t, language: 'it', entityName: (kind, slug) => resolveAtomEntityName(kind, slug, 'it', t) }, m.source, m.conditionsJoin);
    const row = (ancestryName: string, source: string) => {
        const m = listOptionalRollModifiers(build(ancestryName)).find(x => x.source === source)!;
        return `${m.sourceIt ?? m.source} | ${label(m)}`;
    };
    it('nome della capacità, tratti e distanza in metri', async () => {
        await loadContentTranslations();
        // Decisione del 2026-12-13: in un «o»/«e» l'etichetta comune si scrive una volta, non a ogni voce
        expect(row('Android', 'Constructed')).toBe('Costruito | Effetto con tratto: Malattia, Veleno o Radiazioni');
        expect(row('Halfling', 'Keen Eyes')).toContain('Occhi Acuti | Azione: Individuare, Bersaglio entro 9 m');
        expect(row('Kashrishi', 'Empathic Sense')).toContain('Bersaglio entro 4,5 m e non: Tratto bersaglio: Privo di intelletto');
        expect(row('Poppet', 'Constructed (Poppet)')).toContain('Effetto con tratto: Morte, Malattia, Risucchiato, Paralizzato, Veleno o Nauseato');
        expect(row('Shoony', 'Blunt Snout')).toBe('Muso Tozzo | Effetto con tratto: Olfattivo o Inalato');
    }, 60000);
});

describe('bonus e penalità sempre attivi', () => {
    it('Android: -1 di circostanza a Diplomazia ed Esibizione, già nel totale', () => {
        const android = build('Android');
        const without = { ...android, buffs: (android.buffs ?? []).filter(b => b.name !== 'Emotionally Unaware') };
        for (const name of ['diplomacy', 'performance']) expect(skill(android, name)).toBe(skill(without, name) - 1);
        expect(skill(android, 'athletics')).toBe(skill(without, 'athletics'));
        // La stessa penalità non è anche una spunta
        expect(ticks(android, 'skill-diplomacy', 'Emotionally Unaware')).toEqual([]);
    });

    it('Samsaran: +1 di circostanza alle abilità non addestrate, non a quelle addestrate, senza spunta', () => {
        const c = build('Samsaran', { skills: [] });
        const untrained = c.skills.filter(s => s.proficiency === 'untrained').map(s => s.name.toLowerCase());
        const trained = c.skills.filter(s => s.proficiency !== 'untrained').map(s => s.name.toLowerCase());
        const boosted = new Set((c.buffs ?? []).filter(b => b.name === 'Cryptomnesia').map(b => String(b.selector).replace(/^skill-/, '')));
        expect([...boosted].sort()).toEqual([...untrained].sort());
        expect(trained.filter(n => boosted.has(n))).toEqual([]);
        expect((c.buffs ?? []).filter(b => b.name === 'Cryptomnesia').every(b => b.bonus === 1 && b.type === 'circumstance')).toBe(true);
        expect(listOptionalRollModifiers(c).filter(m => m.source === 'Cryptomnesia')).toEqual([]);
        expect(collectSituationalEffects(c).unresolved.filter(e => e.source.name === 'Cryptomnesia')).toEqual([]);
        expect(collectSituationalEffects(c).rollModifiers.filter(e => e.source.name === 'Cryptomnesia')).toEqual([]);
    });
});
