// @vitest-environment happy-dom
/**
 * Banco di certificazione, lotto L3: l'elenco dei talenti offerti per un posto sta in utils/featOffers.ts. Sulle fixture QA il
 * selettore montato, con le proprietà che gli passa la scheda, deve elencare gli stessi talenti della funzione (scheda «Tutti»,
 * un livello alla volta per stare sotto il tetto di righe), segnare gli stessi prerequisiti mancanti e gli stessi sopra livello,
 * e accendere «Seleziona» sugli stessi.
 */
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { migrateCharacter, type Character } from '../../types/character';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import { getFeats, type LoadedFeat } from '../../data/pf2e-loader';
import { getOwnedFeatIds } from '../../utils/heritageFeatChoices';
import {
    checkSlotFeatPrerequisites, featLevelFor, getPickedFeatSource, getPrerequisiteCharacter, getSlotFeats, isSlotFeatSelectable,
    type FeatSlotCategory, type FeatSlotQuery,
} from '../../utils/featOffers';
import * as languageModule from '../../hooks/useLanguage';
import { en } from '../../i18n/en';
import { FeatBrowser } from './FeatBrowser';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const t = (key: string) => en[key] || key;
beforeAll(() => {
    vi.spyOn(languageModule, 'useLanguage').mockImplementation((() => ({ language: 'en', t })) as never);
    vi.spyOn(languageModule, 'useLocalizedName').mockImplementation((() => (e: { name: string }) => e.name) as never);
    vi.spyOn(languageModule, 'useLocalizedRawDescription').mockImplementation((() => () => '') as never);
});
afterAll(() => { vi.restoreAllMocks(); });

let container: HTMLDivElement;
let root: Root;
beforeEach(() => {
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
});
afterEach(() => { act(() => root.unmount()); container.remove(); document.body.innerHTML = ''; });

const fixture = (file: string): Character =>
    recalculateCharacter(migrateCharacter(JSON.parse(readFileSync(join(process.cwd(), 'scripts/qa/fixtures', `${file}.json`), 'utf8'))));

type Posto = { nome: string; fixture: string; slot: FeatSlotCategory; livello: number; archetypeOnly?: boolean };

// I posti come li apre la scheda (CharacterSheetPage): classe, abilità, stirpe, generale e archetipo
const POSTI: Posto[] = [
    { nome: 'classe, Truffatore Mistico', fixture: 'QFA-06-ladro-eldritch-trickster-L10', slot: 'class', livello: 4 },
    { nome: 'abilità, Truffatore Mistico', fixture: 'QFA-06-ladro-eldritch-trickster-L10', slot: 'skill', livello: 2 },
    { nome: 'classe, Bardo', fixture: 'Q12-bardo-composizioni-L20', slot: 'class', livello: 6 },
    { nome: 'stirpe, Bardo', fixture: 'Q12-bardo-composizioni-L20', slot: 'ancestry', livello: 5 },
    { nome: 'generale, Ladro', fixture: 'Q29-ladro-rissoso-L5', slot: 'general', livello: 3 },
    { nome: 'archetipo, Ladro con dedizione aperta', fixture: 'Q06-ladro-presa-L16', slot: 'class', livello: 4, archetypeOnly: true },
    { nome: 'classe, Ladro dedizione mancante', fixture: 'O3S2-ladro-dedizione-mancante-L12', slot: 'class', livello: 8 },
];

const proprieta = (character: Character, p: Posto) => ({
    filterCategory: p.slot,
    characterLevel: p.livello,
    ancestryId: p.slot === 'ancestry' ? character.ancestryId : undefined,
    heritageId: p.slot === 'ancestry' ? character.heritageId : undefined,
    classId: p.slot === 'class' && !p.archetypeOnly ? character.classId : undefined,
    archetypeOnly: p.archetypeOnly,
    character,
});

/** La stessa cosa calcolata dalle funzioni */
const attesi = (character: Character, p: Posto) => {
    const query: FeatSlotQuery = { ...proprieta(character, p), category: p.slot, slotCategory: p.slot, level: p.livello };
    const su = getPrerequisiteCharacter(character, p.livello)!;
    const posseduti = getOwnedFeatIds(character.feats);
    return getSlotFeats(getFeats(), query).map(feat => {
        const met = checkSlotFeatPrerequisites(feat, character, su, p).met;
        const sopra = featLevelFor(character, feat, p.archetypeOnly) > p.livello;
        return { feat, met, sopra, scelta: isSlotFeatSelectable(feat, { ownedFeatIds: posseduti, aboveSlotLevel: sopra, prerequisitesMet: met }) };
    });
};
type Riga = ReturnType<typeof attesi>[number];

const riassunto = (nome: string, met: boolean, sopra: boolean) => `${nome}|${met ? '' : 'manca'}|${sopra ? 'sopra' : ''}`;
const righeMostrate = () => [...document.querySelectorAll<HTMLElement>('.browser-item')];
const nomeDi = (riga: HTMLElement) => riga.querySelector('.item-name')!.textContent!.trim();

const monta = async (character: Character, p: Posto, livelloFiltro: number, onSelect: (f: LoadedFeat, source: string) => void = () => { /* nulla */ }) => {
    act(() => root.unmount());
    root = createRoot(container);
    await act(async () => {
        root.render(<FeatBrowser {...proprieta(character, p)} initialKindTab="all" initialLevelFilter={livelloFiltro}
            onClose={() => { /* nulla */ }} onSelect={onSelect} />);
    });
};

describe('FeatBrowser e utils/featOffers: stesso elenco per posto', () => {
    it.each(POSTI)('$nome', async posto => {
        const character = fixture(posto.fixture);
        const elenco = attesi(character, posto);
        expect(elenco.length).toBeGreaterThan(0);
        for (const livello of new Set(elenco.map(r => r.feat.level))) {
            const delLivello: Riga[] = elenco.filter(r => r.feat.level === livello);
            expect(delLivello.length).toBeLessThanOrEqual(300);
            await monta(character, posto, livello);
            expect(righeMostrate().map(riga => riassunto(nomeDi(riga), !riga.classList.contains('prereq-unmet'), riga.classList.contains('level-too-high'))).sort())
                .toEqual(delLivello.map(r => riassunto(r.feat.name, r.met, r.sopra)).sort());
        }
    }, 120_000);

    it.each(POSTI)('$nome: «Seleziona» e provenienza', async posto => {
        const character = fixture(posto.fixture);
        const elenco = attesi(character, posto);
        // un talento per ciascuno stato: prendibile, con prerequisiti mancanti, già preso, sopra livello
        const posseduti = getOwnedFeatIds(character.feats);
        const campioni = [
            elenco.find(r => r.scelta),
            elenco.find(r => !r.met && !r.sopra),
            elenco.find(r => posseduti.has(r.feat.id)),
            elenco.find(r => r.sopra),
        ].filter((r): r is Riga => !!r);
        expect(campioni.length).toBeGreaterThan(1);
        for (const campione of campioni) {
            let scelto: { id: string; source: string } | undefined;
            await monta(character, posto, campione.feat.level, (f, source) => { scelto = { id: f.id, source }; });
            const riga = righeMostrate().find(r => nomeDi(r) === campione.feat.name)!;
            await act(async () => { riga.click(); });
            const bottone = document.querySelector<HTMLButtonElement>('.modal-btn-primary')!;
            expect(bottone.disabled, campione.feat.name).toBe(!campione.scelta);
            await act(async () => { bottone.click(); });
            expect(scelto).toEqual(campione.scelta ? { id: campione.feat.id, source: getPickedFeatSource(campione.feat, posto.slot) } : undefined);
        }
    }, 120_000);
});
