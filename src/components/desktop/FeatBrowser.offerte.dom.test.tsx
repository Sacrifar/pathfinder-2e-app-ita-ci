// @vitest-environment happy-dom
/**
 * Banco di certificazione, lotto L3: cosa elenca il selettore dei talenti per posto (nomi, prerequisiti mancanti, sopra livello) e
 * su quali «Seleziona» è acceso, sulle fixture QA e con le proprietà che gli passa la scheda. Gli attesi sono scritti qui sotto e
 * sono stati osservati montando il selettore di PRIMA dell'estrazione in utils/featOffers.ts (commit 215829230): il test guarda
 * solo lo schermo e non importa i moduli nuovi.
 *
 * Gli attesi cambiano se cambiano i dati pf2e o le fixture. Per rifarli: `RILEVA=1 npx vitest run <questo file>` (senza
 * `--silent`), leggere le righe «RILEVA», confrontare con quelle vecchie che il cambio sia voluto, incollarle in ATTESI e CAMPIONI.
 */
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { createEmptyCharacter, migrateCharacter, type Character } from '../../types/character';
import { getClassIdByName } from '../../data/classMetadata';
import { isFeatAvailableForCharacter } from '../../utils/featAvailability';
import { ELDRITCH_TRICKSTER_ARCHETYPES } from '../../utils/rogueRacketData';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import { getFeats, type LoadedFeat } from '../../data/pf2e-loader';
import * as languageModule from '../../hooks/useLanguage';
import { en } from '../../i18n/en';
import { FeatBrowser } from './FeatBrowser';

const prima = Reflect.get(globalThis, 'IS_REACT_ACT_ENVIRONMENT');
const rileva = (value?: string) => value === '1';

/** Per posto: quante righe in tutto (un livello alla volta, quelli in tendina) e l'impronta di «livello|nome|manca|sopra» */
const ATTESI: Record<string, string> = {
    'classe, Truffatore Mistico': '256 righe, 120 senza prerequisiti, 0 sopra · 31fe952e5e',
    'abilità, Truffatore Mistico': '154 righe, 140 senza prerequisiti, 0 sopra · bc151749c1',
    'classe, Bardo': '272 righe, 133 senza prerequisiti, 0 sopra · 92cbfb2d1f',
    'stirpe, Bardo': '26 righe, 3 senza prerequisiti, 0 sopra · b4e10d6509',
    'generale, Ladro': '175 righe, 136 senza prerequisiti, 0 sopra · 284cb2a320',
    'archetipo, Ladro senza dedizione': '219 righe, 118 senza prerequisiti, 0 sopra · f3bce726f1',
    'classe, Ladro dedizione mancante': '301 righe, 143 senza prerequisiti, 0 sopra · 62142940dc',
};

/** Per posto: [livello, talento, cosa fa «Seleziona»: la provenienza consegnata, o «spento»] */
const CAMPIONI: Record<string, Array<[number, string, string]>> = {
    'classe, Truffatore Mistico': [[1, 'Nimble Dodge', 'class'], [1, 'Overextending Feint', 'spento'], [2, 'Wizard Dedication', 'spento']],
    'abilità, Truffatore Mistico': [[1, 'Additional Lore', 'skill'], [1, 'Student of the Canon', 'spento'], [1, 'Acrobatic Performer', 'spento']],
    'classe, Bardo': [[1, 'Bardic Lore', 'spento'], [1, 'Hymn of Healing', 'class'], [1, 'Bamboozling Performance', 'spento'], [6, 'Necrologist Dedication', 'spento']],
    'stirpe, Bardo': [[1, 'Adapted Cantrip', 'ancestry'], [5, 'Adaptive Adept', 'spento']],
    'generale, Ladro': [[1, 'Additional Lore', 'general'], [1, 'Student of the Canon', 'spento'], [1, 'Acrobatic Performer', 'spento']],
    'archetipo, Ladro senza dedizione': [[2, 'Alchemist Dedication', 'class'], [2, 'Acrobat Dedication', 'spento']],
    'classe, Ladro dedizione mancante': [[1, 'Nimble Dodge', 'class'], [1, 'Overextending Feint', 'spento']],
};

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
    vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
});
afterEach(() => {
    act(() => root.unmount());
    container.remove();
    document.body.innerHTML = '';
    vi.unstubAllGlobals();
    expect(Reflect.get(globalThis, 'IS_REACT_ACT_ENVIRONMENT')).toBe(prima);
});

const fixture = (file: string): Character =>
    recalculateCharacter(migrateCharacter(JSON.parse(readFileSync(join(process.cwd(), 'scripts/qa/fixtures', `${file}.json`), 'utf8'))));

type Posto = { nome: string; fixture: string; slot: 'class' | 'skill' | 'ancestry' | 'general'; livello: number; archetypeOnly?: boolean; indice?: number };

// I posti come li apre la scheda (CharacterSheetPage): classe, abilità, stirpe, generale e archetipo
const POSTI: Posto[] = [
    { nome: 'classe, Truffatore Mistico', fixture: 'QFA-06-ladro-eldritch-trickster-L10', slot: 'class', livello: 4 },
    { nome: 'abilità, Truffatore Mistico', fixture: 'QFA-06-ladro-eldritch-trickster-L10', slot: 'skill', livello: 2 },
    { nome: 'classe, Bardo', fixture: 'Q12-bardo-composizioni-L20', slot: 'class', livello: 6 },
    { nome: 'stirpe, Bardo', fixture: 'Q12-bardo-composizioni-L20', slot: 'ancestry', livello: 5 },
    { nome: 'generale, Ladro', fixture: 'Q29-ladro-rissoso-L5', slot: 'general', livello: 3 },
    { nome: 'archetipo, Ladro senza dedizione', fixture: 'Q06-ladro-presa-L16', slot: 'class', livello: 4, archetypeOnly: true },
    { nome: 'classe, Ladro dedizione mancante', fixture: 'O3S2-ladro-dedizione-mancante-L12', slot: 'class', livello: 8 },
];

const righeMostrate = () => [...document.querySelectorAll<HTMLElement>('.browser-item')];
const nomeDi = (riga: HTMLElement) => riga.querySelector('.item-name')!.textContent!.trim();

const monta = async (character: Character, p: Posto, livelloFiltro: number | undefined, onSelect: (f: LoadedFeat, source: string) => void = () => { /* nulla */ }) => {
    act(() => root.unmount());
    root = createRoot(container);
    await act(async () => {
        root.render(<FeatBrowser
            filterCategory={p.slot}
            characterLevel={p.livello}
            ancestryId={p.slot === 'ancestry' ? character.ancestryId : undefined}
            heritageId={p.slot === 'ancestry' ? character.heritageId : undefined}
            classId={p.slot === 'class' && !p.archetypeOnly ? character.classId : undefined}
            archetypeOnly={p.archetypeOnly}
            openSlotFeatIndex={p.indice}
            character={character}
            initialKindTab="all" initialLevelFilter={livelloFiltro}
            onClose={() => { /* nulla */ }} onSelect={onSelect} />);
    });
};

/** Clicca la riga e dice cosa fa «Seleziona»: spento, oppure la provenienza con cui consegna il talento */
const seleziona = async (character: Character, p: Posto, livello: number, nome: string) => {
    let consegnato: string | undefined;
    await monta(character, p, livello, (f, source) => { consegnato = `${f.name} → ${source}`; });
    const riga = righeMostrate().find(r => nomeDi(r) === nome)!;
    expect(riga, nome).toBeTruthy();
    await act(async () => { riga.click(); });
    const bottone = document.querySelector<HTMLButtonElement>('.modal-btn-primary')!;
    const spento = bottone.disabled;
    await act(async () => { bottone.click(); });
    return spento ? (consegnato ?? 'spento') : consegnato!.replace(`${nome} → `, '');
};

const livelliOfferti = (options: HTMLOptionElement[]) => options.filter(o => o.value !== '').map(o => Number(o.value));

describe('vincoli del selettore', () => {
    it('B1989 Stylish Tricks, filtro e preselezione cambiano per tutto il livello con un posto extra vuoto', async () => {
        const c = recalculateCharacter({ ...createEmptyCharacter(), level: 3, classId: getClassIdByName('Swashbuckler')!,
            classSpecializationId: '4lGhbEjlEoGP4scl' } as Character);
        const trained = { ...c, skills: c.skills.map(s => s.name === 'Athletics' ? { ...s, proficiency: 'trained' as const } : s) };
        const show = async (character: Character, preSelectedFeatId: string) => {
            await act(async () => root.render(<FeatBrowser key={preSelectedFeatId} filterCategory="skill" character={character}
                characterLevel={3} initialLevelFilter={1} preSelectedFeatId={preSelectedFeatId}
                initialKindTab="all" onClose={() => {}} onSelect={() => {}} />));
            return document.querySelector<HTMLButtonElement>('.modal-btn-primary')!.disabled;
        };
        expect(await show(trained, 'assurance')).toBe(false);
        const filter = document.querySelector<HTMLSelectElement>('.skill-filter')!;
        for (const skill of ['diplomacy', 'acrobatics', 'athletics']) {
            await act(async () => {
                filter.value = skill;
                filter.dispatchEvent(new Event('change', { bubbles: true }));
            });
            expect.soft(righeMostrate().map(nomeDi).includes('Assurance'), skill).toBe(skill !== 'athletics');
        }
        expect(await show(trained, 'titan-wrestler')).toBe(true);
        expect(await show({ ...trained, extraFeatSlots: [{ level: 3, type: 'skill' }] }, 'titan-wrestler')).toBe(false);
        expect(righeMostrate().map(nomeDi)).toContain('Titan Wrestler');
        expect(await show(trained, 'titan-wrestler')).toBe(true);
        expect(righeMostrate().map(nomeDi)).not.toContain('Titan Wrestler');
    });

    it('Classe Doppia spenta lascia scegliere la Dedizione sospesa del racket nel posto da Guerriero', async () => {
        const base = createEmptyCharacter();
        const slot = { ...POSTI[0], livello: 10 };
        for (const { id } of ELDRITCH_TRICKSTER_ARCHETYPES) {
            const feat = getFeats().find(f => f.id === id + '-dedication')!;
            const on = recalculateCharacter({ ...base, level: 10, abilityBaseScores: { wis: 14 },
                classId: getClassIdByName('Fighter')!, secondaryClassId: getClassIdByName('Rogue')!,
                secondaryClassSpecializationId: 'racket_eldritch_trickster', eldritchTricksterArchetype: id,
                variantRules: { ...base.variantRules, dualClass: true } });
            expect(isFeatAvailableForCharacter(on, feat, 10).reason, id).toBe('taken');
            for (const featId of [feat.id, feat.rawId!]) {
                const off = recalculateCharacter({ ...on, variantRules: { ...on.variantRules, dualClass: false, freeArchetype: false },
                    feats: on.feats.map(f => f.featId === feat.id ? { ...f, featId } : f) });
                expect(off.feats.some(f => f.featId === featId && f.grantedBy === 'second-class:eldritch-trickster')).toBe(true);
                expect.soft(isFeatAvailableForCharacter(off, feat, 10), featId).toEqual({ available: true });
                if (id !== 'druid') continue;
                expect.soft(await seleziona(off, slot, 2, feat.name), featId).toBe('class');
                const picked = recalculateCharacter({ ...off, feats: [...off.feats,
                    { featId, level: 10, source: 'class', slotType: 'class' }] });
                expect(isFeatAvailableForCharacter(picked, feat, 10).reason).toBe('taken');
                const back = recalculateCharacter({ ...picked, variantRules: on.variantRules });
                expect(back.feats.filter(f => f.featId === featId)).toHaveLength(2);
                const manual = recalculateCharacter({ ...off, feats: [...off.feats,
                    { featId, level: 10, source: 'class', slotType: 'archetype' }] });
                expect(isFeatAvailableForCharacter(manual, feat, 10).reason).toBe('taken');
                expect(await seleziona(manual, slot, 2, feat.name)).toBe('spento');
            }
        }
    });

    it('livello zero distinto da tutti', () => {
        expect(livelliOfferti(['', '0', '1'].map(value => Object.assign(document.createElement('option'), { value })))).toEqual([0, 1]);
    });

    it('rilevazione soltanto con 1', () => {
        expect(['0', 'false', '1'].map(rileva)).toEqual([false, false, true]);
    });

    const posto = POSTI.find(p => p.archetypeOnly)!;
    const conDedizione = () => {
        const c = fixture(posto.fixture);
        const wizard = getFeats().find(f => f.id === 'wizard-dedication')!;
        return recalculateCharacter({ ...c, variantRules: { ...c.variantRules, freeArchetype: true },
            feats: [...c.feats, { featId: wizard.rawId!, level: 4, source: 'class', slotType: 'archetype' }] });
    };

    it('dedizione aperta mostra Advanced Arcana sopra livello e lo disabilita', async () => {
        const c = conDedizione();
        expect(c.archetypeDedications!.wizard.featsCount).toBe(1);
        expect(await seleziona(c, posto, 6, 'Advanced Arcana')).toBe('spento');
        expect(righeMostrate().find(r => nomeDi(r) === 'Advanced Arcana')?.classList.contains('level-too-high')).toBe(true);
    });

    it('sostituire la Dedizione impedisce di usarla per Basic Arcana', async () => {
        const c = conDedizione();
        const indice = c.feats.findIndex(f => f.level === 4 && f.slotType === 'archetype');
        expect(indice).toBeGreaterThanOrEqual(0);
        expect(await seleziona(c, posto, 4, 'Basic Arcana')).toBe('class');
        expect(await seleziona(c, { ...posto, indice }, 4, 'Basic Arcana')).toBe('spento');
    });

    it('Carica Calpestante resta selezionabile al 10° con Cavaliere e Signore dei Mammut', async () => {
        const base = fixture(posto.fixture);
        const c = recalculateCharacter({ ...base, feats: [
            { featId: 'cavalier-dedication', level: 2, source: 'class', slotType: 'class' },
            { featId: getFeats().find(f => f.id === 'mammoth-lord-dedication')!.rawId!, level: 8, source: 'class', slotType: 'class' },
        ] });
        expect(Object.keys(c.archetypeDedications!)).toEqual(['cavalier', 'mammoth lord']);
        for (const archetypeOnly of [false, true]) {
            expect(await seleziona(c, { ...posto, livello: 10, archetypeOnly }, 10, 'Trampling Charge')).toBe('class');
        }
    });

    it('Montata Rapida è selezionabile nel posto di archetipo al 10° con entrambe le Dedizioni', async () => {
        const base = fixture(posto.fixture);
        const c = recalculateCharacter({ ...base, manualSkillTraining: ['nature'], skillIncreases: { 3: 'nature' }, feats: [
            { featId: 'cavalier-dedication', level: 2, source: 'class', slotType: 'class' },
            { featId: getFeats().find(f => f.id === 'mammoth-lord-dedication')!.rawId!, level: 8, source: 'class', slotType: 'class' },
        ] });
        expect(await seleziona(c, { ...posto, livello: 10 }, 4, 'Quick Mount')).toBe('class');
    });

    it('Montata Rapida non può prendere il posto del Signore dei Mammut all’8°', async () => {
        const base = fixture(posto.fixture);
        const cavaliere = recalculateCharacter({ ...base, variantRules: { ...base.variantRules, freeArchetype: true },
            manualSkillTraining: ['nature'], skillIncreases: { 3: 'nature' }, feats: [
                { featId: 'cavalier-dedication', level: 2, source: 'class', slotType: 'class' },
            ] });
        const p = { ...posto, livello: 8 };
        await monta(cavaliere, p, 4);
        expect(righeMostrate().map(nomeDi)).not.toContain('Quick Mount');
        const c = recalculateCharacter({ ...cavaliere, feats: [...cavaliere.feats,
            { featId: 'mammoth-lord-dedication', level: 8, source: 'class', slotType: 'archetype' },
        ] });
        const indice = c.feats.findIndex(f => f.featId === 'mammoth-lord-dedication');
        expect(indice).toBeGreaterThanOrEqual(0);
        expect(await seleziona(c, { ...p, livello: 10 }, 4, 'Quick Mount')).toBe('class');
        await monta(c, { ...p, indice }, 4);
        expect(righeMostrate().map(nomeDi)).not.toContain('Quick Mount');
        const altroPosto = recalculateCharacter({ ...c, feats: c.feats.map((f, i) =>
            i === indice ? { ...f, slotType: 'class' as const } : f) });
        expect(await seleziona(altroPosto, p, 4, 'Quick Mount')).toBe('class');
    });

    it('Additional Lore posseduto resta selezionabile', async () => {
        const p = POSTI.find(p => p.slot === 'skill')!;
        const c = fixture(p.fixture);
        const owned = recalculateCharacter({ ...c, feats: [...c.feats, { featId: 'additional-lore', level: 1, source: 'skill', slotType: 'skill' }] });
        expect(await seleziona(owned, p, 1, 'Additional Lore')).toBe('skill');
    });
});

describe('selettore dei talenti: elenco per posto', () => {
    it.each(POSTI)('$nome', async posto => {
        const character = fixture(posto.fixture);
        const voci: string[] = [];
        const campioni = new Map<string, [number, string]>();
        const posseduti = new Set(getFeats().filter(f => character.feats.some(c => c.featId === f.id || c.featId === f.rawId)).map(f => f.name));
        let mancanti = 0;
        let sopra = 0;
        // i livelli che il selettore offre: un livello che non è in tendina ricadrebbe su «tutti»
        await monta(character, posto, undefined);
        const tendina = [...document.querySelectorAll('select')].find(s => s.options[0]?.textContent === t('filters.allLevels'))!;
        const livelli = livelliOfferti([...tendina.options]);
        expect(livelli).not.toContain(0);
        expect(livelli.length).toBeGreaterThan(0);
        for (const livello of livelli) {
            await monta(character, posto, livello);
            expect(document.querySelector('.feat-list-truncated')).toBeNull();
            const delLivello = righeMostrate().map(riga => {
                const manca = riga.classList.contains('prereq-unmet');
                const alto = riga.classList.contains('level-too-high');
                const nome = nomeDi(riga);
                if (manca) mancanti++;
                if (alto) sopra++;
                const stato = posseduti.has(nome) ? 'preso' : alto ? 'sopra' : manca ? 'manca' : 'libero';
                if (!campioni.has(stato)) campioni.set(stato, [livello, nome]);
                return `${livello}|${nome}|${manca ? 'manca' : ''}|${alto ? 'sopra' : ''}`;
            });
            voci.push(...delLivello.sort());
        }
        expect(voci.length).toBeGreaterThan(0);
        const osservato = `${voci.length} righe, ${mancanti} senza prerequisiti, ${sopra} sopra · ${createHash('sha1').update(voci.join('\n')).digest('hex').slice(0, 10)}`;
        if (rileva(process.env.RILEVA)) {
            const scelte: Array<[number, string, string]> = [];
            for (const [livello, nome] of campioni.values()) scelte.push([livello, nome, await seleziona(character, posto, livello, nome)]);
            process.stdout.write(`RILEVA ${JSON.stringify(posto.nome)}: ${JSON.stringify(osservato)},\n`);
            process.stdout.write(`RILEVA-CAMPIONI ${JSON.stringify(posto.nome)}: ${JSON.stringify(scelte)},\n`);
            return;
        }
        expect(osservato).toBe(ATTESI[posto.nome]);
    }, 120_000);

    it.each(POSTI)('$nome: «Seleziona» e provenienza', async posto => {
        if (rileva(process.env.RILEVA)) return;
        const character = fixture(posto.fixture);
        expect(CAMPIONI[posto.nome].length).toBeGreaterThan(1);
        for (const [livello, nome, atteso] of CAMPIONI[posto.nome]) {
            expect(await seleziona(character, posto, livello, nome), nome).toBe(atteso);
        }
    }, 120_000);
});
