import { act, createElement, Suspense } from 'react';
import { createRoot } from 'react-dom/client';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import App from '../../App';
import PrintSheet from '../../components/print/PrintSheet';
import { LanguageProvider } from '../../hooks/useLanguage';
import { _resetCharacterStorageForTests, upsertCharacter } from '../../utils/characterStorage';
import { safeSetItem } from '../../utils/safeStorage';
import { localizedName, makePrintTranslator, type PrintLanguage } from '../../utils/printSheet';
import { readSheet } from '../../utils/__reference__/readSheet';
import { getFeatById, getFeats, getSpells, skills } from '../../data';
import { backToCloseCore } from '../../hooks/useBackToClose';
import { getSpecializationById } from '../../data/classSpecializations';
import { getSignatureSpellBreakdown } from '../../utils/spellHeightening';
import { getSignatureSpellState } from '../../utils/signatureSpellRules';
import { getSpellByStoredId } from '../../utils/spellSlug';
import { getSkillTrainingPicks } from '../../utils/skillTrainingSlots';
import type { BuildChoice } from '../../components/desktop/LevelSidebar';
import type { Character } from '../../types';
import { getClassIdByName } from '../../data/classMetadata';
import { getRageBlasts } from '../../utils/barbarianRageBlasts';
import { getAnimalCompanionById } from '../../data/pets';
import { getStrikeRows } from '../../utils/printStrikes';
import { getCharacterActions } from '../../utils/characterActions';
import { actionNameTranslations } from '../../data/translations';
import { getFocusSpellList, getInnateSpellList } from '../../utils/spellListData';
import { SUMMON_SPELL_RULES } from '../../utils/summonSpellTable';
import { getExtraSummonSources, getSummonSpellSources } from '../../utils/summonSources';
import type { Copione } from '../banco/azioni';
import { countPendingChoices, isChoicePending } from '../../components/desktop/levelSections';
import { abilitaScheda, firmaVista, haTalento, repertorioAtteso, Verifica, lancioDiClasse, sezioni } from './scheda';
import * as mostrato from './mostrato';
import * as stampato from './stampato';

const globali: [object, string][] = [
    [window, 'innerWidth'], [window, 'matchMedia'], [Element.prototype, 'scrollIntoView'],
    [Element.prototype, 'scrollTo'], [globalThis, 'IS_REACT_ACT_ENVIRONMENT'], [globalThis, 'fetch'],
    [Element.prototype, 'getAttribute'],
];
export const valori = () => [...globali.map(([obj, key]) => Reflect.get(obj, key)), document.body.innerHTML,
    localStorage, sessionStorage, JSON.stringify(localStorage), JSON.stringify(sessionStorage), document.documentElement.getAttribute('lang')];

export function ambiente() {
    const prima = globali.map(([obj, key]) => ({ obj, key, desc: Object.getOwnPropertyDescriptor(obj, key), valore: Reflect.get(obj, key) }));
    const lang = document.documentElement.getAttribute('lang');
    const nodi = Array.from(document.body.childNodes);
    document.body.replaceChildren();
    Reflect.set(globalThis, 'IS_REACT_ACT_ENVIRONMENT', true);
    Element.prototype.scrollIntoView = () => undefined;
    Element.prototype.scrollTo = () => undefined;
    // In happy-dom Attr.value può restare non stringa e classList chiama trim() sul valore.
    const getAttribute = Element.prototype.getAttribute;
    Element.prototype.getAttribute = function (name) {
        const value = getAttribute.call(this, name);
        return name === 'class' && value !== null && typeof value !== 'string' ? String(value) : value;
    };
    return () => {
        backToCloseCore.reset();
        _resetCharacterStorageForTests();
        document.body.replaceChildren(...nodi);
        if (lang === null) document.documentElement.removeAttribute('lang');
        else document.documentElement.setAttribute('lang', lang);
        for (const { obj, key, desc, valore } of prima) {
            if (desc) Object.defineProperty(obj, key, desc);
            else Reflect.deleteProperty(obj, key);
            if (Reflect.get(obj, key) !== valore) Reflect.set(obj, key, valore);
        }
    };
}

const tutti = (selettore: string, root: ParentNode = document) => Array.from(root.querySelectorAll<HTMLElement>(selettore));
const testo = (el?: Element | null) => el?.textContent?.replace(/\s+/g, ' ').trim() ?? '';
/**
 * Tutte le righe scrivono il nome in `.spell-name-text`. In quelle normali sta dentro il comando `.spell-row-name.clickable`,
 * in quelle di archetipo dentro la loro sezione e non è un comando: il rango di entrambe viene dal gruppo (`rangoRiga`).
 */
const nomeNelGruppo = (el: Element) => !!el.closest('.spell-row-name.clickable,.archetype-spellcasting-section');
/** I nomi degli innati propri: il titolo distingue quelli concessi da un oggetto. */
const nomiInnati = (root: ParentNode) => tutti('.spell-name-text:not([title])', root).filter(el => !nomeNelGruppo(el));
function cerca(selector: string, root: ParentNode = document) {
    const el = root.querySelector<HTMLElement>(selector);
    if (!el) throw new Error('Assente ' + selector + ' in ' + testo(document.body).slice(0, 250));
    return el;
}

async function attendi(pronto: () => boolean, motivo: string) {
    const start = performance.now();
    while (!pronto()) {
        if (performance.now() - start > 15000) throw new Error('Attesa scaduta ' + motivo + ' ' + testo(document.body).slice(-450));
        await act(async () => { await new Promise(resolve => setTimeout(resolve, 5)); });
    }
}
async function premi(el: HTMLElement) {
    if (!el?.isConnected) throw new Error('Comando scollegato ' + testo(el));
    await act(async () => { el.click(); });
}

export async function monta(pg: Character, lingua: PrintLanguage, larghezza: number, prova: () => Promise<void>) {
    _resetCharacterStorageForTests();
    localStorage.clear();
    sessionStorage.clear();
    safeSetItem('pf2e-language', lingua);
    // Il copione del banco verifica le linguette della classica, partendo da Creazione.
    if (larghezza < 768) safeSetItem('pf2e-mobile-ui', 'attuale');
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: larghezza });
    window.matchMedia = ((query: string) => {
        const max = /max-width:\s*([\d.]+)px/.exec(query);
        const min = /min-width:\s*([\d.]+)px/.exec(query);
        const matches = (!!max || !!min) && (!max || larghezza <= Number(max[1])) && (!min || larghezza >= Number(min[1]));
        return { matches, media: query, onchange: null, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {}, dispatchEvent: () => false };
    }) as typeof window.matchMedia;
    upsertCharacter(pg);
    // La trasformazione iniziale del modulo lazy di Vite può durare più dell'attesa del DOM.
    // La navigazione e il montaggio restano quelli di App, con lo stesso limite di 15 secondi.
    await import('../../pages/CharacterSheetPage');
    const host = document.createElement('div');
    document.body.appendChild(host);
    const root = createRoot(host);
    try {
        await act(async () => {
            root.render(createElement(MemoryRouter, { initialEntries: ['/sheet/' + pg.id] },
                createElement(LanguageProvider, null, createElement(Suspense, { fallback: null }, createElement(App)))));
        });
        await attendi(() => !!document.querySelector(larghezza === 375 ? '.mobile-level-section' : '[data-level-section]'), 'piano');
        await prova();
    } finally {
        await act(async () => { root.unmount(); });
        host.remove();
    }
}

let pubblicazioni: Set<string> | undefined;
function leggi(v: Verifica, root: Element, dove: string) {
    if (v.lingua === 'it' && root instanceof HTMLElement && root.matches('.modal-overlay,[role="dialog"]')) {
        const nome = testo(root.querySelector('.detail-header h3')) || titolo(root);
        for (const [slug, inglese, italiano] of [
            ['oracle-dedication', 'Oracular Curse', 'Maledizione Oracolare'], ['commander-dedication', 'Tactics', 'Tattiche'],
            ['steel-your-resolve', 'Steel Your Resolve', 'Temprare la Volontà'],
        ]) {
            if (nome !== getFeatById(slug)?.nameIt) continue;
            // Il dettaglio mobile mostra solo la descrizione. Le concessioni sono nel selettore.
            if (slug.endsWith('-dedication') && !root.querySelector('.feat-browser-modal .detail-header h3')) continue;
            v.dettagliInglesi.push([slug, inglese, dove]);
            if (slug.endsWith('-dedication'))
                v.uguale(dove + ' privilegio ' + slug, tutti('.granted-item-name', root).filter(e => testo(e) === italiano).length, 1);
        }
    }
    if (v.lingua === 'it' && root.matches('.modal-overlay,[role="dialog"]')
        && testo(root.querySelector('.feat-browser-modal .detail-header h3')) === getFeatById('witch-dedication')?.nameIt) {
        v.dettagliStrega.add(dove);
        v.uguale(dove + ' privilegio Strega', tutti('.granted-item-name', root).filter(e => testo(e) === 'Famiglio (Fattucchiere)').length, 1);
    }
    pubblicazioni ??= new Set([...getFeats(), ...getSpells()].map(e => e.source || ''));
    const visitaNodo = (e: Element) => {
        if (e.localName === 'svg' || e.localName === 'style' || e.localName === 'script' || e.hasAttribute('hidden')) return;
        for (const attributo of ['title', 'placeholder', 'aria-label', 'alt', 'data-tooltip', 'aria-description'])
            v.testo(dove, e.getAttribute(attributo) ?? '');
        for (const nodo of e.childNodes) {
            if (nodo.nodeType === Node.TEXT_NODE) {
                // Il titolo bibliografico è un nome proprio, esattamente come nella fonte del loader.
                const s = nodo.textContent ?? '';
                if (e.matches('.pet-card h3')) continue; // nome proprio controllato su pg.pets
                if (!e.classList.contains('detail-source') || !pubblicazioni?.has(s.trim())) v.testo(dove, s);
            }
            else if (nodo instanceof Element) visitaNodo(nodo);
        }
    };
    visitaNodo(root);
}

const finestre = '.modal-overlay,[role="dialog"],.main-menu-sidebar,.desktop-topbar > div[style*="fixed"],.resources-panel > div[style*="fixed"],.crafting-panel > div[style*="fixed"],.pets-panel > div[style*="fixed"],.dice-box-overlay';
const titolo = (m: HTMLElement) => testo(m.querySelector('.modal-header h2,.modal-header h3,.modal-title,h2,h3')) || m.getAttribute('aria-label') || '';
const ordine = <T>(lista: T[], inverso: boolean) => inverso ? [...lista].reverse() : lista;

async function finestra(v: Verifica, el: HTMLElement, id: string, verifica?: (modale: HTMLElement) => Promise<void> | void) {
    await premi(el);
    await attendi(() => !!document.querySelector(finestre), id);
    const modale = cerca(finestre);
    await attendi(() => !testo(modale).includes(makePrintTranslator(v.lingua)('sheet.loadingPanel')), id);
    if (!testo(modale)) v.errori.add(id + ' vuota');
    leggi(v, modale, id);
    mostrato.verificaDoppioni(v, id, modale);
    await verifica?.(modale);
    // Il selettore delle classi può essere stato sostituito dalla finestra scelta.
    const attuale = cerca(finestre);
    const chiudi = attuale.querySelector<HTMLElement>('.modal-close, .close-btn, .hp-modal-close, .dice-box-close, [aria-label="Chiudi"], [aria-label="Close"]');
    if (attuale.matches('.main-menu-sidebar')) await premi(cerca('.main-menu-overlay'));
    else if (chiudi) await premi(chiudi);
    else await premi(attuale);
    await attendi(() => !document.querySelector(finestre), 'chiusura ' + id);
    v.comandi++;
}

// Ogni comando distinto per pagina, posizione e voce viene eseguito alla prima comparsa
// in entrambe le direzioni. Una riga che cambia risposta è un nuovo comando.
// `attesi` manca solo nelle prove sintetiche dei singoli comandi, che non hanno un copione.
type Giro = { pg: Character; v: Verifica; mobile: boolean; inverso: boolean; nuovo: (id: string) => boolean; attesi?: mostrato.Attesi };
/** Le classi del piano con una finestra propria e quante schede ha: il Bardo non ce l'ha. */
const FINESTRE_DI_CLASSE = [
    { key: 'wizard', label: 'Wizard', labelIt: 'Mago', schede: 5 },
    { key: 'ranger', label: 'Ranger', labelIt: 'Ranger', schede: 4 },
    { key: 'barbarian', label: 'Barbarian', labelIt: 'Barbaro', schede: 4 },
    { key: 'sorcerer', label: 'Sorcerer', labelIt: 'Stregone', schede: 4 },
    { key: 'rogue', label: 'Rogue', labelIt: 'Canaglia', schede: 4 },
    { key: 'cleric', label: 'Cleric', labelIt: 'Chierico', schede: 3 },
    { key: 'fighter', label: 'Fighter', labelIt: 'Guerriero', schede: 4 },
    { key: 'guardian', label: 'Guardian', labelIt: 'Guardiano', schede: 4 },
    { key: 'swashbuckler', label: 'Swashbuckler', labelIt: 'Spadaccino', schede: 4 },
    { key: 'gunslinger', label: 'Gunslinger', labelIt: 'Tiratore', schede: 3 },
    { key: 'investigator', label: 'Investigator', labelIt: 'Investigatore', schede: 4 },
];
/** Combat Flexibility arriva al 9° (Player Core, Guerriero): prima la sua scheda è spenta */
const LIVELLO_FLESSIBILITA = 9;
export async function classe(pg: Character, giro: Giro) {
    const { v, mobile, inverso } = giro;
    const disponibili = FINESTRE_DI_CLASSE.filter(f => pg.classId === getClassIdByName(f.label)).map(({ key, label, labelIt }) => ({ key, label, labelIt }));
    for (const [slug, label, labelIt] of [
        ['psychic-dedication', 'Psychic Archetype', 'Archetipo Psichico'],
        ['werecreature-dedication', 'Werecreature', 'Mannaro'],
        ['gunslinger-dedication', 'Gunslinger Archetype', 'Archetipo Tiratore'],
        ['swashbuckler-dedication', 'Swashbuckler Archetype', 'Archetipo Spadaccino'],
        ['thaumaturge-dedication', 'Thaumaturge Archetype', 'Archetipo Taumaturgo'],
        ['dragon-disciple-dedication', 'Dragon Disciple', 'Discepolo del Drago'],
        ['beast-lord-dedication', 'Beast Lord', 'Sovrano delle Bestie'],
        ['ghost-dedication', 'Ghost', 'Fantasma'],
        ['commander-dedication', 'Commander Archetype', 'Archetipo Comandante'],
    ]) if (haTalento(pg, slug)) disponibili.push({ key: slug, label, labelIt });
    const talenti = pg.feats.filter(f => f.level <= pg.level && f.source === 'class' && getFeatById(f.featId)?.traits.includes('rogue'))
        .map(f => localizedName(getFeatById(f.featId), v.lingua));
    const comando = mobile ? '.mobile-tab-build .mobile-primary-button' : '.character-class';
    for (const voce of ordine(disponibili.length ? disponibili : [undefined], inverso)) {
        await finestra(v, cerca(comando), 'classe', async m => {
            if (disponibili.length !== 1) v.uguale('finestre', tutti('.modal-content .btn-primary', m).length, disponibili.length);
            if (!voce) {
                v.uguale('classe senza meccaniche', titolo(m), v.lingua === 'it' ? 'Meccaniche di classe' : 'Class mechanics');
                return;
            }
            if (disponibili.length > 1) {
                const b = tutti('.modal-content .btn-primary', m).find(e => testo(e) === (v.lingua === 'it' ? voce.labelIt : voce.label));
                if (!b) throw new Error('Classe assente ' + voce.key);
                await premi(b);
                await attendi(() => !m.isConnected && !!document.querySelector(finestre), voce.key);
                m = cerca(finestre);
                leggi(v, m, voce.key);
                v.comandi++;
            }
            if (voce.key === 'commander-dedication')
                v.uguale('archetipo Comandante', titolo(m), v.lingua === 'it' ? voce.labelIt : voce.label);
            const propria = FINESTRE_DI_CLASSE.find(f => f.key === voce.key);
            if (propria) v.uguale(propria.key === 'rogue' ? 'schede Ladro' : 'schede ' + propria.labelIt, tutti('.' + propria.key + '-tab', m).length,
                propria.schede + Number(propria.key === 'barbarian' && getRageBlasts(pg).length > 0));
            if (voce.key === 'cleric') {
                v.uguale('fonte divina', testo(m.querySelectorAll('.cleric-tab')[2]?.querySelector('.badge')),
                    mostrato.fonteDivinaAttesa(pg, v.lingua));
            }
            if (voce.key === 'rogue') {
                const spec = getSpecializationById(String(pg.classSpecializationId));
                v.uguale('racket', testo(m.querySelector('.modal-subtitle')), localizedName(spec, v.lingua));
                v.uguale('furtivo', testo(m.querySelectorAll('.rogue-tab .badge')[1]), '(' + readSheet(pg).precisionDice + 'd6)');
            }
            const tabs = tutti('button[class*="-tab "],button[class$="-tab"],[role="tab"]', m);
            for (const tab of ordine(tabs, inverso)) {
                if (voce.key === 'ranger' && tab === tabs[2]) {
                    const spenta = !haTalento(pg, 'animal-companion-ranger');
                    v.uguale('scheda Compagno spenta', (tab as HTMLButtonElement).disabled, spenta);
                    if (spenta) {
                        v.uguale('Compagno inattivo', tab.classList.contains('active'), false);
                        continue;
                    }
                }
                if (voce.key === 'fighter' && tab === tabs[2]) {
                    const spenta = pg.level < LIVELLO_FLESSIBILITA;
                    v.uguale('scheda Combat Flexibility spenta', (tab as HTMLButtonElement).disabled, spenta);
                    if (spenta) continue;
                }
                await premi(tab);
                v.uguale('tab classe ' + testo(tab), tab.classList.contains('active') || tab.getAttribute('aria-selected') === 'true', true);
                leggi(v, m, 'classe');
                if (voce.key === 'rogue' && tab === tabs[3]) {
                    v.uguale('pannello talenti Ladro', !!m.querySelector('.feats-tab'), true);
                    const nomi = tutti('.feats-list .feat-name', m).map(testo);
                    v.uguale('contatore talenti di classe', testo(tab.querySelector('.badge')), '(' + talenti.length + ')');
                    v.elenco('talenti Ladro', nomi, talenti);
                }
                v.comandi++;
            }
        });
    }
}

export async function pianoVisibile(pg: Character, piano: ReturnType<typeof sezioni>, giro: Giro) {
    const { v, mobile, inverso, nuovo } = giro;
    const t = makePrintTranslator(v.lingua);
    const pending = countPendingChoices(piano, pg.level);
    v.uguale('righe in sospeso', tutti('[data-pending="true"]').length, pending);
    const badge = document.querySelector('.level-pending-badge,.mobile-pending-choices');
    v.uguale('contatore', testo(badge), pending === 0 ? '' : pending === 1 ? t('builder.choicesToMakeOne')
        : t('builder.choicesToMakeMany').replace('{count}', String(pending)));
    const sez = tutti(mobile ? '.mobile-tab-build .mobile-level-section' : '[data-level-section]');
    v.uguale('livelli', sez.length, piano.length);
    for (const [i, s] of ordine([...piano.entries()], inverso)) {
        const cards = tutti(mobile ? '.mobile-build-choice' : '.choice-card', sez[i]);
        v.uguale('righe ' + s.level, cards.length, s.choices.length);
        for (const [j, r] of ordine([...s.choices.entries()], inverso)) {
            const el = cards[j];
            if (!el) { v.errori.add('riga assente ' + r.id); continue; }
            v.uguale('pendente ' + r.id, el.dataset.pending === 'true', s.level <= pg.level && isChoicePending(r));
            const label = t(r.label);
            v.uguale(r.id, testo(el.querySelector(mobile ? 'small' : '.choice-label')), label);
            const select = el.querySelector('select');
            const valore = select ? testo(select.selectedOptions[0]) : testo(el.querySelector(mobile ? 'strong' : '.choice-value'));
            if (r.value && (mobile || !['boost', 'skill'].includes(r.type))) v.uguale(r.id, valore, r.value);
            if (r.maxValue !== undefined && r.currentCount !== undefined) {
                if (mobile && !r.value) v.uguale(r.id, valore, r.currentCount + ' / ' + r.maxValue);
                // Le tattiche mostrano il rapporto nel testo su entrambe le schede.
                if (r.type === 'tactics') v.uguale(r.id + ' tattiche', valore, r.currentCount + '/' + r.maxValue);
                else if (!mobile) v.uguale(r.id, Number(testo(el.querySelector('.icon-overlay'))), Math.max(0, r.maxValue - r.currentCount));
            }
            const id = 'piano ' + r.id;
            const risposta = r.id === 'skillTraining' ? pg.manualSkillTraining?.join(',') : r.value;
            const scelta = giro.attesi && r.parentId ? mostrato.sceltaDelPiano(pg, v.lingua, r.id) : undefined;
            if (scelta && nuovo('opzioni ' + id + '/' + risposta)) {
                mostrato.verificaDoppioni(v, id, el);
                mostrato.verificaOpzioni(v, id, scelta);
            }
            if (r.readOnly && !r.description || !mobile && (select || r.lockedNote)) continue;
            if (!nuovo(id + '/' + risposta)) continue;
            await finestra(v, el, id, async m => {
                // Prima di verificaRiga, che sul mobile passa dal dettaglio al selettore.
                if (giro.attesi) mostrato.verificaRigaPiano(v, r, m, pg);
                await verificaRiga(v, r, label, m, mobile, s.level, pg);
                if (scelta) await mostrato.verificaAnteprime(v, id, m, scelta, premi);
            });
        }
    }
}

export async function verificaRiga(v: Verifica, r: BuildChoice, label: string, m: HTMLElement, mobile: boolean, livello: number, pg: Character) {
    const dettaglio = testo(m.querySelector('.detail-header h3'));
    if (r.readOnly || r.lockedNote) v.uguale(r.id + ' dettaglio', titolo(m), label);
    else if (r.featEntryIndex !== undefined) {
        if (mobile && r.value && !r.parentId && r.featEntryIndex >= 0 && /^[a-zA-Z]+Feat(\d+-\d+)?$/.test(r.id)) {
            v.uguale(r.id + ' dettaglio', dettaglio || titolo(m), r.value);
            const modifica = tutti('button', m).find(b => testo(b) === makePrintTranslator(v.lingua)('actions.edit'));
            if (!modifica || modifica.matches(':disabled')) { v.errori.add(r.id + ' Modifica assente'); return; }
            await premi(modifica);
            await attendi(() => !!document.querySelector('.feat-browser-modal'), 'Modifica ' + r.id);
            const selettore = cerca(finestre);
            leggi(v, selettore, 'Modifica ' + r.id);
            if (r.id !== 'heritageFeat') v.uguale(r.id + ' livello', titolo(selettore).match(/\d+$/)?.[0], String(livello));
            v.comandi++;
            return;
        }
        // Un posto apre il selettore del livello. Una concessione e la vista mobile aprono il talento.
        if (mobile && r.value || dettaglio || /^(background|free|added)Feat-/.test(r.id))
            v.uguale(r.id + ' talento', dettaglio || titolo(m), r.value);
        else if (!m.querySelector('.feat-browser-modal')) v.errori.add(r.id + ' selettore ' + titolo(m));
        else if (r.id !== 'heritageFeat') v.uguale(r.id + ' livello', titolo(m).match(/\d+$/)?.[0], String(livello));
    } else if (r.parentId) {
        const intestazione = titolo(m).replace(/:$/, '');
        const domanda = label.split(' — ')[0];
        if (!label.includes(intestazione) && intestazione !== domanda + '.') v.errori.add(r.id + ' scelta ' + titolo(m) + ' per ' + label);
        const scelta = m.querySelector<HTMLSelectElement | HTMLInputElement>('.choice-select');
        const nome = scelta instanceof HTMLInputElement ? scelta.value : scelta?.selectedOptions ? testo(scelta.selectedOptions[0]) : testo(m.querySelector('.browser-item.selected .item-name'));
        if (r.value) v.uguale(r.id + ' opzione', nome, r.value);
    } else if (r.id === 'skillTraining') {
        // Le scelte che un'altra fonte dà gratis restano salvate ma la finestra non le mostra tra le selezionate
        const scelte = getSkillTrainingPicks(pg).map(n =>
            localizedName(skills.find(s => s.name.toLowerCase() === n.toLowerCase()), v.lingua) || n);
        v.elenco('addestramento', tutti('.skill-option.selected .skill-name', m).map(testo), scelte);
        v.uguale(r.id, testo(m.querySelector('.skill-info-row.selected .info-value')), r.currentCount + '/' + r.maxValue);
    } else if (['class', 'ancestry', 'background', 'heritage', 'classSpecialization'].includes(r.id)) {
        v.uguale(r.id + ' selezione', dettaglio, r.value);
    } else if (r.id.startsWith('skillIncrease') || /^boosts\d/.test(r.id)) {
        v.uguale(r.id + ' livello', titolo(m).match(/\d+/)?.[0], String(livello));
        if (r.id.startsWith('skillIncrease') && r.value)
            v.uguale(r.id + ' selezione', testo(m.querySelector('.skill-increase-option.selected .skill-increase-name')), r.value);
    } else if (!titolo(m)) v.errori.add(r.id + ' senza titolo');
}

/** La carta di un'azione scrive sotto il nome, in `small`, il tempo di un'attività («Esplorazione · 10 min»). */
function nomeETempo(carta: Element): [nome: string, tempo: string] {
    const copia = carta.querySelector('.action-name')?.cloneNode(true) as Element | undefined;
    const righe = Array.from(copia?.querySelectorAll('small') ?? []);
    const tempo = righe.map(testo).join(' ');
    for (const r of righe) r.remove();
    return [testo(copia), tempo];
}

/** Ogni attività del personaggio mostra il suo tempo, le altre azioni nessuno. */
export function verificaTempi(root: ParentNode, dove: string, { pg, v }: Giro) {
    if (!root.querySelector('.actions-grid-compact')) return;
    const t = makePrintTranslator(v.lingua);
    const attesi = getCharacterActions(pg, v.lingua).filter(a => a.activityKey).map(a =>
        (v.lingua === 'it' ? actionNameTranslations[a.name] || a.nameIt || a.name : a.name) + ' | ' + t(a.activityKey!));
    v.elenco(dove + ' tempo', tutti('.action-card', root).map(nomeETempo).filter(([, tempo]) => tempo).map(x => x.join(' | ')), attesi);
}

export async function pulsanti(root: ParentNode, dove: string, giro: Giro) {
    const { v, inverso, nuovo } = giro;
    const t = makePrintTranslator(v.lingua);
    const titoli = new Map([
        [t('actions.rest'), t('rest.title')], [t('mobileSheet.restSlots'), t('rest.title')],
        [t('survival.addCondition'), t('browser.conditions')], [t('actions.addCondition'), t('browser.conditions')],
        [t('survival.addBuff'), t('browser.addBuff')], [t('mobileSheet.addBuff'), t('browser.addBuff')],
    ]);
    if (root === document && !giro.mobile) {
        v.elenco('sopravvivenza', tutti('.survival-action-btn:not(:disabled)').map(testo),
            ['actions.rest', 'survival.addCondition', 'survival.addBuff'].map(t));
    }
    if (root instanceof HTMLElement && root.matches('.mobile-tab-defense')) {
        v.elenco('sopravvivenza', tutti('.mobile-tab-defense > .mobile-button-row > button:not(:disabled),.mobile-tab-defense > .mobile-wide-button:not(:disabled)', root).map(testo),
            ['actions.addCondition', 'mobileSheet.addBuff', 'mobileSheet.restSlots'].map(t));
    }
    if (root !== document) verificaTempi(root, dove, giro);
    const selettori = [
        '.topbar-menu-btn', '.mobile-sheet-header > button', '.name-edit-btn', '.hp-bar-container', '.mobile-hp-bar',
        '.survival-action-btn', '.mobile-tab-defense .mobile-button-row > button', '.mobile-tab-defense > .mobile-wide-button',
        '.initiative-manual-icon-btn', '.mobile-abilities', '.skill-item.clickable', '.mobile-skill-row > button:not(.mobile-skill-roll)',
        '.equip-btn', '.header-btn:not([aria-pressed])', '.add-btn', '.resources-panel .panel-header .btn-primary',
        '.select-deity-btn', '.feat-list .feat-item', '.action-card', '.spell-row-name.clickable',
        '.spell-action-btn:not(.repeat-preparation-btn)', '.crafting-add-btn', '.crafting-formula-trigger',
        '.spell-row .spell-name-text',
    ];
    for (const sel of ordine(selettori, inverso)) {
        const elementi = tutti(sel, root).filter(e => !e.matches(':disabled')
            // Nel libro del Necromante questi pulsanti rimuovono subito il
            // trucchetto. Solo Aggiungi apre il selettore degli incantesimi.
            && !(e.matches('.spell-action-btn') && e.title === t('actions.removeSpell'))
            && !(e.matches('.spell-name-text') && nomeNelGruppo(e))
            && (root !== document || !e.closest('.tab-content,.mobile-sheet-content')));
        const copie = new Map<string, number>();
        const comandi = elementi.map(el => {
            const sopravvivenza = el.matches('.survival-action-btn,.mobile-tab-defense .mobile-button-row > button,.mobile-tab-defense > .mobile-wide-button');
            const nome = (sopravvivenza ? titoli.get(testo(el)) : '')
                || (el.matches('.action-card') ? nomeETempo(el)[0] : testo(el.querySelector('.feat-name,.skill-name,.action-name')))
                || (el.matches('.spell-row-name,.spell-name-text,.mobile-skill-row > button') ? el.firstChild?.textContent?.trim() : '') || '';
            const copia = copie.get(nome || '') ?? 0;
            copie.set(nome || '', copia + 1);
            return { el, nome, id: dove + ' ' + sel + copia + ' ' + nome };
        });
        for (const { id, el, nome } of ordine(comandi, inverso)) {
            if (!nuovo(id + (el.hasAttribute('aria-pressed') ? testo(el) : ''))) continue;
            if (el.matches('[data-testid="wizard-spellshape-bar"] .spell-action-btn')) {
                const prima = el.parentElement!.querySelector<HTMLElement>('.active');
                await premi(el);
                v.uguale(id + ' attivazione', el.classList.contains('active'), prima !== el);
                leggi(v, el.parentElement!, id);
                await premi(prima ?? el);
                v.uguale(id + ' ripristino', el.parentElement!.querySelector('.active') === prima, true);
                v.comandi += 2;
                continue;
            }
            if (el.matches('.spell-action-btn[aria-pressed]')) {
                const prima = el.getAttribute('aria-pressed');
                await premi(el);
                v.uguale(id + ' attivazione', el.getAttribute('aria-pressed'), String(prima !== 'true'));
                leggi(v, el.parentElement!, id);
                const espandi = el.parentElement!.querySelector<HTMLElement>('.spellshape-more');
                if (espandi) {
                    const prima = testo(espandi);
                    await premi(espandi);
                    v.uguale(id + ' espansione', testo(espandi) !== prima, true);
                    await premi(espandi);
                    v.uguale(id + ' riduzione', testo(espandi), prima);
                    v.comandi++;
                }
                await premi(el);
                v.uguale(id + ' ripristino', el.getAttribute('aria-pressed'), prima);
                v.comandi++;
                continue;
            }
            await finestra(v, el, id, m => {
                if (nome) v.uguale(id, titoli.has(testo(el)) ? titolo(m) : testo(m.querySelector('.detail-header h3')) || titolo(m), nome);
                const tipo = el.matches('.feat-item') ? 'talento' : el.matches('.action-card') ? 'azione'
                    : el.matches('.spell-row-name,.spell-name-text') ? 'incantesimo' : undefined;
                if (giro.attesi && tipo) mostrato.verificaVoce(v, id, m, giro.pg, tipo, nome);
            });
        }
    }
    for (const el of ordine(tutti('.free-dice-roller__toggle,.situational-header,.edit-currency-btn,summary:not(.mobile-crafting-section > summary),.mobile-tab-initiative .mobile-wide-button:last-child,.desktop-main > .modal-btn', root), inverso)) {
        if (root === document && el.closest('.tab-content,.mobile-sheet-content')) continue;
        if (!nuovo(dove + ' ' + el.className + testo(el))) continue;
        const stato = () => el.matches('.mobile-tab-initiative button') ? !!el.parentElement?.querySelector('form')
            : el.matches('.desktop-main > .modal-btn') ? !!document.querySelector('.level-sidebar-new')
                : el.getAttribute('aria-expanded') ?? el.getAttribute('aria-label') ?? el.parentElement?.hasAttribute('open');
        const prima = stato();
        await premi(el);
        if (prima === stato()) v.errori.add(dove + ' non si apre ' + el.className);
        leggi(v, el.parentElement!, dove);
        await premi(el);
        v.uguale(dove + ' chiusura ' + el.className, stato(), prima);
        v.comandi++;
    }
}

async function sottoSchede(root: HTMLElement, dove: string, giro: Giro) {
    const { v, inverso } = giro;
    const tabs = tutti('.subtab-btn,.crafting-tab,.details-tab,.mode-toggle-btn', root);
    if (!tabs.length) return pulsanti(root, dove, giro);
    for (const tab of ordine(tabs, inverso)) {
        if (!tab.isConnected) continue;
        await premi(tab);
        v.uguale('sottoscheda ' + testo(tab), tab.classList.contains('active'), true);
        const nome = dove + ' ' + testo(tab);
        const ranghi = tutti('.spell-rank-toggle', root);
        for (const r of ordine(ranghi, inverso)) {
            const aperto = r.getAttribute('aria-expanded') === 'true';
            await premi(r);
            v.uguale(nome + ' rango', r.getAttribute('aria-expanded'), String(!aperto));
            if (aperto) await premi(r);
            v.comandi++;
        }
        leggi(v, root, nome);
        await pulsanti(root, nome, giro);
        v.comandi++;
    }
}

export function creaGiro(v: Verifica, larghezza: number, visitati: Set<string>, inverso: boolean, pg: Character, attesi?: mostrato.Attesi): Giro {
    return { pg, v, mobile: larghezza === 375, inverso, attesi, nuovo: (id: string) => {
        const chiave = [larghezza, v.lingua, inverso, id].join('|');
        if (visitati.has(chiave)) return false;
        visitati.add(chiave);
        return true;
    } };
}

// Il copione comprende anche le concessioni del Truffatore Mistico. La linguetta
// deve esistere già prima che il giocatore inserisca una carta in pets.
const fonteCompagno = /companion|familiar|eidolon|beast lord|pet\b|wild order|animal order|mount|patron|mammoth lord|animal trainer|(?:unicorn rider|beastmaster|cavalier|apocalypse rider|clockwork reanimator|drake rider|undead master|witch|summoner) dedication/i;
function compagniAttesi(pg: Character, azioni: Copione) {
    if (pg.pets?.length || pg.rangerCompanion || pg.druidCompanion || pg.commanderCompanion || pg.championCompanion) return true;
    if (azioni.some(a => a.livello <= pg.level && (
        (a.a === 'classe' && ['Witch', 'Summoner'].includes(a.nome))
        || ((a.a === 'talento' || a.a === 'talento retaggio' || a.a === 'concessione') && fonteCompagno.test(a.nome))
    ))) return true;
    // Le scelte aperte (repertorio e oggetti) hanno un'identità solo dopo l'esecuzione.
    if (pg.equipment.length && (getExtraSummonSources(pg).length || getSummonSpellSources(pg).some(s => s.origin === 'item'))) return true;
    const sc = pg.spellcasting;
    if (!sc) return false;
    const evoca = (id: string | null | undefined, massimo = Infinity, rango?: number) => {
        const magia = getSpellByStoredId(id);
        if (!magia || (rango ?? magia.rank) > massimo) return false;
        const slug = magia.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
        return !!SUMMON_SPELL_RULES[slug] && (magia.traits.includes('summon') || ['summon-anarch', 'summon-axiom'].includes(slug));
    };
    if (sc.innateSpells?.some(s => evoca(s.spellId)) || sc.focusSpells?.some(id => evoca(id))) return true;
    let massimo = 0;
    for (const [rango, slot] of Object.entries(sc.spellSlots ?? {})) {
        if (!slot?.max) continue;
        massimo = Math.max(massimo, Number(rango));
        if (sc.preparedSlots?.[Number(rango)]?.slice(0, slot.max).some(s => evoca(s.spellId) || evoca(s.altSpellId))) return true;
    }
    return sc.spellcastingType === 'spontaneous' && (sc.knownSpells.some(id => evoca(id, massimo))
        || !!sc.heightenedSpells?.some(s => evoca(s.spellId, massimo, s.heightenedLevel)));
}

function schede(pg: Character, v: Verifica, mobile: boolean, azioni: Copione) {
    const t = makePrintTranslator(v.lingua);
    const tabs = tutti(mobile ? '.mobile-sheet-tabs button' : '.character-tab');
    const richieste = mobile
        ? ['build', 'defense', 'offense', 'gear', 'skills', 'feats', 'actions', 'initiative', 'about']
        : ['weapons', 'defense', 'gear', 'resources', 'details', 'feats', 'actions', 'notes'];
    const addestrata = (nome: string) => pg.skills.some(s => s.name.toLowerCase() === nome && s.proficiency !== 'untrained');
    const riti = !!pg.spellcasting?.rituals?.length || ['arcana', 'nature', 'occultism', 'religion'].some(addestrata);
    const fabbricazione = addestrata('crafting') || !!pg.formulas?.length || haTalento(pg, 'alchemical-crafting');
    if (!mobile && riti) richieste.push('rituals');
    if (!mobile && fabbricazione) richieste.push('crafting');
    if (lancioDiClasse(pg) || pg.spellcasting?.innateSpells?.length || pg.spellcasting?.focusSpells?.length || mobile && riti)
        richieste.push('spells');
    if (compagniAttesi(pg, azioni)) richieste.push('pets');
    const corrisponde = (el: HTMLElement, pagina: string) => mobile ? el.id.endsWith('-' + pagina) : testo(el) === t('tabs.' + pagina);
    for (const pagina of richieste) {
        const trovate = tabs.filter(el => corrisponde(el, pagina) && !el.matches(':disabled'));
        v.uguale('scheda ' + pagina, trovate.length, 1);
    }
    return { tabs, corrisponde, fabbricazione };
}

// Un discendente di details chiuso si raggiunge solo dopo averne aperto il riepilogo.
async function conFabbricazione(root: HTMLElement, giro: Giro, visita: () => Promise<void>) {
    const sezione = root.querySelector<HTMLDetailsElement>('details.mobile-crafting-section');
    if (!sezione || sezione.open) return visita();
    const summary = cerca('summary', sezione);
    await premi(summary);
    if (!sezione.open) throw new Error('Fabbricazione inaccessibile');
    try { await visita(); } finally {
        await premi(summary);
        giro.v.uguale('chiusura Fabbricazione', sezione.open, false);
        giro.v.comandi++;
    }
}

export async function visita(pg: Character, v: Verifica, larghezza: number, visitati: Set<string>, azioni: Copione) {
    v.nomePG = pg.name;
    const mobile = larghezza === 375;
    const t = makePrintTranslator(v.lingua);
    const piano = sezioni(pg, v.lingua);
    const numeri = readSheet(pg);
    const attesi = mostrato.attesiDi(pg, azioni);
    leggi(v, document.body, 'scheda');
    mostrato.verificaDoppioni(v, 'scheda', document);
    if (mobile) mostrato.verificaCreazione(v, document, attesi);
    else {
        mostrato.verificaBarra(v, document, pg, attesi);
        mostrato.verificaColonna(v, document, pg, attesi);
        mostrato.verificaAbilita(v, document, pg, attesi, false);
        mostrato.verificaSopravvivenza(v, document, attesi, false);
    }
    if (mobile) v.uguale('livello', document.querySelector<HTMLInputElement>('.mobile-tab-build input[type="number"][max="20"]')?.value, String(pg.level));
    else {
        v.uguale('CA', testo(cerca('.ac-value')), String(numeri.ac));
        v.uguale('PF', testo(cerca('.hp-max')), String(numeri.hp));
        v.uguale('livello', testo(cerca('.level-number-new')), String(pg.level));
        v.uguale('Percezione', Number(testo(cerca('.perception-value'))), numeri.perception);
        v.uguale('CD', Number(testo(cerca('.class-dc-display .dc-value'))), numeri.classDC);
    }
    for (const inverso of [false, true]) {
        const giro = creaGiro(v, larghezza, visitati, inverso, pg, attesi);
        if (inverso) await pianoVisibile(pg, piano, giro);
        await classe(pg, giro);
        if (!inverso) await pianoVisibile(pg, piano, giro);
        await pulsanti(document, 'scheda', giro);
        const { tabs, corrisponde, fabbricazione } = schede(pg, v, mobile, azioni);
        const partenza = tabs.find(el => el.classList.contains('active') || el.getAttribute('aria-selected') === 'true')!;
        for (const tab of ordine(tabs, inverso)) {
            await premi(tab);
            const pannello = cerca(mobile ? '.mobile-sheet-content' : '.tab-content');
            await attendi(() => !testo(pannello).includes(t('sheet.loadingPanel')), testo(tab));
            v.uguale('tab ' + testo(tab), tab.classList.contains('active') || tab.getAttribute('aria-selected') === 'true', true);
            leggi(v, pannello, 'tab ' + testo(tab));
            if (!inverso) {
                // I pannelli non cambiano fra l'andata e il ritorno.
                if (corrisponde(tab, 'defense')) mostrato.verificaCompetenze(v, pannello, pg, attesi, 'armature');
                if (corrisponde(tab, mobile ? 'offense' : 'weapons')) mostrato.verificaCompetenze(v, pannello, pg, attesi, 'armi');
                if (!mobile && corrisponde(tab, 'resources')) stampato.verificaRisorse(v, pannello, pg, attesi);
                if (mobile && corrisponde(tab, 'defense')) mostrato.verificaSopravvivenza(v, pannello, attesi, true);
                if (mobile && corrisponde(tab, 'offense')) {
                    mostrato.verificaColonna(v, pannello, pg, attesi);
                    mostrato.verificaGrado(v, t('stats.perception'), pannello.querySelector('.mobile-stat-row .mobile-proficiency'), attesi.numero('proficiency:perception'));
                }
                if (mobile && corrisponde(tab, 'skills')) mostrato.verificaAbilita(v, pannello, pg, attesi, true);
                if (mobile && corrisponde(tab, 'about')) mostrato.verificaProfilo(v, pannello, pg, attesi);
            }
            if (mobile && corrisponde(tab, 'defense')) {
                v.uguale('CA', testo(cerca('.mobile-ac strong')), String(numeri.ac));
                v.uguale('PF', testo(cerca('.mobile-hp-label')).split('/')[1], String(numeri.hp));
            }
            if (mobile && corrisponde(tab, 'offense')) {
                v.uguale('Percezione', Number(testo(cerca('.perception-value', pannello))), numeri.perception);
                v.uguale('CD', Number(testo(cerca('.class-dc-display .dc-value', pannello))), numeri.classDC);
                v.uguale('Percezione sul tiro', testo(cerca('.mobile-stat-row button', pannello)), t('stats.perception') + ' ' + (numeri.perception >= 0 ? '+' : '') + numeri.perception);
            }
            if (mobile && corrisponde(tab, 'gear') && fabbricazione) cerca('details.mobile-crafting-section summary', pannello);
            if (corrisponde(tab, 'spells')) {
                for (const slug of ['melodious-spell', 'unusual-composition']) {
                    if (!haTalento(pg, slug)) continue;
                    const nome = localizedName(getFeatById(slug), v.lingua);
                    v.uguale('plasmaggio ' + nome, tutti('.spell-action-btn[aria-pressed]:not(:disabled)', pannello)
                        .filter(b => testo(b).startsWith(nome)).length, 1);
                }
            }
            if (corrisponde(tab, 'feats')) {
                cerca('.feats-panel', pannello);
                const nomi = tutti('.feat-list .feat-item:not(:disabled) .feat-name', pannello).map(testo);
                // Un privilegio più alto può avere già la sua voce (Diehard al 3° del Guardiano): l'elenco mostra solo ciò che è arrivato
                const attesi = pg.feats.filter(f => f.level <= pg.level).map(f => localizedName(getFeatById(f.featId), v.lingua));
                v.uguale('talenti', nomi.sort().join('|'), attesi.sort().join('|'));
                v.uguale('contatore talenti', parseInt(testo(cerca('.feat-count'))), attesi.length);
            }
            if (mobile ? corrisponde(tab, 'defense') : tab === partenza) {
                const salvezze = tutti(mobile ? '.mobile-stat-row button strong' : '.save-value');
                for (const [i, nome] of (['fortitude', 'reflex', 'will'] as const).entries())
                    v.uguale(nome, Number(testo(salvezze[i])), numeri[nome]);
            }
            if (mobile ? corrisponde(tab, 'skills') : tab === partenza) {
                const righe = tutti(mobile ? '.mobile-skill-row > button:not(.mobile-skill-roll):not(:disabled)' : '.skill-item.clickable');
                for (const { nome, totale } of abilitaScheda(pg, v.lingua)) {
                    const r = righe.find(el => mobile ? el.firstChild?.textContent?.trim() === nome : testo(el.querySelector('.skill-name')) === nome);
                    const numero = r?.querySelector(mobile ? 'strong' : '.skill-modifier');
                    v.uguale(nome, numero ? Number(testo(numero)) : undefined, totale);
                }
            }
            await conFabbricazione(pannello, giro, () => sottoSchede(pannello, testo(tab), giro));
            v.comandi++;
        }
        await premi(partenza);
    }
}

// Anche la cella delle azioni è un comando. Apre il tiro, mentre il nome apre la descrizione.
function verificaColpo(v: Verifica, id: string, m: HTMLElement, colpo: ReturnType<typeof getStrikeRows>[number]) {
    const attacchi = tutti('.weapon-action-btn.attack-btn', m);
    const bonus = colpo.attackWithMAP.split('/').map(Number);
    v.uguale(id + ' attacchi', attacchi.length, 3);
    v.uguale(id + ' bonus', Number(attacchi[0]?.title.match(/1d20([+-]\d+)/)?.[1]), colpo.attackBonus);
    for (const i of [1, 2]) {
        const penalita = bonus[i] - bonus[0];
        // La sigla è scritta qui, non letta dalla traduzione: quella dell'altra lingua resta un errore.
        const sigla = v.lingua === 'it' ? /\bPAM (-\d+)/ : /\bMAP (-\d+)/;
        v.uguale(id + ' MAP ' + i, Number(attacchi[i]?.title.match(sigla)?.[1]), penalita);
        v.uguale(id + ' pulsante ' + i, Number(testo(attacchi[i]).match(/-\d+$/)?.[0]), penalita);
    }
    // I tiri separati (persistente, supporto, ecc.) precedono la griglia del Colpo.
    const danno = m.querySelector<HTMLElement>('.weapon-actions-grid > .weapon-action-btn.damage-btn:not(.crit-btn)')?.title.split(': ').slice(1).join(': ') ?? '';
    const normalizza = (s: string) => s.replace(/\s/g, '').replace(/\+0(?!\d)/g, '').toLowerCase();
    v.uguale(id + ' danni', mostrato.separaPrecisione(normalizza(danno)), normalizza(colpo.damage));
}

const rangoRiga = (r: HTMLElement) => Number(testo(r.closest('.restricted-slot-group')?.querySelector('.spell-level-header h5')).match(/(\d+)$/)?.[1]
    ?? r.closest('.spell-rows')?.id.match(/^spell-rank-rows-(?:a:[^:]+:)?(\d+)$/)?.[1]);

export async function tiri(root: HTMLElement, pagina: string, giro: Giro) {
    const { pg, v, inverso, nuovo, attesi } = giro;
    const copie = new Map<string, number>();
    const colpi = ['weapons', 'offense'].includes(pagina) ? getStrikeRows(pg, { language: v.lingua }) : [];
    const carte = tutti('.weapon-card', root);
    v.elenco('Colpi', carte.map(r => testo(r.querySelector('.weapon-name'))), colpi.map(c => c.name));
    const righe = tutti('.weapon-card,.spell-row:not(.placeholder)', root).filter(r => {
        if (!r.matches('.second-spell-row')) return true;
        // La seconda preparazione ha il comando Aggiungi o Lancia, non un tiro indipendente.
        const nome = testo(r.querySelector('.spell-row-name'));
        v.uguale('seconda preparazione ' + nome, !!nome && tutti('.spell-action-btn:not(:disabled),[data-testid="cast-combined"]:not(:disabled)', r).length === 1, true);
        return false;
    }).map(r => {
        const innato = nomiInnati(r).at(0);
        const pulsante = r.querySelector<HTMLElement>('.main-attack,.spell-row-actions.clickable') ?? (innato ? r : null);
        const nome = testo(r.querySelector('.weapon-name')) || (innato ?? r.querySelector('.spell-row-name'))?.firstChild?.textContent?.trim() || '';
        const colpo = colpi[carte.indexOf(r)];
        const rango = colpo ? 0 : innato ? Number(testo(innato).match(/\((\d+)\)/)?.[1] ?? 0) : rangoRiga(r);
        const chiave = pagina + ' tiro ' + nome + (colpo ? '' : ' ' + rango);
        const i = copie.get(chiave) ?? 0;
        copie.set(chiave, i + 1);
        return { riga: r, pulsante, nome, colpo, rango, innato, id: chiave + ' ' + i };
    });
    for (const { riga, pulsante, nome, id, colpo, rango, innato } of ordine(righe, inverso)) {
        if (!pulsante || pulsante.matches(':disabled,[disabled],[aria-disabled="true"]')) {
            v.errori.add(id + ' comando assente o disabilitato');
            continue;
        }
        if (!nuovo(id + (colpo ? colpo.attackWithMAP + colpo.damage : ''))) continue;
        await finestra(v, pulsante, id, m => {
            const visto = testo(m.querySelector('.weapon-actions-title'));
            const base = !colpo && rango > 0 ? getSpells().find(s => localizedName(s, v.lingua) === nome) : undefined;
            const suffisso = base && rango > base.rank ? ' (' + makePrintTranslator(v.lingua)('spell.rank') + ' ' + rango + ')' : '';
            // Il trucchetto innato segue il livello e può aprirsi senza rango esplicito.
            const nomeSolo = innato && base && (base.rank === 0 || base.traits.includes('cantrip')) && visto === nome;
            v.uguale(id, visto, nomeSolo ? nome : nome + suffisso);
            if (colpo) verificaColpo(v, id, m, colpo);
            if (!attesi) return;
            if (colpo) {
                mostrato.verificaRigaColpo(v, id, riga, colpo.key, attesi, colpo.id === 'fist');
                mostrato.verificaDannoFinestra(v, id, riga, m);
            } else if (/^spell-rank-rows-\d+$/.test(riga.closest('.spell-rows')?.id ?? '')) mostrato.verificaNumeriMagia(v, id, m, attesi);
        });
    }
}

function repertorio(pg: Character, v: Verifica, root: HTMLElement) {
    const lettura = readSheet(pg);
    const t = makePrintTranslator(v.lingua);
    v.uguale('CD incantesimi', testo(root.querySelector('.spell-dc-section .stat-value')), t('ui.dcShort') + ' ' + lettura.spell?.dc);
    v.uguale('attacco incantesimi', Number(testo(root.querySelector('.spell-attack-section .stat-value'))), lettura.spell?.attack);
    const firme = getSignatureSpellState(pg);
    const badge = testo(root.querySelector('.signature-spells-badge'));
    v.uguale('firme', firme.all ? badge : badge.split('(')[0].trim(), firme.all ? t('spell.signatureAll')
        : firme.active.length + '/' + getSignatureSpellBreakdown(pg).total);
    const viste = tutti('.spell-levels-container .spell-row:not(.placeholder)', root).map(r => {
        const nome = r.querySelector('.spell-row-name.clickable')?.firstChild?.textContent?.trim() ?? '';
        const rango = rangoRiga(r);
        return [nome, rango, firmaVista(v, pg, nome, rango, !!r.querySelector('.signature-icon'))].join('|');
    });
    v.elenco('repertorio', viste, repertorioAtteso(pg, v.lingua).map(s => [s.nome, s.rango, s.firma].join('|')));
}

export async function progetti(root: HTMLElement, giro: Giro) {
    await conFabbricazione(root, giro, () => visitaProgetti(root, giro));
}

async function visitaProgetti(root: HTMLElement, giro: Giro) {
    const { v, inverso, nuovo } = giro;
    const t = makePrintTranslator(v.lingua);
    const tabs = tutti('.crafting-tab', root);
    if (root.querySelector('.crafting-panel')) v.uguale('schede Fabbricazione', tabs.length, 3);
    for (const tab of ordine(tabs, inverso)) {
        await premi(tab);
        const pulsanti = tutti('.crafting-panel button:not(:disabled)', root);
        if (tab.id === 'crafting-projects-tab') v.uguale('nuovo progetto', pulsanti.some(el => testo(el) === '+ ' + t('crafting.newProject')), true);
        for (const el of ordine(pulsanti, inverso)) {
            const progetto = testo(el) === '+ ' + t('crafting.newProject');
            if (!progetto && !el.id.startsWith('daily-item-details-')) continue;
            const nome = progetto ? t('crafting.newProject') : testo(el);
            if (nuovo('progetto ' + nome)) await finestra(v, el, nome, m => v.uguale('progetto', titolo(m), nome));
        }
    }
}

export async function azioniAbilita(giro: Giro) {
    const { v, mobile, inverso, nuovo } = giro;
    const { pg } = giro;
    const t = makePrintTranslator(v.lingua);
    const abilita = tutti(mobile ? '.mobile-skill-row > button:not(.mobile-skill-roll)' : '.skill-item.clickable');
    const varianti = pg.feats.flatMap(f => {
        const talento = f.level <= pg.level && getFeatById(f.featId);
        return talento && ["Enigma's Knowledge", 'Versatile Performance', 'Eclectic Skill', 'Deceptive Tactics'].includes(talento.name)
            ? [talento.id] : [];
    });
    const modificatori = varianti.includes('versatile-performance')
        ? abilitaScheda(pg, v.lingua).filter(s => ['performance', 'diplomacy', 'intimidation', 'deception'].includes(s.id)) : [];
    for (const el of ordine(abilita, inverso)) {
        const nome = mobile ? el.firstChild?.textContent?.trim() : testo(el.querySelector('.skill-name'));
        const def = skills.find(s => localizedName(s, v.lingua) === nome);
        const skill = pg.skills.find(s => s.name.toLowerCase() === def?.name.toLowerCase());
        const ricorda = def && ['arcana', 'crafting', 'occultism', 'nature', 'society', 'religion'].includes(def.id);
        const grado = ['untrained', 'trained', 'expert', 'master', 'legendary'].indexOf(skill?.proficiency ?? 'untrained');
        const assicurata = ricorda && skill && haTalento(pg, 'assured-knowledge')
            ? t('skillAct.rk.assuredKnowledge').replace('{result}', String(10 + (grado > 0 ? pg.level + grado * 2 : 0))) : '';
        // Esibizione mostra tutti i confronti, ogni abilità sociale solo il proprio.
        const confronto = modificatori.some(s => s.id === def?.id)
            ? modificatori.filter(s => def?.id === 'performance' || s.id === 'performance' || s.id === def?.id)
                .map(s => s.id + '=' + s.totale) : [];
        if (!nome || !nuovo(['azioni', nome, grado, assicurata, ...varianti, ...confronto].join('|'))) continue;
        v.abilitaVisitate.add(nome);
        await finestra(v, el, nome, async m => {
            v.uguale('azioni', titolo(m), nome);
            const comandi = tutti('.skill-action-card .action-header', m);
            let trovato = false;
            for (const comando of ordine(comandi, inverso)) {
                const azione = testo(comando.querySelector('.action-title'));
                const stato = () => testo(comando.querySelector('.expand-icon'));
                const prima = stato();
                await premi(comando);
                v.uguale(azione, stato(), prima === '+' ? '−' : '+');
                const carta = comando.parentElement!;
                leggi(v, carta, nome + ' ' + azione);
                v.trattiVisibili.set(nome + ' ' + azione, tutti('.action-traits .trait-tag', carta).map(tag => testo(tag)));
                if (assicurata && azione === t('skillAct.rk.name'))
                    trovato = testo(comando.parentElement).includes(assicurata);
                await premi(comando);
                v.uguale(azione, stato(), prima);
                v.comandi++;
            }
            if (assicurata && !trovato) v.errori.add(nome + ' manca ' + assicurata);
        });
    }
}

/** Le pagine stampate del PG montato, in una copia staccata: la stampa non ha comandi e non resta accanto alla scheda. */
export async function stampa(pg: Character) {
    const host = document.createElement('div');
    const root = createRoot(host);
    try {
        await act(async () => {
            root.render(createElement(MemoryRouter, { initialEntries: ['/sheet/' + pg.id + '/print'] },
                createElement(LanguageProvider, null, createElement(Routes, null,
                    createElement(Route, { path: '/sheet/:id/print', element: createElement(PrintSheet) })))));
        });
        if (!host.querySelector('.ps-page-1')) throw new Error('Stampa assente ' + testo(host).slice(0, 250));
        return host.cloneNode(true) as HTMLElement;
    } finally { await act(async () => { root.unmount(); }); }
}

export async function visitaPannelli(pg: Character, v: Verifica, larghezza: number, visitati: Set<string>, azioni: Copione) {
    v.nomePG = pg.name;
    const t = makePrintTranslator(v.lingua);
    const mobile = larghezza === 375;
    const pagine = mobile ? ['offense', 'gear', 'spells', 'pets', 'skills'] : ['weapons', 'crafting', 'spells', 'pets'];
    const { tabs, corrisponde, fabbricazione } = schede(pg, v, mobile, azioni);
    const iniziale = tabs.find(el => el.classList.contains('active') || el.getAttribute('aria-selected') === 'true')!;
    const spontaneo = lancioDiClasse(pg) && pg.spellcasting?.spellcastingType === 'spontaneous';
    for (const inverso of [false, true]) {
        const attesi = mostrato.attesiDi(pg, azioni);
        const giro = creaGiro(v, larghezza, visitati, inverso, pg, attesi);
        let letto = false;
        // Il foglio A4 è lo stesso a ogni larghezza: basta il desktop, prima che un comando cambi il PG.
        const foglio = !mobile && !inverso ? await stampa(pg) : undefined;
        if (foglio) stampato.verificaStampa(v, foglio, pg, attesi, azioni);
        if (!mobile && !inverso) await azioniAbilita(giro);
        for (const pagina of ordine(pagine, inverso)) {
            const tab = tabs.find(e => corrisponde(e, pagina));
            if (!tab) continue;
            await premi(tab);
            const root = cerca(mobile ? '.mobile-sheet-content' : '.tab-content');
            await attendi(() => !testo(root).includes(t('sheet.loadingPanel')), pagina);
            if (pagina === 'skills') await azioniAbilita(giro);
            if (pagina === 'gear' || pagina === 'crafting') {
                if (fabbricazione && mobile) cerca('details.mobile-crafting-section summary', root);
                if (fabbricazione) cerca('.crafting-panel', root);
                await progetti(root, giro);
            }
            if (pagina === 'pets') {
                const carte = tutti('.pets-panel .pet-card', root);
                const ordinarie = carte.filter(el => !el.querySelector('input.pet-class-name'));
                v.elenco('compagni', ordinarie.map(el => testo(el.querySelector('h3'))), (pg.pets ?? []).map(p => p.name));
                const diClasse = [pg.rangerCompanion, pg.druidCompanion, pg.championCompanion, pg.commanderCompanion];
                v.elenco('compagni di classe', carte.flatMap(el => {
                    const nome = el.querySelector<HTMLInputElement>('h3 input.pet-class-name');
                    return nome ? [nome.value + '|' + nome.placeholder] : [];
                }), diClasse.flatMap(c => c ? [(c.name ?? '') + '|' + localizedName(getAnimalCompanionById(c.companionTypeId), v.lingua)] : []));
                v.uguale('aggiungi compagno', tutti('.pets-panel .panel-header .btn-primary:not(:disabled)', root).length, 1);
                if (haTalento(pg, 'beastmaster-dedication') && !carte.length) v.errori.add('compagno animale assente');
                for (const pet of pg.pets ?? []) {
                    const carta = ordinarie.find(c => testo(c.querySelector('h3')) === pet.name);
                    if (!carta) continue;
                    if (pet.type === 'animal-companion') v.uguale('tipo ' + pet.name, testo(carta).includes(t('pets.animalCompanion')), true);
                    if (pet.type === 'familiar')
                        v.uguale('modifica famiglio', tutti('.btn-icon', carta).filter(b => b.title === t('pets.edit') && !b.matches(':disabled')).length, 1);
                }
                for (const el of ordine(tutti('.pets-panel .panel-header button,.pets-panel .btn-icon', root), inverso)) {
                    if (el.classList.contains('btn-icon') && el.title !== t('pets.edit')) continue;
                    const id = testo(el) || el.title + testo(el.closest('.pet-card')?.querySelector('h3'));
                    if (giro.nuovo(id)) await finestra(v, el, id, m => {
                        if (el.classList.contains('btn-primary')) v.uguale(id, titolo(m), t('pets.selectType'));
                    });
                }
            }
            if (pagina === 'offense' || pagina === 'weapons') {
                if (foglio) stampato.verificaColpiStampati(v, foglio, root);
                await tiri(root, pagina, giro);
                for (const el of ordine(tutti('.weapon-options-btn:not(:disabled)', root), inverso)) {
                    if (el.getAttribute('aria-label') !== t('weapons.options')) continue;
                    const id = testo(el.closest('.weapon-card')?.querySelector('.weapon-name'));
                    if (giro.nuovo('opzioni ' + id)) await finestra(v, el, id);
                }
            }
            if (pagina === 'spells') {
                const sotto = tutti('.subtab-btn', root);
                for (const chiave of ['focusSpells', 'innateSpells', 'rituals'])
                    v.uguale('sottoscheda ' + chiave, sotto.filter(b => testo(b) === t('tabs.' + chiave)).length, 1);
                for (const sub of ordine(sotto.length ? sotto : [undefined], inverso)) {
                    if (sub) await premi(sub);
                    for (const r of tutti('.spell-rank-toggle[aria-expanded="false"]', root)) await premi(r);
                    if (!inverso) {
                        mostrato.verificaIncantesimi(v, root, pg, attesi);
                        stampato.verificaUsiInnati(v, root, pg);
                    }
                    if (spontaneo && root.querySelector('.signature-spells-badge')) {
                        repertorio(pg, v, root);
                        letto = true;
                    }
                    if (testo(sub) === t('tabs.focusSpells')) {
                        const focus = getFocusSpellList(pg, getSpellByStoredId);
                        v.elenco('focus', tutti('.spell-row-name.clickable', root).map(e => e.firstChild?.textContent?.trim() ?? ''),
                            focus.map(s => localizedName(s, v.lingua)));
                    }
                    if (testo(sub) === t('tabs.innateSpells')) {
                        const innati = getInnateSpellList(pg, getSpellByStoredId);
                        v.elenco('innati', nomiInnati(root).map(e => e.firstChild?.textContent?.trim() ?? ''),
                            innati.filter(s => !s.itemGrantKey).map(s => localizedName(s.spell, v.lingua)));
                    }
                    if (testo(sub) !== t('tabs.rituals')) await tiri(root, pagina + ' ' + testo(sub), giro);
                }
            }
        }
        if (spontaneo) v.uguale('repertorio presente', letto, true);
        await premi(iniziale);
        if (!mobile && inverso) await azioniAbilita(giro);
    }
}
