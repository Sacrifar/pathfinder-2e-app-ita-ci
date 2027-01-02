// @vitest-environment happy-dom
/** QA n260: la linguetta Talenti dell'Archetipo Spadaccino elenca tutti i talenti presi; «Non hai Panache» nella finestra di classe. */
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { createEmptyCharacter, type Character, type CharacterFeat } from '../../types/character';
import { migrateCharacter } from '../../types/character';
import { getFeatDisplayName } from '../../utils/featDisplayName';
import { getClassIdByName } from '../../data/classMetadata';
import { getFeatById } from '../../data';
import { loadContentTranslations } from '../../data/i18n';
import { SwashbucklerArchetypeModal } from './SwashbucklerArchetypeModal';
import { SwashbucklerModal } from './SwashbucklerModal';
import { getFeatsByLevel } from '../../utils/printLevels';
import { getExemplaryFinisherEffect } from '../../utils/swashbucklerPanache';
import { initializeSwashbucklerArchetype } from '../../utils/swashbucklerArchetype';
import { SWASHBUCKLER_FEATURE_DESCRIPTIONS_IT } from '../../data/classFeatureDescriptionsIt/swashbuckler';

const locale = vi.hoisted(() => ({ language: 'it' }));
vi.mock('../../hooks/useLanguage', async () => {
    const { it: dict } = await import('../../i18n/it');
    const { getFeatDisplayName } = await import('../../utils/featDisplayName');
    const t = (k: string) => (dict as Record<string, string>)[k] ?? k;
    return {
        useLanguage: () => ({ t, language: locale.language }),
        useLocalizedName: () => (e: { name: string; nameIt?: string }) => locale.language === 'it' && e.nameIt || e.name,
        useLocalizedFeatName: () => (n: string) => getFeatDisplayName(n, 'it'),
        useLocalizedDescription: () => (e: { description: string; descriptionIt?: string }) => locale.language === 'it' && e.descriptionIt || e.description,
        capitalizeFirst: (s: string) => s.charAt(0).toUpperCase() + s.slice(1),
    };
});

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
beforeAll(async () => { await loadContentTranslations(); });
afterEach(() => { locale.language = 'it'; document.body.innerHTML = ''; });

async function openTab(node: React.ReactNode, tabText: string) {
    const host = document.body.appendChild(document.createElement('div'));
    const root = createRoot(host);
    await act(async () => { root.render(node); });
    const tab = [...document.querySelectorAll('button')].find(b => b.textContent?.trim().startsWith(tabText))!;
    await act(async () => { tab.click(); });
    return tab;
}

const slot = (featId: string, level: number): CharacterFeat => ({ featId, level, source: 'class', slotType: 'class' });
const granted = (featId: string, level: number, grantedBy: string): CharacterFeat => ({ featId, level, source: 'bonus', grantedBy });

const archetype = (level: number, feats: CharacterFeat[]): Character => ({
    ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level, feats,
});

const FEATS = [
    slot('swashbuckler-dedication', 2),
    slot('basic-flair', 4),
    granted('one-for-all', 4, 'basic-flair'),
    slot('advanced-flair', 6),
    granted('after-you', 6, 'advanced-flair'),
    slot('finishing-precision', 8),
];

const cards = () => [...document.querySelectorAll('.feats-tab .feat-card')]
    .map(c => `${c.querySelector('.feat-name')!.textContent} | ${c.querySelector('.feat-level')!.textContent}`);

async function featsTab(character: Character) {
    return openTab(<SwashbucklerArchetypeModal isOpen onClose={() => {}} character={character} onCharacterUpdate={() => {}} />, 'Talenti');
}

describe('QA n260: Archetipo Spadaccino, linguetta Talenti', () => {
    it('elenca Estro di Base, Estro Avanzato, Precisione Finale (Player Core 2, p. 182) e i talenti ottenuti, col loro livello', async () => {
        const tab = await featsTab(archetype(8, FEATS));
        expect(cards()).toEqual([
            'Dedizione dello Spadaccino | Livello 2',
            'Estro di Base | Livello 4',
            'Precisione Finale | Livello 4',
            'Estro Avanzato | Livello 6',
            'Uno per Tutti | Livello 1',
            'Dopo di Te | Livello 2',
        ]);
        expect(tab.textContent).toContain('(6)');
        // Il testo viene dai dati, senza annotazioni Foundry grezze
        expect(document.querySelector('.feats-tab')!.textContent).not.toMatch(/@UUID|<p>/);
    });

    it('lo stesso con i _id di Foundry', async () => {
        await featsTab(archetype(8, FEATS.map(f => ({
            ...f, featId: getFeatById(f.featId)!.rawId!, grantedBy: f.grantedBy && getFeatById(f.grantedBy)!.rawId,
        }))));
        expect(cards()).toHaveLength(6);
        expect(cards()).toContain('Estro Avanzato | Livello 6');
    });

    it('sopra il livello non compaiono; Estro Avanzato preso due volte fa due righe', async () => {
        await featsTab(archetype(4, FEATS));
        expect(cards().map(c => c.split(' | ')[0])).toEqual(['Dedizione dello Spadaccino', 'Estro di Base', 'Uno per Tutti']);
        document.body.innerHTML = '';
        await featsTab(archetype(10, [...FEATS, slot('advanced-flair', 10)]));
        expect(cards().filter(c => c.startsWith('Estro Avanzato'))).toHaveLength(2);
    });

    // La fixture del QA: le voci concesse hanno la forma che scrive l'app (applyGrantedFeats)
    it('Q60: tutto l\'archetipo in ordine, poi i talenti ottenuti; Colpo Reattivo preso come talento di classe non c\'è', async () => {
        const stored = JSON.parse(readFileSync(join(process.cwd(), 'scripts/qa/fixtures/Q60-guerriero-spadaccino-estro-L12.json'), 'utf8'));
        const character = migrateCharacter(stored);
        expect(character.feats.some(f => f.featId === 'reactive-strike')).toBe(true);
        const tab = await featsTab(character);
        expect(cards()).toEqual([
            'Dedizione dello Spadaccino | Livello 2',
            'Estro di Base | Livello 4',
            'Precisione Finale | Livello 4',
            'Estro Avanzato | Livello 6',
            'Risposta dello Spadaccino | Livello 6',
            'Velocità dello Spadaccino | Livello 8',
            'Elusione | Livello 12',
            'Dopo di Te | Livello 2',
            `${getFeatDisplayName('dastardly-dash', 'it')} | Livello 4`,
        ]);
        expect(tab.textContent).toContain('(9)');
        // Le schede senza riassunto scritto a mano hanno il testo italiano del talento
        for (const slug of ['basic-flair', 'advanced-flair', 'finishing-precision', 'evasiveness', 'after-you', 'dastardly-dash']) {
            expect(getFeatById(slug)!.descriptionIt, slug).toBeTruthy();
        }
        expect(document.querySelector('.feats-tab')!.textContent).not.toMatch(/You gain|Your proficiency/);
    });

    it('la Panoramica elenca gli stessi talenti', async () => {
        await openTab(<SwashbucklerArchetypeModal isOpen onClose={() => {}} character={archetype(8, FEATS)} onCharacterUpdate={() => {}} />, 'Panoramica');
        const names = [...document.querySelectorAll('.feats-display .feat-item')].map(li => li.textContent);
        expect(names).toContain('Estro di Base');
        expect(names).toContain('Estro Avanzato');
        expect(names).toContain('Uno per Tutti');
        expect(names).toHaveLength(6);
    });
});

describe('QA n260: Finisher è «Finalizzatore», mai «finale»', () => {
    const noFinale = /\bfinal[ei]\b/i;

    it('Panoramica dello Spadaccino: «Danno del Finalizzatore» ed effetto esemplare', async () => {
        const character = { ...createEmptyCharacter(), classId: getClassIdByName('Swashbuckler')!, level: 9, classSpecializationId: 'Battledancer' };
        await openTab(<SwashbucklerModal isOpen onClose={() => {}} character={character} onCharacterUpdate={() => {}} />, 'Panoramica');
        const text = document.querySelector('.swashbuckler-modal-content .class-info')!.textContent!;
        expect(text).toContain('Danno del Finalizzatore: ');
        expect(getExemplaryFinisherEffect({ ...character, classSpecializationId: 'battledancer' } as Character, 'it'))
            .toBe('Puoi effettuare un Passo come azione gratuita subito dopo il finalizzatore.');
        expect(document.querySelector('.precise-strike-display')!.textContent).not.toMatch(noFinale);
    });

    it('descrizioni: Finalizzatore Combinato, Finalizzatore Sanguinante, Finalizzatore Sicuro, guanti laceranti', () => {
        for (const slug of ['combination-finisher', 'bleeding-finisher']) {
            const text = getFeatById(slug)!.descriptionIt!;
            expect(text, slug).toContain('finalizzator');
            expect(text, slug).not.toMatch(noFinale);
        }
        expect(SWASHBUCKLER_FEATURE_DESCRIPTIONS_IT['Confident Finisher']).not.toMatch(noFinale);
        const equipment = readFileSync(join(process.cwd(), 'src/data/i18n/equipment.it.json'), 'utf8');
        expect(equipment).not.toContain('Finale Dilaniante');
        expect(equipment.match(/Attivazione—Finalizzatore Dilaniante/g)).toHaveLength(3);
    });
});

// GLOSSARIO-IT.md: nella UI maiuscola solo a inizio frase; Title Case solo per nomi propri e di contenuto (revisione #603)
describe('QA n260: titoli delle due finestre con la maiuscola da frase', () => {
    const OLD = /Seleziona Stile|Stile & |Stato Panache|Talenti Spadaccino|Tuo Stile|Dettagli Stile|Abilità Addestrata|Talento Gratuito|Tutti gli Stili|Tempo Rimanente|Usa Finalizzatore|Perdi Panache\)|Informazioni Panache|Nessuna Dedizione|Talenti Archetipo|Bonus Attivi|Selezione Stile|Stile Selezionato/;

    async function expectTitles(node: React.ReactNode, tab: string, titles: string[]) {
        await openTab(node, tab);
        const text = document.body.textContent!;
        for (const title of titles) expect(text, `${tab}: ${title}`).toContain(title);
        expect(text, tab).not.toMatch(OLD);
        document.body.innerHTML = '';
    }

    it('Spadaccino di classe, tutte le linguette', async () => {
        const base: Character = { ...createEmptyCharacter(), classId: getClassIdByName('Swashbuckler')!, level: 9 };
        const styled = { ...base, classSpecializationId: '5HoEwzLDJGTCZtFa', swashbucklerPanache: { hasPanache: true, expiresAt: new Date(Date.now() + 600_000).toISOString() } } as Character;
        const modal = (c: Character) => <SwashbucklerModal isOpen onClose={() => {}} character={c} onCharacterUpdate={() => {}} />;
        await expectTitles(modal(base), 'Panoramica', ['Seleziona lo stile', 'Danno del Finalizzatore']);
        await expectTitles(modal(styled), 'Panoramica', ['Il tuo stile: ', 'Danno del Finalizzatore']);
        await expectTitles(modal(styled), 'Stile', ['Stile e abilità', 'Dettagli dello stile', 'Abilità addestrata', 'Talento gratuito', 'Tutti gli stili']);
        await expectTitles(modal(styled), 'Panache', ['Stato del Panache', 'Tempo rimanente', 'Usa un Finalizzatore (perdi il Panache)', 'Informazioni sul Panache']);
        await expectTitles(modal(styled), 'Talenti', ['Talenti dello Spadaccino (0)', 'Talenti dello Spadaccino(0)']);
    });

    it('Archetipo Spadaccino, tutte le linguette', async () => {
        const character = initializeSwashbucklerArchetype(
            archetype(8, [slot('swashbuckler-dedication', 2), slot('swashbuckler\'s-speed', 8)]), 'battledancer');
        const modal = (c: Character) => <SwashbucklerArchetypeModal isOpen onClose={() => {}} character={c} onCharacterUpdate={() => {}} />;
        await expectTitles(modal(archetype(2, [])), 'Panoramica', ['Nessuna dedizione']);
        await expectTitles(modal(character), 'Panoramica', ['Il tuo stile: ', 'Bonus attivi', 'Talenti dell\'archetipo']);
        await expectTitles(modal(character), 'Stile', ['Stile e azioni con Spavalderia', 'Scelta dello stile', 'Stile scelto', 'Tutti gli stili']);
        await expectTitles(modal(character), 'Talenti', ['Talenti dell\'archetipo (2)', 'Talenti dell\'archetipo Spadaccino']);
    });
});

it('Trucchi Eleganti nella linguetta Stile e aumenti scelti in stampa', async () => {
    const c = { ...createEmptyCharacter(), classId: getClassIdByName('Swashbuckler')!, level: 7,
        swashbucklerStylishTricks: ['Acrobatics', 'Acrobatics'] };
    await openTab(<SwashbucklerModal isOpen onClose={() => {}} character={c} onCharacterUpdate={() => {}} />, 'Stile');
    expect.soft(document.querySelector('.stylish-tricks h3')?.textContent).toBe('Trucchi Eleganti: aumenti di abilità aggiuntivi');
    const levels = getFeatsByLevel(c, 'it');
    for (const i of [2, 6]) expect.soft(levels[i].features).toContain('Trucchi Eleganti (Acrobazia)');
});

it('L1: Rascal, trained skill and all six style cards in English', async () => {
    locale.language = 'en';
    const c = { ...createEmptyCharacter(), classId: getClassIdByName('Swashbuckler')!, level: 9, classSpecializationId: 'XKhg55V7WmpLrvqL' };
    const modal = <SwashbucklerModal isOpen onClose={() => {}} character={c} onCharacterUpdate={() => {}} />;
    await openTab(modal, 'Overview');
    expect.soft(document.body.textContent).toContain('Your Style: Rascal');
    expect.soft(document.body.textContent).toContain('You use underhanded tactics');
    await act(async () => { document.querySelectorAll<HTMLButtonElement>('.swashbuckler-tab')[1].click(); });
    expect.soft(document.querySelector('.style-skill-name')!.textContent).toBe('Thievery');
    expect.soft([...document.querySelectorAll('.style-name')].map(e => e.textContent))
        .toEqual(['Battledancer', 'Braggart', 'Fencer', 'Gymnast', 'Rascal', 'Wit']);
    expect(document.body.textContent).not.toMatch(/Briccone|Furto|Usi tattiche|Acrobazia/);
});

describe('QA n260: Spadaccino di classe senza Panache', () => {
    it('«Non hai Panache», senza maiuscole in più nella linguetta', async () => {
        const character = { ...createEmptyCharacter(), classId: getClassIdByName('Swashbuckler')!, level: 1 };
        await openTab(<SwashbucklerModal isOpen onClose={() => {}} character={character} onCharacterUpdate={() => {}} />, 'Panache');
        expect(document.querySelector('.panache-title')!.textContent?.trim()).toBe('Non hai Panache');
    });
});
