import { act, createElement, Suspense } from 'react';
import { createRoot } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import App from '../../App';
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
import { getValidKnownSpellIds } from '../../utils/spellListData';
import { getSpellByStoredId } from '../../utils/spellSlug';
import type { BuildChoice } from '../../components/desktop/LevelSidebar';
import type { Character } from '../../types';
import { getAvailableClassModals } from '../../components/desktop/ClassModalHost';
import { countPendingChoices } from '../../components/desktop/levelSections';
import { Verifica, lancioDiClasse, sezioni } from './scheda';

const globali: [object, string][] = [
    [window, 'innerWidth'], [window, 'matchMedia'], [Element.prototype, 'scrollIntoView'],
    [Element.prototype, 'scrollTo'], [globalThis, 'IS_REACT_ACT_ENVIRONMENT'], [globalThis, 'fetch'],
];
export const valori = () => [...globali.map(([obj, key]) => Reflect.get(obj, key)), document.body.innerHTML,
    JSON.stringify(localStorage), JSON.stringify(sessionStorage)];

export function ambiente() {
    const prima = globali.map(([obj, key]) => ({ obj, key, desc: Object.getOwnPropertyDescriptor(obj, key), valore: Reflect.get(obj, key) }));
    const archivi = [localStorage, sessionStorage].map(s => ({ s, voci: Object.entries(s) }));
    const nodi = Array.from(document.body.childNodes);
    document.body.replaceChildren();
    Reflect.set(globalThis, 'IS_REACT_ACT_ENVIRONMENT', true);
    Element.prototype.scrollIntoView = () => undefined;
    Element.prototype.scrollTo = () => undefined;
    return () => {
        backToCloseCore.reset();
        _resetCharacterStorageForTests();
        for (const { s, voci } of archivi) {
            s.clear();
            for (const [k, valore] of voci) s.setItem(k, valore);
        }
        document.body.replaceChildren(...nodi);
        for (const { obj, key, desc, valore } of prima) {
            if (desc) Object.defineProperty(obj, key, desc);
            else Reflect.deleteProperty(obj, key);
            if (Reflect.get(obj, key) !== valore) Reflect.set(obj, key, valore);
        }
    };
}

const tutti = (selettore: string, root: ParentNode = document) => Array.from(root.querySelectorAll<HTMLElement>(selettore));
const testo = (el?: Element | null) => el?.textContent?.replace(/\s+/g, ' ').trim() ?? '';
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
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: larghezza });
    window.matchMedia = ((query: string) => {
        const max = /max-width:\s*([\d.]+)px/.exec(query);
        const min = /min-width:\s*([\d.]+)px/.exec(query);
        const matches = (!!max || !!min) && (!max || larghezza <= Number(max[1])) && (!min || larghezza >= Number(min[1]));
        return { matches, media: query, onchange: null, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {}, dispatchEvent: () => false };
    }) as typeof window.matchMedia;
    upsertCharacter(pg);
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
    pubblicazioni ??= new Set([...getFeats(), ...getSpells()].map(e => e.source || ''));
    const visitaNodo = (e: Element) => {
        if (e.localName === 'svg' || e.localName === 'style' || e.localName === 'script' || e.hasAttribute('hidden')) return;
        for (const attributo of ['title', 'placeholder', 'aria-label', 'alt', 'data-tooltip', 'aria-description'])
            v.testo(dove, e.getAttribute(attributo) ?? '');
        for (const nodo of e.childNodes) {
            if (nodo.nodeType === Node.TEXT_NODE) {
                // Il titolo bibliografico è un nome proprio, esattamente come nella fonte del loader.
                const s = nodo.textContent ?? '';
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
type Giro = { v: Verifica; mobile: boolean; inverso: boolean; nuovo: (id: string) => boolean };
async function classe(pg: Character, giro: Giro) {
    const { v, mobile, inverso } = giro;
    const disponibili = getAvailableClassModals(pg);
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
            if (voce.key === 'rogue') {
                const spec = getSpecializationById(String(pg.classSpecializationId));
                v.uguale('racket', testo(m.querySelector('.modal-subtitle')), localizedName(spec, v.lingua));
                v.uguale('furtivo', testo(m.querySelectorAll('.rogue-tab .badge')[1]), '(' + readSheet(pg).precisionDice + 'd6)');
            }
            const tabs = tutti('button[class*="-tab "],button[class$="-tab"],[role="tab"]', m);
            for (const tab of ordine(tabs, inverso)) {
                await premi(tab);
                v.uguale('tab classe ' + testo(tab), tab.classList.contains('active') || tab.getAttribute('aria-selected') === 'true', true);
                leggi(v, m, 'classe');
                if (voce.key === 'rogue' && m.querySelector('.feats-tab')) {
                    const nomi = tutti('.feats-list .feat-name', m).map(testo);
                    v.uguale('contatore talenti di classe', testo(tab.querySelector('.badge')), '(' + nomi.length + ')');
                    for (const nome of nomi) if (!pg.feats.some(f => localizedName(getFeatById(f.featId), v.lingua) === nome))
                        v.errori.add('classe talento ' + nome);
                }
                v.comandi++;
            }
        });
    }
}

async function pianoVisibile(pg: Character, piano: ReturnType<typeof sezioni>, giro: Giro) {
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
            if (!el) continue;
            const label = t(r.label);
            v.uguale(r.id, testo(el.querySelector(mobile ? 'small' : '.choice-label')), label);
            const select = el.querySelector('select');
            const valore = select ? testo(select.selectedOptions[0]) : testo(el.querySelector(mobile ? 'strong' : '.choice-value'));
            if (r.value && (mobile || !['boost', 'skill'].includes(r.type))) v.uguale(r.id, valore, r.value);
            if (r.maxValue !== undefined && r.currentCount !== undefined) {
                if (mobile && !r.value) v.uguale(r.id, valore, r.currentCount + ' / ' + r.maxValue);
                if (!mobile) v.uguale(r.id, Number(testo(el.querySelector('.icon-overlay'))), Math.max(0, r.maxValue - r.currentCount));
            }
            if (r.readOnly && !r.description || !mobile && (select || r.lockedNote)) continue;
            const id = 'piano ' + r.id;
            if (!nuovo(id + '/' + r.value)) continue;
            await finestra(v, el, id, m => verificaRiga(v, r, label, m, mobile, s.level));
        }
    }
}

function verificaRiga(v: Verifica, r: BuildChoice, label: string, m: HTMLElement, mobile: boolean, livello: number) {
    const dettaglio = testo(m.querySelector('.detail-header h3'));
    if (r.readOnly || r.lockedNote) v.uguale(r.id + ' dettaglio', titolo(m), label);
    else if (r.featEntryIndex !== undefined) {
        // Un posto apre il selettore del livello. Una concessione e la vista mobile aprono il talento.
        if (mobile && r.value || dettaglio || /^(background|free|added)Feat-/.test(r.id))
            v.uguale(r.id + ' talento', dettaglio || titolo(m), r.value);
        else if (!m.querySelector('.feat-browser-modal')) v.errori.add(r.id + ' selettore ' + titolo(m));
        else if (r.id !== 'heritageFeat') v.uguale(r.id + ' livello', titolo(m).match(/\d+$/)?.[0], String(livello));
    } else if (r.parentId) {
        if (!label.includes(titolo(m))) v.errori.add(r.id + ' scelta ' + titolo(m) + ' per ' + label);
        const scelta = m.querySelector<HTMLSelectElement>('.choice-select');
        const nome = scelta?.selectedOptions ? testo(scelta.selectedOptions[0]) : testo(m.querySelector('.browser-item.selected .item-name'));
        if (r.value && nome) v.uguale(r.id + ' opzione', nome, r.value);
    } else if (r.id === 'skillTraining') {
        v.uguale(r.id, testo(m.querySelector('.skill-info-row.selected .info-value')), r.currentCount + '/' + r.maxValue);
    } else if (['class', 'ancestry', 'background', 'heritage', 'classSpecialization'].includes(r.id)) {
        v.uguale(r.id + ' selezione', dettaglio, r.value);
    } else if (r.id.startsWith('skillIncrease') || /^boosts\d/.test(r.id)) {
        v.uguale(r.id + ' livello', titolo(m).match(/\d+/)?.[0], String(livello));
        if (r.id.startsWith('skillIncrease') && r.value)
            v.uguale(r.id + ' selezione', testo(m.querySelector('.skill-increase-option.selected .skill-increase-name')), r.value);
    } else if (!titolo(m)) v.errori.add(r.id + ' senza titolo');
}

async function pulsanti(root: ParentNode, dove: string, giro: Giro) {
    const { v, inverso, nuovo } = giro;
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
            && (root !== document || !e.closest('.tab-content,.mobile-sheet-content')));
        const copie = new Map<string, number>();
        const comandi = elementi.map(el => {
            const nome = testo(el.querySelector('.feat-name,.skill-name,.action-name'))
                || (el.matches('.spell-row-name,.spell-name-text,.mobile-skill-row > button') ? el.firstChild?.textContent?.trim() : '') || '';
            const copia = copie.get(nome || '') ?? 0;
            copie.set(nome || '', copia + 1);
            return { el, nome, id: dove + ' ' + sel + copia + ' ' + nome };
        });
        for (const { id, el, nome } of ordine(comandi, inverso)) {
            if (!nuovo(id)) continue;
            await finestra(v, el, id, m => {
                if (nome) v.uguale(id, testo(m.querySelector('.detail-header h3')) || titolo(m), nome);
            });
        }
    }
    for (const el of ordine(tutti('.free-dice-roller__toggle,.situational-header,.edit-currency-btn,summary,.mobile-tab-initiative .mobile-wide-button:last-child,.desktop-main > .modal-btn', root), inverso)) {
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

function creaGiro(v: Verifica, larghezza: number, visitati: Set<string>, inverso: boolean): Giro {
    return { v, mobile: larghezza === 375, inverso, nuovo: (id: string) => {
        const chiave = [larghezza, v.lingua, inverso, id].join('|');
        if (visitati.has(chiave)) return false;
        visitati.add(chiave);
        return true;
    } };
}

export async function visita(pg: Character, v: Verifica, larghezza: number, visitati: Set<string>) {
    const mobile = larghezza === 375;
    const t = makePrintTranslator(v.lingua);
    const piano = sezioni(pg, v.lingua);
    const numeri = readSheet(pg);
    leggi(v, document.body, 'scheda');
    if (!mobile) {
        v.uguale('CA', testo(cerca('.ac-value')), String(numeri.ac));
        v.uguale('PF', testo(cerca('.hp-max')), String(numeri.hp));
        v.uguale('livello', testo(cerca('.level-number-new')), String(pg.level));
        v.uguale('Percezione', Number(testo(cerca('.perception-value'))), numeri.perception);
        v.uguale('CD', Number(testo(cerca('.class-dc-display .dc-value'))), numeri.classDC);
    }
    for (const inverso of [false, true]) {
        const giro = creaGiro(v, larghezza, visitati, inverso);
        if (inverso) await pianoVisibile(pg, piano, giro);
        await classe(pg, giro);
        if (!inverso) await pianoVisibile(pg, piano, giro);
        await pulsanti(document, 'scheda', giro);
        const tabs = tutti(mobile ? '.mobile-sheet-tabs button' : '.character-tab');
        const partenza = tabs.find(el => el.classList.contains('active') || el.getAttribute('aria-selected') === 'true')!;
        for (const tab of ordine(tabs, inverso)) {
            await premi(tab);
            const pannello = cerca(mobile ? '.mobile-sheet-content' : '.tab-content');
            await attendi(() => !testo(pannello).includes(t('sheet.loadingPanel')), testo(tab));
            v.uguale('tab ' + testo(tab), tab.classList.contains('active') || tab.getAttribute('aria-selected') === 'true', true);
            leggi(v, pannello, 'tab ' + testo(tab));
            if (pannello.matches('.mobile-tab-defense')) {
                v.uguale('CA', testo(cerca('.mobile-ac strong')), String(numeri.ac));
                v.uguale('PF', testo(cerca('.mobile-hp-label')).split('/')[1], String(numeri.hp));
            }
            if (pannello.querySelector('.feats-panel')) {
                const nomi = tutti('.feat-list .feat-name', pannello).map(testo);
                const attesi = pg.feats.map(f => localizedName(getFeatById(f.featId), v.lingua));
                v.uguale('talenti', nomi.sort().join('|'), attesi.sort().join('|'));
                v.uguale('contatore talenti', parseInt(testo(cerca('.feat-count'))), attesi.length);
            }
            if (pannello.matches('.mobile-tab-defense') || !mobile && tab === partenza) {
                const salvezze = tutti(mobile ? '.mobile-stat-row button strong' : '.save-value');
                for (const [i, nome] of (['fortitude', 'reflex', 'will'] as const).entries())
                    v.uguale(nome, Number(testo(salvezze[i])), numeri[nome]);
            }
            if (pannello.matches('.mobile-tab-skills') || !mobile && tab === partenza) {
                const righe = tutti(mobile ? '.mobile-skill-row > button:not(.mobile-skill-roll)' : '.skill-item');
                for (const skill of skills) {
                    const nome = localizedName(skill, v.lingua);
                    const r = righe.find(el => mobile ? el.firstChild?.textContent?.trim() === nome : testo(el.querySelector('.skill-name')) === nome);
                    const numero = r?.querySelector(mobile ? 'strong' : '.skill-modifier');
                    v.uguale(nome, numero ? Number(testo(numero)) : undefined, numeri.skills[skill.name.toLowerCase()]);
                }
            }
            await sottoSchede(pannello, testo(tab), giro);
            v.comandi++;
        }
        await premi(partenza);
    }
}

// Anche la cella delle azioni è un comando. Apre il tiro, mentre il nome apre la descrizione.
async function tiri(root: HTMLElement, pagina: string, giro: Giro) {
    const { v, inverso, nuovo } = giro;
    const copie = new Map<string, number>();
    const righe = tutti('.weapon-card,.spell-row', root).map(r => {
        const innato = r.querySelector('.spell-name-text:not([title])');
        const pulsante = r.querySelector<HTMLElement>('.main-attack,.spell-row-actions.clickable') ?? (innato ? r : null);
        const nome = testo(r.querySelector('.weapon-name')) || (innato ?? r.querySelector('.spell-row-name'))?.firstChild?.textContent?.trim();
        const chiave = pagina + ' tiro ' + nome;
        const i = copie.get(chiave) ?? 0;
        copie.set(chiave, i + 1);
        return { pulsante, nome, id: chiave + ' ' + i };
    });
    for (const { pulsante, nome, id } of ordine(righe, inverso)) {
        if (!pulsante || pulsante.matches(':disabled') || !nuovo(id)) continue;
        await finestra(v, pulsante, id, m => {
            const visto = testo(m.querySelector('.weapon-actions-title'));
            if (!nome || !(visto === nome || visto.startsWith(nome + ' ('))) v.errori.add(id + ' apre ' + visto);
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
    const nomi = tutti('.spell-row-name.clickable', root).map(e => e.firstChild?.textContent?.trim());
    for (const id of getValidKnownSpellIds(pg, getSpells())) {
        const nome = localizedName(getSpellByStoredId(id), v.lingua);
        if (!nomi.includes(nome)) v.errori.add('repertorio ' + nome);
    }
}

async function progetti(root: HTMLElement, giro: Giro) {
    const { v, inverso, nuovo } = giro;
    const t = makePrintTranslator(v.lingua);
    for (const tab of ordine(tutti('.crafting-tab', root), inverso)) {
        await premi(tab);
        for (const el of ordine(tutti('.crafting-panel button:not(:disabled)', root), inverso)) {
            const progetto = testo(el) === '+ ' + t('crafting.newProject');
            if (!progetto && !el.id.startsWith('daily-item-details-')) continue;
            const nome = progetto ? t('crafting.newProject') : testo(el);
            if (nuovo('progetto ' + nome)) await finestra(v, el, nome, m => v.uguale('progetto', titolo(m), nome));
        }
    }
}

async function azioniAbilita(giro: Giro) {
    const { v, mobile, inverso, nuovo } = giro;
    const abilita = tutti(mobile ? '.mobile-skill-row > button:not(.mobile-skill-roll)' : '.skill-item.clickable');
    for (const el of ordine(abilita, inverso)) {
        const nome = mobile ? el.firstChild?.textContent?.trim() : testo(el.querySelector('.skill-name'));
        if (!nome || !nuovo('azioni ' + nome)) continue;
        await finestra(v, el, nome, async m => {
            v.uguale('azioni', titolo(m), nome);
            for (const comando of ordine(tutti('.skill-action-card .action-header', m), inverso)) {
                const azione = testo(comando.querySelector('.action-title'));
                const stato = () => testo(comando.querySelector('.expand-icon'));
                const prima = stato();
                await premi(comando);
                v.uguale(azione, stato(), prima === '+' ? '−' : '+');
                leggi(v, comando.parentElement!, nome + ' ' + azione);
                await premi(comando);
                v.uguale(azione, stato(), prima);
                v.comandi++;
            }
        });
    }
}

export async function visitaPannelli(pg: Character, v: Verifica, larghezza: number, visitati: Set<string>) {
    const t = makePrintTranslator(v.lingua);
    const mobile = larghezza === 375;
    const pagine = mobile ? ['offense', 'gear', 'spells', 'pets', 'skills'] : ['weapons', 'crafting', 'spells', 'pets'];
    const tabs = tutti(mobile ? '.mobile-sheet-tabs button' : '.character-tab');
    const iniziale = tabs.find(el => el.classList.contains('active') || el.getAttribute('aria-selected') === 'true')!;
    const spontaneo = lancioDiClasse(pg) && pg.spellcasting?.spellcastingType === 'spontaneous';
    for (const inverso of [false, true]) {
        const giro = creaGiro(v, larghezza, visitati, inverso);
        let letto = false;
        if (!mobile && !inverso) await azioniAbilita(giro);
        for (const pagina of ordine(pagine, inverso)) {
            const tab = tabs.find(e => mobile ? e.id.endsWith('-' + pagina) : testo(e) === t('tabs.' + pagina));
            if (!tab) continue;
            await premi(tab);
            const root = cerca(mobile ? '.mobile-sheet-content' : '.tab-content');
            await attendi(() => !testo(root).includes(t('sheet.loadingPanel')), pagina);
            if (pagina === 'skills') await azioniAbilita(giro);
            if (pagina === 'gear' || pagina === 'crafting') await progetti(root, giro);
            if (pagina === 'pets') {
                for (const el of ordine(tutti('.pets-panel .panel-header button,.pets-panel .btn-icon', root), inverso)) {
                    if (el.classList.contains('btn-icon') && el.title !== t('pets.edit')) continue;
                    const id = testo(el) || el.title + testo(el.closest('.pet-card')?.querySelector('.pet-class-name'));
                    if (giro.nuovo(id)) await finestra(v, el, id, m => {
                        if (el.classList.contains('btn-primary')) v.uguale(id, titolo(m), t('pets.selectType'));
                    });
                }
            }
            if (pagina === 'offense' || pagina === 'weapons') {
                await tiri(root, pagina, giro);
                for (const el of ordine(tutti('.weapon-options-btn:not(:disabled)', root), inverso)) {
                    if (el.getAttribute('aria-label') !== t('weapons.options')) continue;
                    const id = testo(el.closest('.weapon-card')?.querySelector('.weapon-name'));
                    if (giro.nuovo('opzioni ' + id)) await finestra(v, el, id);
                }
            }
            if (pagina === 'spells') {
                const sotto = tutti('.subtab-btn', root);
                for (const sub of ordine(sotto.length ? sotto : [undefined], inverso)) {
                    if (sub) await premi(sub);
                    for (const r of tutti('.spell-rank-toggle[aria-expanded="false"]', root)) await premi(r);
                    if (spontaneo && root.querySelector('.signature-spells-badge')) {
                        repertorio(pg, v, root);
                        letto = true;
                    }
                    await tiri(root, pagina + ' ' + testo(sub), giro);
                }
            }
        }
        if (spontaneo) v.uguale('repertorio presente', letto, true);
        await premi(iniziale);
        if (!mobile && inverso) await azioniAbilita(giro);
    }
}
