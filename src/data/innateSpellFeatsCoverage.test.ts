import { describe, it, expect } from 'vitest';
import { getFeats, getFeatById, getSpellById } from './pf2e-loader';
import { isInnateSpellSource } from './innateSpellSources';
import { FEAT_INNATE_SPELL_SOURCES } from './innateSpellSourcesFeats';
import { recalculateCharacter } from '../utils/characterRecalculator';
import { getBattleFormFamilyOptions } from '../utils/battleFormTab';
import { getFeatPlanChoices } from '../utils/featPlanChoices';
import { getSpellBySlug } from '../utils/spellSlug';
import { createEmptyCharacter } from '../types';
import type { Character, CharacterFeat } from '../types';

/**
 * Un talento che dice di dare un incantesimo come innato («cast X as an innate spell») deve stare nel registro degli
 * innati: senza, l'incantesimo manca dalla scheda (e, se è una forma, dalla linguetta Forma) senza alcun errore.
 */
const SPELL_LINK = /@UUID\[Compendium\.pf2e\.spells-srd\.Item\.[^\]]+\]/;

/** Talenti con «innate» e un incantesimo nel testo che NON stanno nel registro, ciascuno col motivo */
const NOT_REGISTERED: Record<string, string> = {
    'greenwatcher': 'non è un lancio: Faerie Fire è l’effetto di un colpo critico',
    'imbue-mindlessness': 'non dà incantesimi: cambia l’Harm innato che il personaggio ha già',
};

const withFeats = (level: number, ...feats: Partial<CharacterFeat>[]): Character => recalculateCharacter({
    ...createEmptyCharacter(),
    level,
    feats: feats.map(feat => ({ level, source: 'ancestry', slotType: 'ancestry', choices: [], ...feat }) as CharacterFeat),
});

/** Le righe degli innati come le legge la scheda: nome dell'incantesimo, rango, usi, tradizione */
const rows = (character: Character) => (character.spellcasting?.innateSpells ?? [])
    .map(s => [getSpellById(s.spellId)?.name ?? s.spellId, s.heightenedRank, s.maxUses, s.tradition]);

const labels = { language: 'en' as const, t: (key: string) => key, getName: (entity: { name: string }) => entity.name };

const families = (character: Character) => {
    const options = getBattleFormFamilyOptions(character);
    return options.fallbackAll ? [] : options.families.map(f => f.family);
};

describe('talenti che danno una forma come incantesimo innato', () => {
    // Per slug: è così che migrateFeatIds salva i talenti quando si apre la scheda
    it.each([
        ['form-of-the-sea', 17, 'Elemental Form', 7, 'primal'],
        ['stone-form', 17, 'Elemental Form', 7, 'primal'],
        ['storm-form', 17, 'Elemental Form', 7, 'primal'],
        ['skeletal-transformation', 13, 'Animal Form', 5, 'divine'],
        ['form-of-the-beloved-mother', 17, 'Animal Form', 5, 'occult'],
        ['shape-of-the-dragon', 14, 'Dragon Form', 7, 'arcane'],
        ['shape-of-the-cloud-dragon', 14, 'Dragon Form', 7, 'arcane'],
        ["phoenix's-flight", 16, 'Monstrosity Form', undefined, 'occult'],
    ] as const)('%s: 1 al giorno, nella lista e nella linguetta Forma', (featId, level, spell, rank, tradition) => {
        expect(getFeatById(featId), featId).toBeDefined();
        const character = withFeats(level, { featId });
        // Form of the Beloved Mother casts Slither too, with the form
        expect(rows(character)).toEqual([[spell, rank, 1, tradition], ...(featId === 'form-of-the-beloved-mother' ? [['Slither', 5, 1, 'occult']] : [])]);
        expect(families(character)).toContain(spell);
    });

    it('Shape of the Dragon sale all’8° rango al 16 e al 9° al 18', () => {
        for (const [level, rank] of [[16, 8], [18, 9]] as const) {
            expect(rows(withFeats(level, { featId: 'shape-of-the-dragon', level: 14 }))).toEqual([['Dragon Form', rank, 1, 'arcane']]);
        }
    });

    it('sotto il livello del talento non dà nulla', () => {
        expect(rows(withFeats(16, { featId: 'stone-form', level: 17 }))).toEqual([]);
    });

    it.each([
        ['greenspeaker', 'elemental-form', 'Elemental Form', 'primal'],
        ['faithspeaker', 'angel-form', 'Angel Form', 'divine'],
    ] as const)('Merge with the Source di un %s con la scelta salvata come slug (%s)', (kind, slug, spell, tradition) => {
        const character = withFeats(17, { featId: 'speaker-in-training', level: 5, choices: [kind] },
            { featId: 'merge-with-the-source', choices: [slug], choiceMap: { spell: slug } });
        expect(rows(character).filter(r => r[0] === spell)).toEqual([[spell, 7, 1, tradition]]);
        expect(families(character)).toContain(spell);
    });
});

// Testo e Foundry: ogni Speaker sceglie solo fra le forme della sua tradizione
describe('Merge with the Source: le forme del proprio Speaker', () => {
    const DIVINE = ['Angel Form', 'Daemon Form', 'Demon Form', 'Devil Form'];
    const PRIMAL = ['Elemental Form', 'Plant Form'];
    const merge = (choiceMap: Record<string, string> = {}) => ({ featId: 'merge-with-the-source', choiceMap });
    const speaker = (kind: string) => ({ featId: 'speaker-in-training', level: 5, choices: [kind] });
    const mergeSlots = (...feats: Partial<CharacterFeat>[]) => getFeatPlanChoices(withFeats(17, ...feats), labels)
        .filter(slot => slot.id.endsWith('-spell') || slot.id.endsWith('-tradition'));
    const forms = (...feats: Partial<CharacterFeat>[]) => mergeSlots(...feats).find(slot => slot.id.endsWith('-spell'))!.options.map(o => o.label).sort();

    it.each([['faithspeaker', DIVINE], ['greenspeaker', PRIMAL]] as const)('%s: solo le sue, senza chiedere la tradizione', (kind, expected) => {
        expect(forms(speaker(kind), merge())).toEqual([...expected]);
        expect(mergeSlots(speaker(kind), merge()).some(slot => slot.id.endsWith('-tradition'))).toBe(false);
    });

    it.each([['faithspeaker', 'elemental-form'], ['greenspeaker', 'angel-form']] as const)('%s con una forma dell’altro (%s): non la riceve', (kind, slug) => {
        expect(rows(withFeats(17, speaker(kind), merge({ spell: getSpellBySlug(slug)!.id }))).map(r => r[0])).toHaveLength(1);
    });

    // Schede salvate con la vecchia domanda: la forma già scelta dice la tradizione, finché non se ne sceglie un'altra
    it('senza Speaker in Training la forma già salvata resta', () => {
        const old = { featId: 'merge-with-the-source', choices: ['elemental-form'] };
        expect(rows(withFeats(17, old))).toEqual([['Elemental Form', 7, 1, 'primal']]);
        expect(forms(old)).toEqual(PRIMAL);
        expect(forms({ ...old, choiceMap: { tradition: 'divine' } })).toEqual(DIVINE);
        expect(rows(withFeats(17, { ...old, choiceMap: { tradition: 'divine' } }))).toEqual([]);
    });

    it('senza Speaker in Training la tradizione si chiede, come per Speaker’s Defense', () => {
        expect(mergeSlots(merge()).some(slot => slot.id.endsWith('-tradition'))).toBe(true);
        expect(forms(merge())).toEqual(DIVINE);
        expect(forms(merge({ tradition: 'primal' }))).toEqual(PRIMAL);
        expect(rows(withFeats(17, merge({ tradition: 'primal', spell: getSpellBySlug('plant-form')!.id })))).toEqual([['Plant Form', 7, 1, 'primal']]);
    });
});

// «half your level» senza altro: si arrotonda per difetto (Player Core, «Rounding»), e il minimo è il 6°
describe('Mortal Herald Dedication: Guarigione a metà livello per difetto', () => {
    it.each([[12, 6], [13, 6], [14, 7], [15, 7], [19, 9], [20, 10]])('al %i° è di rango %i', (level, rank) => {
        expect(rows(withFeats(level, { featId: 'mortal-herald-dedication', level: 12 }))).toEqual([['Heal', rank, 1, 'divine']]);
    });
});

describe('altri talenti con un incantesimo innato', () => {
    it('Arcane Tattoos: il trucchetto scelto prima del registro (slug) resta', () => {
        expect(rows(withFeats(1, { featId: 'arcane-tattoos', choices: ['shield'] }))).toEqual([['Shield', undefined, 999, 'arcane']]);
    });

    it('Fey Influence e Fey Ascension seguono la creatura scelta', () => {
        const influence = { featId: 'fey-influence', level: 5, choices: [JSON.stringify({ creature: 'faun', spell: 'fleet-step' })] };
        expect(rows(withFeats(5, influence)).map(r => r[0])).toEqual(['Fleet Step']);
        expect(rows(withFeats(9, influence, { featId: 'fey-ascension' })).map(r => r[0])).toEqual(['Fleet Step', 'Charm', 'Sleep', 'Triple Time']);
    });

    it('Unfettered Growth: Ingrandire secondo il beneficio scelto', () => {
        const enlarge = (innateVariant?: string) => rows(withFeats(13, { featId: 'unfettered-growth', ...(innateVariant ? { choiceMap: { innateVariant } } : {}) }));
        expect(enlarge()).toEqual([]);
        expect(enlarge('rank2')).toEqual([['Enlarge', 2, 2, 'primal']]);
        expect(enlarge('rank4')).toEqual([['Enlarge', 4, 1, 'primal']]);
    });

    const SPEAKER_DEFENSE = ["speakers-defense", "speaker's-defense"].find(id => getFeatById(id))!;
    const speaker = (pick: string) => ({ featId: 'speaker-in-training', level: 5, choices: [pick] });

    it('Speaker in Training dà l’incantesimo del tipo scelto, in una riga sola', () => {
        expect(rows(withFeats(5, speaker('faithspeaker')))).toEqual([['Bless', undefined, 1, 'divine']]);
        expect(rows(withFeats(5, speaker('greenspeaker')))).toEqual([['Fleet Step', undefined, 1, 'primal']]);
        expect(rows(withFeats(5, { featId: 'speaker-in-training' }))).toEqual([]);
    });

    it("Speaker's Defense segue Speaker in Training, e senza chiede il tipo", () => {
        const names = (...feats: Partial<CharacterFeat>[]) => rows(withFeats(9, ...feats)).map(r => r[0]);
        expect(names(speaker('greenspeaker'), { featId: SPEAKER_DEFENSE })).toEqual(['Fleet Step', 'Entangling Flora', 'Environmental Endurance']);
        expect(names({ featId: SPEAKER_DEFENSE, choiceMap: { tradition: 'primal' } })).toEqual(['Entangling Flora', 'Environmental Endurance']);
        expect(names({ featId: SPEAKER_DEFENSE })).toEqual(['Share Life', 'Status']);
    });

    // La caratteristica la dice il testo; senza, la riga usa Carisma
    it.each([['soul-warden-dedication', 'wis'], ['dream-magic', 'wis'], ['accursed-magic', 'wis'], ['entities-from-afar', 'int']])('%s usa %s', (featId, ability) => {
        const spells = withFeats(16, { featId, choiceMap: { spell: 'o4lRVTwSxnOOn5vl' } }).spellcasting!.innateSpells!;
        expect(spells.length).toBeGreaterThan(0);
        expect([...new Set(spells.map(s => s.keyAbility))]).toEqual([ability]);
    });

    it.each(['anteater', 'cursed-bluebird', 'dryad', 'faun', 'gremlin', 'monarch', 'unicorn', 'cat-sith'])('Fey Influence e Ascension con %s: gli incantesimi che il testo nomina', creature => {
        const pick = (getFeatById('fey-influence')!.rules as { choices?: { value: { creature: string; spell: string } }[] }[])
            .flatMap(r => r.choices ?? []).find(c => c.value.creature === creature)!.value;
        const influence = { featId: 'fey-influence', level: 5, choices: [JSON.stringify(pick)] };
        const ascension: Record<string, string[]> = { anteater: ['Slow'], 'cursed-bluebird': ['Pest Form'], faun: ['Charm', 'Sleep', 'Triple Time'], gremlin: ['Mad Monkeys'] };
        const first = getSpellBySlug(pick.spell)!.name;
        // Cursed Bluebird non ha Pest Form di Fey Influence: nessuna coppia di fonti dà lo stesso incantesimo
        expect(rows(withFeats(9, influence, { featId: 'fey-ascension' })).map(r => r[0]).sort()).toEqual([first, ...(ascension[creature] ?? [])].sort());
    });

    // Prima del registro la scelta stava sotto altre chiavi: una scelta nuova dal Piano la sostituisce
    it.each([
        ['dracomancer', 8, { 'dracomancer_rank1_0': 'J6vNvrUT3b1hx2iA', 'dracomancer_rank2_1': 'wzctak6BxOW8xvFV' }, ['J6vNvrUT3b1hx2iA', 'wzctak6BxOW8xvFV'], 'XSujb7EsSwKl19Uu', ['Bless', 'Enlarge']],
        ['merge-with-the-source', 17, { 'merge-with-the-source_spell_0': 'elemental-form' }, ['elemental-form'], 'zCcfPS4y5SrZzU2x', ['Plant Form']],
    ] as const)('%s: la scelta fatta nel Piano prende il posto di quella vecchia', (featId, level, choiceMap, choices, picked, expected) => {
        const before = withFeats(level, { featId, choiceMap: { ...choiceMap }, choices: [...choices] });
        const [slot] = getFeatPlanChoices(before, labels).filter(s => s.options.some(o => o.value === picked));
        expect(rows(recalculateCharacter(slot.select(before, picked))).map(r => r[0]).sort()).toEqual([...expected]);
    });

    it('Dracomancer: il riquadro del 1° rango offre solo incantesimi di 1° rango', () => {
        const [first] = getFeatPlanChoices(withFeats(8, { featId: 'dracomancer' }), labels).filter(s => s.id.endsWith('-rank1'));
        expect(first.options.length).toBeGreaterThan(20);
        expect([...new Set(first.options.map(o => getSpellById(o.value)!.rank))]).toEqual([1]);
    });

    // Prima del registro la domanda generica salvava `<talento>_<flag>_<indice>` e `choices`
    it.each([
        ['chiavi della domanda generica', { choiceMap: { 'dracomancer_rank1_0': 'J6vNvrUT3b1hx2iA', 'dracomancer_rank2_1': 'wzctak6BxOW8xvFV' } }],
        ['solo choices', { choices: ['J6vNvrUT3b1hx2iA', 'wzctak6BxOW8xvFV'] }],
        ['chiavi del Piano', { choiceMap: { rank1: 'J6vNvrUT3b1hx2iA', rank2: 'wzctak6BxOW8xvFV' } }],
    ])('Dracomancer: le due scelte restano (%s)', (_, saved) => {
        expect(rows(withFeats(8, { featId: 'dracomancer', ...saved })).map(r => r[0])).toEqual(['Entangling Flora', 'Enlarge']);
    });

    it('Accursed Magic: gli incantesimi arrivano al livello giusto', () => {
        const names = (level: number) => rows(withFeats(level, { featId: 'accursed-magic', level: 8 })).map(r => r[0]);
        expect(names(8)).toEqual(['Claim Curse']);
        expect(names(12)).toEqual(['Claim Curse', 'Seal Fate', 'Inevitable Disaster']);
    });
});

describe('le scelte nel Piano', () => {
    const slots = (level: number, feat: Partial<CharacterFeat>) =>
        getFeatPlanChoices(withFeats(level, feat), labels).map(slot => ({ value: slot.value, options: slot.options.map(o => o.label) }));

    it('la scelta salvata come slug risulta già fatta', () => {
        // senza Speaker in Training c'è anche il riquadro della tradizione, prima di quello dell'incantesimo
        expect(slots(17, { featId: 'merge-with-the-source', choiceMap: { spell: 'elemental-form' } }).map(s => s.value))
            .toEqual(['', getSpellBySlug('elemental-form')!.id]);
    });

    it('Unfettered Growth chiede quale beneficio', () => {
        expect(slots(13, { featId: 'unfettered-growth' })).toEqual([{ value: '', options: ['featChoice.enlargeRank2', 'featChoice.enlargeRank4'] }]);
    });
});

describe('registro dei talenti: dati coerenti', () => {
    it('chiave = _id del talento, con lo stesso nome', () => {
        const byRawId = new Map(getFeats().map(f => [f.rawId, f.name]));
        for (const [key, source] of Object.entries(FEAT_INNATE_SPELL_SOURCES)) {
            expect([key, source.id, byRawId.get(key)]).toEqual([key, key, source.name]);
        }
    });

    /** Gli incantesimi concessi o offerti da un elenco scritto a mano */
    const written = (source: (typeof FEAT_INNATE_SPELL_SOURCES)[string]) => [
        ...(Array.isArray(source.spells) ? source.spells : []),
        ...Object.values(source.spellsByTradition ?? {}).flat(),
        ...(source.variants ?? []).flatMap(v => v.grants),
        ...(source.spellSelection?.filter?.spellIds ?? []).map(spellId => ({ ...source.spellSelection!, spellId })),
        ...(source.spellSelections ?? []).flatMap(s => (s.filter?.spellIds ?? []).map(spellId => ({ ...s, spellId }))),
    ];

    // Il lettore non alza il rango al rango base: si controlla il rango che la riga ha davvero al livello del talento
    it('ogni incantesimo esiste e nessun rango è sotto quello base', () => {
        for (const [key, source] of Object.entries(FEAT_INNATE_SPELL_SOURCES)) {
            const level = getFeatById(key)!.level;
            for (const grant of written(source)) {
                const spell = getSpellById(grant.spellId);
                expect(spell, `${source.name}: ${grant.spellId}`).toBeDefined();
                const shown = Math.max(grant.heightenedRank ?? 0, ...(grant.heightenedRankByLevel ?? []).filter(r => level >= r.minLevel).map(r => r.rank));
                if (shown) expect(shown, `${source.name}: ${spell!.name}`).toBeGreaterThanOrEqual(spell!.rank);
            }
        }
    });

    it('ogni incantesimo è nominato nel testo del talento', () => {
        // Anarchic Arcana ha la tabella nel testo; Expanded e Advanced Runelord richiamano gli elenchi dei talenti precedenti
        const alsoNamedBy: Record<string, string[]> = {
            'Expanded Runelord Magic': ['avenging-runelord-dedication'],
            'Advanced Runelord Magic': ['avenging-runelord-dedication', 'expanded-runelord-magic'],
        };
        // Advanced Runelord scrive «foresight, unrelenting observation» senza collegamento
        const inPlainText: Record<string, string[]> = { 'Advanced Runelord Magic': ['Foresight', 'Unrelenting Observation'] };
        const links = (featId: string) => [...(getFeatById(featId)!.rawDescription ?? '').matchAll(/spells-srd\.Item\.([^\]]+)\]/g)].map(m => m[1]);
        const unnamed = Object.entries(FEAT_INNATE_SPELL_SOURCES).flatMap(([key, source]) => {
            const named = new Set([...links(key), ...(alsoNamedBy[source.name] ?? []).flatMap(links), ...(inPlainText[source.name] ?? [])]);
            return written(source).filter(g => !named.has(getSpellById(g.spellId)!.name) && !named.has(g.spellId))
                .map(g => `${source.name}: ${getSpellById(g.spellId)!.name}`);
        });
        expect([...new Set(unnamed)]).toEqual([]);
    });

    it('la tradizione è quella che il testo scrive accanto a «innate»', () => {
        const wrong = Object.entries(FEAT_INNATE_SPELL_SOURCES).flatMap(([key, source]) => {
            const text = (getFeatById(key)!.rawDescription ?? '').replace(/<[^>]+>/g, ' ');
            const said = [...new Set([...text.matchAll(/\b(arcane|divine|occult|primal) innate|innate (arcane|divine|occult|primal)/gi)].map(m => (m[1] ?? m[2]).toLowerCase()))];
            if (said.length !== 1 || source.traditionChoice) return [];
            return written(source).filter(g => g.tradition && g.tradition !== said[0]).map(g => `${source.name}: ${g.tradition} invece di ${said[0]}`);
        });
        expect(wrong).toEqual([]);
    });
});

describe('talenti con un incantesimo innato: tutti nel registro', () => {
    // `rawDescription` è l'HTML con i collegamenti agli incantesimi (`description` li ha già tolti)
    const candidates = () => getFeats().filter(f => /\binnate\b/i.test(f.rawDescription ?? '') && SPELL_LINK.test(f.rawDescription ?? ''));

    it('ogni talento che nomina un incantesimo e la parola «innate» è registrato o ha un motivo scritto', () => {
        expect(candidates().length).toBeGreaterThan(100);
        const missing = candidates()
            .filter(f => !isInnateSpellSource(f.rawId ?? f.id) && !NOT_REGISTERED[f.id])
            .map(f => `${f.rawId} // ${f.id}`);
        expect(missing).toEqual([]);
    });

    it('l’elenco dei motivi non ha voci superate', () => {
        const ids = new Set(candidates().filter(f => !isInnateSpellSource(f.rawId ?? f.id)).map(f => f.id));
        expect(Object.keys(NOT_REGISTERED).filter(id => !ids.has(id))).toEqual([]);
    });
});
