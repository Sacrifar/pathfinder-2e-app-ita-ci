/**
 * Sequenze al tavolo: la guida dei comandi veri. Ogni metodo di `Tavolo` preme o scrive ciò che premerebbe chi gioca, sulla `App` montata
 * intera, e `leggi` raccoglie solo i valori mostrati. Nessuna funzione che cambia il personaggio viene chiamata da qui.
 * L'atteso sta in sequenzeAtteso.ts e non passa mai da questo file.
 */
import { act, createElement, Suspense } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import App from '../../App';
import { getArmor, getConditions, getGear, getShields, getSpells, getWeapons, skills } from '../../data';
import { effectNameIt, getEffectLibrary } from '../../data/effectLibrary';
import { PROPERTY_RUNES } from '../../data/weaponRunes';
import { LanguageProvider } from '../../hooks/useLanguage';
import type { Character } from '../../types';
import { _resetCharacterStorageForTests, upsertCharacter } from '../../utils/characterStorage';
import { localizedName, makePrintTranslator, type PrintLanguage } from '../../utils/printSheet';
import { safeSetItem } from '../../utils/safeStorage';
import type { Bersaglio, TipoBonus, Vista } from './sequenzeAtteso';

const tutti = (selettore: string, root: ParentNode = document) => Array.from(root.querySelectorAll<HTMLElement>(selettore));
const testo = (el?: Element | null) => el?.textContent?.replace(/\s+/g, ' ').trim() ?? '';
const slug = (s: string) => s.toLowerCase().replace(/['’]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const finestre = '.modal-overlay,.hp-modal-overlay';

export function numero(s: string): number {
    const pulito = s.replace(/[−–]/g, '-').replace(/\s/g, '');
    if (!/^[+-]?\d+$/.test(pulito)) throw new Error('Numero illeggibile «' + s + '»');
    return Number(pulito);
}

/** Il termine fisso del danno diretto: «1d6 + 4 perforanti» vale 4, «1d6» vale 0. */
export function fissoDelDanno(s: string): number {
    const m = /^\d+d\d+\s*(?:([+\-−–])\s*(\d+)(?!\d*d))?/.exec(s.trim());
    if (!m) throw new Error('Danno illeggibile «' + s + '»');
    return m[2] ? Number(m[2]) * (m[1] === '+' ? 1 : -1) : 0;
}

async function attendi(pronto: () => boolean, motivo: string) {
    const inizio = performance.now();
    while (!pronto()) {
        if (performance.now() - inizio > 15_000) throw new Error('Attesa scaduta: ' + motivo + ' … ' + testo(document.body).slice(-300));
        await act(async () => { await new Promise(resolve => setTimeout(resolve, 5)); });
    }
}

export class Tavolo {
    private host?: HTMLElement;
    private root?: Root;
    private readonly t: (chiave: string) => string;
    private readonly condizioni: { slug: string; nome: string }[];
    private readonly abilita: Map<string, string>;
    comandi = 0;

    constructor(private readonly pg: Character, readonly lingua: PrintLanguage) {
        this.t = makePrintTranslator(lingua);
        this.condizioni = getConditions().map(c => ({ slug: slug(c.name), nome: localizedName(c, lingua) }));
        this.abilita = new Map(skills.map(s => [localizedName(s, lingua), slug(s.name)]));
    }

    // ---------- Apertura, chiusura, ricarica ----------

    async apri() {
        _resetCharacterStorageForTests();
        localStorage.clear();
        sessionStorage.clear();
        safeSetItem('pf2e-language', this.lingua);
        Object.defineProperty(window, 'innerWidth', { configurable: true, value: 1440 });
        window.matchMedia = ((query: string) => {
            const max = /max-width:\s*([\d.]+)px/.exec(query);
            const min = /min-width:\s*([\d.]+)px/.exec(query);
            const matches = (!!max || !!min) && (!max || 1440 <= Number(max[1])) && (!min || 1440 >= Number(min[1]));
            return { matches, media: query, onchange: null, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {}, dispatchEvent: () => false };
        }) as typeof window.matchMedia;
        upsertCharacter(this.pg);
        await this.monta();
    }

    private async monta() {
        this.host = document.createElement('div');
        document.body.appendChild(this.host);
        this.root = createRoot(this.host);
        await act(async () => {
            this.root!.render(createElement(MemoryRouter, { initialEntries: ['/sheet/' + this.pg.id] },
                createElement(LanguageProvider, null, createElement(Suspense, { fallback: null }, createElement(App)))));
        });
        await attendi(() => !!document.querySelector('.survival-header .ac-value') && !!document.querySelector('.tab-content'), 'scheda');
        await this.pannelloPronto();
    }

    async chiudi() {
        await act(async () => { this.root?.unmount(); });
        this.host?.remove();
        this.root = this.host = undefined;
    }

    /** F5: la pagina avvisa che si chiude, la memoria del programma si perde, resta solo ciò che è nel salvataggio. */
    async ricarica() {
        await act(async () => { window.dispatchEvent(new Event('pagehide')); });
        await this.chiudi();
        _resetCharacterStorageForTests();
        await this.monta();
        this.comandi++;
    }

    // ---------- Gesti ----------

    private cerca(selettore: string, root: ParentNode = document) {
        const el = root.querySelector<HTMLElement>(selettore);
        if (!el) throw new Error('Assente ' + selettore + ' in ' + testo(root === document ? document.body : root as Element).slice(0, 250));
        return el;
    }

    /** Un comando spento non risponde: chi lo prova non ottiene niente, quindi lo scenario che lo preme è sbagliato o l'app lo è. */
    async premi(el: HTMLElement | undefined, nome: string) {
        if (!el?.isConnected) throw new Error('Comando assente: ' + nome);
        if ((el as HTMLButtonElement).disabled) throw new Error('Comando spento: ' + nome);
        await act(async () => { el.click(); });
        this.comandi++;
    }

    private async scrivi(el: HTMLInputElement | HTMLSelectElement, valore: string) {
        const tipo = el instanceof HTMLSelectElement ? HTMLSelectElement : HTMLInputElement;
        const set = Object.getOwnPropertyDescriptor(tipo.prototype, 'value')!.set!;
        await act(async () => {
            set.call(el, valore);
            el.dispatchEvent(new Event(el instanceof HTMLSelectElement ? 'change' : 'input', { bubbles: true }));
        });
        if (el.isConnected && el.value !== valore) throw new Error('Il campo non accetta ' + valore + ': ' + el.value);
    }

    private async invio(el: HTMLElement) {
        await act(async () => { el.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true })); });
    }

    private async finestra(apri: HTMLElement | undefined, nome: string, dentro: (m: HTMLElement) => Promise<void>) {
        await this.premi(apri, nome);
        await attendi(() => !!document.querySelector(finestre), nome);
        await dentro(this.cerca(finestre));
        const rimasta = document.querySelector<HTMLElement>(finestre);
        if (rimasta) await this.premi(this.cerca('.modal-close,.hp-modal-close', rimasta), 'chiudi ' + nome);
        await attendi(() => !document.querySelector(finestre), 'chiusura ' + nome);
    }

    private async pannelloPronto() {
        await attendi(() => !testo(document.querySelector('.tab-content')).includes(this.t('sheet.loadingPanel')), 'pannello');
    }

    async scheda(id: string) {
        const tab = this.cerca(`[data-testid="tab-${id}"]`);
        if (tab.classList.contains('active')) return;
        await this.premi(tab, 'scheda ' + id);
        await this.pannelloPronto();
    }

    // ---------- Punti Ferita ----------

    private pf(dentro: (m: HTMLElement) => Promise<void>) {
        return this.finestra(this.cerca('.hp-bar-container'), 'Punti Ferita', dentro);
    }

    /** Il campo libero: negativo è danno, positivo cura. */
    private campoPF(delta: number) {
        return this.pf(async m => {
            const campo = this.cerca('.hp-custom-input', m) as HTMLInputElement;
            await this.scrivi(campo, String(delta));
            await this.invio(campo);
            this.comandi++;
        });
    }
    danno = (n: number) => this.campoPF(-n);
    cura = (n: number) => this.campoPF(n);

    /** I pulsanti pronti −10, −5, +5, +10. */
    rapido(delta: -10 | -5 | 5 | 10) {
        return this.pf(async m => {
            const etichetta = (delta < 0 ? '−' : '+') + Math.abs(delta);
            await this.premi(tutti('.hp-quick-buttons .hp-btn', m).find(b => testo(b) === etichetta), etichetta);
        });
    }

    temporanei(n: number) {
        return this.pf(async m => {
            const campo = this.cerca('.hp-temp-controls input', m) as HTMLInputElement;
            await this.scrivi(campo, String(n));
            await this.invio(campo);
            this.comandi++;
        });
    }

    // ---------- Condizioni ----------

    private nomeCondizione(s: string) {
        const c = this.condizioni.find(x => x.slug === s);
        if (!c) throw new Error('Condizione sconosciuta ' + s);
        return c.nome;
    }

    aggiungiCondizione(s: string, valore?: number) {
        return this.finestra(tutti('.survival-action-btn')[1], 'Aggiungi condizione', async m => {
            await attendi(() => !!m.querySelector('.feat-list-item'), 'elenco condizioni');
            await this.premi(tutti('.feat-list-item', m).find(r => testo(r.querySelector('.feat-name')) === this.nomeCondizione(s)), s);
            if (valore !== undefined) await this.scrivi(this.cerca('.detail-actions input[type="number"]', m) as HTMLInputElement, String(valore));
            await this.premi(this.cerca('.detail-actions .add-btn', m), 'aggiungi ' + s);
        });
    }

    private carta(nome: string) {
        const carte = tutti('.active-effects-list .active-effect-card:not(.granted-condition):not(.death-signal)')
            .filter(c => testo(c.querySelector('.effect-name')) === nome);
        if (carte.length !== 1) throw new Error('Carte «' + nome + '»: ' + carte.length);
        return carte[0];
    }

    async gradoCondizione(s: string, verso: 1 | -1) {
        const b = tutti('.condition-value-control button', this.carta(this.nomeCondizione(s)));
        await this.premi(b[verso === 1 ? 1 : 0], (verso === 1 ? 'alza ' : 'abbassa ') + s);
    }

    async togliCondizione(s: string) {
        await this.premi(this.cerca('.remove-effect-btn', this.carta(this.nomeCondizione(s))), 'togli ' + s);
    }

    // ---------- Bonus ----------

    /** La scheda «personalizzato» di Aggiungi bonus: ogni campo come lo scriverebbe chi gioca. */
    bonus(b: { nome: string; tipo: TipoBonus | 'penalty'; valore: number; su: Bersaglio | 'resistance'; durata?: number; danno?: string }) {
        return this.finestra(tutti('.survival-action-btn')[2], 'Aggiungi bonus', async m => {
            await attendi(() => !!m.querySelector('.buff-tab'), 'schede dei bonus');
            await this.premi(tutti('.buff-tab', m)[1], 'bonus personalizzato');
            const form = this.cerca('.custom-buff-form', m);
            await this.scrivi(this.campo(form, 'input[type="text"]', 0), b.nome);
            const selettore = tutti('select', form).find(s => s.querySelector('option[value="all-saves"]')) as HTMLSelectElement;
            await this.scrivi(selettore, b.su);
            await this.scrivi(this.campo(form, 'input[type="number"]', 0), String(b.valore));
            if (b.su === 'resistance') {
                const tipi = tutti('select', form).find(s => s.querySelector('option[value="acid"]')) as HTMLSelectElement;
                await this.scrivi(tipi, b.danno!);
            } else {
                await this.scrivi(tutti('select', form).find(s => s.querySelector('option[value="circumstance"]')) as HTMLSelectElement, b.tipo);
            }
            if (b.durata !== undefined) await this.scrivi(this.campo(form, 'input[type="number"]', 1), String(b.durata));
            await this.premi(this.cerca('.form-actions .add-btn', form), 'aggiungi ' + b.nome);
        });
    }

    private campo(root: ParentNode, selettore: string, i: number) {
        const el = tutti(selettore, root)[i];
        if (!el) throw new Error('Campo assente ' + selettore + ' ' + i);
        return el as HTMLInputElement;
    }

    /** Uno dei bonus pronti, per posto: benedizione, armatura mistica, eroismo ai tiri salvezza, eroismo all'attacco. */
    pronto(chiave: 'bless' | 'mageArmor' | 'heroismSaves' | 'heroismAttack') {
        const nome = this.t('buff.preset.' + chiave);
        return this.finestra(tutti('.survival-action-btn')[2], 'Aggiungi bonus', async m => {
            await attendi(() => !!m.querySelector('.buff-preset-card'), 'bonus pronti');
            await this.premi(tutti('.buff-preset-card', m).find(c => testo(c.querySelector('.preset-name')) === nome), nome);
        });
    }
    nomePronto = (chiave: string) => this.t('buff.preset.' + chiave);

    async togliBonus(nome: string) {
        await this.premi(this.cerca('.remove-effect-btn', this.carta(nome)), 'togli ' + nome);
    }

    // ---------- Effetti della libreria ----------

    private nomeEffetto(nome: string) {
        const def = getEffectLibrary().find(e => e.name === nome);
        if (!def) throw new Error('Effetto assente dalla libreria ' + nome);
        return this.lingua === 'it' ? effectNameIt(def) ?? def.name : def.name;
    }

    /** Cerca l'effetto per nome inglese, sceglie rango e opzioni nei menu e lo attiva. */
    effetto(nome: string, { rango, scelte = [] }: { rango?: number; scelte?: string[] } = {}) {
        const mostrato = this.nomeEffetto(nome);
        return this.finestra(tutti('.survival-action-btn')[2], 'Aggiungi effetto', async m => {
            await attendi(() => tutti('.buff-tab', m).length === 4, 'schede dei bonus');
            await this.premi(tutti('.buff-tab', m)[3], 'effetti');
            await this.scrivi(this.cerca('.effect-library-search', m) as HTMLInputElement, mostrato);
            await this.premi(tutti('.effect-library-row', m).find(r => testo(r.querySelector('.preset-name')) === mostrato), mostrato);
            const menu = tutti('.effect-library-controls select', m) as HTMLSelectElement[];
            if (rango !== undefined) await this.scrivi(menu.shift()!, String(rango));
            for (const [i, s] of scelte.entries()) await this.scrivi(menu[i], s);
            await this.premi(this.cerca('.effect-library-detail .add-btn', m), 'attiva ' + mostrato);
        });
    }

    async togliEffetto(nome: string) {
        const carte = tutti('.library-effect-card').filter(c => testo(c.querySelector('.effect-name')) === this.nomeEffetto(nome));
        if (carte.length !== 1) throw new Error('Carte dell’effetto «' + nome + '»: ' + carte.length);
        await this.premi(this.cerca('.remove-effect-btn', carte[0]), 'togli ' + nome);
    }

    // ---------- Difesa ----------

    async resistenza(tipo: string, valore: number) {
        await this.scheda('defense');
        const apri = tutti('.tab-content .header-btn').find(b => testo(b.parentElement).includes(this.t('defense.resistances')));
        await this.finestra(apri, 'Aggiungi resistenza', async m => {
            await this.scrivi(this.cerca('#resistance-type', m) as HTMLSelectElement, tipo);
            await this.scrivi(this.cerca('#resistance-value', m) as HTMLInputElement, String(valore));
            await this.premi(tutti('.modal-actions .btn-secondary', m)[0], 'aggiungi resistenza');
        });
    }

    /** Toglie la prima resistenza scritta a mano con questo tipo e valore. */
    async togliResistenza(tipo: string, valore: number) {
        await this.scheda('defense');
        const riga = tutti('.resistances-list .resistance-item:not(.weakness-item)').find(r => r.querySelector('.remove-btn')
            && testo(r.querySelector('.resistance-type')) === this.t('damage.' + tipo) && testo(r.querySelector('.resistance-value')) === String(valore));
        await this.premi(riga && this.cerca('.remove-btn', riga), 'togli resistenza ' + tipo);
    }

    /** Il valore che conta della resistenza: il più alto fra le righe mostrate senza una condizione accanto. */
    async resistenzaMostrata(tipo: string) {
        await this.scheda('defense');
        const valori = tutti('.resistances-list .resistance-item:not(.weakness-item):not(.conditional)')
            .filter(r => testo(r.querySelector('.resistance-type')) === this.t('damage.' + tipo)).map(r => numero(testo(r.querySelector('.resistance-value'))));
        return Math.max(0, ...valori);
    }

    /** Come sopra per le debolezze, che la scheda ricava dagli effetti: non si scrivono a mano. */
    async debolezzaMostrata(tipo: string) {
        await this.scheda('defense');
        const valori = tutti('.resistances-list .weakness-item:not(.conditional)')
            .filter(r => testo(r.querySelector('.resistance-type')) === this.t('defense.weakness') + ' ' + this.t('damage.' + tipo))
            .map(r => numero(testo(r.querySelector('.resistance-value'))));
        return Math.max(0, ...valori);
    }

    // ---------- Livello, turni, riposo ----------

    async livello(verso: 1 | -1) {
        await this.premi(tutti('.level-btn')[verso === 1 ? 1 : 0], 'livello ' + verso);
    }

    async inizioTurno() { await this.premi(tutti('.turn-controls button')[0], 'inizio turno'); }
    async fineTurno() { await this.premi(tutti('.turn-controls button')[1], 'fine turno'); }
    async fineIncontro() {
        await this.premi(this.cerca('.turn-controls-encounter'), 'fine incontro');
        await this.premi(this.cerca('.turn-controls-confirm'), 'conferma fine incontro');
    }

    private riposo(tab: 0 | 1, dentro: (m: HTMLElement) => Promise<void>) {
        return this.finestra(tutti('.survival-action-btn')[0], 'Riposo', async m => {
            await this.premi(tutti('.modal-tab', m)[tab], 'scheda del riposo');
            await dentro(m);
        });
    }
    riposa = () => this.riposo(1, m => this.premi(this.cerca('.rest-action-btn.success', m), 'riposo lungo'));
    /** L'ultimo pulsante del riposo breve: Rifocalizzare viene dopo Curare Ferite. */
    rifocalizza = () => this.riposo(0, m => this.premi(tutti('.rest-section .rest-action-btn.primary', m)[1], 'rifocalizza'));
    /** CD 15 e successo sono già scelti: resta da scrivere quanto è uscito ai dadi. */
    curaFerite = (dadi: number) => this.riposo(0, async m => {
        await this.scrivi(this.cerca('#treat-wounds-roll', m) as HTMLInputElement, String(dadi));
        await this.premi(tutti('.rest-section .rest-action-btn.primary', m)[0], 'cura ferite');
    });

    // ---------- Incantesimi ----------

    private async sottoscheda(quale: 'classe' | 'focalizzazione') {
        await this.scheda('spells');
        const tab = quale === 'classe' ? tutti('.subtab-btn')[0] : tutti('.subtab-btn').find(b => testo(b) === this.t('tabs.focusSpells'));
        if (!tab) throw new Error('Sottoscheda assente: ' + quale + ' fra ' + tutti('.subtab-btn').map(testo).join(', '));
        if (!tab.classList.contains('active')) await this.premi(tab, quale);
    }

    /** Il gruppo di un rango, aperto se era chiuso. */
    private async rango(r: number) {
        await this.sottoscheda('classe');
        const titolo = this.cerca(`[data-testid="rank-${r}"]`);
        if (titolo.getAttribute('aria-expanded') !== 'true') await this.premi(titolo, 'apri rango ' + r);
        return this.cerca(`[data-testid="rank-${r}"]`).closest<HTMLElement>('.spell-level-group')!;
    }
    private async lancio(r: number) { return this.cerca('.spell-cast-btn:not(.spell-summon-btn)', await this.rango(r)) as HTMLButtonElement; }
    async lancia(r: number) { await this.premi(await this.lancio(r), 'lancia di rango ' + r); }
    puoLanciare = async (r: number) => !(await this.lancio(r)).disabled;

    /** I contatori «2/3» di ogni rango. */
    async slot() {
        await this.sottoscheda('classe');
        return Object.fromEntries(tutti('.spell-level-group').flatMap(g => {
            const r = /^rank-(\d+)$/.exec(g.querySelector('[data-testid^="rank-"]')?.getAttribute('data-testid') ?? '')?.[1];
            const conto = g.querySelector('[data-testid="slot-count"]');
            return r && conto ? [[r, testo(conto)]] : [];
        })) as Record<string, string>;
    }

    private async lancioFuoco() {
        await this.sottoscheda('focalizzazione');
        return this.cerca('.spell-cast-btn.focus-spell') as HTMLButtonElement;
    }
    async lanciaFuoco() { await this.premi(await this.lancioFuoco(), 'lancia con un punto focalizzazione'); }
    puoLanciareFuoco = async () => !(await this.lancioFuoco()).disabled;
    async focalizzazione() {
        await this.sottoscheda('focalizzazione');
        return { punti: tutti('.focus-point-icons .focus-icon.available').length, max: tutti('.focus-point-icons .focus-icon').length };
    }

    // ---------- Risorse ----------

    async nuovaRisorsa(nome: string, max: number, quando: 'daily' | 'per-encounter') {
        await this.scheda('resources');
        await this.premi(this.cerca('.tab-content .panel-header-actions .btn-primary'), 'aggiungi risorsa');
        const m = this.cerca('[data-modal-overlay]');
        await this.scrivi(this.campo(m, 'input[type="text"]', 0), nome);
        await this.scrivi(this.campo(m, 'input[type="number"]', 0), String(max));
        await this.scrivi(this.cerca('select', m) as HTMLSelectElement, quando);
        await this.premi(tutti('button', m).at(-1), 'conferma risorsa');
        if (document.querySelector('[data-modal-overlay]')) throw new Error('La finestra della risorsa resta aperta');
    }
    private cartaRisorsa(nome: string) {
        const carta = tutti('.resource-card').find(c => testo(c.querySelector('.resource-name')) === nome);
        if (!carta) throw new Error('Risorsa assente ' + nome);
        return carta;
    }
    async risorsa(nome: string, verso: 1 | -1) {
        await this.scheda('resources');
        await this.premi(tutti('.resource-btn', this.cartaRisorsa(nome))[verso === 1 ? 1 : 0], nome + ' ' + verso);
    }
    async risorse(nomi: string[]) {
        await this.scheda('resources');
        return Object.fromEntries(nomi.map(n => [n, testo(this.cartaRisorsa(n).querySelector('.resource-value'))]));
    }

    // ---------- Oggetti ----------

    /** Il nome a schermo di un'arma, un'armatura, uno scudo o un oggetto, dal nome inglese dei dati. */
    nomeOggetto(nome: string) {
        const o = [getWeapons, getArmor, getShields, getGear].flatMap(f => f() as { name: string; nameIt?: string }[]).find(x => x.name === nome);
        if (!o) throw new Error('Oggetto assente dai dati ' + nome);
        return localizedName(o, this.lingua);
    }

    /** Cerca nel catalogo per nome e preme «Dai», che non spende monete. */
    private async catalogo(apri: HTMLElement | undefined, nome: string, tab?: 0 | 1 | 2) {
        const mostrato = this.nomeOggetto(nome);
        await this.finestra(apri, 'catalogo', async m => {
            if (tab !== undefined && !tutti('.filter-tab', m)[tab].classList.contains('active')) await this.premi(tutti('.filter-tab', m)[tab], 'scheda del catalogo');
            await this.scrivi(this.cerca('.browser-filters input[type="text"]', m) as HTMLInputElement, mostrato);
            const riga = tutti('.equipment-list-item,.weapon-list-item', m).find(r => testo(r.querySelector('.equipment-item-name,.weapon-item-name')) === mostrato);
            await this.premi(riga, mostrato);
            await this.premi(this.cerca('.give-btn,.give-weapon-btn', m), 'dai ' + mostrato);
        });
    }

    async prendi(nome: string) {
        await this.scheda('gear');
        await this.catalogo(this.cerca('.tab-content .header-btn'), nome, 2);
    }
    private riga(nome: string) { return tutti('.gear-item').find(r => testo(r.querySelector('.gear-name')) === this.nomeOggetto(nome)); }
    async quantita(nome: string, verso: 1 | -1) {
        await this.scheda('gear');
        const riga = this.riga(nome);
        await this.premi(riga && this.cerca(verso === 1 ? '.quantity-btn.plus' : '.quantity-btn.minus', riga), nome + ' ' + verso);
    }
    /** Quanti ne restano nello zaino: un oggetto finito sparisce, cioè zero. */
    async zaino(nomi: string[]) {
        await this.scheda('gear');
        return Object.fromEntries(nomi.map(n => {
            const riga = this.riga(n);
            return [n, riga ? numero(testo(riga.querySelector('.quantity-value'))) : 0];
        }));
    }
    /** Mette o toglie l'investitura. */
    async investi(nome: string) {
        await this.scheda('gear');
        const riga = this.riga(nome);
        await this.premi(riga && this.cerca('.invest-toggle-btn', riga), 'investitura ' + nome);
    }

    // ---------- Armatura, scudo, armi ----------

    private async posto(i: 0 | 1) {
        await this.scheda('defense');
        return tutti('.equipment-slot')[i];
    }
    /** Chi ha già un'armatura prima se la toglie. */
    async indossa(nome: string) {
        if ((await this.posto(0)).querySelector('.unequip-btn')) await this.togliArmatura();
        await this.catalogo(this.cerca('.equip-btn', await this.posto(0)), nome, 0);
    }
    async togliArmatura() { await this.premi(this.cerca('.unequip-btn', await this.posto(0)), 'togli armatura'); }
    async imbraccia(nome: string) { await this.catalogo(this.cerca('.equip-btn', await this.posto(1)), nome, 1); }
    async alzaScudo() { await this.premi(this.cerca('.raise-shield-btn', await this.posto(1)), 'alza lo scudo'); }
    async pfScudo(delta: -5 | -1 | 5) {
        const p = await this.posto(1);
        await this.premi(delta === 5 ? this.cerca('.hp-btn.repair', p) : tutti('.hp-btn.damage', p)[delta === -1 ? 0 : 1], 'PF dello scudo ' + delta);
    }
    async scudo() {
        const p = await this.posto(1);
        const [, pf, max] = /(\d+)\/(\d+)/.exec(testo(p.querySelector('.shield-hp-header'))) ?? [];
        return pf === undefined ? undefined
            : { pf: Number(pf), max: Number(max), rotto: !!p.querySelector('.status-badge.broken'), alzato: !!p.querySelector('.raise-shield-btn.raised') };
    }

    async prendiArma(nome: string) {
        await this.scheda('weapons');
        await this.catalogo(this.cerca('.tab-content .weapons-panel .panel-header .header-btn:last-of-type'), nome);
    }
    private cartaArma(nome: string) {
        const carta = tutti('.tab-content .weapon-card').find(c => c.querySelector('.weapon-name')?.getAttribute('title') === this.nomeOggetto(nome));
        if (!carta) throw new Error('Arma assente ' + nome);
        return carta;
    }
    /** Da una mano a due e viceversa. */
    async presa(nome: string) {
        await this.scheda('weapons');
        await this.premi(this.cerca('.two-hand-toggle', this.cartaArma(nome)), 'cambia presa ' + nome);
    }
    async riponi(nome: string) {
        await this.scheda('weapons');
        await this.premi(this.cerca('.stow-weapon-btn', this.cartaArma(nome)), 'riponi ' + nome);
    }
    /** Dallo zaino alla mano: si apre l'oggetto e si preme «Impugna». */
    async impugna(nome: string) {
        await this.scheda('gear');
        await this.finestra(this.riga(nome), nome, m => this.premi(this.cerca('.restore-btn', m), 'impugna ' + nome));
    }

    // ---------- Rune ----------

    private async incidi(apri: HTMLElement, nome: string, fondamentali: string[], proprieta?: string) {
        await this.finestra(apri, 'opzioni ' + nome, async m => {
            const menu = tutti('select.option-select', m) as HTMLSelectElement[];
            for (const [i, v] of fondamentali.entries()) await this.scrivi(menu[i], v);
            if (proprieta) {
                const nomeRuna = localizedName(PROPERTY_RUNES[proprieta], this.lingua);
                const carta = tutti('.property-rune-card', m).find(x => testo(x.querySelector('.rune-name')) === nomeRuna);
                await this.premi(carta, 'runa ' + proprieta);
            }
            // Altri pulsanti dello stesso stile aggiungono danni e tratti: «Salva» è l'ultimo
            await this.premi(tutti('.give-btn', m).at(-1), 'salva ' + nome);
        });
    }
    /** Potenziamento da 0 a 3, colpo `none`, `striking`, `greaterStriking`…; `proprieta` è l'id della runa: premuta, si mette o si toglie. */
    async runeArma(nome: string, potenza: number, colpo: string, proprieta?: string) {
        await this.scheda('weapons');
        await this.incidi(this.cerca('.weapon-options-btn', this.cartaArma(nome)), nome, [String(potenza), colpo], proprieta);
    }
    /** La scheda include il danno elementale nel Colpo quando il giocatore spunta la runa su quell'arma. */
    async attivaRuna(nome: string, id: string) {
        const runa = localizedName(PROPERTY_RUNES[id], this.lingua);
        const voce = tutti('.elemental-rune-toggle', this.cartaArma(nome)).find(x => x.title === runa);
        const spunta = voce?.querySelector<HTMLInputElement>('input[type=checkbox]');
        if (!spunta) throw new Error('Runa assente su ' + nome + ': ' + runa);
        if (!spunta.checked) await this.premi(spunta, 'attiva ' + runa);
    }
    async runeArmatura(potenza: number, resilienza: number) {
        await this.incidi(this.cerca('.options-btn', await this.posto(0)), 'armatura', [String(potenza), resilienza ? String(resilienza) : 'none']);
    }

    // ---------- Bacchette, pergamene, bastoni ----------

    private chiaveBacchetta?: string;

    /** Apre l'oggetto nello zaino e sceglie l'incantesimo che contiene. */
    async contiene(nome: string, incantesimo: string) {
        await this.scheda('gear');
        const id = getSpells().find(s => s.name === incantesimo)!.id;
        await this.finestra(this.riga(nome), nome, async m => {
            this.chiaveBacchetta = m.querySelector<HTMLElement>('[data-testid="wand-config"]')?.dataset.instanceKey;
            await this.scrivi(this.cerca('[data-testid="wand-config"] select,[data-testid="scroll-config"] select', m) as HTMLSelectElement, id);
        });
    }
    /** La riga dei lanci sparisce anche se la bacchetta è distrutta. Controlla la stessa copia nello zaino. */
    async statoBacchetta(nome: string) {
        await this.scheda('gear');
        const riga = this.riga(nome);
        if (!riga) return 'assente';
        let esito = 'integra';
        await this.finestra(riga, nome, async m => {
            const scheda = this.cerca('[data-testid="wand-config"]', m);
            if (!this.chiaveBacchetta || scheda.dataset.instanceKey !== this.chiaveBacchetta) {
                esito = 'copia diversa';
                return;
            }
            const stato = scheda.querySelector('[data-testid="wand-state"]');
            if (testo(stato).includes(this.t('wand.destroyed'))) esito = 'distrutta';
            else if (testo(stato).includes(this.t('wand.broken'))) {
                const ripristina = stato?.querySelector('button');
                esito = ripristina && !ripristina.disabled && testo(ripristina) === this.t('wand.restore') ? 'rotta' : 'non riparabile';
            }
        });
        return esito;
    }
    private async innati() {
        await this.scheda('spells');
        const tab = tutti('.subtab-btn').find(b => testo(b) === this.t('tabs.innateSpells'));
        if (!tab?.classList.contains('active')) await this.premi(tab, 'incantesimi innati e da oggetto');
    }
    private async rigaOggetto(nome: string) {
        await this.innati();
        return tutti('.item-granted-spells .spell-row').find(r => testo(r).includes(this.nomeOggetto(nome)));
    }
    private async tasto(riga: HTMLElement | undefined, id: string, nome: string) {
        await this.premi(riga && this.cerca(`[data-testid="${id}"]`, riga), nome);
    }
    async lanciaDa(nome: string) { await this.tasto(await this.rigaOggetto(nome), 'item-spell-cast', 'lancia da ' + nome); }
    async sovraccarica(nome: string) { await this.tasto(await this.rigaOggetto(nome), 'wand-overcharge-button', 'sovraccarica ' + nome); }
    async bacchettaRotta(nome: string) { await this.tasto(await this.rigaOggetto(nome), 'wand-broken', 'prova riuscita di ' + nome); }
    /** I lanci che restano, come li scrive la riga («1/1»), e se «Lancia» risponde. `undefined`: niente da lanciare. */
    async lanciDi(nome: string) {
        const riga = await this.rigaOggetto(nome);
        const tasto = riga?.querySelector<HTMLButtonElement>('[data-testid="item-spell-cast"]');
        return tasto ? { usi: testo(riga!.querySelector('.spell-row-uses')), lancia: !tasto.disabled } : undefined;
    }

    async preparaBastone() {
        await this.innati();
        await this.premi(this.cerca('[data-testid="staff-prepare"]'), 'prepara il bastone');
    }
    private async rigaBastone(incantesimo: string) {
        await this.innati();
        const s = getSpells().find(x => x.name === incantesimo)!;
        return tutti('[data-testid="staff-spell-row"]').find(r => testo(r.querySelector('.spell-name-text')).startsWith(localizedName(s, this.lingua)));
    }
    /** `slot`: una carica e uno slot, come può chi lancia senza preparare. */
    async lanciaDalBastone(incantesimo: string, slot = false) {
        await this.tasto(await this.rigaBastone(incantesimo), slot ? 'staff-cast-slot' : 'staff-cast', incantesimo + ' dal bastone');
    }
    /** Quali dei due comandi rispondono: con le cariche, con una carica e uno slot. */
    async dalBastone(incantesimo: string) {
        const riga = await this.rigaBastone(incantesimo);
        const acceso = (id: string) => { const b = riga?.querySelector<HTMLButtonElement>(`[data-testid="${id}"]`); return !!b && !b.disabled; };
        return { cariche: acceso('staff-cast'), slot: acceso('staff-cast-slot') };
    }
    /** Le cariche «3/4», o `undefined` se oggi il bastone non è preparato. */
    async cariche() {
        await this.innati();
        return /\d+\/\d+/.exec(testo(this.cerca('[data-testid="staff-charges"]')))?.[0];
    }

    // ---------- Lettura ----------

    /** La Velocità in piedi della testata, in piedi. In italiano è scritta in metri: 1,5 ogni 5 piedi. */
    velocita() {
        const riga = tutti('.desktop-topbar .physical-stat').find(x => testo(x.querySelector('.physical-label')) === this.t('stats.speed'));
        const [, n, unita] = /^([\d.,]+)\s*(\D+?)(?:,|$)/.exec(testo(riga?.querySelector('.physical-value'))) ?? [];
        if (!n) throw new Error('Velocità assente dalla testata');
        const valore = Number(n.replace(',', '.'));
        return /^m/.test(unita) ? valore / 1.5 * 5 : valore;
    }
    /** La taglia della testata, col nome inglese. */
    taglia() {
        const mostrata = testo(this.cerca('.desktop-topbar .physical-stat .physical-value'));
        return ['tiny', 'small', 'medium', 'large', 'huge'].find(k => this.t('pets.size.' + k) === mostrata) ?? mostrata;
    }

    /** Tutto ciò che la scheda mostra in testa, nella colonna di combattimento, fra le carte attive e, se è aperta, nella scheda delle armi. */
    leggi(): Vista {
        const valori: Record<string, number> = {};
        const uno = (chiave: string, el: Element | null | undefined) => { if (el) valori[chiave] = numero(testo(el)); };
        uno('ac', document.querySelector('.survival-header .ac-value'));
        uno('pf', document.querySelector('.survival-header .hp-current'));
        uno('maxHP', document.querySelector('.survival-header .hp-max'));
        const temp = document.querySelector('.survival-header .hp-temporary');
        valori.temporaryHP = temp ? numero(testo(temp).replace(/[()]/g, '')) : 0;
        const ts = tutti('.survival-header .save-value');
        for (const [i, k] of ['fortitude', 'reflex', 'will'].entries()) uno(k, ts[i]);
        uno('perception', document.querySelector('.combat-column .perception-value'));
        uno('classDC', document.querySelector('.combat-column .class-dc-display .dc-value'));
        for (const riga of tutti('.combat-column .skill-item')) {
            const nome = testo(riga.querySelector('.skill-name'));
            // Fuori dalle sedici abilità ci sono solo le Sapienze, col nome scritto nella lingua della scheda
            uno('skill:' + (this.abilita.get(nome) ?? slug(nome).replace(/-lore$/, '') + '-lore'), riga.querySelector('.skill-modifier'));
        }
        uno('livello', document.querySelector('.level-display-value .progress-value'));
        for (const carta of tutti('.tab-content .weapon-card')) {
            const nome = this.cerca('.weapon-name', carta).getAttribute('title') ?? '';
            // «+12/+8/+4»: il primo attacco, poi quanto tolgono il secondo e il terzo
            const attacchi = testo(carta.querySelector('.attack-bonus-value')).split('/').map(numero);
            valori['attack:' + nome] = attacchi[0];
            attacchi.slice(1).forEach((a, i) => { valori[`map:${nome}:${i + 2}`] = attacchi[0] - a; });
            // Le icone sostituiscono le parole nella riga. Leggere il tipo mostrato accanto a ciascun dado.
            const formula = this.cerca('.damage-value', carta).cloneNode(true) as HTMLElement;
            for (const icona of tutti('.damage-type-icon', formula)) icona.replaceWith(icona.title);
            const danno = testo(formula);
            valori['damage:' + nome] = fissoDelDanno(danno);
            const [, dadi, facce] = /^(\d+)d(\d+)/.exec(danno)!;
            valori['dice:' + nome] = Number(dadi);
            valori['faces:' + nome] = Number(facce);
            // Stessa chiave di stratoArma. Anche un secondo dado o un dado rimasto dopo la rimozione è uno scarto.
            const extra = danno.replace(/\s/g, '').replace(/fuoco/g, 'fire').match(/[+-]\d+d\d+[a-z-]*/gi) ?? [];
            extra.forEach((termine, i) => { valori[`componente:${nome}:${i}:${termine}`] = 1; });
        }

        const condizioni: Record<string, number | true> = {};
        for (const carta of tutti('.active-effects-list .active-effect-card.condition:not(.granted-condition):not(.death-signal):not(.oracle-curse-condition)')) {
            const nome = testo(carta.querySelector('.effect-name'));
            const s = this.condizioni.find(c => c.nome === nome)?.slug ?? nome;
            if (s in condizioni) throw new Error('Condizione mostrata due volte: ' + s);
            const valore = carta.querySelector('.condition-value-control span');
            condizioni[s] = valore ? numero(testo(valore)) : true;
        }
        const portate = tutti('.active-effects-list .granted-condition .effect-name').map(e => {
            const riga = testo(e);
            const trovate = this.condizioni.filter(c => riga.startsWith(c.nome)).sort((a, b) => b.nome.length - a.nome.length);
            return trovate[0]?.slug ?? riga;
        });
        const bonus = Object.fromEntries(tutti('.active-effects-list .active-effect-card.buff:not(.library-effect-card)').map(carta => {
            const durata = carta.querySelector('.effect-info .effect-duration');
            return [testo(carta.querySelector('.effect-name')), durata ? numero(testo(durata).replace(/r$/, '')) : null];
        }));
        const effetti = tutti('.active-effects-list .library-effect-card .effect-name').map(e => {
            const def = getEffectLibrary().find(d => this.nomeEffetto(d.name) === testo(e));
            return def?.name ?? testo(e);
        });
        return { valori, condizioni, portate, bonus, effetti, morto: !!document.querySelector('.death-signal') };
    }

    /** Il testo intero della scheda: a effetti spenti deve essere quello di partenza, anche dove l'atteso non sa giudicare un numero. */
    fotografia() {
        return ['.desktop-topbar', '.combat-column', '.survival-header', '.active-effects-list', '.tab-content'].map(s => testo(document.querySelector(s)));
    }
}
