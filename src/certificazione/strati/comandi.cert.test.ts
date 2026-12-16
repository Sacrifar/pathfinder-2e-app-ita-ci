// @vitest-environment happy-dom
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { createEmptyCharacter } from '../../types/character';
import { getClassIdByName } from '../../data/classMetadata';
import { makePrintTranslator } from '../../utils/printSheet';
import * as host from '../../components/desktop/ClassModalHost';
import { loadSummonTexts } from '../../utils/summonTexts';
import { getActions, getFeatById } from '../../data';
import { actionNameTranslations } from '../../data/translations';
import { localizeTrait } from '../../utils/traitLabel';
import { haTalento, costruisci, esiti, Verifica, type Caso } from './scheda';
import { ambiente, monta, valori, visita, visitaPannelli, creaGiro, pulsanti, pianoVisibile, verificaRiga,
    tiri, progetti, classe, azioniAbilita } from './comandi';

vi.mock('../../utils/pwaUpdates', () => ({ pwaUpdates: {
    getSnapshot: () => false, subscribe: () => () => undefined, start() {}, reload: () => Promise.resolve(),
} }));
vi.mock('@3d-dice/dice-box', () => ({ default: class {
    init() { return Promise.reject(new Error('L9 senza 3D')); }
    clear() {}
    roll() {}
} }));

function verificaTratti(v: Verifica, pg: ReturnType<typeof createEmptyCharacter>) {
    const t = makePrintTranslator(v.lingua);
    const versatile = haTalento(pg, 'versatile-performance');
    const inganno = pg.skills.find(s => s.name.toLowerCase() === 'deception')?.proficiency ?? 'untrained';
    const finta = inganno !== 'untrained' || haTalento(pg, 'eclectic-skill');
    const intrattenere = v.lingua === 'it' ? 'Intrattenere' : 'Performance';
    for (const [nomeEn, nomeIt, azioni] of [
        ['Deception', 'Inganno', ['Create a Diversion', 'Feint', 'Lie']],
        ['Diplomacy', 'Diplomazia', ['Make an Impression', 'Request']],
        ['Intimidation', 'Intimidire', ['Coerce', 'Demoralize']],
        ['Nature', 'Natura', ['Command an Animal']],
    ] as const) {
        for (const nome of azioni) {
            if (nome === 'Feint' && !finta) continue;
            const azione = getActions().find(a => a.name === nome)!;
            const abilita = v.lingua === 'it' ? nomeIt : nomeEn;
            const titolo = v.lingua === 'it' ? actionNameTranslations[nome] : nome;
            const aggiungi = (skill: string, titolo: string, tratto: string) => {
                if (pg.level === 1 || v.abilitaVisitate.has(skill)) v.trattiAttesi.add(skill + ' ' + titolo + ' grezzo traits.' + tratto);
            };
            for (const tratto of azione.traits) {
                if (!['auditory', 'emotion', 'fear', 'linguistic', 'mental'].includes(tratto)) continue;
                expect(localizeTrait(tratto, 'it')).not.toBe(tratto);
                aggiungi(abilita, titolo, tratto);
                if (versatile && ['Make an Impression', 'Demoralize'].includes(nome)) {
                    const variante = titolo + '(' + t('skillAct.viaPerformance') + ')';
                    aggiungi(abilita, variante, tratto);
                    aggiungi(intrattenere, variante, tratto);
                }
            }
        }
    }
    expect([...v.errori].filter(e => e.includes(' grezzo traits.')).sort()).toEqual([...v.trattiAttesi].sort());
}

const prima = valori();
// happy-dom concatena l'id a "datalist#" senza escape. Gli id di useId
// contengono due punti, validi nell'attributo list ma non in quel selettore.
const getterLista = () => Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'list')?.get;
const listaIniziale = getterLista();
function preparaLista() {
    const list = vi.spyOn(HTMLInputElement.prototype, 'list', 'get').mockImplementation(function (this: HTMLInputElement) {
        const id = this.getAttribute('list');
        const nodo = id && this.ownerDocument.getElementById(id);
        return nodo && nodo.localName === 'datalist' ? nodo as HTMLDataListElement : null;
    });
    return () => list.mockRestore();
}

describe('L9 regressioni dei comandi', () => {
    beforeEach(() => preparaLista());
    const t = makePrintTranslator('en');
    const pg = createEmptyCharacter();
    const giro = () => creaGiro(new Verifica('en'), 375, new Set(), false, pg);
    const riga = { id: 'classFeat1-0', label: 'Feat', type: 'feat', value: 'Test', required: true, onClick() {} };
    function dom(html: string) {
        const el = document.createElement('div');
        el.innerHTML = html;
        document.body.append(el);
        return el;
    }
    function apre(el: Element, contenuto: string) {
        el.addEventListener('click', () => {
            const m = dom('<div class="modal-overlay">' + contenuto + '<button class="modal-close"></button></div>');
            m.querySelector('.modal-close')!.addEventListener('click', () => m.remove());
        });
    }
    beforeEach(() => {
        const fine = ambiente();
        return () => { fine(); vi.restoreAllMocks(); };
    });

    it('R1 attiva e disattiva Melodious Spell senza finestra', async () => {
        const root = dom('<button class="spell-action-btn" aria-pressed="false">Melodious Spell</button>');
        const b = root.querySelector('button')!;
        let clic = 0;
        b.onclick = () => b.setAttribute('aria-pressed', String(++clic === 1));
        await pulsanti(root, 'spells', giro());
        expect(clic).toBe(2);
    }, 20_000);

    it('R2 Polymath con Inganno non addestrato ha 33 coppie', () => {
        const bardo = createEmptyCharacter();
        bardo.feats = [{ level: 1, source: 'class', featId: getFeatById('versatile-performance')!.rawId! }];
        bardo.skills = [{ name: 'Deception', ability: 'cha', proficiency: 'untrained' }];
        const v = new Verifica('en');
        const impression = 'auditory linguistic mental';
        const demoralize = 'auditory emotion fear mental';
        for (const [azione, tratti] of [
            ['Deception Create a Diversion', 'mental'],
            ['Deception Lie', 'auditory linguistic mental'],
            ['Diplomacy Make an Impression', impression],
            ['Diplomacy Request', 'auditory linguistic mental'],
            ['Intimidation Coerce', 'auditory emotion linguistic mental'],
            ['Intimidation Demoralize', demoralize],
            ['Nature Command an Animal', 'auditory'],
            ['Diplomacy Make an Impression(via Performance)', impression],
            ['Performance Make an Impression(via Performance)', impression],
            ['Intimidation Demoralize(via Performance)', demoralize],
            ['Performance Demoralize(via Performance)', demoralize],
        ]) {
            for (const tratto of tratti.split(' ')) v.errori.add(azione + ' grezzo traits.' + tratto);
        }
        expect(v.errori.size).toBe(33);
        verificaTratti(v, bardo);
        v.errori.delete('Performance Demoralize(via Performance) grezzo traits.fear');
        expect(() => verificaTratti(v, bardo)).toThrow();
    });

    it('R4 riapre Arcano dopo Assured Knowledge e rileva il risultato omesso', async () => {
        const v = new Verifica('en');
        const visite = new Set<string>();
        const el = dom('<div class="skill-item clickable"><span class="skill-name">Arcana</span></div>');
        apre(el.firstElementChild!, '<h2>Arcana</h2>');
        await azioniAbilita(creaGiro(v, 1440, visite, false, pg));
        const bardo = createEmptyCharacter();
        bardo.level = 6;
        bardo.feats = [{ level: 6, source: 'class', featId: 'assured-knowledge' }];
        bardo.skills = [{ name: 'Arcana', ability: 'int', proficiency: 'trained' }];
        await azioniAbilita(creaGiro(v, 1440, visite, false, bardo));
        expect(v.comandi).toBe(2);
        expect([...v.errori].join()).toContain('18');
    });

    it('R5 la sola scheda di costruzione non basta', async () => {
        dom('<nav class="mobile-sheet-tabs"><button id="s-build" aria-selected="true"></button></nav>');
        const v = new Verifica('en');
        await visitaPannelli(pg, v, 375, new Set());
        expect([...v.errori].join()).toContain('feats');
    });

    it('R6 Pugno disabilitato e tiro di magia mancante', async () => {
        const g = giro();
        await tiri(dom('<div class="weapon-card"><span class="weapon-name">Fist</span><button class="main-attack" disabled></button></div>'), 'offense', g);
        await tiri(dom('<div class="spell-row"><span class="spell-row-name clickable">Fear</span></div>'), 'spells', g);
        expect([...g.v.errori].join()).toContain('Fist');
        expect([...g.v.errori].join()).toContain('Fear');
    });

    it('R7 condizione apre per errore i benefici', async () => {
        const g = giro();
        const root = dom('<button class="survival-action-btn">' + t('survival.addCondition') + '</button>');
        apre(root.firstElementChild!, '<h2>' + t('browser.addBuff') + '</h2>');
        await pulsanti(root, 'scheda', g);
        expect([...g.v.errori].join()).toContain(t('browser.conditions'));
    });

    it('R8 il dettaglio del talento mobile deve offrire Modifica', async () => {
        const g = giro();
        const root = dom('<div class="mobile-tab-build"><div class="mobile-level-section"><button class="mobile-build-choice"><small>Feat</small><strong>Test</strong></button></div></div>');
        apre(root.querySelector('button')!, '<h2>Test</h2>');
        await pianoVisibile(pg, [{ level: 1, choices: [{ ...riga, featEntryIndex: 0 }] }], g);
        expect([...g.v.errori].join()).toContain('Modifica');
    });

    it('R9 scelta testuale errata o scomparsa', async () => {
        const conLista = dom('<input class="choice-select" value="Test" list=":r1:-suggestions"><datalist id=":r1:-suggestions"></datalist>');
        expect(conLista.querySelector('input')!.list).toBe(conLista.querySelector('datalist'));
        for (const html of ['<input class="choice-select" value="No">', '']) {
            const v = new Verifica('en');
            await verificaRiga(v, { ...riga, parentId: 'a' }, 'Feat', dom('<h2>Feat</h2>' + html), true, 1, pg);
            expect(v.errori.size).toBeGreaterThan(0);
        }
    });

    it('R10 il Ladro scomparso dal selettore è uno scarto', async () => {
        const g = giro();
        vi.spyOn(host, 'getAvailableClassModals').mockReturnValue([]);
        const root = dom('<div class="mobile-tab-build"><button class="mobile-primary-button"></button></div>');
        apre(root.querySelector('button')!, '<h2>Class mechanics</h2>');
        await classe({ ...pg, classId: getClassIdByName('Rogue')! }, g);
        expect(g.v.errori.size).toBeGreaterThan(0);
    });

    it('R11 addestramento scambiato a parità di conteggio', async () => {
        const g = giro();
        const m = dom('<div class="skill-info-row selected"><span class="info-value">1/1</span></div><div class="skill-option selected"><span class="skill-name">Arcana</span></div>');
        await verificaRiga(g.v, { ...riga, id: 'skillTraining', currentCount: 1, maxValue: 1 }, 'Skills', m, true, 1, { ...pg, manualSkillTraining: ['Nature'] });
        expect([...g.v.errori].join()).toContain('Nature');
    });

    it('R12 un titolo esatto non basta e un suffisso arbitrario non è un rango', async () => {
        const g = giro();
        const root = dom('<div class="weapon-card"><span class="weapon-name">Fist</span><button class="main-attack"></button></div><div class="spell-row"><span class="spell-row-name clickable">Fear</span><button class="spell-row-actions clickable"></button></div>');
        apre(root.querySelector('.main-attack')!, '<div class="weapon-actions-title">Fist</div><button class="attack-btn" title="(1d20+99)"></button>');
        apre(root.querySelector('.spell-row-actions')!, '<div class="weapon-actions-title">Fear (Rank 9)</div>');
        await tiri(root, 'offense', g);
        expect([...g.v.errori].join()).toContain('Fist');
        expect([...g.v.errori].join()).toContain('Fear');
    });

    it('R13 apre il riepilogo prima di premere la sottoscheda', async () => {
        const root = dom('<details class="mobile-crafting-section"><summary>Crafting</summary><button class="crafting-tab">Projects</button></details>');
        let aperto = false;
        root.querySelector('button')!.onclick = () => { aperto = root.querySelector('details')!.open; };
        await progetti(root, giro());
        expect(aperto).toBe(true);
    });

    it('R24 ripristina anche la lingua della pagina', () => {
        const lang = document.documentElement.lang;
        const fine = ambiente();
        document.documentElement.lang = 'fr';
        fine();
        expect(document.documentElement.lang).toBe(lang);
    });
});
describe('L9 sulla scheda vera', () => {
    beforeEach(() => preparaLista());
    let ripristina: () => void;
    beforeAll(async () => {
        ripristina = ambiente();
        await loadSummonTexts();
    });
    // unstubGlobals ripristina anche gli stub installati in beforeAll prima della singola prova.
    beforeEach(() => {
        vi.stubGlobal('localStorage', new Storage());
        vi.stubGlobal('sessionStorage', new Storage());
        expect(localStorage).not.toBe(prima[7]);
        expect(sessionStorage).not.toBe(prima[8]);
    });
    afterAll(() => {
        ripristina();
        vi.unstubAllGlobals();
        vi.doUnmock('../../utils/pwaUpdates');
        vi.doUnmock('@3d-dice/dice-box');
        vi.resetModules();
    });

    it('usa i dadi finti durante il montaggio', async () => {
        expect(String((await import('@3d-dice/dice-box')).default)).toContain('L9 senza 3D');
    });

    let campione: Caso[];
    async function esegui(esamina: typeof visita) {
        vi.stubGlobal('fetch', () => Promise.reject(new Error('rete assente')));
        const risultati = [];
        campione ??= [...costruisci()];
        for (const caso of campione) {
            const inizio = performance.now();
            const voci = [];
            const visitati = new Set<string>();
            for (const { pg } of caso.livelli) {
                for (const lingua of ['it', 'en'] as const) {
                    for (const larghezza of [1440, 375]) {
                        const v = new Verifica(lingua);
                        await monta(pg, lingua, larghezza, () => esamina(pg, v, larghezza, visitati));
                        if (esamina === visitaPannelli) verificaTratti(v, pg);
                        if (esamina === visita && lingua === 'it' && pg.feats.some(f => f.level === pg.level && getFeatById(f.featId)?.id === 'witch-dedication'))
                            expect(v.dettagliStrega.size).toBeGreaterThan(0);
                        voci.push({ livello: pg.level, v, larghezza });
                    }
                }
                const problemi = voci.slice(-4).flatMap(r => [...r.v.errori].filter(e => !r.v.trattiAttesi.has(e)));
                process.stdout.write(JSON.stringify([pg.name, pg.level, Math.round(performance.now() - inizio), [...new Set(problemi)]]) + '\n');
            }
            expect(voci).toHaveLength(80);
            risultati.push(esiti(esamina === visita ? 'comandi' : 'pannelli', caso, voci, inizio));
        }
        expect(risultati.flat()).toEqual([]);
    }

    it('apre e richiude i comandi in due ordini e verifica la vista contro il piano', async () => {
        await esegui(visita);
    }, 21_600_000);

    it('controlla tiri, progetti, compagni, repertorio e i tratti visibili delle otto azioni di abilità', async () => {
        await esegui(visitaPannelli);
    }, 21_600_000);
});

it('ripristina i valori effettivi dei globali, il DOM e i moduli dopo afterAll', async () => {
    expect(getterLista()).toBe(listaIniziale);
    valori().forEach((valore, i) => expect(valore, String(i)).toBe(prima[i]));
    expect(String((await import('@3d-dice/dice-box')).default)).not.toContain('L9 senza 3D');
});
