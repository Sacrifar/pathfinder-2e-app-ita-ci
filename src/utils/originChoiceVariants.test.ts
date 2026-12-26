import { describe, expect, it } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types/character';
import { ancestries, backgrounds, classes } from '../data';
import { getBackgrounds, getHeritages } from '../data/pf2e-loader';
import { it as italian } from '../i18n/it';
import { en as english } from '../i18n/en';
import { getFeaturePlanChoices } from './featurePlanChoices';
import { getOriginChoices, visibleOriginChoices, BACKGROUND_GRANT_PREFIX } from './originGrants';
import { recalculateCharacter } from './characterRecalculator';
import { prepareStoredCharacter } from './prepareStoredCharacter';
import { getActiveRules, manualRuleKey } from './activeRules';
import { defaultChoiceFlag } from './choiceFlag';

/* Secondo giro del QA E1 (D): nei dati Foundry le tre scelte di Season of Ghosts hanno tutte il flag «variant» e l'app salva un
 * valore per flag, quindi ogni scelta cancellava la precedente. Lo stesso per Magical Experiment, la cui terza scelta non ha flag
 * e prende quello di partenza, uguale al primo. */
const labelsIt = { t: (key: string) => (italian as Record<string, string>)[key] || key, language: 'it' as const, getName: (entity: { name: string; nameIt?: string }) => entity.nameIt || entity.name };
const labelsEn = { t: (key: string) => (english as Record<string, string>)[key] || key, language: 'en' as const, getName: (entity: { name: string }) => entity.name };

/** Background di Season of Ghosts → talento che dà senza modifiche */
const SEASON_OF_GHOSTS: Array<[string, string]> = [
    ['Close Ties', 'specialty-crafting'],
    ['Folklore Enthusiast', 'oddity-identification'],
    ['Northridge Scholar', 'additional-lore'],
    ['Outskirt Dweller', 'terrain-expertise'],
    ['Southbank Traditionalist', 'hobnobber'],
    ['Willowshore Urchin', 'charming-liar'],
];

const backgroundId = (name: string) => backgrounds.find(b => b.name === name)!.id;
const sheet = (background: string, extra: Partial<Character> = {}): Character => recalculateCharacter({
    ...createEmptyCharacter(), level: 1, ancestryId: ancestries.find(a => a.name === 'Human')!.id,
    classId: classes.find(c => c.name === 'Fighter')!.id, backgroundId: backgroundId(background), ...extra,
});
const originSlots = (character: Character, labels: typeof labelsIt | typeof labelsEn = labelsIt) =>
    getFeaturePlanChoices(character, labels).filter(s => s.parentId === 'background' && /^background-(variant|magicalExperiment|energy)/.test(s.id));
/** Una scelta fatta dal piano livelli, il percorso che usa il giocatore */
const pick = (character: Character, flag: string, value: string): Character => {
    const slot = getFeaturePlanChoices(character, labelsIt).find(s => s.id === `background-${flag}`);
    expect(slot, `slot background-${flag}`).toBeTruthy();
    expect(slot!.options.map(o => o.value), `opzioni di ${flag}`).toContain(value);
    return slot!.select(character, value);
};
const grantedFeats = (character: Character) =>
    character.feats.filter(f => f.grantedBy === BACKGROUND_GRANT_PREFIX + character.backgroundId).map(f => f.featId).sort();

describe('scelte di retaggi e background: un flag per ogni scelta', () => {
    it('nessun retaggio o background ha due scelte sullo stesso flag (l’app salva un valore per flag)', () => {
        const repeated = [...getHeritages(), ...getBackgrounds()].flatMap(source => {
            const flags = ((source.rules ?? []) as Array<{ key?: string; flag?: string }>)
                .filter(r => r.key === 'ChoiceSet').map(r => r.flag ?? defaultChoiceFlag(source.name));
            return flags.some((flag, i) => flags.indexOf(flag) !== i) ? [source.name] : [];
        });
        expect(repeated).toEqual([]);
    });
});

describe('piano livelli: caselle di retaggi e background distinguibili', () => {
    it.each([[labelsIt], [labelsEn]])('in nessuna combinazione di scelte due caselle hanno lo stesso titolo (%#)', labels => {
        const repeated = new Map<string, string>();
        for (const [kind, list] of [['background', getBackgrounds()], ['heritage', getHeritages()]] as const) {
            for (const source of list) {
                const choices = getOriginChoices(kind, source.id);
                if (choices.length < 2) continue;
                const sets = choices.reduce<Array<Record<string, string>>>((all, c) => all.flatMap(p => [p, ...c.options.map(o => ({ ...p, [c.flag]: o.value }))]), [{}]);
                for (const picks of sets) {
                    if (repeated.has(source.name)) break;
                    const character = { ...createEmptyCharacter(), level: 1, ...(kind === 'background' ? { backgroundId: source.id, backgroundChoices: picks } : { heritageId: source.id, heritageChoices: picks }) } as Character;
                    const ids = new Set(visibleOriginChoices(choices, picks).map(c => `${kind}-${c.flag}`));
                    const titles = getFeaturePlanChoices(character, labels).filter(s => s.parentId === kind && ids.has(s.id)).map(s => `${s.label} — ${s.prompt}`);
                    if (new Set(titles).size !== titles.length) repeated.set(source.name, titles.join(' | '));
                }
            }
        }
        expect([...repeated.values()]).toEqual([]);
    }, 120000);
});

describe('Season of Ghosts: le tre scelte convivono', () => {
    const PATHS: Array<[string, string | undefined, 'base' | string | null]> = [
        ['none', undefined, 'base'],
        ['family', 'bickering', null],
        ['family', 'close-knit', null],
        ['family', 'typical', 'base'],
        ['foundling', 'bitter', 'intimidating-glare'],
        ['foundling', 'mysterious', 'streetwise'],
        ['foundling', 'outgoing', null],
    ];

    it.each(SEASON_OF_GHOSTS)('%s: i sette percorsi danno il talento giusto', (name, base) => {
        for (const [origin, detail, expected] of PATHS) {
            let character = pick(sheet(name), 'variant', origin);
            if (detail) character = pick(character, origin === 'family' ? 'variantFamily' : 'variantFoundling', detail);
            const path = `${origin} ${detail ?? ''}`;
            expect(grantedFeats(character), path).toEqual(expected === null ? [] : [expected === 'base' ? base : expected]);
            expect(character.backgroundChoices?.variant, path).toBe(origin);
        }
    });

    it.each([
        [labelsIt, ['Origine', 'La tua famiglia'], ['Famiglia', 'Trovatello', 'Nessuna modifica'], ['Litigiosa', 'Molto unita', 'Nella norma'], 'Da trovatello', ['Estroverso', 'Misterioso', 'Rancoroso']],
        [labelsEn, null, ['Family', 'Foundling', 'No Adjustment'], ['Bickering', 'Close-Knit', 'Typical'], null, ['Bitter', 'Mysterious', 'Outgoing']],
    ])('piano livelli: due caselle distinte, domande e opzioni leggibili', (labels, prompts, origins, family, foundlingPrompt, foundling) => {
        for (const [origin, flag, expected] of [['family', 'variantFamily', family], ['foundling', 'variantFoundling', foundling]] as const) {
            const slots = originSlots(pick(sheet('Willowshore Urchin'), 'variant', origin), labels);
            expect(slots.map(s => s.id)).toEqual(['background-variant', `background-${flag}`]);
            expect(slots[0].value).toBe(origin);
            expect(slots[0].options.map(o => o.label)).toEqual(origins);
            expect(slots[1].value).toBe('');
            expect(slots[1].options.map(o => o.label)).toEqual(expected);
            expect(slots[0].prompt).not.toBe(slots[1].prompt);
            if (prompts) expect(slots.map(s => s.prompt)).toEqual([prompts[0], origin === 'family' ? prompts[1] : foundlingPrompt]);
            for (const option of slots.flatMap(s => s.options)) expect(option.label).not.toBe(option.value);
        }
    });

    /* La modifica è facoltativa: il talento del background si perde solo con una scelta che lo sostituisce */
    it.each(SEASON_OF_GHOSTS)('%s: senza nessuna scelta o con la sola «Famiglia» il talento c’è, con «Trovatello» no', (name, base) => {
        const untouched = sheet(name);
        expect(grantedFeats(untouched), 'nessuna scelta').toEqual([base]);
        expect(grantedFeats(pick(untouched, 'variant', 'family')), 'solo Famiglia').toEqual([base]);
        expect(grantedFeats(pick(untouched, 'variant', 'foundling')), 'Trovatello').toEqual([]);
    });

    it('cambiata la prima scelta, quella dell’altro ramo resta salvata ma non conta; tornando indietro vale di nuovo', () => {
        let character = pick(pick(sheet('Willowshore Urchin'), 'variant', 'family'), 'variantFamily', 'typical');
        expect(grantedFeats(character)).toEqual(['charming-liar']);
        character = pick(character, 'variant', 'foundling');
        expect(grantedFeats(character), 'senza la scelta del trovatello').toEqual([]);
        character = pick(character, 'variantFoundling', 'bitter');
        expect(grantedFeats(character)).toEqual(['intimidating-glare']);
        expect(character.backgroundChoices).toEqual({ variant: 'foundling', variantFamily: 'typical', variantFoundling: 'bitter' });
        character = pick(character, 'variant', 'none');
        expect(grantedFeats(character)).toEqual(['charming-liar']);
        character = pick(character, 'variant', 'family');
        expect(grantedFeats(character)).toEqual(['charming-liar']);
    });

    it.each(SEASON_OF_GHOSTS)('%s: la descrizione chiama le scelte come i pulsanti, senza titoli inglesi in italiano', name => {
        const background = backgrounds.find(b => b.name === name)! as { name: string; nameIt?: string; description?: string; descriptionIt?: string };
        for (const [labels, text] of [[labelsIt, background.descriptionIt!], [labelsEn, background.description!]] as const) {
            const named = ['family', 'foundling'].flatMap(origin =>
                originSlots(pick(sheet(name), 'variant', origin), labels).flatMap(s => s.options).map(o => o.label));
            for (const label of new Set(named)) {
                // «Nessuna modifica» è il pulsante per chi non ne aggiunge: il testo non la elenca
                if (label === 'Nessuna modifica' || label === 'No Adjustment') continue;
                expect(text, `${labels.language}: ${label}`).toContain(`${label}:`);
            }
        }
        expect(background.descriptionIt).toContain(`Dono Stagionale (${background.nameIt})`);
        expect(background.descriptionIt).toContain('«Nella norma»');
        // il collegamento all'effetto in coda alla frase si toglie (QA n255): il suo nome non resta appeso dopo il punto
        expect(background.descriptionIt).not.toContain('Famiglia Litigiosa');
        // «talento Socievole» è Hobnobber, non il vecchio titolo della variante
        expect(background.descriptionIt).not.toMatch(/Seasonal Boon|Bickering|Tipico|Amareggiat|(?<!talento )Socievole|Battibecc|Legatissim|(Legame Stretto|Unito|Uniti|Litigiosi|Litigi):|Competenza nel Terreno|Famiglia litigiosa|Reenactment/);
    });

    it('la finestra delle scelte e il motore vedono le stesse scelte attive', () => {
        const choices = getOriginChoices('background', backgroundId('Close Ties'));
        expect(visibleOriginChoices(choices, {}).map(c => c.flag)).toEqual(['variant']);
        expect(visibleOriginChoices(choices, { variant: 'family', variantFoundling: 'bitter' }).map(c => c.flag)).toEqual(['variant', 'variantFamily']);
        expect(visibleOriginChoices(choices, { variant: 'foundling', variantFamily: 'typical' }).map(c => c.flag)).toEqual(['variant', 'variantFoundling']);
        expect(visibleOriginChoices(choices, { variant: 'none' }).map(c => c.flag)).toEqual(['variant']);
    });
});

describe('schede salvate quando le scelte condividevano il flag', () => {
    /** Una scheda come la salvava la versione precedente: un solo valore, l’ultimo scelto */
    const oldSheet = (background: string, backgroundChoices: Record<string, string>, extra: Partial<Character> = {}): Character =>
        JSON.parse(JSON.stringify({ ...createEmptyCharacter(), level: 1, ancestryId: ancestries.find(a => a.name === 'Human')!.id,
            classId: classes.find(c => c.name === 'Fighter')!.id, backgroundId: backgroundId(background), backgroundChoices, ...extra })) as Character;

    const OLD_VALUES: Array<[string, Record<string, string>, 'base' | string | null]> = [
        ['bickering', { variant: 'family', variantFamily: 'bickering' }, null],
        ['close-knit', { variant: 'family', variantFamily: 'close-knit' }, null],
        ['typical', { variant: 'family', variantFamily: 'typical' }, 'base'],
        ['bitter', { variant: 'foundling', variantFoundling: 'bitter' }, 'intimidating-glare'],
        ['mysterious', { variant: 'foundling', variantFoundling: 'mysterious' }, 'streetwise'],
        ['outgoing', { variant: 'foundling', variantFoundling: 'outgoing' }, null],
        ['family', { variant: 'family' }, 'base'],
        ['foundling', { variant: 'foundling' }, null],
        ['none', { variant: 'none' }, 'base'],
    ];

    it.each(SEASON_OF_GHOSTS)('%s: il valore salvato in «variant» diventa le due scelte', (name, base) => {
        for (const [old, choices, expected] of OLD_VALUES) {
            const loaded = prepareStoredCharacter(oldSheet(name, { variant: old }));
            expect(loaded.backgroundChoices, old).toEqual(choices);
            expect(grantedFeats(loaded), old).toEqual(expected === null ? [] : [expected === 'base' ? base : expected]);
            const again = prepareStoredCharacter(JSON.parse(JSON.stringify(loaded)) as Character);
            expect(again.backgroundChoices, old).toEqual(choices);
            expect(grantedFeats(again), old).toEqual(grantedFeats(loaded));
        }
    });

    it('il talento già concesso resta la stessa voce, con le sue scelte', () => {
        const entry = { featId: 'terrain-expertise', level: 1, source: 'bonus' as const, slotType: 'skill' as const, grantedBy: BACKGROUND_GRANT_PREFIX + backgroundId('Outskirt Dweller'), choiceMap: { prova: 'forest' } };
        const loaded = prepareStoredCharacter(oldSheet('Outskirt Dweller', { variant: 'typical' }, { feats: [entry] }));
        // la stessa voce, con le sue scelte; il terreno fisso del background («Terrain Expertise (forest)») si aggiunge
        expect(loaded.feats.filter(f => f.featId === 'terrain-expertise')).toEqual([{ ...entry, choices: ['forest'], choiceMap: { prova: 'forest', terrain: 'forest' } }]);
    });

    it('un altro background e un valore sconosciuto restano come sono', () => {
        expect(prepareStoredCharacter(oldSheet('Guard', { variant: 'bitter' })).backgroundChoices).toEqual({ variant: 'bitter' });
        expect(prepareStoredCharacter(oldSheet('Close Ties', { variant: 'altro' })).backgroundChoices).toEqual({ variant: 'altro' });
    });
});

describe('Magical Experiment: stesso difetto, la scelta del senso cancellava la prima', () => {
    const senses = (character: Character) => (character.senses ?? []).join(' | ').toLowerCase();

    it('Sensi Potenziati e il senso scelto convivono', () => {
        const character = pick(pick(sheet('Magical Experiment'), 'magicalExperiment', 'enhanced-senses'), 'magicalExperimentSense', 'scent');
        expect(character.backgroundChoices).toEqual({ magicalExperiment: 'enhanced-senses', magicalExperimentSense: 'scent' });
        expect(senses(character)).toContain('low-light');
        expect(senses(character)).toContain('scent');
        const slots = originSlots(character);
        expect(slots.map(s => s.id)).toEqual(['background-magicalExperiment', 'background-magicalExperimentSense']);
        for (const option of slots.flatMap(s => s.options)) expect(option.label).not.toBe(option.value);
        // nei dati le domande sono generiche o assenti: due caselle «Scelta» uguali non si distinguevano (QA E1-3, L)
        expect(slots.map(s => s.prompt)).toEqual(['Beneficio', 'Senso']);
        const skin = originSlots(pick(sheet('Magical Experiment'), 'magicalExperiment', 'resistant-skin'));
        expect(skin.map(s => s.prompt)).toEqual(['Beneficio', 'Primo tipo di danno', 'Secondo tipo di danno']);
        const inEnglish = originSlots(pick(sheet('Magical Experiment'), 'magicalExperiment', 'resistant-skin'), labelsEn);
        expect(inEnglish.map(s => s.prompt)).toEqual(['Benefit', 'First damage type', 'Second damage type']);
    });

    it('il testo italiano chiama i sensi come i pulsanti', () => {
        const text = (backgrounds.find(b => b.name === 'Magical Experiment') as { descriptionIt?: string }).descriptionIt!;
        const options = originSlots(pick(sheet('Magical Experiment'), 'magicalExperiment', 'enhanced-senses'))[1].options;
        expect(options).toHaveLength(4);
        for (const { label } of options) expect(text).toContain(label);
    });

    it('le resistenze di «Pelle Resistente» spariscono se si cambia beneficio', () => {
        let character = pick(sheet('Magical Experiment'), 'magicalExperiment', 'resistant-skin');
        character = pick(pick(character, 'energy1', 'fire'), 'energy2', 'cold');
        expect(character.resistances.map(r => r.type).sort()).toEqual(['cold', 'fire']);
        character = pick(character, 'magicalExperiment', 'enhanced-senses');
        expect(character.resistances).toEqual([]);
    });

    /* Prima, senza la scelta, il pannello situazionale faceva spuntare a mano le righe di resistenza e sensi. Quelle righe non ci sono più:
     * la scheda salvata con la spunta deve ritrovarsi con la scelta fatta */
    describe('schede salvate con le righe spuntate a mano nel pannello', () => {
        /** La chiave che il pannello salvava: quella che il motore dà alla regola */
        const rowKey = (rollAtom: string, kind: 'Sense' | 'Resistance', nth = 0): string => {
            const rules = getActiveRules(sheet('Magical Experiment')).filter(ar => ar.source.kind === 'background' && ar.rule.key === kind
                && (ar.rule.predicate as string[]).includes(rollAtom));
            return manualRuleKey(rules[nth].source, rules[nth].rule);
        };
        const load = (toggles: string[], backgroundChoices?: Record<string, string>) => prepareStoredCharacter(JSON.parse(JSON.stringify({
            ...createEmptyCharacter(), level: 4, ancestryId: ancestries.find(a => a.name === 'Human')!.id, backgroundId: backgroundId('Magical Experiment'),
            activeToggles: toggles, ...(backgroundChoices ? { backgroundChoices } : {}),
        })) as Character);

        it('un senso spuntato diventa «Sensi Potenziati» con quel senso, e la spunta si consuma', () => {
            const loaded = load([rowKey('background:magical-experiment:enhanced-senses:scent', 'Sense'), 'self:effect:raise-a-shield']);
            expect(loaded.backgroundChoices).toEqual({ magicalExperiment: 'enhanced-senses', magicalExperimentSense: 'scent' });
            expect(senses(loaded)).toContain('scent');
            expect(senses(loaded)).toContain('low-light');
            expect(loaded.activeToggles).toEqual(['self:effect:raise-a-shield']);
            expect(prepareStoredCharacter(JSON.parse(JSON.stringify(loaded)) as Character).backgroundChoices).toEqual(loaded.backgroundChoices);
        });

        it('la sola visione crepuscolare spuntata diventa «Sensi Potenziati» senza inventare il senso', () => {
            const loaded = load([rowKey('background:magical-experiment:enhanced-senses', 'Sense', 1)]);
            expect(loaded.backgroundChoices).toEqual({ magicalExperiment: 'enhanced-senses' });
            expect(senses(loaded)).toContain('low-light');
            expect(loaded.activeToggles).toEqual([]);
        });

        it('una resistenza spuntata diventa «Pelle Resistente»', () => {
            const loaded = load([rowKey('background:magical-experiment:resistant-skin', 'Resistance')]);
            expect(loaded.backgroundChoices).toEqual({ magicalExperiment: 'resistant-skin' });
        });

        it('il senso salvato col flag condiviso e le spunte insieme', () => {
            const loaded = load([rowKey('background:magical-experiment:enhanced-senses', 'Sense', 1)], { magicalExperiment: 'wavesense' });
            expect(loaded.backgroundChoices).toEqual({ magicalExperiment: 'enhanced-senses', magicalExperimentSense: 'wavesense' });
        });

        it('una scelta già fatta non cambia; senza spunte non se ne inventa una', () => {
            const key = rowKey('background:magical-experiment:resistant-skin', 'Resistance');
            const chosen = load([key], { magicalExperiment: 'touch-telepathy' });
            expect(chosen.backgroundChoices).toEqual({ magicalExperiment: 'touch-telepathy' });
            expect(chosen.activeToggles).toEqual([key]);
            expect(load([]).backgroundChoices ?? {}).toEqual({});
        });
    });

    it('scheda salvata con il solo senso', () => {
        const old = JSON.parse(JSON.stringify({ ...createEmptyCharacter(), level: 1, ancestryId: ancestries.find(a => a.name === 'Human')!.id,
            backgroundId: backgroundId('Magical Experiment'), backgroundChoices: { magicalExperiment: 'tremorsense' } })) as Character;
        const loaded = prepareStoredCharacter(old);
        expect(loaded.backgroundChoices).toEqual({ magicalExperiment: 'enhanced-senses', magicalExperimentSense: 'tremorsense' });
        expect(senses(loaded)).toContain('tremorsense');
        expect(senses(loaded)).toContain('low-light');
    });
});
