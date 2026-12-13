/**
 * N09 (fix 1G): gli effetti della forma di battaglia che la scheda non applicava. Testo: Player Core (Aerial, Dragon Form) e Impossible Magic
 * (Angel, Daemon, Devil, Demon, Cosmic, Fey Form); War of Immortals per Devouring Dark Form. Qui si prova cio' che il giocatore vede: la vista della
 * scheda Forma e le spunte sui tiri salvezza del personaggio. Le forme non cambiano mai le statistiche del personaggio.
 */
import { describe, expect, it } from 'vitest';
import { createEmptyCharacter, type Character } from '../types/character';
import { getBattleForms } from '../data/battleForms';
import { computeBattleFormView, type BattleFormView } from './battleFormView';
import { activateBattleForm } from './battleFormState';
import { getOptionalRollModifiers, listOptionalRollModifiers } from './situationalEffects';
import { getBattleFormDamageRollFormula, getBattleFormFamilyOptions, hasBattleFormTab } from './battleFormTab';
import { isInBattleForm, showManualBattleFormToggle } from './inventorArmor';
import { stackOptionalBonus } from './optionalRollStore';

function wizard(level = 19): Character {
    return {
        ...createEmptyCharacter(), level,
        abilityScores: { str: 18, dex: 10, con: 10, int: 18, wis: 10, cha: 10 },
        weaponProficiencies: [{ category: 'unarmed', proficiency: 'trained' }],
        hitPoints: { current: 100, max: 100, temporary: 0 },
    } as Character;
}

const defOf = (name: string) => {
    const def = getBattleForms().find(f => f.name === name);
    if (!def) throw new Error(`forma assente: ${name}`);
    return def;
};

function view(name: string, rank: number, choices: Record<string, string> = {}, character = wizard()): BattleFormView {
    return computeBattleFormView(character, { formId: defOf(name).id, rank, choices, source: 'spell' })!;
}

const strike = (v: BattleFormView, slug: string) => {
    const s = v.strikes.find(x => x.slug === slug);
    if (!s) throw new Error(`Colpo assente: ${slug} (${v.strikes.map(x => x.slug).join(', ')})`);
    return s;
};

/** La scheda con la forma attiva (come dopo «Attiva forma») */
const inForm = (name: string, rank: number, choices: Record<string, string> = {}) =>
    activateBattleForm(wizard(), { formId: defOf(name).id, rank, choices });

const saveTicks = (character: Character) => listOptionalRollModifiers(character)
    .filter(m => m.id.startsWith('battle-form:'))
    .map(m => ({ bonus: m.bonus, type: m.bonusType, selectors: m.selectors, conditions: m.conditions, join: m.conditionsJoin }));

describe('N09: bonus di stato al volo di Aerial Form', () => {
    it.each([
        ['Bat', 30], ['Bird', 50], ['Pterosaur', 40], ['Wasp', 40],
    ])('%s: volo %i al 4° rango, +10 al 5°, +15 dal 6°', (variant, base) => {
        const name = `Aerial Form (${variant})`;
        expect(view(name, 4).speeds.fly).toBe(base);
        expect(view(name, 5).speeds.fly).toBe(base + 10);
        expect(view(name, 6).speeds.fly).toBe(base + 15);
        expect(view(name, 10).speeds.fly).toBe(base + 15);
    });
});

describe('N09: Velocità del tipo di drago (Dragon Form)', () => {
    const speeds = (dragon: string) => view('Dragon Form', 6, { dragonForm: dragon }).speeds;

    it('il tipo di drago aggiunge scavare 6 m, scalare 12 m o nuotare 18 m (20, 40, 60 piedi)', () => {
        expect(speeds('magma')).toMatchObject({ burrow: 20, fly: 100, land: 40 });
        expect(speeds('mirage')).toMatchObject({ climb: 40 });
        expect(speeds('bog')).toMatchObject({ swim: 60 });
        expect(Object.keys(speeds('cinder')).sort()).toEqual(['fly', 'land']);
    });
});

describe('N09: taglia del Kithangian (Demon Form)', () => {
    it('Grande solo per il Kithangian', () => {
        expect(view('Demon Form', 6, { 'demon-form': 'kithangian' }).size).toBe('large');
        expect(view('Demon Form', 6, { 'demon-form': 'brimorak' }).size).toBe('medium');
        expect(view('Demon Form', 6, { 'demon-form': 'kithangian' }).needsSpace).toBe(true);
    });
});

describe('N09: danno extra fisso di un Colpo', () => {
    it('Deinonico: artiglio con 1 di sanguinamento persistente (tiro a parte, anche coi dadi raddoppiati)', () => {
        for (const rank of [4, 7]) {
            const extras = strike(view('Dinosaur Form (Deinonychus)', rank), 'talon').extras;
            expect(extras).toContainEqual(expect.objectContaining({ kind: 'persistent', formula: '1', damageType: 'bleed' }));
        }
        expect(strike(view('Dinosaur Form (Deinonychus)', 4), 'jaws').extras).toEqual([]);
    });

    it('Unicorno: il corno somma 1 danno spirituale al tiro dei danni', () => {
        const horn = strike(view('Fey Form', 4, { 'fey-form': 'unicorn' }), 'horn');
        expect(horn.damage.totalFormula).toBe('1d10+8+1');
        expect(getBattleFormDamageRollFormula(horn, new Set())).toBe('1d10+8+1');
        expect(horn.extras).toContainEqual(expect.objectContaining({ kind: 'always', formula: '1', damageType: 'spirit' }));
        expect(strike(view('Fey Form', 4, { 'fey-form': 'unicorn' }), 'hoof').damage.totalFormula).toBe('1d8+8');
    });
});

describe('N09: proprietà dei Colpi', () => {
    it('Cosmic Form della Luna: i danni da fuoco contano come argento; il Sole no', () => {
        for (const s of view('Cosmic Form', 7, { 'cosmic-form': 'moon' }).strikes) expect(s.properties).toEqual(['silver']);
        for (const s of view('Cosmic Form', 7, { 'cosmic-form': 'sun' }).strikes) expect(s.properties).toEqual([]);
    });

    it('Unicorno: tutti i Colpi hanno l\'effetto della runa Tocco Spettrale', () => {
        for (const s of view('Fey Form', 4, { 'fey-form': 'unicorn' }).strikes) expect(s.properties).toEqual(['ghost-touch']);
        for (const s of view('Fey Form', 4, { 'fey-form': 'dryad' }).strikes) expect(s.properties).toEqual([]);
    });
});

describe('N09: Devouring Dark Form, il tentacolo', () => {
    it('è un attacco senz\'armi del personaggio: 1d8 contundente con la sua Forza, il suo bonus di attacco, portata 3 m e Afferrare', () => {
        const v = view('Devouring Dark Form', 1, { 'devouring-dark-form': 'tentacle' });
        const tentacle = strike(v, 'tentacle');
        // Mago 19, addestrato (+2 + 19), Forza 18 (+4)
        expect(tentacle.attack).toBe(25);
        expect(tentacle.damage.formula).toBe('1d8+4');
        expect(tentacle.damage.damageType).toBe('bludgeoning');
        expect(tentacle.traits).toEqual(['grapple', 'reach-10', 'unarmed']);
        expect(tentacle.own).toBe(true);
        // È un morph, non una forma di battaglia: nessuna CA, oggetti non assorbiti, si lanciano incantesimi
        expect(v.ac).toBeUndefined();
        expect(v.flags.itemsAbsorbed).toBe(false);
        expect(v.flags.canCast).toBe(true);
    });

    it('attivato, il tentacolo non conta come forma di battaglia (la penalità dell\'armatura resta); lo squalo sì', () => {
        expect(isInBattleForm(inForm('Devouring Dark Form', 1, { 'devouring-dark-form': 'tentacle' }))).toBe(false);
        expect(isInBattleForm(inForm('Devouring Dark Form', 4, { 'devouring-dark-form': 'shark' }))).toBe(true);
    });

    it('con lo squalo il tentacolo non c\'è', () => {
        expect(view('Devouring Dark Form', 4, { 'devouring-dark-form': 'shark' }).strikes.map(s => s.slug)).toEqual(['jaws']);
    });
});

describe('N09: bonus ai tiri salvezza, spunta sul tiro del personaggio', () => {
    it('senza forma attiva non compare niente', () => {
        expect(saveTicks(wizard())).toEqual([]);
    });

    it('Devil Form (Levaloch): +2 di circostanza contro lo spostamento forzato o la spinta', () => {
        expect(saveTicks(inForm('Devil Form', 6, { 'devil-form': 'levaloch' }))).toEqual([
            { bonus: 2, type: 'circumstance', selectors: ['all-saves'], conditions: ['action:shove', 'resist-move'], join: 'or' },
        ]);
        expect(saveTicks(inForm('Devil Form', 6, { 'devil-form': 'coarti' }))).toEqual([]);
    });

    it('Daemon Form: +2 di stato contro la morte per tutti, e contro le malattie per il Leukodaemon', () => {
        const death = { bonus: 2, type: 'status', selectors: ['all-saves'], conditions: ['item:trait:death'], join: undefined };
        for (const key of ['lacridaemon', 'meladaemon', 'venedaemon']) {
            expect(saveTicks(inForm('Daemon Form', 6, { 'daemon-form': key }))).toEqual([death]);
        }
        expect(saveTicks(inForm('Daemon Form', 6, { 'daemon-form': 'leukodaemon' }))).toEqual([
            { ...death, conditions: ['item:trait:disease'] }, death,
        ]);
    });

    it('Angel Form (coro): +1 di stato contro uditivo e sonoro; Aberrant Form (otyugh): +2 contro le malattie', () => {
        expect(saveTicks(inForm('Angel Form', 7, { 'angel-form': 'choral' }))).toEqual([
            { bonus: 1, type: 'status', selectors: ['all-saves'], conditions: ['item:trait:auditory', 'item:trait:sonic'], join: 'or' },
        ]);
        expect(saveTicks(inForm('Aberrant Form', 5, { 'aberrant-form': 'otyugh' }))).toEqual([
            { bonus: 2, type: 'circumstance', selectors: ['all-saves'], conditions: ['item:trait:disease'], join: undefined },
        ]);
    });

    it('le varianti legacy con un solo bonus (Piscodaemon, Deva Monadico) lo offrono anche loro', () => {
        for (const name of ['Daemon Form (Piscodaemon)', 'Daemon Form (Ceustodaemon)', 'Angel Form (Monadic Deva)']) {
            expect(saveTicks(inForm(name, defOf(name).rank))).toEqual([
                { bonus: 2, type: 'status', selectors: ['all-saves'], conditions: ['item:trait:death'], join: undefined },
            ]);
        }
    });
});

describe('N09: la spunta sul tiro salvezza (desktop e mobile leggono la stessa lista)', () => {
    const daemon = () => inForm('Daemon Form', 6, { 'daemon-form': 'lacridaemon' });
    const tickOf = (c: Character) => getOptionalRollModifiers(c, 'fortitude').find(m => m.id.startsWith('battle-form:'))!;

    it('compare tra le spunte della Tempra e aggiunge 2 al tiro', () => {
        const tick = tickOf(daemon());
        expect(tick).toBeDefined();
        expect(stackOptionalBonus([tick], 'fortitude', [])).toBe(2);
    });

    it('un bonus di stato già nel tiro non si somma', () => {
        expect(stackOptionalBonus([tickOf(daemon())], 'fortitude', [{ type: 'status', bonus: 3, selector: 'fortitude' }])).toBe(0);
        expect(stackOptionalBonus([tickOf(daemon())], 'fortitude', [{ type: 'status', bonus: 1, selector: 'fortitude' }])).toBe(1);
    });
});

describe('N09: la scheda Forma si apre con l\'incantesimo del vaso, che è un morph (senza tratto polymorph)', () => {
    // L'Animista riceve l'incantesimo del vaso tra quelli di focalizzazione (animistApparitionCasting.ts)
    const animist = (): Character => ({
        ...wizard(5), spellcasting: { ...(createEmptyCharacter().spellcasting ?? {}), focusSpells: ['wTldMJx0vyBAehrI'] } as unknown as Character['spellcasting'],
    });

    it('la scheda c\'è e offre Devouring Dark Form', () => {
        expect(hasBattleFormTab(animist())).toBe(true);
        const options = getBattleFormFamilyOptions(animist());
        expect(options.fallbackAll).toBe(false);
        expect(options.families.map(f => f.family)).toEqual(['Devouring Dark Form']);
    });

    it('col tentacolo attivo l\'interruttore manuale «forma da battaglia» resta disponibile', () => {
        const armored = (c: Character): Character => ({ ...c, manualBattleForm: true });
        const on = activateBattleForm(armored(animist()), { formId: defOf('Devouring Dark Form').id, rank: 1, choices: { 'devouring-dark-form': 'tentacle' } });
        expect(showManualBattleFormToggle(on)).toBe(true);
    });
});

describe('N09: +1 alla CA del coro contro uditivo e sonoro', () => {
    it('la vista offre il bonus come interruttore della CA, con il suo effetto sul totale', () => {
        const v = view('Angel Form', 7, { 'angel-form': 'choral' });
        expect(v.ac!.optional).toEqual([{ id: 'ac-0', delta: 1, conditions: ['item:trait:auditory', 'item:trait:sonic'], join: 'or' }]);
    });

    it('un bonus di stato più alto già attivo copre l\'interruttore (niente somma)', () => {
        const blessed = { ...wizard(), buffs: [{ id: 'b', name: 'x', bonus: 2, type: 'status' as const, selector: 'ac' }] } as Character;
        expect(view('Angel Form', 7, { 'angel-form': 'choral' }, blessed).ac!.optional).toEqual([
            expect.objectContaining({ delta: 0 }),
        ]);
    });

    it('le altre forme non hanno interruttori sulla CA', () => {
        expect(view('Angel Form', 7, { 'angel-form': 'balisse' }).ac!.optional).toEqual([]);
    });
});
