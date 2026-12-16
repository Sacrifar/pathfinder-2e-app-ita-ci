// @vitest-environment happy-dom
/**
 * Banco di certificazione, lotto L3: cosa elenca il browser degli incantesimi (nomi in ordine e totale) e quante caselle vuote ha il
 * repertorio, sulle fixture QA. Per gli elenchi troncati controlliamo anche l'intero risultato ricevuto dal pannello.
 *
 * Gli attesi cambiano se cambiano i dati pf2e o le fixture. Per rifarli: `RILEVA=1 npx vitest run <questo file>` (senza
 * `--silent`), leggere le righe «RILEVA», confrontare con quelle vecchie che il cambio sia voluto, incollarle in ATTESI.
 */
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { createEmptyCharacter, migrateCharacter, type Character } from '../../types/character';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import { getClassArchetypeDedications } from '../../utils/classArchetypeDedication';
import { getFeats, getSpells } from '../../data/pf2e-loader';
import * as languageModule from '../../hooks/useLanguage';
import { DiceRollerProvider } from '../../hooks/useDiceRoller';
import { en } from '../../i18n/en';
import { SpellsPanel } from './SpellsPanel';
import { getAllArcaneSchools } from '../../utils/wizardArcaneSchool';
import { applyClassSpecializationSelection } from '../../utils/characterSelections';
import { prepareSpellInSlot } from '../../utils/preparedSlots';
import * as offers from '../../utils/spellOffers';

const prima = Reflect.get(globalThis, 'IS_REACT_ACT_ENVIRONMENT');
const rileva = (value?: string) => value === '1';

/**
 * «… aggiungi» e «… slot»: una coppia «totale:impronta dei nomi in ordine» per ogni serie di filtri, nell'ordine di
 * FILTRI (o di quella passata a `osserva`). «… caselle»: le caselle vuote «rango:numero».
 */
const ATTESI: Record<string, string> = {
    'QFA-14-bardo-spenti-L10 aggiungi': '590:66c916a6 104:5e77ed65 40:33ee4112 256:229d6ece 52:1d7de6bd 15:ebb68421 590:66c916a6',
    'Q12-bardo-composizioni-L20 aggiungi': '756:c289e04e 104:5e77ed65 40:33ee4112 256:229d6ece 64:6a1c3a12 18:d0802ed0 756:c289e04e',
    'SS1-bardo-incantesimi-sacri-L8 aggiungi': '506:2d15beaf 106:bb3983e5 41:c8d32299 256:229d6ece 41:4c55a1c6 12:752f1bfc 506:2d15beaf',
    'Q13-chierico-fonte-divina-L12 aggiungi': '512:9136d6a6 65:c197c541 34:ce2a1fe9 256:229d6ece 64:6a1c3a12 38:e77d49c1 512:9136d6a6',
    'Q21-mago-bastone-del-fuoco-L5 aggiungi': '905:2e94201f 134:be68ccb6 57:fcc34fc6 256:229d6ece 64:6a1c3a12 3:13af5ee7 905:2e94201f',
    'DD1-guerriero-dedizione-chierico-L2 aggiungi': '509:9006dbc9 64:2da1d986 34:ce2a1fe9 256:229d6ece 64:6a1c3a12 38:e77d49c1 509:9006dbc9',
    'Q13-chierico-fonte-divina-L12 slot primo': '397:6561556f 65:c197c541 0:da39a3ee 256:229d6ece 53:f33a9c48 31:07f3af45 397:6561556f',
    'Q13-chierico-fonte-divina-L12 slot ultimo': '397:6561556f 65:c197c541 0:da39a3ee 256:229d6ece 53:f33a9c48 31:07f3af45 397:6561556f',
    'Q21-mago-bastone-del-fuoco-L5 slot primo': '1:734e89b7 0:da39a3ee 0:da39a3ee 1:734e89b7 1:734e89b7 0:da39a3ee 424:ff86d18a',
    'Q21-mago-bastone-del-fuoco-L5 slot ultimo': '1:734e89b7 0:da39a3ee 0:da39a3ee 1:734e89b7 1:734e89b7 0:da39a3ee 424:ff86d18a',
    'Q52-mago-guerra-master-spotter-L14 slot primo': '0:da39a3ee 0:da39a3ee 0:da39a3ee 0:da39a3ee 0:da39a3ee 0:da39a3ee 761:fa45813c',
    'Q52-mago-guerra-master-spotter-L14 slot ultimo': '0:da39a3ee 0:da39a3ee 0:da39a3ee 0:da39a3ee 0:da39a3ee 0:da39a3ee 761:fa45813c',
    'SS2-mago-incantesimi-sacri-L8 slot primo': '3:087709e3 2:62c67a29 0:da39a3ee 0:da39a3ee 0:da39a3ee 0:da39a3ee 545:f56ff9cf',
    'SS2-mago-incantesimi-sacri-L8 slot ultimo': '3:087709e3 2:62c67a29 0:da39a3ee 0:da39a3ee 0:da39a3ee 0:da39a3ee 545:f56ff9cf',
    'archetipo': '509:9006dbc9 64:2da1d986 70:17183f85',
    'seconda classe': '509:9006dbc9 94:0977ee41',
    'furia di sangue': '10:a175ed0c',
    'riti': '168:9e608651 161:c40cfca8',
    'QFA-14-bardo-spenti-L10 caselle': '0:5 1:3 2:3 3:3 4:3 5:3',
    'Q12-bardo-composizioni-L20 caselle': '0:5 1:1 2:3 3:2 4:3 5:3 6:3 7:3 8:3 9:3 10:2',
    'QLV-04-bardo-L4 caselle': '0:5 1:3 2:3',
    'SS1-bardo-incantesimi-sacri-L8 caselle': '0:5 1:3 2:3 3:3 4:3',
};

const verifica = (chiave: string, osservato: string) => {
    if (rileva(process.env.RILEVA)) process.stdout.write(`RILEVA ${JSON.stringify(chiave)}: ${JSON.stringify(osservato)},\n`);
    else expect(osservato, chiave).toBe(ATTESI[chiave]);
};

const t = (key: string) => en[key] || key;
beforeAll(() => {
    vi.spyOn(offers, 'getOfferedSpells');
    vi.spyOn(languageModule, 'useLanguage').mockImplementation((() => ({ language: 'en', t })) as never);
    vi.spyOn(languageModule, 'useLocalizedName').mockImplementation((() => (e: { name: string }) => e.name) as never);
    vi.spyOn(languageModule, 'useLocalizedRawDescription').mockImplementation((() => () => '') as never);
});
afterAll(() => { vi.restoreAllMocks(); });

let container: HTMLDivElement;
let root: Root;
beforeEach(() => {
    vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
    localStorage.clear();
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
});
afterEach(() => {
    act(() => root.unmount());
    container.remove();
    document.body.innerHTML = '';
    vi.mocked(offers.getOfferedSpells).mockClear();
    vi.unstubAllGlobals();
    expect(Reflect.get(globalThis, 'IS_REACT_ACT_ENVIRONMENT')).toBe(prima);
});

const fixture = (file: string): Character =>
    recalculateCharacter(migrateCharacter(JSON.parse(readFileSync(join(process.cwd(), 'scripts/qa/fixtures', `${file}.json`), 'utf8'))));

const monta = async (character: Character) => {
    act(() => root.unmount());
    root = createRoot(container);
    await act(async () => { root.render(<DiceRollerProvider><SpellsPanel character={character} onCharacterUpdate={() => { /* nulla */ }} /></DiceRollerProvider>); });
};
const clicca = async (element: Element | null | undefined) => {
    expect(element).toBeTruthy();
    await act(async () => { (element as HTMLElement).click(); });
};
const bottone = (selettore: string, testo: string) => [...document.querySelectorAll(selettore)].find(b => b.textContent?.trim() === testo);
const cerca = async (testo: string) => {
    const input = document.querySelector<HTMLInputElement>('.spell-browser-modal .search-input')!;
    await act(async () => {
        Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input, testo);
        input.dispatchEvent(new Event('input', { bubbles: true }));
    });
};
const apriAggiungi = async () => clicca(bottone('.spell-actions-row .spell-action-btn', `+ ${t('actions.addSpell')}`));

type Filtri = { rango?: number | 'all'; tradizione?: string; cerca?: string; listaCompleta?: boolean };
const TRADIZIONI: Record<string, string> = { mine: t('spells.myTraditions'), all: t('spells.allTraditions') };
const impostaFiltri = async ({ rango = 'all', tradizione = 'mine', cerca: testo = '', listaCompleta = false }: Filtri) => {
    await clicca(rango === 'all' ? document.querySelector('.rank-filters .filter-btn') : bottone('.rank-btn', rango === 0 ? 'C' : String(rango)));
    await clicca(bottone('.tradition-btn', TRADIZIONI[tradizione] ?? t('traditions.' + tradizione)));
    const completa = document.querySelector<HTMLInputElement>('.browser-full-list-toggle input');
    if (completa && completa.checked !== listaCompleta) await clicca(completa);
    await cerca(testo);
};
const FILTRI: Filtri[] = [
    {},
    { rango: 1 },
    { rango: 0 },
    { rango: 3, tradizione: 'all' },
    { tradizione: 'primal', cerca: 'fire' },
    { cerca: 'heal' },
    { listaCompleta: true },
];

const nomiMostrati = () => [...document.querySelectorAll('.spell-item-name')].map(e => e.textContent ?? '');
/**
 * Per ogni serie di filtri, in ordine: il totale (dalla nota quando l'elenco è tagliato) e l'impronta dei nomi mostrati, uniti in
 * una stringa sola da confrontare con l'atteso del caso
 */
const osserva = async (chiave: string, serie: Filtri[]) => {
    const visti: string[] = [];
    for (const filtri of serie) {
        await impostaFiltri(filtri);
        const nomi = nomiMostrati();
        const nota = document.querySelector('.spell-list-note')?.textContent?.match(/\/ (\d+)/);
        const totale = nota ? Number(nota[1]) : nomi.length;
        // Intercetta la chiamata reale senza ricalcolare l'atteso con il filtro sotto prova.
        const risultati = vi.mocked(offers.getOfferedSpells).mock.results;
        const ultimo = risultati[risultati.length - 1];
        const tutti = ultimo?.type === 'return' ? ultimo.value.map(s => s.name) : [];
        expect(tutti).toHaveLength(totale);
        expect(nomi).toEqual(tutti.slice(0, 300));
        visti.push(`${totale}:${createHash('sha1').update(tutti.join('\n')).digest('hex').slice(0, 8)}`);
    }
    // almeno una serie deve elencare qualcosa: un browser rimasto chiuso darebbe solo zeri
    expect(visti.some(v => !v.startsWith('0:')), chiave).toBe(true);
    verifica(chiave, visti.join(' '));
};

describe('browser degli incantesimi: offerte per destinazione', () => {
    it('rilevazione soltanto con 1', () => {
        expect(['0', 'false', '1'].map(rileva)).toEqual([false, false, true]);
    });

    it.each([
        ['Duplicate Foe', 9, 'Slow', 'Metal Reverberation'],
        ["Necromancer's Generosity", 3, 'Ant Haul', 'Invisible Item'],
        ['Restyle', 3, 'Invisible Item', 'Ant Haul'],
        ['Shadow Zombie', 4, 'Fear', 'Laughing Fit'],
        ['Peaceful Rest', 4, 'Invisible Item', 'Knock'],
        ['Weaken Earth', 5, 'Slow', 'Haste'],
        ['Locate', 5, 'Invisible Item', 'Haste'],
        ['Haste', 6, 'Ant Haul', 'Detect Creator'],
        ['Conductive Weapon', 5, 'Ghostly Weapon', 'Haste'],
    ] as const)('%s nello slot di rango %i offre %s ma esclude %s', async (nome, rango, incluso, escluso) => {
        const base = fixture('Q21-mago-bastone-del-fuoco-L5');
        const mago = recalculateCharacter({ ...base, level: 20, feats: [
            ...base.feats, { featId: 'spell-combination', level: 20, source: 'class', slotType: 'class' },
        ] });
        const primo = getSpells().find(s => s.name === nome)!;
        await monta(prepareSpellInSlot(mago, rango, 0, primo.id, primo.rank));
        for (const chiuso of document.querySelectorAll('.spell-rank-toggle[aria-expanded="false"]')) await clicca(chiuso);
        await clicca(document.querySelector(`#spell-rank-rows-${rango} .second-spell-row .spell-action-btn`));
        await impostaFiltri({ listaCompleta: true });
        expect(nomiMostrati()).toContain(incluso);
        expect(nomiMostrati()).not.toContain(escluso);
    });

    it('Mentalismo, ultimo posto di rango 1 con gli altri fuori curriculum', async () => {
        const scuola = getAllArcaneSchools().find(s => s.name === 'School of Mentalism')!;
        let c = recalculateCharacter(applyClassSpecializationSelection(fixture('Q21-mago-bastone-del-fuoco-L5'), scuola.id));
        const max = c.spellcasting!.spellSlots[1].max;
        const paura = getSpells().find(s => s.name === 'Fear')!;
        for (let i = 0; i < max - 1; i++) c = prepareSpellInSlot(c, 1, i, paura.id, 1);
        await monta(c);
        const vuoti = document.querySelectorAll('#spell-rank-rows-1 > .spell-row.placeholder');
        expect(vuoti).toHaveLength(1);
        await clicca(vuoti[0]);
        await impostaFiltri({ listaCompleta: true });
        expect(nomiMostrati()).toEqual(['Dizzying Colors', 'Sleep', 'Sure Strike']);
    });
    it.each([
        'QFA-14-bardo-spenti-L10', 'Q12-bardo-composizioni-L20', 'SS1-bardo-incantesimi-sacri-L8', 'Q13-chierico-fonte-divina-L12',
        'Q21-mago-bastone-del-fuoco-L5', 'DD1-guerriero-dedizione-chierico-L2',
    ])('«Aggiungi incantesimo» (%s)', async file => {
        await monta(fixture(file));
        await apriAggiungi();
        await osserva(`${file} aggiungi`, FILTRI);
    }, 120_000);

    it.each([
        'Q13-chierico-fonte-divina-L12', 'Q21-mago-bastone-del-fuoco-L5', 'Q52-mago-guerra-master-spotter-L14', 'SS2-mago-incantesimi-sacri-L8',
    ])('slot preparato, primo e ultimo libero di un rango (%s)', async file => {
        const character = fixture(file);
        for (const quale of ['primo', 'ultimo'] as const) {
            await monta(character);
            const gruppi = [...document.querySelectorAll('.spell-rows')].filter(g => g.querySelector(':scope > .spell-row.placeholder'));
            expect(gruppi.length, 'nessuno slot libero nella fixture').toBeGreaterThan(0);
            const gruppo = gruppi[gruppi.length - 1];
            const liberi = [...gruppo.querySelectorAll(':scope > .spell-row.placeholder')];
            await clicca(quale === 'primo' ? liberi[0] : liberi[liberi.length - 1]);
            await osserva(`${file} slot ${quale}`, FILTRI);
        }
    }, 120_000);

    it('voce d\'archetipo (Mago della Q21 con la Dedizione del Chierico)', async () => {
        const mago = fixture('Q21-mago-bastone-del-fuoco-L5');
        const dedizione = getFeats().find(f => f.id === 'cleric-dedication')!;
        await monta(recalculateCharacter({
            ...mago,
            variantRules: { ...mago.variantRules, freeArchetype: true },
            feats: [...mago.feats, { featId: dedizione.id, level: 2, source: 'class', slotType: 'archetype' }],
        } as Character));
        await clicca(document.querySelector('.archetype-spellcasting-section .spell-action-btn'));
        await osserva('archetipo', [{}, { rango: 1 }, { tradizione: 'all', cerca: 'heal' }]);
    }, 120_000);

    it('seconda classe (Classe Doppia, DC1)', async () => {
        await monta(fixture('DC1-mago-chierico-L5'));
        await clicca(document.querySelector('[data-testid="secondary-class-subtab"]'));
        await apriAggiungi();
        await osserva('seconda classe', [{}, { rango: 2 }]);
    }, 120_000);

    it('Furia di Sangue con un trucchetto senza tiro: per l\'ultimo restano solo quelli con tiro per colpire', async () => {
        const archetipo = getClassArchetypeDedications().find(e => e.featureName === 'Bloodrager')!;
        const vuoto = createEmptyCharacter();
        const barbaro = recalculateCharacter({ ...vuoto, classId: archetipo.classId, level: 4, classSpecializationId: 'instinct_bloodrager', variantRules: { ...vuoto.variantRules, freeArchetype: true } } as Character);
        const semplice = getSpells().find(s => s.rank === 0 && s.traditions.includes('arcane') && !s.traits.includes('attack'))!;
        await monta(recalculateCharacter({ ...barbaro, spellcasting: { ...barbaro.spellcasting!, knownSpells: [semplice.id] } } as Character));
        await apriAggiungi();
        expect(document.querySelector('[data-testid="bloodrager-cantrip-filter"]')).toBeTruthy();
        await osserva('furia di sangue', [{ rango: 0 }]);
        const conTiro = new Set(getSpells().filter(s => s.rank === 0 && s.traits.includes('attack')).map(s => s.name));
        expect(nomiMostrati().filter(n => !conTiro.has(n))).toEqual([]);
    }, 120_000);

    it('riti (O3S5)', async () => {
        await monta(fixture('O3S5-mago-un-rito-L5'));
        await clicca(bottone('.subtab-btn', t('tabs.rituals')));
        await clicca(document.querySelector('.rituals-header .spell-action-btn'));
        await osserva('riti', [{}, { cerca: 'a' }]);
    }, 120_000);
});

describe('repertorio: stesse caselle vuote di prima dell\'estrazione', () => {
    it.each(['QFA-14-bardo-spenti-L10', 'Q12-bardo-composizioni-L20', 'QLV-04-bardo-L4', 'SS1-bardo-incantesimi-sacri-L8'])('%s', async file => {
        await monta(fixture(file));
        // i gruppi di rango chiusi non disegnano le righe: si aprono tutti
        for (const chiuso of document.querySelectorAll('.spell-rank-toggle[aria-expanded="false"]')) await clicca(chiuso);
        const caselle = [...document.querySelectorAll('.spell-rows')]
            .map(g => `${g.id.replace('spell-rank-rows-', '')}:${g.querySelectorAll(':scope > .spell-row.placeholder').length}`);
        expect(caselle.length).toBeGreaterThan(1);
        verifica(`${file} caselle`, caselle.join(' '));
    }, 120_000);
});
