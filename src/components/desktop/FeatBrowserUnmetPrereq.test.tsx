import { renderToStaticMarkup } from 'react-dom/server';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { createEmptyCharacter } from '../../types';
import { migrateCharacter } from '../../types/character';
import type { Character } from '../../types';
import { en } from '../../i18n/en';
import { it as italian } from '../../i18n/it';
import { getFeats } from '../../data/pf2e-loader';
import { getContentNameIt } from '../../data/translations';
import { getClassIdByName } from '../../data/classMetadata';
import { checkPrerequisites } from '../../utils/prereqValidator';
import { localizeUnmetPrerequisites, localizePrerequisite, localizePrerequisiteList } from '../../utils/spellText';
import { loadContentTranslations } from '../../data/i18n';
import * as languageModule from '../../hooks/useLanguage';
import { FeatBrowser } from './FeatBrowser';

const context = { language: 'en' as 'en' | 'it' };
// Spie sugli export di useLanguage invece di vi.mock + vi.resetModules(): con isolate:false il reset ricarica un'altra copia di
// tutto il dataset nel worker (M4). La spia vale solo per questo file (ripristinata in afterAll) e agisce anche se FeatBrowser e'
// gia' in cache, legato al vero useLanguage o al mock di un altro file FeatBrowser*.test.
const translate = (key: string) => (context.language === 'en' ? en : italian)[key] || key;
beforeAll(async () => {
    vi.spyOn(languageModule, 'useLanguage').mockImplementation((() => ({ language: context.language, t: translate })) as never);
    vi.spyOn(languageModule, 'useLocalizedName').mockImplementation((() => (entity: { name: string; nameIt?: string }) => (context.language === 'it' ? entity.nameIt || entity.name : entity.name)) as never);
    vi.spyOn(languageModule, 'useLocalizedDescription').mockImplementation((() => (entity: { description?: string }) => entity.description ?? '') as never);
    vi.spyOn(languageModule, 'useLocalizedRawDescription').mockImplementation((() => (entity: { description?: string }) => entity.description ?? '') as never);
    await loadContentTranslations();
}, 120_000);
afterAll(() => { vi.restoreAllMocks(); });
afterEach(() => { context.language = 'en'; });

// E9 / QA v4 V1, V2, C-L4: a feat that cannot be selected must say which prerequisite is missing, with feat names localized.
const featNamed = (name: string) => getFeats().find(f => f.name === name)!;
const fighter = (): Character => ({ ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level: 10 } as Character);
const render = (feat: string, character: Character) => renderToStaticMarkup(
    <FeatBrowser onClose={() => undefined} onSelect={() => undefined} character={character} characterLevel={character.level}
        allowedFeatIds={[featNamed(feat).id]} />);
const titleOf = (markup: string) => /class="browser-item[^"]*"[^>]*title="([^"]*)"/.exec(markup)?.[1];

describe('checkPrerequisites exposes the unmet prerequisites in the feat wording', () => {
    it('Furious Focus without Vicious Swing: unmet = ["Vicious Swing"]; owned: no unmet', () => {
        const r = checkPrerequisites(featNamed('Furious Focus'), fighter());
        expect(r.met).toBe(false);
        expect(r.unmet).toContain('Vicious Swing');
        const owned = { ...fighter(), feats: [{ featId: featNamed('Vicious Swing').id, level: 1, source: 'class' as const, slotType: 'class' as const }] } as Character;
        const ok = checkPrerequisites(featNamed('Furious Focus'), owned);
        expect(ok.met).toBe(true);
        expect(ok.unmet).toBeUndefined();
    });
});

describe('feat names in prerequisites are localized', () => {
    // the prerequisite text ("Pick Up the Pace") and the feat name ("Pick up the Pace") differ in case
    it.each([['Vicious Swing', 'Vicious Swing'], ['Pick Up the Pace', 'Pick up the Pace']])('%s', (prereq, featName) => {
        const it_ = getContentNameIt('feat', featName);
        expect(it_, `no Italian name for ${featName}`).toBeTruthy();
        expect(localizePrerequisite(prereq, 'it')).toBe(it_);
        expect(localizePrerequisite(prereq, 'en')).toBe(prereq);
    });
    it('Red Mantis weapon prerequisite is localized (weapon name, Italian)', () => {
        const unmet = checkPrerequisites(featNamed('Red Mantis Assassin Dedication'), fighter()).unmet ?? [];
        expect(unmet.some(p => /sawtooth sabres/i.test(p))).toBe(true);
        expect(localizeUnmetPrerequisites(unmet, 'it')).not.toMatch(/sawtooth/i);
    });
});

describe('FeatBrowser row says which prerequisite is missing (tooltip)', () => {
    it('Furious Focus, EN and IT', () => {
        expect(titleOf(render('Furious Focus', fighter()))).toBe(`${en['feats.prereqUnmet']}: Vicious Swing`);
        context.language = 'it';
        expect(titleOf(render('Furious Focus', fighter()))).toBe(`${italian['feats.prereqUnmet']}: ${getContentNameIt('feat', 'Vicious Swing')}`);
    });
    it('Red Mantis Assassin Dedication: the reason is shown too', () => {
        expect(titleOf(render('Red Mantis Assassin Dedication', fighter()))).toContain('sawtooth sabres');
    });
    it('a selectable feat has no tooltip', () => {
        expect(titleOf(render('Sudden Charge', fighter()))).toBeUndefined();
    });
});

describe('VA6 (QA giro 2): un prerequisito non verificabile ha il segno anche nella riga del catalogo', () => {
    const barbarian = (): Character => ({ ...createEmptyCharacter(), classId: getClassIdByName('Barbarian')!, level: 20 } as Character);
    it('Discordant Voice (Barbaro): riga selezionabile con l\'icona di avviso e lo stesso testo del dettaglio', () => {
        const r = checkPrerequisites(featNamed('Discordant Voice'), barbarian());
        expect(r.met).toBe(true);
        expect(r.warnings?.length).toBeGreaterThan(0);
        context.language = 'it';
        const markup = render('Discordant Voice', barbarian());
        const sign = /data-testid="feat-prereq-unverifiable"[^>]*|[^<]*data-testid="feat-prereq-unverifiable"/.exec(markup)?.[0] ?? '';
        expect(markup).toContain('item-prereq-unverifiable');
        const expected = `${italian['feats.prereqUnverifiable']}: ${localizePrerequisiteList(r.warnings, 'it')}`
            .replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/'/g, '&#x27;');
        expect(markup.includes(`title="${expected}"`), sign).toBe(true);
    });
    it('un talento senza avvisi non ha il segno', () => {
        expect(render('Sudden Charge', fighter())).not.toContain('feat-prereq-unverifiable');
    });
});

describe('fix-giro-o3-g2: un prerequisito con «and» che la scheda non sa verificare resta intero e in italiano nella riga', () => {
    // giro completo dopo #444-#449: il validatore divideva il testo su « and » e dava i pezzi in minuscolo («you died; returned as a ghost.»),
    // che la tabella dei prerequisiti (chiave = testo intero) non riconosceva: il title della riga restava inglese (testoIt, scheda Q21b-taumaturgo-L17)
    const thaumaturge = (): Character => migrateCharacter(JSON.parse(readFileSync(join(process.cwd(), 'scripts/qa/fixtures/Q21b-taumaturgo-L17.json'), 'utf8')));
    const signTitle = (markup: string) => /<span[^>]*data-testid="feat-prereq-unverifiable"[^>]*>/.exec(markup)?.[0].match(/title="([^"]*)"/)?.[1] ?? '';
    const english = /beast gun|elemental stances|ironblood|mummified|you died|returned as a ghost|husk zombie|hand free|spectral dagger|\byou\b/i;
    it.each(['Beast Gunner Dedication', 'Five-Breath Vanguard Dedication', 'Ghost Dedication', 'Mummy Dedication', 'Spectral Dagger', 'Zombie Dedication'])('%s', name => {
        const r = checkPrerequisites(featNamed(name), thaumaturge());
        expect(r.met, name).toBe(true);
        expect(r.warnings?.length, name).toBeGreaterThan(0);
        context.language = 'it';
        const title = signTitle(render(name, thaumaturge()));
        expect(title).toContain(italian['feats.prereqUnverifiable']);
        expect(title).not.toMatch(english);
    });
    it('in inglese il prerequisito resta intero, con le maiuscole del talento', () => {
        expect(checkPrerequisites(featNamed('Ghost Dedication'), thaumaturge()).warnings).toEqual(['You died and returned as a ghost.']);
    });
    // QA ondata 3 giro 3, Q21b: dentro «…, controlla tu: …» la frase in seconda persona è una voce d'elenco, non una frase a sé
    // («Sei morto e sei tornato come fantasma.» con la maiuscola e il punto): minuscola e senza punto, come gli altri prerequisiti
    it.each([
        ['Ghost Dedication', 'sei morto e sei tornato come fantasma'],
        ['Mummy Dedication', 'sei morto e sei stato mummificato (in modo naturale o rituale)'],
    ])('%s: voce d\'elenco minuscola e senza punto, nella riga (e nell\'elenco del dettaglio, stessa funzione)', (name, phrase) => {
        context.language = 'it';
        const expected = `${italian['feats.prereqUnverifiable']}: ${phrase}`;
        expect(signTitle(render(name, thaumaturge()))).toBe(expected.replace(/'/g, '&#x27;'));
        const warnings = checkPrerequisites(featNamed(name), thaumaturge()).warnings;
        expect(localizePrerequisiteList(warnings, 'it')).toBe(phrase);
        expect(localizeUnmetPrerequisites(warnings, 'it')).toBe(phrase);
        // la frase a sé (prerequisiti del dettaglio, una frase intera) resta con la maiuscola e il punto
        expect(localizePrerequisite(warnings![0], 'it')).toBe(`${phrase.charAt(0).toUpperCase()}${phrase.slice(1)}.`);
        // inglese invariato
        expect(localizePrerequisiteList(warnings, 'en')).toBe(warnings!.join('; '));
    });
    it('un nome proprio resta maiuscolo (Discordant Voice: «Inno di Coraggio»)', () => {
        context.language = 'it';
        const bard = { ...createEmptyCharacter(), classId: getClassIdByName('Bard')!, level: 18 } as Character;
        expect(signTitle(render('Discordant Voice', bard))).toBe(`${italian['feats.prereqUnverifiable']}: Inno di Coraggio`);
    });
});
