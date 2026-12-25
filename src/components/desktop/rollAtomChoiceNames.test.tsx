import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { createEmptyCharacter } from '../../types';
import type { Character } from '../../types';
import { ancestries } from '../../data';
import { it as italian } from '../../i18n/it';
import { loadContentTranslations } from '../../data/i18n';
import { getBackgrounds, getFeats, getHeritages } from '../../data/pf2e-loader';
import { getContentNameIt } from '../../data/translations';
import { LanguageProvider } from '../../hooks/useLanguage';
import { resolveAtomEntityName } from '../../hooks/useRollAtomFormatter';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import { collectSituationalEffects, listOptionalRollModifiers } from '../../utils/situationalEffects';
import { parseFeatChoices } from '../../utils/featChoiceParsing';
import { knownFoundryChoiceLabel } from '../../utils/featChoiceLabels';
import { formatRollAtom, type RollAtomContext } from '../../utils/rollAtomLabel';
import { foundrySlug } from '../../utils/foundrySlug';
import { SituationalEffectsPanel } from './SituationalEffectsPanel';

/* QA E1-4, N: la scheda «Talenti» diceva «Sotterraneo» e «Forgiatura», la condizione del modificatore «Terreno: Underground» e
 * «Fabbricare e Blacksmithing». */
beforeAll(async () => { await loadContentTranslations(); }, 60000);
afterEach(() => { vi.unstubAllGlobals(); });

const t = (key: string) => (italian as Record<string, string>)[key] || key;
const context: RollAtomContext = { t, language: 'it', entityName: (kind, slug) => resolveAtomEntityName(kind, slug, 'it', t) };
const human = () => ancestries.find(a => a.name === 'Human')!.id;

describe('guardia: le condizioni usano il nome italiano che la scelta del talento ha già', () => {
    it('ogni opzione tradotta di un talento, in ogni condizione che la nomina', () => {
        const wrong = new Set<string>();
        const checked = new Set<string>();
        for (const feat of getFeats()) {
            if (!(feat.rules ?? []).length) continue;
            const choices = parseFeatChoices(feat);
            for (const choice of choices) {
                for (const option of choice.options ?? []) {
                    if (!option.label?.startsWith('PF2E.')) continue;
                    const name = knownFoundryChoiceLabel(option.label, 'it', t, entity => getContentNameIt('feat', entity.name) || entity.nameIt || entity.name, choice.prompt);
                    if (!name) continue;
                    const character = recalculateCharacter({
                        ...createEmptyCharacter(), level: 20, ancestryId: human(),
                        feats: [{ featId: feat.id, level: 1, source: 'bonus', choiceMap: { [choice.flag]: option.value }, choices: choices.map(c => (c.flag === choice.flag ? option.value : '')) }],
                    } as Character);
                    const atoms = [
                        ...listOptionalRollModifiers(character, { forStrike: true }).flatMap(m => m.conditions),
                        ...collectSituationalEffects(character).groups.flatMap(g => g.effects.flatMap(e => e.rollAtoms ?? [])),
                    ];
                    for (const atom of atoms) {
                        if (!atom.split(':').includes(option.value)) continue;
                        const text = formatRollAtom(atom, context);
                        checked.add(`${feat.id} | ${atom}`);
                        if (!text.toLowerCase().includes(name.toLowerCase())) wrong.add(`${feat.id} | ${atom} -> «${text}» invece di «${name}»`);
                    }
                }
            }
        }
        expect([...wrong].sort()).toEqual([]);
        // la guardia vede davvero le condizioni: se non ne trovasse più, il controllo qui sopra sarebbe vuoto
        expect([...checked]).toEqual(expect.arrayContaining(['terrain-expertise | terrain:underground', 'specialty-crafting | blacksmithing', 'virtuosic-performer | action:perform:acting']));
    }, 120000);
});

/** Gli atomi «terrain:…» di un file; nel pacchetto generato le virgolette hanno davanti una barra */
function terrainSlugsInFile(path: string): string[] {
    return [...readFileSync(path, 'utf8').matchAll(/["'](?:not:)?terrain:([a-z-]+)\\?["']/g)].map(m => m[1]);
}

/** Il pacchetto dei dati che l'app carica: qualunque categoria ci entri, la guardia la vede */
const BUNDLE = join(process.cwd(), 'src/data/generated/pf2e-data.generated.js');

/** Il pacchetto caricato dall'app, le cartelle dei dati sorgente (anche gli effetti fuori dal pacchetto) e le regole scritte a mano */
function terrainSlugsInData(): string[] {
    const slugs = new Set<string>();
    const read = (path: string) => terrainSlugsInFile(path).forEach(slug => slugs.add(slug));
    const walk = (dir: string) => {
        for (const entry of readdirSync(dir, { withFileTypes: true })) {
            const path = join(dir, entry.name);
            if (entry.isDirectory()) walk(path);
            else if (entry.name.endsWith('.json')) read(path);
        }
    };
    for (const category of ['feats', 'ancestries', 'ancestry-features', 'backgrounds', 'heritages', 'class-features', 'equipment', 'feat-effects', 'equipment-effects', 'other-effects', 'spell-effects']) {
        walk(join(process.cwd(), 'src/data/pf2e', category));
    }
    walk(join(process.cwd(), 'src/data/custom-items'));
    read(BUNDLE);
    read(join(process.cwd(), 'src/data/errataSystem.ts'));
    read(join(process.cwd(), 'src/data/featSupplementRules.ts'));
    return [...slugs].sort();
}

describe('guardia: i terreni delle condizioni hanno un nome italiano', () => {
    const named = (slug: string) => `situational.terrain.${slug}` in italian || `ranger.terrain.${slug === 'plain' ? 'plains' : slug}` in italian
        || `situational.situation.terrain:${slug}` in italian;

    it('ogni terreno dei dati ha una voce in italiano', () => {
        const slugs = terrainSlugsInData();
        expect(slugs.filter(slug => !named(slug))).toEqual([]);
        expect(slugs.length).toBeGreaterThan(30);
        // la lettura del pacchetto trova davvero gli atomi
        expect(terrainSlugsInFile(BUNDLE).length).toBeGreaterThan(40);
    }, 60000);

    // Nomi approvati dall'utente il 2026-11-26
    it.each([
        ['urban', 'Urbano'], ['jungle', 'Giungla'], ['earth', 'Terra'], ['stone', 'Pietra'], ['settlement', 'Insediamento'],
        ['natural', 'Naturale'], ['unusual-stonework', 'Muratura insolita'],
        ['water', 'Acqua'], ['ocean', 'Oceano'], ['ice', 'Ghiaccio'], ['sand', 'Sabbia'], ['rubble', 'Macerie'], ['outside', "All'aperto"],
        ['outdoor-wilderness', "Terre selvagge all'aperto"], ['dreamlands', 'Terre dei Sogni'], ['gravelands', 'Terre Tombali'],
    ])('terrain:%s si legge «%s»', (slug, name) => {
        expect(formatRollAtom(`terrain:${slug}`, context)).toBe(`Terreno: ${name}`);
    });

    // Non sono terreni: il solo nome, senza «Terreno:» (nell'app non c'è un prefisso generico per le altre condizioni)
    it.each([['moonlight', 'Chiaro di luna'], ['full-moon', 'Luna piena'], ['large-venue', 'Sala grande'], ['community-repair', 'Riparazione Comunitaria']])(
        'terrain:%s si legge «%s», senza prefisso', (slug, name) => {
            expect(formatRollAtom(`terrain:${slug}`, context)).toBe(name);
        });
});

describe('pannello situazionale: le tre origini del QA', () => {
    const panel = (character: Character) => {
        vi.stubGlobal('localStorage', { getItem: () => 'it', setItem: () => undefined });
        return renderToStaticMarkup(<LanguageProvider><SituationalEffectsPanel character={character} onCharacterUpdate={() => undefined} /></LanguageProvider>)
            .replace(/<[^>]+>/g, ' ');
    };
    const fromBackground = (name: string) => recalculateCharacter({ ...createEmptyCharacter(), level: 3, ancestryId: human(), backgroundId: getBackgrounds().find(b => b.name === name)!.id } as Character);
    const deepOrc = () => {
        const heritage = getHeritages().find(h => h.name === 'Deep Orc')!;
        return recalculateCharacter({ ...createEmptyCharacter(), level: 3, ancestryId: ancestries.find(a => foundrySlug(a.name) === heritage.ancestrySlug)!.id, heritageId: heritage.id } as Character);
    };

    it.each([
        ['Fabbro di Leghe', () => fromBackground('Alloysmith'), 'Forgiatura', 'Blacksmithing'],
        ['retaggio Orco delle Profondità', deepOrc, 'Terreno: Sotterraneo', 'Underground'],
        ['Seguace di Witchlight', () => fromBackground('Witchlight Follower'), 'Terreno: Palude', 'Swamp'],
    ])('%s', (_name, build, inItalian, english) => {
        const text = panel(build());
        expect(text).toContain(inItalian);
        expect(text).not.toContain(english);
    });
});
