import { afterEach, describe, expect, it } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character, EquippedItem } from '../types';
import { ancestries, classes } from '../data';
import { getWeapons } from '../data/pf2e-loader';
import { recalculateCharacter } from './characterRecalculator';
import { collectSituationalEffects, getOptionalRollModifiers } from './situationalEffects';
import { applyArmedModifiers, clearArmedModifiers, setArmedModifier } from './optionalRollStore';
import { hasShownWeaponNote } from './weaponNotes';
import { buildWeaponStrikeView } from './weaponStrikeView';
import { setSituationToggle } from './situationalToggles';
import { getStrikeOutcomeNotes } from './strikeOutcomeTicks';

/* Le note delle armi (regole `Note`) erano lette ma non comparivano da nessuna parte. */

const weapon = (name: string) => getWeapons().find(w => w.name === name)!;
const sheet = (name: string, extra: Partial<EquippedItem>): Character => recalculateCharacter({
    ...createEmptyCharacter(), level: 20, ancestryId: ancestries.find(a => a.name === 'Human')!.id, classId: classes.find(c => c.name === 'Fighter')!.id,
    equipment: [{ id: weapon(name).id, instanceId: 'g', name, bulk: 0, ...extra } as EquippedItem],
} as Character);
const ticks = (character: Character, name: string) => getOptionalRollModifiers(character, 'skill-athletics').filter(m => m.source === name);

afterEach(() => clearArmedModifiers());

describe('Guanti d\'Arme Scottanti: la nota compare sul tiro di Atletica per Afferrare', () => {
    it.each([
        ['Scalding Gauntlets', 'Guanti d\'Arme Scottanti', 26, '2d6'],
        ['Scalding Gauntlets (Greater)', 'Guanti d\'Arme Scottanti (Superiori)', 28, '2d6'],
        ['Scalding Gauntlets (Major)', 'Guanti d\'Arme Scottanti (Maggiori)', 32, '3d6'],
        ['Scalding Gauntlets (True)', 'Guanti d\'Arme Scottanti (Supremi)', 36, '4d6'],
    ])('%s («%s»): spunta senza bonus con CD %i e %s, impugnati o indossati', (name, italian, dc, dice) => {
        for (const carry of [{ wielded: { hands: 1 as const } }, { worn: true }]) {
            const character = sheet(name, { invested: true, ...carry });
            const found = ticks(character, name);
            expect(found.map(m => [m.bonus, m.conditions, m.sourceIt])).toEqual([[0, ['action:grapple'], italian]]);
            expect(found[0].degreeNoteIt).toContain(`Tempra CD ${dc}`);
            expect(found[0].degreeNoteIt).toContain(`${dice} danni persistenti da fuoco`);
            expect(found[0].degreeNoteIt).toContain('Nauseato 1');
            expect(found[0].degreeNote).toContain(`DC ${dc}`);
            expect(found[0].degreeNote).toContain(`${dice} persistent fire damage`);
        }
    });

    it('il tiro che usa la spunta porta la nota nella sua descrizione', () => {
        const character = sheet('Scalding Gauntlets', { invested: true, worn: true });
        setArmedModifier(ticks(character, 'Scalding Gauntlets')[0], true);
        const roll = applyArmedModifiers('skill-athletics', 10, character.buffs);
        expect(roll.modifier).toBe(10);
        expect(roll.labelSuffix).toMatch(/DC 26|CD 26/);
    });

    it('non investiti o nello zaino: niente; nessuna riga nel pannello situazionale', () => {
        expect(ticks(sheet('Scalding Gauntlets', { worn: true }), 'Scalding Gauntlets')).toEqual([]);
        expect(ticks(sheet('Scalding Gauntlets', { containerId: 'zaino' }), 'Scalding Gauntlets')).toEqual([]);
        expect(collectSituationalEffects(sheet('Scalding Gauntlets', { invested: true, worn: true })).groups).toEqual([]);
    });
});

const versions = (name: string, ...ranks: string[]) => ranks.map(rank => (rank ? `${name} (${rank})` : name));
const FOUR = ['Greater', 'Lesser', 'Major', 'Moderate'];

const strikeNotes = (name: string, c = sheet(name, { wielded: { hands: 1 } })) =>
    buildWeaponStrikeView(c, weapon(name), c.equipment[0], false, () => '').view.outcomeNotes ?? [];

describe('Note nella finestra del Colpo', () => {
    it.each([
        ['Black Scorpion Stingmace', '36', '36'],
        ['Bloodletting Kukri', 'temporary', 'temporanei'],
        ['Cane of the Maelstrom', 'Warpwave', 'Ondata Deformante'],
        ['Dazzling Shortbow', 'Dazzled', 'Abbagliato'],
        ['Erraticannon', 'add 1d6 damage', 'aggiungi 1d6 danni'],
        ['Fearcutter', 'unholy', 'sacrilego'],
        ['Flaying Knife', 'disease', 'malattie'],
        ['Gluttonous Spear', 'Enfeebled', 'Indebolito'],
        ['Golden Blade of Mzali', 'flat check', 'prova semplice'],
        ['Holy Water', 'unholy', 'sacrilego'],
        ["Hyldarf's Fang", 'resistance', 'resistenza'],
        ['Jistkan Colossus Crusher', 'construct', 'costrutto'],
        ['Kithrender', '30 feet', '9 m'],
        ['Little Love', 'Leap', 'Saltare'],
        ['Serpent Dagger', 'Sickened', 'Nauseato'],
        ['Shard of Self-Destruction', 'Verex', 'Verex'],
        ['Unholy Water', 'holy', 'sacro'],
        ['Blasting Stone (Greater)', 'DC 28', 'CD 28'],
        ['Blasting Stone (Lesser)', 'DC 17', 'CD 17'],
        ['Blasting Stone (Moderate)', 'DC 20', 'CD 20'],
        ['Blasting Stone (Major)', 'DC 36', 'CD 36'],
        ...versions('Bottled Lightning', ...FOUR).map(n => [n, 'Off-Guard', 'Impreparato']),
        ['Boulder Seed', 'Medium', 'Media'],
        ['Boulder Seed (Greater)', 'Large', 'Grande'],
        ...versions('Crystal Shards', 'Greater', 'Major', 'Moderate').map(n => [n, '5 feet', '1,5 m']),
    ])('%s porta la nota bilingue sul critico', (name, en, it) => {
        const notes = strikeNotes(name).filter(n => n.outcomes.includes('criticalSuccess'));
        expect(notes.some(n => n.text.includes(en) && n.textIt.includes(it))).toBe(true);
        if (name.startsWith('Crystal Shards')) expect(notes[0].text).toContain('The target can Interact');
        if (name === 'Erraticannon') {
            expect(notes[0].text.match(/1d8/g)).toHaveLength(2);
            expect(notes[0].textIt.match(/1d8/g)).toHaveLength(2);
        }
    });

    it.each([
        ['Golden Blade of Mzali', 'persistent fire', 'danni persistenti da fuoco'],
        ['Little Love', 'Spring-Heeled Jack can Vault', 'Volteggiare, se sei Spring-Heeled Jack'],
        ['Shard of Self-Destruction', 'persistent bleed', '1d6 danni persistenti da sanguinamento'],
    ])('%s precisa l’effetto esclusivo del critico', (name, en, it) => {
        expect(strikeNotes(name)).toContainEqual(expect.objectContaining({
            outcomes: ['criticalSuccess'], text: expect.stringContaining(en), textIt: expect.stringContaining(it),
        }));
    });

    it.each([
        ['Boastful Hunter', 'insulted-weapon', 'misfire', 'inceppamento'],
        ...versions('Carver-cutter', '', 'Greater', 'Major', 'True').map(n => [n, 'chop-down', 'Clumsy', 'Maldestro']),
    ])('%s segue la spunta anche dopo lo spegnimento', (name, atom, en, it) => {
        const c = sheet(name, { wielded: { hands: 1 } });
        expect(strikeNotes(name, c)).toEqual([]);
        const on = setSituationToggle(c, atom, true);
        const notes = strikeNotes(name, on);
        expect(notes).toHaveLength(1);
        expect(notes[0].text).toContain(en);
        expect(notes[0].textIt).toContain(it);
        expect(notes[0].outcomes.includes('failure')).toBe(atom === 'insulted-weapon');
        expect(strikeNotes(name, setSituationToggle(on, atom, false))).toEqual([]);
    });

    it('distingue critico, colpo a segno e area di spargimento', () => {
        expect(strikeNotes('Bloodletting Kukri').flatMap(n => n.outcomes)).toEqual(['criticalSuccess']);
        expect(strikeNotes('Bottled Lightning (Lesser)').flatMap(n => n.outcomes).sort()).toEqual(['criticalSuccess', 'success']);
        expect(strikeNotes('Holy Water').flatMap(n => n.outcomes).sort()).toEqual(['criticalSuccess', 'failure', 'success']);
    });
});

describe('Fucili e bombe', () => {
    it.each([
        ['Drake Rifle (Acid)', 'Sickened', 'Nauseato'],
        ['Drake Rifle (Cold)', '10 feet', '3 m'],
        ['Drake Rifle (Electricity)', 'Off-Guard', 'Impreparato'],
        ['Drake Rifle (Fire)', 'Prone', 'Se poggia al suolo, cade Prono.'],
        ['Drake Rifle (Poison)', 'Enfeebled', 'Indebolito'],
        ['Dwarven Daisy (Lesser)', 'DC 16', 'CD 16'],
        ['Dwarven Daisy (Moderate)', 'DC 18', 'CD 18'],
        ...FOUR.map((rank, i) => [`Frost Vial (${rank})`, ['10 feet', '5 feet', '15 feet', '10 feet'][i], ['3 m', '1,5 m', '4,5 m', '3 m'][i]]),
        ...FOUR.map((rank, i) => [`Ghost Charge (${rank})`, 'Enfeebled', 'Indebolito ' + [2, 1, 2, 1][i]]),
        ...FOUR.map((rank, i) => [`Glue Bomb (${rank})`, 'Escape', 'CD ' + [28, 17, 37, 19][i]]),
        ...FOUR.map((rank, i) => [`Goo Grenade (${rank})`, 'circumstance', 'CD ' + [26, 15, 35, 17][i]]),
    ])('%s mostra l’effetto a segno', (name, en, it) => {
        const notes = strikeNotes(name);
        for (const degree of ['criticalSuccess', 'success'] as const) {
            expect(notes.some(n => n.outcomes.includes(degree) && n.text.includes(en) && n.textIt.includes(it))).toBe(true);
        }
        if (name.startsWith('Drake')) {
            expect(notes.map(n => n.text).join(' ')).not.toContain('1d4 +');
            for (const note of notes) expect(note.textIt).toContain('Colpo del Draghetto');
        }
        if (name.startsWith('Ghost')) expect(notes.some(n => n.outcomes.includes('failure'))).toBe(true);
        if (name.startsWith('Glue') || name.startsWith('Goo')) {
            expect(notes[0].textIt).toContain(`il bersaglio può Sfuggire (${it}) o Interagire 3 volte in totale`);
            expect(notes[0].text).toContain('The target can Escape');
        }
        if (name.startsWith('Glue')) expect(notes.filter(n => n.textIt.includes('Immobilizzato')).flatMap(n => n.outcomes)).toEqual(['criticalSuccess']);
    });

    it.each(FOUR)('le bombe distinguono il critico dal successo (%s)', rank => {
        const notes = (name: string) => strikeNotes(`${name} (${rank})`);
        expect(notes('Dread Ampoule').map(n => [n.outcomes, n.textIt])).toEqual([
            [['success'], expect.stringContaining('Spaventato 1')],
            [['criticalSuccess'], expect.stringContaining('Spaventato 2')],
        ]);
        expect(notes('Mud Bomb').flatMap(n => n.outcomes)).toEqual(['criticalSuccess']);
        expect(notes('Necrotic Bomb').filter(n => n.textIt.includes('Nauseato ' + [3, 1, 4, 2][FOUR.indexOf(rank)])).flatMap(n => n.outcomes)).toEqual(['criticalSuccess']);
    });
});

describe('Bombe e pistole a ragnatela', () => {
    it.each(FOUR)('conserva esiti, CD e durate per il grado %s', rank => {
        const i = FOUR.indexOf(rank);
        const notes = (name: string) => strikeNotes(`${name} (${rank})`);
        const texts = (name: string, outcome: 'success' | 'criticalSuccess' | 'failure') =>
            notes(name).filter(n => n.outcomes.includes(outcome)).map(n => n.textIt).join(' ');
        expect(texts('Peshpine Grenade', 'success')).toContain('Sbigottito ' + [2, 1, 3, 1][i]);
        expect(texts('Pressure Bomb', 'success')).toContain(['Media', 'Minuscola', 'Grande', 'Piccola'][i]);
        expect(texts('Pressure Bomb', 'success')).not.toContain('Prono');
        expect(texts('Pressure Bomb', 'criticalSuccess')).toContain('Prono');
        expect(texts('Redpitch Bomb', 'success')).toBe('');
        expect(texts('Redpitch Bomb', 'criticalSuccess')).toContain('Maldestro ' + [2, 1, 3, 1][i]);
        expect(texts('Skunk Bomb', 'failure')).toContain('Tempra CD ' + [28, 15, 37, 17][i]);
        expect(texts('Sulfur Bomb', 'success')).toContain('Percezione');
        expect(texts('Sulfur Bomb', 'criticalSuccess')).toContain('Nauseato 1');
        expect(texts('Sulfur Bomb', 'criticalSuccess')).not.toContain('Percezione');
        expect(texts('Tallow Bomb', 'criticalSuccess')).toContain('vivente');
        expect(texts('Tallow Bomb', 'criticalSuccess')).toContain('danni persistenti da fuoco');
        expect(texts('Vexing Vapor', 'success')).toContain('prossimo turno');
        expect(texts('Vexing Vapor', 'criticalSuccess')).toContain('1 minuto');
        expect(texts('Water Bomb', 'success')).toContain('CD 10');
        expect(!!texts('Water Bomb', 'failure')).toBe(rank === 'Greater' || rank === 'Major');
    });

    it.each(versions('Spider Gun', '', 'Greater', 'Major'))('%s ricorda il veleno solo sul critico', name => {
        const notes = strikeNotes(name);
        expect(notes.flatMap(n => n.outcomes)).toEqual(['criticalSuccess']);
        expect(notes[0].textIt).toContain('danni persistenti da veleno');
        expect(notes[0].text).toContain('poison');
    });
});

describe('Copertura delle regole Note delle armi', () => {
    it('ogni arma con Note ha un testo', () => {
        const missing = getWeapons()
            .filter(w => (w.rules ?? []).some(r => (r as { key?: string }).key === 'Note') && !hasShownWeaponNote(w))
            .map(w => w.name)
            .sort();
        expect(missing).toEqual([]);
    });

    it('i testi del Colpo hanno entrambe le lingue, senza chiavi, unità inglesi in italiano o doppioni', () => {
        const c = { ...createEmptyCharacter(), activeToggles: ['insulted-weapon', 'chop-down'] } as Character;
        for (const w of getWeapons()) {
            const notes = getStrikeOutcomeNotes(c, w);
            expect(new Set(notes.map(n => n.textIt)).size, w.name).toBe(notes.length);
            for (const n of notes) {
                expect(n.sourceIt, w.name).toBeTruthy();
                expect(n.text, w.name).not.toMatch(/^$|PF2E\./);
                expect(n.textIt, w.name).not.toMatch(/^$|PF2E\.|\b(ft|feet|foot)\b/i);
                expect(n.textIt).not.toEqual(n.text);
            }
        }
    });
});
