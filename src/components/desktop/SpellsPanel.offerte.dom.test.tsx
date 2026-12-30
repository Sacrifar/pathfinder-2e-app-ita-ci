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
import { prepareCharacterUpdate } from '../../utils/characterUpdate';
import { prepareStoredCharacter } from '../../utils/prepareStoredCharacter';
import { getAncestries } from '../../data';
import { getClassArchetypeDedications } from '../../utils/classArchetypeDedication';
import { getClassIdByName } from '../../data/classMetadata';
import { getFeats, getSpells } from '../../data/pf2e-loader';
import * as languageModule from '../../hooks/useLanguage';
import { DiceRollerProvider, useDiceRoller } from '../../hooks/useDiceRoller';
import { getSpellcastingStats } from '../../utils/spellStats';
import { en } from '../../i18n/en';
import { it as italiano } from '../../i18n/it';
import { SpellsPanel } from './SpellsPanel';
import { buildSpellRollData, type SpellRollContext } from './spells/buildSpellRollData';
import { getAllArcaneSchools } from '../../utils/wizardArcaneSchool';
import { applyClassSpecializationSelection } from '../../utils/characterSelections';
import { prepareSpellInSlot } from '../../utils/preparedSlots';
import * as offers from '../../utils/spellOffers';
import { searchWithFormerNames } from '../../data/formerItalianNames';
import { foldName, foldQuery } from '../../utils/searchText';
import { getSpellPrintData } from '../../utils/printSpells';
import { addBrowserSpellTo, addHeightenedVersionOf, repertoireFilter, writeVariantActions } from '../../utils/spellsPanelState';
import { getFeaturePlanChoices } from '../../utils/featurePlanChoices';

const prima = Reflect.get(globalThis, 'IS_REACT_ACT_ENVIRONMENT');
const rileva = (value?: string) => value === '1';

/**
 * «… aggiungi» e «… slot»: una coppia «totale:impronta dei nomi in ordine» per ogni serie di filtri, nell'ordine di
 * FILTRI (o di quella passata a `osserva`). «… caselle»: le caselle vuote «rango:numero».
 */
const ATTESI: Record<string, string> = {
    'QFA-14-bardo-spenti-L10 aggiungi': '590:66c916a6 104:5e77ed65 40:33ee4112 256:229d6ece 52:5c00a2ec 15:ebb68421 590:66c916a6',
    'Q12-bardo-composizioni-L20 aggiungi': '756:c289e04e 104:5e77ed65 40:33ee4112 256:229d6ece 64:04cc3b4b 18:d0802ed0 756:c289e04e',
    'SS1-bardo-incantesimi-sacri-L8 aggiungi': '506:2d15beaf 106:bb3983e5 41:c8d32299 256:229d6ece 41:e37a4238 12:752f1bfc 506:2d15beaf',
    'Q13-chierico-fonte-divina-L12 aggiungi': '512:9136d6a6 65:c197c541 34:ce2a1fe9 256:229d6ece 64:04cc3b4b 38:b663e91a 512:9136d6a6',
    'Q21-mago-bastone-del-fuoco-L5 aggiungi': '905:2e94201f 134:be68ccb6 57:fcc34fc6 256:229d6ece 64:04cc3b4b 3:13af5ee7 905:2e94201f',
    'DD1-guerriero-dedizione-chierico-L2 aggiungi': '509:9006dbc9 64:2da1d986 34:ce2a1fe9 256:229d6ece 64:04cc3b4b 38:b663e91a 509:9006dbc9',
    'Q13-chierico-fonte-divina-L12 slot primo': '397:6561556f 65:c197c541 0:da39a3ee 256:229d6ece 53:f27c6d29 31:73f9b502 397:6561556f',
    'Q13-chierico-fonte-divina-L12 slot ultimo': '397:6561556f 65:c197c541 0:da39a3ee 256:229d6ece 53:f27c6d29 31:73f9b502 397:6561556f',
    'Q21-mago-bastone-del-fuoco-L5 slot primo': '1:734e89b7 0:da39a3ee 0:da39a3ee 1:734e89b7 1:734e89b7 0:da39a3ee 424:ff86d18a',
    'Q21-mago-bastone-del-fuoco-L5 slot ultimo': '1:734e89b7 0:da39a3ee 0:da39a3ee 1:734e89b7 1:734e89b7 0:da39a3ee 424:ff86d18a',
    'Q52-mago-guerra-master-spotter-L14 slot primo': '0:da39a3ee 0:da39a3ee 0:da39a3ee 0:da39a3ee 0:da39a3ee 0:da39a3ee 761:fa45813c',
    'Q52-mago-guerra-master-spotter-L14 slot ultimo': '0:da39a3ee 0:da39a3ee 0:da39a3ee 0:da39a3ee 0:da39a3ee 0:da39a3ee 761:fa45813c',
    'SS2-mago-incantesimi-sacri-L8 slot primo': '3:087709e3 2:62c67a29 0:da39a3ee 0:da39a3ee 0:da39a3ee 0:da39a3ee 545:f56ff9cf',
    'SS2-mago-incantesimi-sacri-L8 slot ultimo': '3:087709e3 2:62c67a29 0:da39a3ee 0:da39a3ee 0:da39a3ee 0:da39a3ee 545:f56ff9cf',
    'archetipo': '509:9006dbc9 64:2da1d986 70:10cc700f',
    'seconda classe': '509:9006dbc9 94:0977ee41',
    'furia di sangue': '10:a175ed0c',
    'riti': '168:9e608651 162:652afa7c',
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
const offerteSenzaSpy = offers.getOfferedSpells;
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

const monta = async (character: Character, update: (c: Character) => void = () => { /* sola lettura */ }) => {
    act(() => root.unmount());
    root = createRoot(container);
    await act(async () => { root.render(<DiceRollerProvider><SpellsPanel character={character} onCharacterUpdate={update} /></DiceRollerProvider>); });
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
        if (filtri.cerca && ultimo?.type === 'return') {
            // B1711: ricrea l'ordine precedente sugli stessi candidati, prima della ricerca e del taglio a 300.
            const [catalogo, richiesta, opzioni = offers.DEFAULT_SPELL_BROWSER_FILTERS, stato] = vi.mocked(offers.getOfferedSpells).mock.calls[risultati.length - 1];
            const base = offerteSenzaSpy(catalogo, richiesta, { ...opzioni, searchQuery: '' }, stato);
            const q = foldQuery(filtri.cerca);
            const vecchie = searchWithFormerNames(base, filtri.cerca, s => offers.matchesSpellSearch(s, q), 'spells', opzioni.findFormer);
            const gruppo = (s: typeof vecchie[number]) => {
                const nomiVoce = [foldName(s.name), foldName(s.nameIt ?? '')];
                return nomiVoce.includes(q) ? 0 : nomiVoce.some(n => n.startsWith(q)) ? 1 : 2;
            };
            const id = ultimo.value.map(s => s.id);
            expect(new Set(id).size, chiave).toBe(id.length);
            expect([...id].sort(), chiave).toEqual(vecchie.map(s => s.id).sort());
            expect(id, chiave).toEqual([0, 1, 2].flatMap(g => vecchie.filter(s => gruppo(s) === g).map(s => s.id)));
        }
        visti.push(`${totale}:${createHash('sha1').update(tutti.join('\n')).digest('hex').slice(0, 8)}`);
    }
    // almeno una serie deve elencare qualcosa: un browser rimasto chiuso darebbe solo zeri
    expect(visti.some(v => !v.startsWith('0:')), chiave).toBe(true);
    verifica(chiave, visti.join(' '));
};

function bardWithDirge(slug: boolean, prepared: boolean, expansion?: string) {
    const pg = recalculateCharacter({ ...createEmptyCharacter(), classId: getClassIdByName('Bard')!, level: 4,
        feats: [{ featId: 'necromancer-dedication', source: 'class', level: 4 },
            ...(expansion ? [{ featId: expansion, source: 'class' as const, level: 2 }] : [])] });
    const detect = getSpells().find(s => s.name === 'Detect Magic' && !s.isRitual)!;
    const others = getSpells().filter(s => !s.rank && !s.isRitual && s.traditions.includes('occult')
        && s.rarity === 'common' && s.id !== detect.id).slice(0, 4);
    const knownSpells = [slug ? 'detect-magic' : detect.id, ...others.slice(0, 3).map(s => s.id)];
    const entry = { ...pg.spellcasting!.archetypeEntry!, knownSpells,
        ...(prepared && { preparedSlots: { 0: [{ spellId: detect.id }, { spellId: others[0].id }] } }) };
    return { character: { ...pg, spellcasting: { ...pg.spellcasting!, archetypeEntry: entry } }, others };
}

describe('browser degli incantesimi: offerte per destinazione', () => {
    it.each([
        ['R28', 'Thunderstrike', 3, '3d12 electricity + 3d4 sonic'],
        ['R29', 'Force Barrage', 1, '1d4+1 force'],
        ['R30', 'Electric Arc', 0, '3d4 electricity'],
    ] as const)('%s il tiro di %s usa rango, azioni e fonte della voce del Mago', async (key, name, rank, expected) => {
        const spell = getSpells().find(s => s.name === name && !s.isRitual)!;
        const psychic = key === 'R30';
        const pg = prepareStoredCharacter({ ...createEmptyCharacter(), id: key, level: psychic ? 4 : 8,
            classId: getClassIdByName(psychic ? 'Psychic' : 'Bard')!,
            feats: [{ featId: 'wizard-dedication', source: 'class', level: 2 }] });
        const entry = { ...pg.spellcasting!.archetypeEntry!, knownSpells: [spell.id],
            spellSlots: rank ? { [rank]: { max: 1, used: 0 } } : {}, spellRanks: { [spell.id]: rank } };
        const character = { ...pg, psychicUnleashPsyche: { isActive: psychic, roundsRemaining: 2, roundsUntilRecover: 0 },
            spellcasting: { ...pg.spellcasting!, archetypeEntry: entry, knownSpells: [spell.id] } };
        writeVariantActions(character.id, { [spell.id]: 3 });
        const Dadi = () => <output>{useDiceRoller().pendingSpellData?.damage}</output>;
        await act(async () => { root.render(<DiceRollerProvider>
            <SpellsPanel character={character} onCharacterUpdate={vi.fn()} /><Dadi />
        </DiceRollerProvider>); });
        const roll = async (section: string) => {
            const rows = [...container.querySelectorAll(section + ' .spell-row')];
            const row = rows.find(r => r.querySelector('.spell-row-name')?.textContent?.includes(name));
            expect(row, section + ' ' + container.querySelector('.spell-levels-container')?.textContent).toBeDefined();
            await clicca(row!.querySelector('.spell-row-actions.clickable'));
            return container.querySelector('output')?.textContent;
        };
        const bard = '#spell-rank-rows-1';
        const wizard = '.archetype-spellcasting-section';
        if (key === 'R29') expect(await roll(bard)).toBe('3d4+3 force');
        expect(await roll('.archetype-spellcasting-section')).toBe(expected);
        if (key === 'R29') {
            const choose = async (section: string, actions: number) => {
                const selector = container.querySelector<HTMLSelectElement>(section + ' select[title="' + t('spell.actionsSpent') + '"]');
                expect(selector, section).toBeTruthy();
                await act(async () => {
                    selector!.value = String(actions);
                    selector!.dispatchEvent(new Event('change', { bubbles: true }));
                });
            };
            await choose(bard, 1);
            await choose(wizard, 2);
            await choose(bard, 3);
            expect(await roll(wizard)).toBe('2d4+2 force');
            expect(await roll(bard)).toBe('3d4+3 force');
        }
    });

    it.each([1, 3])('R36 Potenza Stregonesca sullo slot del Mago di rango %i e assente sul trucchetto', async rank => {
        const spell = getSpells().find(s => s.name === 'Thunderstrike')!;
        const cantrip = getSpells().find(s => s.name === 'Electric Arc')!;
        const pg = prepareStoredCharacter({ ...createEmptyCharacter(), level: rank === 1 ? 4 : 8,
            classId: getClassIdByName('Sorcerer')!, feats: [
                { featId: 'wizard-dedication', source: 'class', level: 2 },
                { featId: 'basic-wizard-spellcasting', source: 'class', level: 4 },
            ] });
        const entry = { ...pg.spellcasting!.archetypeEntry!, knownSpells: [spell.id, cantrip.id], spellRanks: { [spell.id]: rank } };
        expect(entry.spellSlots[rank]?.max).toBe(1);
        const character = { ...pg, spellcasting: { ...pg.spellcasting!, archetypeEntry: entry } };
        const Dadi = () => {
            const data = useDiceRoller().pendingSpellData;
            const bonuses = data?.optionalModifiers?.filter(m => m.id === 'class:sorcerous-potency').map(m => m.bonus);
            return <output>{data && JSON.stringify(bonuses ?? [])}</output>;
        };
        await act(async () => { root.render(<DiceRollerProvider>
            <SpellsPanel character={character} onCharacterUpdate={vi.fn()} /><Dadi />
        </DiceRollerProvider>); });
        const roll = async (name: string) => {
            const rows = [...container.querySelectorAll('.archetype-spellcasting-section .spell-row')];
            await clicca(rows.find(r => r.textContent?.includes(name))?.querySelector('.spell-row-actions.clickable'));
            return container.querySelector('output')?.textContent;
        };
        expect.soft(await roll(spell.name)).toBe(JSON.stringify([rank]));
        expect(await roll(cantrip.name)).toBe('[]');
    });

    it('R36 solo gli slot offrono Potenza Stregonesca, anche con lo stesso incantesimo da altre fonti', () => {
        const character = prepareStoredCharacter({ ...createEmptyCharacter(), level: 4, classId: getClassIdByName('Sorcerer')! });
        const spell = getSpells().find(s => s.name === 'Thunderstrike')!;
        const focus = getSpells().find(s => s.name === 'Force Bolt')!;
        const bonus = (source: Pick<SpellRollContext, 'castSource' | 'innateEntry' | 'variantSourceKey'>, sp = spell) => {
            const { spellData } = buildSpellRollData({
                character, spell: sp, ...source, variantActions: {}, focusSpellIdSet: new Set([focus.id]),
                mainStats: { keyAbility: 'cha', keyMod: 4, spellAttack: 10, spellDC: 20 },
                language: 'en', t, getName: s => s.name, spellRequiresAttackRoll: () => false, bloodragerCastDrained: () => undefined,
            });
            expect(spellData.damage).toBeTruthy();
            return spellData.optionalModifiers?.filter(m => m.id === 'class:sorcerous-potency').map(m => m.bonus) ?? [];
        };
        expect(bonus({ castSource: 'slot' })).toEqual([1]);
        expect(bonus({ castSource: 'archetype', variantSourceKey: 'wizard' })).toEqual([1]);
        expect(bonus({ castSource: 'slot' }, focus)).toEqual([]);
        expect(bonus({ castSource: 'other', innateEntry: { tradition: 'arcane' } })).toEqual([]);
        expect(bonus({ castSource: 'other', variantSourceKey: 'item:wand' })).toEqual([]);
    });

    it.each(['class', 'archetype'] as const)('R32 il libro %s risolve slug e ID prima di contare e aggiungere', target => {
        const { character, others } = bardWithDirge(true, false);
        const detect = getSpells().find(s => s.name === 'Detect Magic' && !s.isRitual)!;
        const main = target === 'class';
        const pg = main ? recalculateCharacter({ ...createEmptyCharacter(), classId: getClassIdByName('Rogue')!, level: 2,
            classSpecializationId: 'racket_eldritch_trickster', eldritchTricksterArchetype: 'necromancer' } as Character) : character;
        const saved = ['detect-magic', others[0].id, others[1].id];
        const book = (knownSpells: string[]) => ({ ...pg, spellcasting: { ...pg.spellcasting!, ...(main ? { knownSpells }
            : { archetypeEntry: { ...pg.spellcasting!.archetypeEntry!, knownSpells } }) } });
        const add = (c: Character, spell: typeof detect) => addBrowserSpellTo(c, spell, {
            activeSubTab: 'class', browserTarget: target, browserArchetypeSlug: main ? null : 'necromancer', slotMode: false,
            browserMiraculous: false, browserSlotRank: null, browserSlotIndex: null, browserSlotAlt: false, altMode: null,
        });
        const printed = (c: Character) => getSpellPrintData(c).entries.find(e => e.cantrips.book)!.cantrips.book!.spells.map(s => s.spell.id);
        const again = add(book(saved), detect).spellcasting!;
        expect.soft((main ? again : again.archetypeEntry!).knownSpells).toEqual(saved);
        const imported = book([...saved, detect.id]);
        const ids = [detect.id, others[0].id, others[1].id];
        expect.soft(printed(imported)).toEqual(ids);
        expect(printed(add(imported, others[2]))).toEqual([...ids, others[2].id]);
    });

    it('Colpo Sicuro della musa resta bloccato ma si lancia con uno slot', async () => {
        const bard = prepareStoredCharacter({ ...createEmptyCharacter(), classId: getClassIdByName('Bard')!, level: 4, classSpecializationId: 'muse_enigma' });
        const update = vi.fn();
        await monta(bard, update);
        if (!container.querySelector('#spell-rank-rows-1')) await clicca(bottone('.spell-rank-toggle', t('stats.spellRank') + ' 1'));
        const row = [...container.querySelectorAll('#spell-rank-rows-1 .spell-row')].find(r => r.textContent?.includes('Sure Strike'))!;
        expect(row.querySelector('.spell-remove-btn')).toBeNull();
        await clicca(row.querySelector('.spell-cast-btn'));
        expect(update.mock.lastCall?.[0].spellcasting.spellSlots[1].used).toBe(1);
    });

    it.each(['en', 'it'] as const)('N3 Deep Lore spiega il blocco della sola base in %s', async language => {
        const dict = language === 'it' ? italiano : en;
        const translate = (key: string) => dict[key] || key;
        const bard = prepareStoredCharacter({ ...createEmptyCharacter(), classId: getClassIdByName('Bard')!, level: 18,
            classSpecializationId: 'muse_enigma', feats: [{ featId: 'deep-lore', source: 'class', level: 18 }] });
        const soothe = getSpells().find(s => s.name === 'Soothe')!;
        const choice = getFeaturePlanChoices(bard, { t, language: 'en', getName: e => e.name }).find(b => b.id === 'deep-lore-1')!;
        const pg = addHeightenedVersionOf(choice.select(bard, soothe.id), soothe.id, 2)!;
        const hook = vi.mocked(languageModule.useLanguage);
        const original = hook.getMockImplementation()!;
        try {
            hook.mockImplementation((() => ({ language, t: translate })) as never);
            await monta(pg);
            for (const rank of [1, 2]) {
                const id = '#spell-rank-rows-' + rank;
                if (!container.querySelector(id)) await clicca(bottone('.spell-rank-toggle', translate('stats.spellRank') + ' ' + rank));
                const row = [...container.querySelectorAll(id + ' .spell-row')].find(r => r.textContent?.includes(soothe.name))!;
                const name = row.querySelector('.spell-row-name')!;
                const label = language === 'it' ? 'Concesso da Profonda Sapienza' : 'Granted by Deep Lore';
                if (rank === 1) {
                    expect(name.getAttribute('title')).toContain(label);
                    expect(name.getAttribute('aria-label')).toContain(label);
                } else {
                    expect(name.getAttribute('title')).not.toContain(label);
                    expect(row.querySelector('.spell-remove-btn')).toBeTruthy();
                }
            }
        } finally {
            hook.mockImplementation(original);
        }
    });

    it.each(['piano', 'selettore'])('Deep Lore via %s: identità e precedenza dopo ricalcolo, cambio livello e apertura (R5/R22/R25/R27)', async via => {
        const bard = prepareStoredCharacter({ ...createEmptyCharacter(), classId: getClassIdByName('Bard')!, level: 18,
            classSpecializationId: 'muse_enigma', feats: [{ featId: 'deep-lore', source: 'class', level: 18 }] });
        const spells = getSpells().filter(s => s.traditions.includes('occult') && !s.isRitual);
        type Spell = typeof spells[number];
        const soothe = spells.find(s => s.name === 'Soothe')!;
        const noise = spells.find(s => s.name === 'Noise Blast')!;
        const fear = spells.find(s => s.name === 'Fear')!;
        const second = spells.filter(s => s.rank === 2).slice(0, 5);
        const third = spells.filter(s => s.rank === 3).slice(0, 3);
        const pick = (c: Character, spell: Spell) => {
            const box = getFeaturePlanChoices(c, { t, language: 'en', getName: e => e.name }).find(b => b.id === 'deep-lore-' + spell.rank)!;
            expect(box.options.some(o => o.value === spell.id)).toBe(true);
            return box.select(c, spell.id);
        };
        const add = (c: Character, spell: Spell) => {
            const fromBrowser = addBrowserSpellTo(c, spell, {
                activeSubTab: 'class', browserTarget: 'class', browserArchetypeSlug: null, slotMode: false,
                browserMiraculous: false, browserSlotRank: null, browserSlotIndex: null, browserSlotAlt: false, altMode: null,
            });
            return prepareCharacterUpdate(fromBrowser);
        };
        const restore = via === 'piano' ? pick : add;
        const reopen = (c: Character) => prepareStoredCharacter(JSON.parse(JSON.stringify(c)));
        const printedRank = (c: Character, rank: number) => getSpellPrintData(c).entries[0].ranks.find(r => r.rank === rank)!;
        const openRank = async (rank: number) => {
            if (!container.querySelector('#spell-rank-rows-' + rank)) await clicca(bottone('.spell-rank-toggle', t('stats.spellRank') + ' ' + rank));
            return [...container.querySelectorAll('#spell-rank-rows-' + rank + ' > .spell-row')];
        };
        const check = async (label: string, c: Character, rank: number, expected: Spell[]) => {
            // Per le basi di Deep Lore l'identità viene dalla casella del piano.
            // Per le altre righe leggiamo l'ID nella modifica proposta da Rimuovi.
            let removed: string | undefined;
            const sc = c.spellcasting!;
            await monta(c, next => {
                const after = next.spellcasting!;
                removed = sc.knownSpells.find(id => !after.knownSpells.includes(id))
                    ?? sc.heightenedSpells?.find(h => h.heightenedLevel === rank && !after.heightenedSpells?.includes(h))?.spellId;
            });
            const rows = await openRank(rank);
            const panel = rows.map(row => {
                const name = row.querySelector('.spell-row-name')?.firstChild?.textContent;
                const managed = c.spellbook?.deepLore?.extraSpells?.[rank];
                if (managed && expected.some(s => s.id === managed && s.name === name)) {
                    expect(row.querySelector('.spell-remove-btn'), 'R31 ' + name).toBeNull();
                    return [name, managed];
                }
                removed = undefined;
                act(() => row.querySelector<HTMLButtonElement>('.spell-remove-btn')?.click());
                return [name, removed];
            });
            const printed = printedRank(c, rank);
            const pairs = expected.map(s => [s.name, s.id]).sort();
            expect.soft(panel.sort(), label + ' pannello').toEqual(pairs);
            expect.soft(printed.spells.map(s => [s.spell.name, s.spell.id]).sort(), label + ' stampa').toEqual(pairs);
            expect(printed, label).toMatchObject({ knownCount: 4, knownLimit: 4 });
        };
        const invariant = async (label: string, saved: Character, rank: number, expected: Spell[]) => {
            const versions = saved.spellcasting!.heightenedSpells ?? [];
            const again = recalculateCharacter(recalculateCharacter(saved));
            const lower = prepareCharacterUpdate({ ...again, level: 17 });
            expect(lower.spellcasting?.heightenedSpells ?? []).toEqual(versions);
            expect(lower.spellbook?.deepLore).toEqual(saved.spellbook?.deepLore);
            const back = prepareCharacterUpdate({ ...lower, level: 18 });
            const opened = recalculateCharacter(reopen(saved));
            const reopenedBack = recalculateCharacter({ ...recalculateCharacter({ ...opened, level: 17 }), level: 18 });
            for (const [step, c] of Object.entries({ again, back, opened, reopenedBack })) {
                expect.soft(c.spellcasting?.heightenedSpells ?? [], label + ' ' + step).toEqual(versions);
                await check(label + ' ' + step, c, rank, expected);
            }
        };

        // R5: chiudere per ultimo il posto dedicato oppure l'ultimo posto ordinario.
        const two = add(add(bard, second[1]), second[2]);
        const ordinaryFull = add(two, second[3]);
        expect(add(ordinaryFull, second[4]).spellcasting?.knownSpells).not.toContain(second[4].id);
        const filled = via === 'piano' ? pick(ordinaryFull, second[0]) : add(pick(two, second[0]), second[3]);
        await invariant('R5', filled, 2, second.slice(0, 4));
        expect(recalculateCharacter({ ...filled, feats: [] }).spellcasting?.knownSpells).not.toContain(second[0].id);

        // R22: rimuovere davvero la base dal pannello e riempire il posto liberato.
        const start = pick(two, second[0]);
        const full = addHeightenedVersionOf(add(start, soothe), soothe.id, 2)!;
        let removed!: Character;
        await monta(full, c => { removed = prepareCharacterUpdate(c); });
        const row = (await openRank(1)).find(r => r.querySelector('.spell-row-name')?.firstChild?.textContent === soothe.name)!;
        await clicca(row.querySelector('.spell-remove-btn'));
        const onlySecond = reopen(removed);
        expect(printedRank(onlySecond, 1).spells.some(s => s.spell.id === soothe.id)).toBe(false);
        expect(printedRank(onlySecond, 2).knownCount).toBe(4);
        const both = add(onlySecond, soothe);
        expect(printedRank(both, 1).spells.some(s => s.spell.id === soothe.id)).toBe(true);
        expect(printedRank(both, 2).knownCount).toBe(4);
        await monta(onlySecond, c => { removed = prepareCharacterUpdate(c); });
        const version = (await openRank(2)).find(r => r.querySelector('.spell-row-name')?.firstChild?.textContent === soothe.name)!;
        await clicca(version.querySelector('.spell-remove-btn'));
        expect(removed.spellcasting?.heightenedSpells).toEqual([]);
        expect(printedRank(removed, 2).knownCount).toBe(3);
        const replaced = add(removed, second[3]);
        await invariant('R22', replaced, 2, second.slice(0, 4));
        const returned = restore(replaced, soothe);
        expect(returned.spellcasting?.knownSpells).toContain(soothe.id);
        await invariant('R22 ritorno', returned, 2, second.slice(0, 4));

        // R25: cambio esplicito nel piano e vecchio file con versione orfana.
        const learned = addHeightenedVersionOf(pick(start, soothe), soothe.id, 2)!;
        await monta(learned, vi.fn());
        const base = (await openRank(1)).find(r => r.querySelector('.spell-row-name')?.firstChild?.textContent === soothe.name)!;
        expect(base.querySelector('.spell-remove-btn'), 'R31 Soothe').toBeNull();
        await invariant('R25 prima del cambio', learned, 2, [...second.slice(0, 3), soothe]);
        const changed = pick(learned, fear);
        expect(changed.spellcasting?.heightenedSpells).toEqual([]);
        const orphan = reopen({ ...changed, spellcasting: { ...changed.spellcasting!, heightenedSpells: learned.spellcasting!.heightenedSpells } });
        for (const c of [changed, orphan]) {
            expect(printedRank(c, 2).knownCount).toBe(3);
            const restored = restore(add(c, second[3]), soothe);
            expect(restored.spellcasting?.knownSpells).toContain(soothe.id);
            expect(restored.spellcasting?.heightenedSpells).toEqual(c.spellcasting?.heightenedSpells);
            await invariant(c === orphan ? 'R25 vecchio file' : 'R25', restored, 2, second.slice(0, 4));
        }
        await check('R25 con posto', restore(orphan, soothe), 2, [...second.slice(0, 3), soothe]);

        // R27: due versioni per un posto, in entrambi i versi e con basi ricostruite in ordine diverso.
        for (const [active, returning] of [[noise, soothe], [soothe, noise]]) {
            const legacy = reopen({ ...bard,
                spellbook: { ...bard.spellbook, deepLore: { extraSpells: { [active.rank]: active.id, 3: third[0].id } } },
                spellcasting: { ...bard.spellcasting!, knownSpells: third.slice(1).map(s => s.id),
                    heightenedSpells: [{ spellId: returning.id, heightenedLevel: 3 }] },
            });
            const last = addHeightenedVersionOf(legacy, active.id, 3)!;
            const expected = [...third, active];
            await check('R27 ultimo posto', last, 3, expected);
            const saved = prepareCharacterUpdate(last);
            expect.soft(saved.spellcasting?.heightenedSpells).toEqual(last.spellcasting?.heightenedSpells);
            const restored = restore(saved, returning);
            expect(restored.spellcasting?.knownSpells).toContain(returning.id);
            await check('R27 ritorno', restored, 3, expected);
            await invariant('R27 ' + active.name, restored, 3, expected);
            const sc = restored.spellcasting!;
            const partial = { ...sc, knownSpells: sc.knownSpells.filter(id => id !== active.id).reverse() };
            await check('R27 ricostruzione', reopen({ ...restored, spellcasting: partial }), 3, expected);
            const withRoom = recalculateCharacter({ ...restored, spellcasting: { ...sc, knownSpells: sc.knownSpells.filter(id => id !== third[2].id) } });
            await check('R27 con posto', withRoom, 3, [third[0], third[1], active, returning]);
        }
    });

    it('R24 Cantrip Expansion del Bardo amplia solo il suo repertorio', async () => {
        const expansion = getFeats().find(f => f.id === 'cantrip-expansion')!;
        for (const id of [expansion.id, expansion.rawId!]) {
            const { character, others } = bardWithDirge(false, true, id);
            await monta(character);
            const entries = getSpellPrintData(character).entries;
            expect(entries.find(e => e.id === 'class')!.cantrips.limit).toBe(7);
            expect(entries.find(e => e.id === 'necromancer')!.cantrips).toMatchObject({ limit: 2, book: { limit: 4 } });
            expect(container.querySelectorAll('.archetype-spellcasting-section select[aria-label^="' + t('spells.preparedCantrips') + '"]')).toHaveLength(2);
            expect(repertoireFilter(character, 'archetype', 'necromancer')(others[3])).toBe(false);
        }
    });

    it.each([[true, false], [false, false], [true, true], [false, true]])(
        'R26 rimuove Detect Magic dal libro secondario, slug %s e preparazioni %s', async (slug, prepared) => {
            const { character, others } = bardWithDirge(slug, prepared);
            let pg: Character = character;
            const offered = () => repertoireFilter(pg, 'archetype', 'necromancer')(others[3]);
            expect(offered()).toBe(false);
            await monta(pg, next => { pg = recalculateCharacter(next); });
            await clicca(bottone('.archetype-spellcasting-section .spell-action-btn', 'Detect Magic'));
            const entry = pg.spellcasting!.archetypeEntry!;
            expect(entry.knownSpells).toEqual(others.slice(0, 3).map(s => s.id));
            expect(entry.preparedSlots?.[0]?.map(s => s.spellId)).toEqual(prepared ? [null, others[0].id] : undefined);
            expect(offered()).toBe(true);
        });

    it('R5 il menu di Soothe esclude il posto riservato da Deep Lore', async () => {
        const pg = recalculateCharacter({ ...createEmptyCharacter(), classId: getClassIdByName('Bard')!, level: 18,
            classSpecializationId: 'muse_enigma', feats: [{ featId: 'deep-lore', source: 'class', level: 18 }] });
        const spells = getSpells().filter(s => s.rank === 2 && s.traditions.includes('occult') && !s.isRitual);
        const base = getSpells().find(s => s.name === 'Soothe')!.id;
        const ranks = async (count: number) => {
            await monta({ ...pg, spellcasting: { ...pg.spellcasting!, spellSlots: { 1: { max: 3, used: 0 }, 2: { max: 3, used: 0 } },
                knownSpells: [base, ...spells.slice(0, count).map(s => s.id)] } });
            if (!container.querySelector('#spell-rank-rows-1')) await clicca(container.querySelector('.spell-rank-toggle[aria-expanded="false"]'));
            return [...container.querySelectorAll<HTMLOptionElement>('#spell-rank-rows-1 .heightened-add-select option')].map(o => o.value);
        };
        expect(await ranks(2)).toContain('2');
        expect(await ranks(3)).not.toContain('2');
    });

    it('apre i dadi dei trucchetti dell’Oracolo con Carisma anche quando la voce principale è il Chierico', async () => {
        const rogue = recalculateCharacter({ ...createEmptyCharacter(), classId: getClassIdByName('Rogue')!, level: 9,
            ancestryId: getAncestries().find(a => a.name === 'Human')!.id,
            classSpecializationId: 'racket_eldritch_trickster', eldritchTricksterArchetype: 'oracle' } as Character);
        const knownSpells = ['Approximate', 'Bullhorn'].map(name => getSpells().find(s => s.name === name)!.id);
        const pg = recalculateCharacter({ ...rogue, spellcasting: { ...rogue.spellcasting!, knownSpells },
            feats: [...rogue.feats, { featId: 'multitalented', level: 9, source: 'ancestry' },
                { featId: 'cleric-dedication', level: 9, source: 'bonus', grantedBy: 'multitalented' }] });
        const character = { ...pg, abilityScores: { ...pg.abilityScores, cha: 18, wis: 14 } };
        expect(character.spellcasting?.archetypeCasting).toBe('Cleric Archetype');
        const entry = character.spellcasting!.archetypeEntries!.find(e => e.archetypeSlug === 'oracle')!;
        const stats = getSpellcastingStats(character, { kind: 'archetype', entry });
        expect(stats.keyAbility).toBe('cha');
        expect(stats.spellDC).not.toBe(getSpellcastingStats(character).spellDC);
        const Dadi = () => {
            const dati = useDiceRoller().pendingSpellData;
            return <output>{dati && [dati.spellId, dati.spellAttack, dati.spellDC].join('|')}</output>;
        };
        const update = vi.fn();
        await act(async () => { root.render(<DiceRollerProvider>
            <SpellsPanel character={character} onCharacterUpdate={update} /><Dadi />
        </DiceRollerProvider>); });
        const righe = container.querySelectorAll('.archetype-spellcasting-section .spell-row');
        expect(righe).toHaveLength(2);
        for (const [i, id] of knownSpells.entries()) {
            await clicca(righe[i].querySelector('.spell-row-actions.clickable'));
            expect(container.querySelector('output')?.textContent).toBe([id, stats.spellAttack, stats.spellDC].join('|'));
        }
        expect(update).not.toHaveBeenCalled();
    });

    it('R12 il libro e i due preparati seguono il Necromante con Multitalented e al ritorno', async () => {
        const rogue = recalculateCharacter({ ...createEmptyCharacter(), classId: getClassIdByName('Rogue')!, level: 9,
            ancestryId: getAncestries().find(a => a.name === 'Human')!.id,
            classSpecializationId: 'racket_eldritch_trickster', eldritchTricksterArchetype: 'necromancer' } as Character);
        const knownSpells = getSpells().filter(s => !s.rank && !s.isRitual && s.traditions.includes('occult')
            && s.rarity === 'common').slice(0, 4).map(s => s.id);
        const preparedSlots = { 0: knownSpells.slice(1, 3).map(spellId => ({ spellId })) };
        let pg = recalculateCharacter({ ...rogue, spellcasting: { ...rogue.spellcasting!, knownSpells, preparedSlots },
            feats: [...rogue.feats, { featId: 'multitalented', level: 9, source: 'ancestry' },
                { featId: 'wizard-dedication', level: 9, source: 'bonus', grantedBy: 'multitalented' }] });
        expect(pg.spellcasting?.archetypeCasting).toBe('Wizard Archetype');
        const reopen = () => { pg = prepareStoredCharacter(JSON.parse(JSON.stringify(pg))); };
        for (let i = 0; i < 2; i++) {
            reopen();
            expect(pg.spellcasting?.knownSpells).toEqual([]);
            expect(pg.spellcasting?.archetypeEntries?.find(e => e.archetypeSlug === 'necromancer'))
                .toMatchObject({ knownSpells, preparedSlots });
        }
        const update = (next: Character) => { pg = recalculateCharacter(next); };
        await monta(pg, update);
        const picks = () => [...container.querySelectorAll<HTMLSelectElement>('select[aria-label^="' + t('spells.preparedCantrips') + '"]')];
        expect(picks().map(s => s.value)).toEqual(knownSpells.slice(1, 3));
        expect(container.querySelectorAll('.archetype-spellcasting-section .spell-row')).toHaveLength(2);
        expect(pg.spellcasting?.preparedSlots?.[0] ?? []).toHaveLength(0);
        await act(async () => {
            const slot = picks()[0];
            slot.value = knownSpells[3];
            slot.dispatchEvent(new Event('change', { bubbles: true }));
        });
        const printed = getSpellPrintData(pg).entries.find(e => e.id === 'necromancer')!.cantrips;
        expect(printed.spells.map(s => s.spell.id)).toEqual([knownSpells[3], knownSpells[2]]);
        expect(printed.book?.spells.map(s => s.spell.id)).toEqual(knownSpells);
        update({ ...pg, feats: rogue.feats });
        reopen();
        await monta(pg, update);
        expect(pg.spellcasting?.knownSpells).toEqual(knownSpells);
        expect(picks().map(s => s.value)).toEqual([knownSpells[3], knownSpells[2]]);
    });

    it('il Truffatore prepara nel pannello due dei quattro trucchetti del Necromante', async () => {
        const rogue = recalculateCharacter({ ...createEmptyCharacter(), classId: getClassIdByName('Rogue')!, level: 2,
            classSpecializationId: 'racket_eldritch_trickster', eldritchTricksterArchetype: 'necromancer' } as Character);
        const knownSpells = getSpells().filter(s => !s.rank && !s.isRitual && s.traditions.includes('occult')
            && s.rarity === 'common').slice(0, 4).map(s => s.id);
        let pg: Character = { ...rogue, spellcasting: { ...rogue.spellcasting!, knownSpells } };
        const aggiorna = (next: Character) => { pg = next; };
        await monta(pg, aggiorna);
        expect(container.textContent).toContain(t('stats.knownSpells') + ' 4/4');
        for (const [slot, id] of [[0, 0], [1, 1], [0, 3]]) {
            const slots = container.querySelectorAll<HTMLSelectElement>('select[aria-label^="' + t('spells.preparedCantrips') + '"]');
            expect(slots).toHaveLength(2);
            await act(async () => {
                slots[slot].value = knownSpells[id];
                slots[slot].dispatchEvent(new Event('change', { bubbles: true }));
            });
            await monta(pg, aggiorna);
        }
        expect(container.textContent).toContain(t('spells.preparedCantrips') + ' 2/2');
        expect(pg.spellcasting?.preparedSlots?.[0]?.map(s => s.spellId)).toEqual([knownSpells[3], knownSpells[1]]);
        expect(pg.spellcasting?.knownSpells).toEqual(knownSpells);
        expect(container.querySelectorAll('#spell-rank-rows-0 .spell-row')).toHaveLength(2);
    });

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

    it('il posto mostra il trucchetto ritirato ancora pronto oggi senza offrirlo di nuovo', async () => {
        const c = fixture('Q21-mago-bastone-del-fuoco-L5');
        const id = (name: string) => getSpells().find(s => s.name === name)!.id;
        const spellId = id('Telekinetic Projectile');
        const pg = prepareStoredCharacter({ ...c, wizardSpellbook: { spells: [] }, spellcasting: {
            ...c.spellcasting!, knownSpells: [id('Shield')], preparedSlots: { 0: [{ spellId }] }, withdrawnCurriculum: [spellId],
        } });
        await monta(pg);
        const slots = container.querySelectorAll<HTMLSelectElement>('.spell-actions-row select');
        expect(slots[0].value).toBe(spellId);
        expect(slots[0].querySelector<HTMLOptionElement>(`option[value="${spellId}"]`)?.disabled).toBe(true);
        expect(slots[1].querySelector(`option[value="${spellId}"]`)).toBeNull();
    });

    it('il libro senza preparazione mostra subito i due trucchetti lanciabili', async () => {
        const c = fixture('Q21-mago-bastone-del-fuoco-L5');
        const knownSpells = ['Telekinetic Projectile', 'Protect Companion'].map(name => getSpells().find(s => s.name === name)!.id);
        const pg = prepareStoredCharacter({ ...c, spellcasting: { ...c.spellcasting!, knownSpells, preparedSlots: {} } });
        await monta(pg);
        expect(container.querySelectorAll('#spell-rank-rows-0 .spell-row')).toHaveLength(2);
        expect(getSpellPrintData(pg).entries[0].cantrips.spells.map(s => s.spell.id)).toEqual(knownSpells);
    });

    it('Magia Bellica, sei preparati su undici noti anche dopo riapertura', async () => {
        const scuola = getAllArcaneSchools().find(s => s.name === 'School of Battle Magic')!;
        const base = recalculateCharacter(applyClassSpecializationSelection(fixture('Q21-mago-bastone-del-fuoco-L5'), scuola.id));
        const ordinary = getSpells().filter(s => !s.rank && s.traditions.includes('arcane') && !s.traits.includes('focus')
            && !scuola.curriculumSpells.cantrips.includes(s.id)).slice(0, 10).map(s => s.id);
        const school = scuola.curriculumSpells.cantrips[0];
        let pg: Character = { ...base, spellcasting: { ...base.spellcasting!, knownSpells: ordinary },
            wizardSpellbook: { spells: [{ spellId: school, source: 'curriculum', rank: 0 }] } };
        const aggiorna = (next: Character) => { pg = prepareStoredCharacter(JSON.parse(JSON.stringify(next))); };
        const ids = [...ordinary.slice(0, 5), school];
        await monta(pg, aggiorna);
        for (const [i, id] of ids.entries()) {
            const slots = container.querySelectorAll<HTMLSelectElement>('select[aria-label^="' + t('spells.preparedCantrips') + '"]');
            expect(slots).toHaveLength(6);
            if (i === 5) expect([...slots[i].options].filter(o => o.value && !o.disabled).map(o => o.value)).toEqual([school]);
            await act(async () => {
                slots[i].value = id;
                slots[i].dispatchEvent(new Event('change', { bubbles: true }));
            });
            await monta(pg, aggiorna);
        }
        expect(container.textContent).toContain(t('stats.knownSpells') + ' 11');
        expect(container.textContent).toContain(t('spells.preparedCantrips') + ' 6/6');
        expect(container.querySelectorAll('#spell-rank-rows-0 .spell-row')).toHaveLength(6);
        expect(getSpellPrintData(pg).entries[0].cantrips.spells.map(s => s.spell.id)).toEqual(ids);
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
        expect(nomiMostrati()).toContain('Freedom'); // l'unica «a» è la «à» di Libertà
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
