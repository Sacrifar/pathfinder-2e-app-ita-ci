// @vitest-environment happy-dom
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { loadSummonTexts } from '../../utils/summonTexts';
import { localizedName, type PrintLanguage } from '../../utils/printSheet';
import { getSpells, getWeapons } from '../../data';
import { scelteDa } from '../confronto/adattatore';
import { calcola, PUGNO } from '../oracolo/calcola';
import * as condizioni from '../../utils/conditionModifiers';
import * as pf from '../../utils/hpAdjust';
import * as azioni from '../../utils/sheetCharacterActions';
import * as contatori from '../../utils/classResources';
import * as turni from '../../utils/turnEffects';
import * as scudi from '../../utils/shieldStats';
import * as bastoni from '../../utils/staves';
import * as lanciDaOggetto from '../../utils/itemGrantedSpellList';
import * as rune from '../../data/weaponRunes';
import * as danni from '../../utils/damageBreakdown';
import * as migrazione from '../../types/character';
import { ambiente, valori } from './comandi';
import { casiDelPiano, parte, type Caso } from './scheda';
import { Tavolo } from './sequenze';
import { gioca, CONDIZIONI_IN_SEQUENZA, EFFETTI, PUNTI_FERITA, type Giocatore, type Scenario } from './sequenzeScenari';
import { aSorte, DURATE, EQUIPAGGIAMENTO, LIVELLO, LIVELLO_INCANTATORE, MEDICINA, RISORSE, RISORSE_INCANTATORE } from './sequenzeGiornata';
import { MAGIE_ADDOSSO, OGGETTI_MAGICI, RUNE } from './sequenzeOggetti';

vi.mock('../../utils/pwaUpdates', () => ({ pwaUpdates: {
    getSnapshot: () => false, subscribe: () => () => undefined, start() {}, reload: () => Promise.resolve(),
} }));
vi.mock('@3d-dice/dice-box', () => ({ default: class {
    init() { return Promise.reject(new Error('sequenze senza 3D')); }
    clear() {}
    roll() {}
} }));

const prima = valori();

/** Le chiavi della vista che l'oracolo ha ricalcolato da solo, con i Colpi chiamati come li mostra la scheda. */
function giocatore(caso: Caso, livello: number, lingua: PrintLanguage): Giocatore {
    const { pg, azioni } = caso.livelli[livello - 1];
    const { scelte } = scelteDa(caso.classe, azioni, pg);
    const mostrata = (nome: string) => localizedName(getWeapons().find(w => w.name === nome) ?? { name: 'Fist', nameIt: 'Pugno' }, lingua);
    const con: Giocatore['con'] = (l, { armatura, armi = {} } = {}) => {
        const colpi = Object.fromEntries(Object.entries({ Fist: PUGNO, ...armi }).map(([n, a]) => [mostrata(n), a]));
        const { esiti, contesto } = calcola({ ...scelte, ...armatura && { armatura }, colpi }, l);
        const assoluti: Record<string, number> = {};
        const sapienze: number[] = [];
        const ignote: string[] = [];
        for (const [k, e] of Object.entries(esiti)) {
            const map = /^(map:.+):([12])$/.exec(k);
            if (e.tipo !== 'giudicata') {
                // Solo i Colpi delle armi prese: ciò che manca già a mani nude si vede dalla scheda di partenza
                if (map) ignote.push(`${map[1]}:${Number(map[2]) + 1}`);
                else if (/^(attack|damage|dice|faces):/.test(k)) ignote.push(k);
                continue;
            }
            if (/^skill:.+-lore$/.test(k)) sapienze.push(e.valore);
            // La scheda scrive i tre attacchi di seguito: il secondo e il terzo si leggono come differenza dal primo
            else if (map) assoluti[`${map[1]}:${Number(map[2]) + 1}`] = -e.valore;
            else if (/^(ac|fortitude|reflex|will|perception|classDC|maxHP|(skill|attack|damage|dice|faces|componente):.+)$/.test(k)) assoluti[k] = e.valore;
        }
        const resilienza = armatura?.resilienza ?? 0;
        const diOggetto = {
            ac: armatura ? armatura.bonus + (armatura.potenza ?? 0) : 0, fortitude: resilienza, reflex: resilienza, will: resilienza,
            ...Object.fromEntries(Object.entries(armi).map(([n, a]) => ['attack:' + mostrata(n), a.potenza ?? 0])),
        };
        return { contesto, assoluti, sapienze, diOggetto, ignote, casa: l === livello && !armatura && !Object.keys(armi).length };
    };
    const diFocalizzazione = new Set(pg.spellcasting?.focusSpells ?? []);
    const fuocoMax = Math.min(3, getSpells().filter(s => diFocalizzazione.has(s.id) && !s.traits.includes('cantrip')).length);
    return { id: `${caso.id} ${livello}°`, pg, ...con(livello), fuocoMax, con };
}

/**
 * Chi gioca che cosa. Effetti, condizioni e PF dipendono da pochi numeri della scheda (PF, competenze, caratteristiche): bastano livelli
 * lontani, un Ladro robusto e uno fragile, due Bardi e le due lingue. La giornata va a chi ha ciò che serve: gli slot e i punti
 * focalizzazione a un Bardo che può scendere di livello, il resto a un Ladro e a un Bardo. Una riga è una parte del giro.
 */
const TAVOLO = [...EFFETTI, ...CONDIZIONI_IN_SEQUENZA, ...PUNTI_FERITA];
const GIORNATA = [...RISORSE, ...DURATE, ...EQUIPAGGIAMENTO, ...LIVELLO];
const OGGETTI = [...RUNE, ...MAGIE_ADDOSSO];
const SEMI = [11, 23, 37, 41, 59, 67, 73, 89];
const SEME_CON_RICARICA = SEMI.find(s => {
    const nomi = aSorte(s).passi.map(p => p.nome);
    const ricarica = nomi.indexOf('ricarica la pagina');
    return nomi.slice(0, Math.max(0, ricarica)).filter(n => n.startsWith('accendi')).length > nomi.slice(0, Math.max(0, ricarica)).filter(n => n.startsWith('spegni')).length;
})!;
const PARTITE: { id: string; livello: number; lingua: PrintLanguage; scenari: Scenario[] }[] = [
    { id: 'rogue-01', livello: 5, lingua: 'it', scenari: TAVOLO },
    { id: 'bard-01', livello: 1, lingua: 'it', scenari: TAVOLO },
    { id: 'rogue-04', livello: 20, lingua: 'en', scenari: [...TAVOLO, ...MEDICINA] },
    { id: 'bard-04', livello: 13, lingua: 'en', scenari: TAVOLO },
    { id: 'rogue-01', livello: 6, lingua: 'it', scenari: [...GIORNATA, ...SEMI.map(s => aSorte(s))] },
    { id: 'bard-01', livello: 5, lingua: 'en', scenari: [...RISORSE_INCANTATORE, ...LIVELLO_INCANTATORE, ...GIORNATA, ...SEMI.map(s => aSorte(s + 1000))] },
    // Due PG vari, lontani da quelli sopra per stirpe e background: le stesse regole più gli oggetti. Fra i vari sono quelli di cui l'oracolo
    // ricalcola di più (un talento che tocca ogni Colpo lascia le rune senza giudizio)
    { id: 'rogue-41', livello: 9, lingua: 'en', scenari: [...OGGETTI, ...TAVOLO, ...SEMI.slice(4).map(s => aSorte(s + 2000))] },
    { id: 'bard-23', livello: 8, lingua: 'it', scenari: [...OGGETTI, ...OGGETTI_MAGICI, ...RISORSE_INCANTATORE, ...EFFETTI, ...PUNTI_FERITA] },
];

describe('sequenze sulla scheda vera', () => {
    let ripristina: () => void;
    beforeAll(async () => {
        ripristina = ambiente();
        await loadSummonTexts();
    });
    beforeEach(() => {
        vi.stubGlobal('localStorage', new Storage());
        vi.stubGlobal('sessionStorage', new Storage());
        vi.stubGlobal('fetch', () => Promise.reject(new Error('rete spenta')));
    });
    afterAll(() => {
        ripristina();
        vi.unstubAllGlobals();
        vi.doUnmock('../../utils/pwaUpdates');
        vi.doUnmock('@3d-dice/dice-box');
        vi.resetModules();
    });

    // Le prove con l'errore inserito: lo stesso scenario è verde sull'app com'è e rosso, nel passo giusto, con il difetto.
    let ladro: Giocatore;
    let bardo: Giocatore;
    const conDifetto = async (nome: string, guasta: () => { mockRestore(): void }) => {
        const magico = OGGETTI_MAGICI.find(x => x.nome === nome);
        const g = magico ? bardo ??= giocatore(casiDelPiano('bard-23')[0], 8, 'it') : ladro ??= giocatore(casiDelPiano('rogue-01')[0], 5, 'it');
        const s = magico ?? [...TAVOLO, ...GIORNATA, ...OGGETTI, aSorte(SEME_CON_RICARICA)].find(x => x.nome === nome)!;
        expect((await gioca(s, g, 'it')).errori).toEqual([]);
        const spia = guasta();
        try {
            return (await gioca(s, g, 'it')).errori.join('\n');
        } finally {
            spia.mockRestore();
        }
    };

    it('minimo effetti: due bonus dello stesso tipo che si sommano sono rossi al secondo passo', async () => {
        const vero = condizioni.combineSelectedBuffs;
        const errori = await conDifetto('CA: due di stato e uno di circostanza', () => vi.spyOn(condizioni, 'combineSelectedBuffs')
            .mockImplementation((buffs, runa, condizione) => buffs.reduce((n, b) => n + vero([b], 0), vero([], runa, condizione))));
        expect(errori).toContain('2. accendi Egida | ac: 23 ≠ 22');
    });

    it('minimo effetti: un bonus che resta dopo averlo spento è rosso', async () => {
        const errori = await conDifetto('CA: due di stato e uno di circostanza', () => vi.spyOn(azioni, 'removeBuffFromCharacter').mockImplementation(c => c));
        expect(errori).toContain('4. spegni Egida | ac: 23 ≠ 22');
    });

    it('minimo condizioni: Morente tolto senza dare Ferito è rosso', async () => {
        const errori = await conDifetto('Morente tolto a 0 PF lascia Privo di Sensi', () => vi.spyOn(condizioni, 'loseDyingCondition')
            .mockImplementation((elenco, id) => elenco.filter(c => c.id !== id)));
        expect(errori).toContain('4. togli dying | condizione wounded: undefined ≠ 1');
        expect(errori).toContain('condizione unconscious: undefined ≠ true');
    });

    it('minimo PF e difese: il danno che salta i PF temporanei è rosso', async () => {
        const errori = await conDifetto('i temporanei prima, la cura non li tocca', () => vi.spyOn(pf, 'applyHPDelta')
            .mockImplementation(({ current, max, temporary }, delta) => ({ current: Math.max(0, Math.min(max, current + delta)), temporary })));
        expect(errori).toContain('3. danno 5 | pf: 59 ≠ 64');
        expect(errori).toContain('temporaryHP: 7 ≠ 2');
    });

    it('minimo risorse: un uso per incontro che non torna a fine incontro è rosso', async () => {
        const errori = await conDifetto('usi al giorno e per incontro', () => vi.spyOn(contatori, 'restoreEncounterResources').mockImplementation(c => c));
        expect(errori).toContain('5. fine dell’incontro | risorse: {Bacchetta: 1 / 2, Grido: 0 / 1} ≠ {Bacchetta: 1 / 2, Grido: 1 / 1}');
    });

    it('minimo durate: un bonus a round che non cala a inizio turno è rosso', async () => {
        const errori = await conDifetto('un bonus di due round finisce all’inizio del secondo turno dopo', () => vi.spyOn(turni, 'applyTurnStartEffects').mockImplementation(c => c));
        expect(errori).toMatch(/inizio del turno \| /);
    });

    it('minimo equipaggiamento: uno scudo rotto che torna alzato appena riparato è rosso', async () => {
        const errori = await conDifetto('scudo alzato, rotto e riparato', () => vi.spyOn(scudi, 'cannotRaiseHeldShield').mockReturnValue(false));
        expect(errori).toContain('6. ripara lo scudo | ac: 22 ≠ 21');
    });

    it('minimo rune: il potenziamento e la resilienza che si sommano a un altro bonus di oggetto sono rossi', async () => {
        const vero = condizioni.combineItemBonus, attacco = condizioni.combineSelectedBuffs;
        const somma = () => vi.spyOn(condizioni, 'combineItemBonus').mockImplementation((runa, ...resto) => runa + vero(0, ...resto));
        expect(await conDifetto('rune della spada messe, cambiate e tolte con altri bonus di oggetto', () => vi.spyOn(condizioni, 'combineSelectedBuffs')
            .mockImplementation((buffs, runa, condizione) => runa + attacco(buffs, 0, condizione)))).toMatch(/3\. accendi Cote \| attack:Spada Bastarda: \d+ ≠ \d+/);
        expect(await conDifetto('rune dell’armatura: potenziamento e resilienza con un talismano', somma)).toMatch(/3\. accendi Talismano \| (fortitude|reflex|will): \d+ ≠ \d+/);
    });

    it('minimo rune: la runa del colpo che non aggiunge dadi è rossa', async () => {
        const errori = await conDifetto('rune della spada messe, cambiate e tolte con altri bonus di oggetto', () => vi.spyOn(rune, 'getStrikingDiceBonus').mockReturnValue(0));
        expect(errori).toContain('2. spada +1, colpo 1 | dice:Spada Bastarda: 1 ≠ 2');
    });

    it('minimo rune: perdere il dado di fuoco di flaming è rosso anche se i dadi della spada restano', async () => {
        const vero = danni.formatDamageInline;
        const errori = await conDifetto('rune della spada messe, cambiate e tolte con altri bonus di oggetto', () => vi.spyOn(danni, 'formatDamageInline')
            .mockImplementation((...args) => vero(...args).replace(' +1d6 fire', '')));
        expect(errori).toContain('4. spada +2, colpo 1, flaming | componente:Spada Bastarda:0:+1d6fire: undefined ≠ 1');
    });

    it('minimo effetti: Goffo che non arriva con Ingrandire e la Velocità che somma due bonus di stato sono rossi', async () => {
        const vere = condizioni.getEffectiveConditions;
        const errori = await conDifetto('Ingrandire porta Goffo e la taglia, e li riporta via', () => vi.spyOn(condizioni, 'getEffectiveConditions')
            .mockImplementation((...x) => vere(...x).filter(c => condizioni.getConditionSlug(c.id) !== 'clumsy')));
        expect(errori).toContain('1. attiva Enlarge | reflex: ');
        class Somma extends Tavolo {
            accesi = 0;
            override async effetto(...x: Parameters<Tavolo['effetto']>) { await super.effetto(...x); this.accesi++; }
            override velocita() { return super.velocita() + (this.accesi === 2 ? 5 : 0); }
        }
        const { errori: veloci } = await gioca(MAGIE_ADDOSSO[1], ladro, 'it', new Somma(ladro.pg, 'it'));
        expect(veloci.join()).toContain('2. attiva Tailwind | Velocità: 40 ≠ 35');
    });

    it('minimo oggetti che lanciano: bacchetta, pergamena e bastone che non si spendono sono rossi', async () => {
        const fermo = () => vi.spyOn(lanciDaOggetto, 'spendItemGrantedSpell').mockImplementation(c => c);
        expect(await conDifetto('bacchetta: una volta al giorno, sovraccaricata e rotta', fermo)).toContain('2. lancia da Magic Wand (1st-Rank Spell) | lanci: ');
        expect(await conDifetto('pergamena: si consuma e la notte non la rende', fermo)).toContain('2. lancia da Scroll of 1st-rank Spell | lanci: ');
        expect(await conDifetto('bastone: cariche, slot al posto delle cariche, nuova giornata', () => vi.spyOn(bastoni, 'spendStaffCast').mockImplementation(c => c)))
            .toContain('4. Timely Tutor dal bastone | cariche: 4/4 ≠ 2/4');
    });

    it('minimo bacchetta: il successo non deve distruggerla né farla sparire', async () => {
        const esito = lanciDaOggetto.recordWandFlatCheck;
        for (const guasto of ['distrutta', 'assente']) {
            let successi = 0;
            const errori = await conDifetto('bacchetta: una volta al giorno, sovraccaricata e rotta', () =>
                vi.spyOn(lanciDaOggetto, 'recordWandFlatCheck').mockImplementation((c, chiave, risultato) => {
                    if (risultato !== 'success') return esito(c, chiave, risultato);
                    successi++;
                    if (guasto === 'distrutta') return esito(c, chiave, 'failure');
                    return { ...c, equipment: c.equipment.filter(e => (e.instanceId ?? e.id) !== chiave) };
                }));
            expect(successi).toBe(1);
            expect.soft(errori).toContain('6. prova riuscita: è rotta | bacchetta: ' + guasto + ' ≠ rotta');
        }
    });

    it('minimo livello e ricarica: i PF temporanei persi ricaricando sono rossi', async () => {
        const vero = migrazione.migrateCharacter;
        const errori = await conDifetto('ricarica a metà combattimento', () => vi.spyOn(migrazione, 'migrateCharacter').mockImplementation(dati => {
            const c = vero(dati);
            return { ...c, hitPoints: { ...c.hitPoints, temporary: 0 } };
        }));
        expect(errori).toContain('6. ricarica la pagina | Ricaricata, il testo');
    });

    it('minimo a sorte: un bonus raddoppiato dalla ricarica è rosso', async () => {
        const vero = migrazione.migrateCharacter;
        const errori = await conDifetto('seme ' + SEME_CON_RICARICA, () => vi.spyOn(migrazione, 'migrateCharacter').mockImplementation(dati => {
            const c = vero(dati);
            return { ...c, buffs: c.buffs.flatMap(b => [b, { ...b, id: b.id + '-bis' }]) };
        }));
        expect(errori).toContain('ricarica la pagina | Ricaricata, il testo');
    });

    it('minimo: un pezzo di testo rimasto a effetti spenti è rosso anche se i numeri tornano', async () => {
        ladro ??= giocatore(casiDelPiano('rogue-01')[0], 5, 'it');
        class Sporco extends Tavolo {
            fotografie = 0;
            override fotografia() { return super.fotografia().map(x => x + (this.fotografie++ >= 5 ? ' resto' : '')); }
        }
        const { errori } = await gioca(EFFETTI[0], ladro, 'it', new Sporco(ladro.pg, 'it'));
        expect(errori.join('\n')).toContain('fine | testo 0 diverso');
    });

    it('gioca le sequenze sui personaggi della parte', async () => {
        const { CERT_SEQUENZE_PG: solo, CERT_SEQUENZE: nomi = '' } = process.env;
        const filtro = new RegExp(nomi);
        const errori: string[] = [];
        const nonGiudicate = new Set<string>();
        for (const { id, livello, lingua, scenari } of solo ? PARTITE.filter(p => solo.split(',').includes(p.id + '@' + p.livello)) : parte(PARTITE)) {
            const inizio = performance.now();
            const g = giocatore(casiDelPiano(id)[0], livello, lingua);
            const conto = { scenari: 0, passi: 0, comandi: 0, errori: 0 };
            for (const s of scenari.filter(x => filtro.test(x.famiglia + ' ' + x.nome))) {
                const e = await gioca(s, g, lingua);
                // Uno scenario che non fa tutti i suoi passi senza dirlo non ha provato niente
                if (!e.errori.length) expect(e.passi, s.nome).toBe(s.passi.length);
                errori.push(...e.errori.map(x => `${g.id} ${lingua} | ${x}`));
                for (const k of e.nonGiudicate) nonGiudicate.add(`${g.id} ${k}`);
                conto.scenari++;
                conto.passi += e.passi;
                conto.comandi += e.comandi;
                conto.errori += e.errori.length;
            }
            console.error('SEQUENZE ' + JSON.stringify({ pg: g.id, lingua, ...conto, secondi: Math.round((performance.now() - inizio) / 1000) }));
        }
        for (const k of nonGiudicate) console.error('NON GIUDICATA ' + k);
        for (const e of errori) console.error(e);
        expect(errori).toEqual([]);
    });
});

it('ripristina i globali e i moduli', () => {
    valori().forEach((valore, i) => expect(valore, String(i)).toBe(prima[i]));
});
