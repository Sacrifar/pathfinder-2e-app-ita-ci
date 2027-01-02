// @vitest-environment node
import { createHash } from 'node:crypto';
import { isDeepStrictEqual } from 'node:util';
import { afterAll, afterEach, beforeAll, expect, it, vi } from 'vitest';
import { builtinEnvironments, type EnvironmentReturn } from 'vitest/environments';
import { skills } from '../../data';
import type { Character } from '../../types';
import { _resetCharacterStorageForTests, CHARACTERS_STORAGE_KEY } from '../../utils/characterStorage';
import { caricaAtteso, caricaEccezioni, confrontaEccezioni, type ClasseAttesa as Classe } from '../atteso.schema';
import { copione, type Azione } from '../banco/azioni';
import { CLASSI_ATTESE } from '../atteso.schema';
import { personaggiDelBanco } from '../banco/classi';
import { perPersonaggio } from '../parte';
import { progresso, registroVoci } from '../progresso';
import { apri, slug } from '../strati/proprieta';
import { costruisci, enLabels, type Passo } from '../strati/scelte';
import { getDeities } from '../../data/deities';
import { confirmAlchemicalCraftingFormula, getAlchemicalCraftingFormulaOptions, getCraftingFormulaItems } from '../../utils/alchemicalCraftingFormulas';
import { prepareCharacterUpdate } from '../../utils/characterUpdate';
import { applyCharacterChoice, getChoiceSlots } from '../../utils/choiceActions';
import { confirmFormulaBookChoice } from '../../utils/craftingFormulaBook';
import { getFeatPlanChoices } from '../../utils/featPlanChoices';
import { chooseEldritchArchetype } from '../../utils/rogueChoices';
import { applySkillTraining, buildSkillTraining, getSkillTrainingOffer, toggleSkillPick } from '../../utils/skillActions';
import { annullaAlPasso, annullaSpeso, rimuovi } from './rimozione';
import { conSottoclasse, origine, scheda, talento } from './scenari';

let dom: EnvironmentReturn;
beforeAll(async () => { dom = await builtinEnvironments['happy-dom'].setup(globalThis, {}); });
afterEach(() => {
    vi.restoreAllMocks();
    _resetCharacterStorageForTests();
    localStorage.removeItem(CHARACTERS_STORAGE_KEY);
});
const COMANDI = ['featActions', 'featSelection', 'characterSelections', 'featPlanChoices', 'skillActions', 'choiceActions', 'alchemicalCraftingFormulas'].map(m => '../../utils/' + m);
afterAll(async () => {
    await dom.teardown(globalThis);
    for (const m of COMANDI) vi.doUnmock(m);
    vi.resetModules();
});

const parti = Number(process.env.CERT_PARTI ?? 1);
const parte = Number(process.env.CERT_PARTE ?? 0);
const tutti = personaggiDelBanco().map(d => ({ ...d, azioni: copione(d.inv.classe, d.pg) }));
const registro = caricaEccezioni().filter(e => e.controllo === 'rimozione' && !e.voce.startsWith('scenario '));

/** La voce del registro è il rilievo intero, per la stessa classe: un campo in più è un rilievo nuovo */
function verifica(classe: Classe, errori: string[], elenco = registro) {
    const { nonDichiarati, superate } = confrontaEccezioni(elenco, 'rimozione', classe, errori);
    return { nuovi: nonDichiarati, superate: superate.map(e => e.id) };
}

/** Tutto speso con i PF a zero, poco speso con Risucchiato, poco speso con PF intermedi: gli stessi di K5 (stato.cert.test.ts) */
const SEMI = [1, 2, 3];
/** Le chiavi che il copione deve provare: un contatore a zero sarebbe un verde vuoto */
const richieste = (classe: Classe, azioni: Azione[], passi: Passo[]) => ['togli', 'svuota', 'scelta',
    // Anche se il copione per errore omette il gesto, le classi con sottoclasse devono provarlo.
    // Guerriero e Guardiano non ne hanno una.
    ...!['fighter', 'guardian'].includes(classe) ? ['sottoclasse'] : [],
    // Una sonda con minimo zero può non trovare sovrapposizioni. Se ha
    // scritto una risposta va comunque provata, come ogni minimo positivo.
    // Nello Spellshot Arcano viene dalla Via, che impone anche la Dedizione: cambiarla toglie entrambe, e la casella non si chiude mai da sola.
    ...azioni.some(a => a.a === 'sostituzioni' && a.minime > 0 && a.nome !== 'Spellshot Dedication') ||
        passi.some(p => p.azione.a === 'sostituzioni' && p.azione.nome !== 'Spellshot Dedication' && !isDeepStrictEqual(p.prima.feats, p.dopo.feats))
        ? ['condizionale'] : []];

it('annulla ogni presa di ogni PG con ogni comando della UI', { timeout: 7200000 }, async () => {
    expect(Number.isInteger(parti) && Number.isInteger(parte) && parte >= 0 && parte < parti).toBe(true);
    const gruppo = tutti.filter((_, i) => i % parti === parte);
    expect(gruppo.length).toBeGreaterThan(0);
    const atteso = caricaAtteso();
    const finito = progresso('rimozione', gruppo.length);
    const { registra, viste } = registroVoci('rimozione');
    const interrotti = await perPersonaggio(gruppo, x => x.pg.id, ({ classe, inv, pg, azioni }) => {
        _resetCharacterStorageForTests();
        localStorage.removeItem(CHARACTERS_STORAGE_KEY);
        const inizio = performance.now();
        const c = costruisci(pg, inv, atteso, classe);
        const meta = performance.now();
        const errori = new Set<string>();
        for (const [nome, esito, chiavi] of [['al passo', () => annullaAlPasso(c), richieste(classe, azioni, c.passi)],
            ...SEMI.map(seme => ['speso, seme ' + seme, () => annullaSpeso(c, seme), ['speso']] as const)] as const) {
            const da = performance.now();
            const { errori: trovati, provati, nonProvati, dettagli } = esito();
            console.warn(pg.id, pg.sottoclasse, nome, JSON.stringify(provati), 'non provati', JSON.stringify(nonProvati),
                Math.round(performance.now() - da) + ' ms', ...dettagli.map(d => '\n    ' + d));
            for (const e of [...trovati, ...chiavi.filter(k => !provati[k]).map(k => 'nessuna prova ' + k)]) errori.add(e);
        }
        console.warn(pg.id, 'costruzione', Math.round(meta - inizio) + ' ms');
        registra(pg.id, classe, errori);
        const { nuovi } = verifica(classe, [...errori]);
        expect.soft(nuovi, pg.id).toEqual([]);
        finito(pg.id, nuovi.length);
    });
    expect.soft(interrotti).toEqual([]);
    // Diviso in parti, lo stesso confronto lo fa finale.mjs sull'unione degli elenchi
    if (parti === 1) for (const classe of CLASSI_ATTESE) expect.soft(verifica(classe, viste(classe)).superate).toEqual([]);
});

it('conserva i 57 copioni del piano, dai quali dipendono i passi provati', () => {
    // I PG vari (vari.ts) stanno in coda alla loro classe e dipendono dalla misura: qui si fermano quelli del piano
    const delPiano = tutti.filter(d => !d.pg.origine && !d.pg.assi);
    expect(delPiano).toHaveLength(57);
    // Rispetto all'impronta storica cambiano solo la sonda facoltativa e le
    // riserve di addestramento della Dedizione del Druido. Giro è provato sotto.
    const attuale = delPiano.map(d => [d.pg.id, d.azioni.map(a => a.a === 'repertorio' ? { ...a, giro: undefined } : a)]);
    expect(createHash('sha256').update(JSON.stringify(attuale)).digest('hex'))
        .toBe('d5bc137e5e7c7e30e6dfe5d0f3524f3c0f78d4a79db4a8686d4e9910941d06f7');
});

it('ogni Bardo parte dal proprio giro di repertorio a tutti i livelli', () => {
    const bardi = tutti.filter(d => d.classe === 'bard');
    expect(bardi).toHaveLength(24);
    for (const [giro, { pg, azioni }] of bardi.entries()) {
        expect(pg.id).toBe('bard-' + String(giro + 1).padStart(2, '0'));
        expect(azioni.filter(a => a.a === 'repertorio'), pg.id).toEqual(
            Array.from({ length: 20 }, (_, i) => ({ a: 'repertorio', livello: i + 1, giro })));
    }
});

it('dichiara un rilievo solo per la sua classe e per intero, e segnala la voce superata', () => {
    const voce = 'togli toughness skills.proficiency';
    const elenco: typeof registro = [{ id: 'prova', classe: 'rogue', controllo: 'rimozione', voce, motivo: 'esempio locale',
        prova: { file: 'src/certificazione/contratti/rimozione.cert.test.ts', test: 'esempio locale' } }];
    expect(verifica('rogue', [voce], elenco)).toEqual({ nuovi: [], superate: [] });
    expect(verifica('bard', [voce], elenco)).toEqual({ nuovi: [voce], superate: [] });
    expect(verifica('rogue', [voce + ',hp'], elenco)).toEqual({ nuovi: [voce + ',hp'], superate: ['prova'] });
    expect(verifica('rogue', [], elenco)).toEqual({ nuovi: [], superate: ['prova'] });
});

// ---------- Prove delle eccezioni: il caso più piccolo, sui comandi veri ----------

/** La Dedizione dell'archetipo del Truffatore Mistico, al 1°, con le sue caselle. Il Druido vuole Saggezza +2, gli altri Carisma +2. */
function truffatore(archetipo: string) {
    const partenza = archetipo === 'druid' ? scheda('rogue', 'racket_eldritch_trickster', ['wis'], [...skills].reverse()) : scheda('rogue', 'racket_eldritch_trickster', ['cha']);
    const c = prepareCharacterUpdate(chooseEldritchArchetype(prepareCharacterUpdate({ ...partenza, level: 1 }), archetipo));
    expect(c.eldritchTricksterArchetype).toBe(archetipo);
    const casella = (x: Character, nome: string) => getFeatPlanChoices(x, enLabels, x.feats.findIndex(f => slug(f.featId) === archetipo + '-dedication'))
        .find(b => b.id.endsWith('-' + nome));
    const scegli = (x: Character, nome: string, valore: string) => prepareCharacterUpdate(casella(x, nome)!.select(x, valore));
    return { c, casella, scegli };
}
const sostituzioni = (nome: string): Azione => ({ a: 'sostituzioni', livello: 1, nome, copia: 0, minime: 1, riservate: [] });
const scelta = (flag: string) => ({ a: 'scelta', livello: 1, scelta: { flag }, copia: 0, riservati: [] }) as unknown as Azione;

/**
 * Le due abilità della sottoscelta già addestrate aprono due scelte sostitutive. Se la prima prende l'abilità di un'altra sottoscelta,
 * passando a quella la seconda non spetta più: la sua casella sparisce.
 */
function secondaSostituzione(archetipo: string, fonte: string) {
    const { c, casella, scegli } = truffatore(archetipo);
    const con = casella(c, fonte)!.options.map(o => scegli(c, fonte, o.value)).find(x => casella(x, 'grantPick_1'))!;
    const trovati = new Set<string>();
    let condizionali = 0;
    for (const { value } of casella(con, 'grantPick_0')!.options) {
        const prima = scegli(con, 'grantPick_0', value);
        const dopo = scegli(prima, 'grantPick_1', casella(prima, 'grantPick_1')!.options.find(o => o.value !== value)!.value);
        const { errori, provati } = annullaAlPasso({ passi: [{ azione: sostituzioni(archetipo + '-dedication'), prima, dopo }] });
        errori.forEach(e => trovati.add(e));
        condizionali += provati.condizionale;
    }
    expect(condizionali).toBeGreaterThan(0);
    return [...trovati];
}

it('la seconda abilità sostitutiva non vale quando il cambio di ordine o di stirpe ne chiude la casella', { timeout: 600000 }, () => {
    for (const [archetipo, fonte] of [['druid', 'druidicOrder'], ['sorcerer', 'bloodline']]) {
        expect.soft(secondaSostituzione(archetipo, fonte), archetipo).toEqual([]);
    }
});

it('la mente e il trucchetto del Sensitivo spariscono al cambio di racket e non tornano con la nuova Dedizione', { timeout: 600000 }, () => {
    const { c, casella, scegli } = truffatore('psychic');
    const conMente = scegli(c, 'consciousMind', casella(c, 'consciousMind')!.options[0].value);
    const conTrucchetto = scegli(conMente, 'psiCantrip', casella(conMente, 'psiCantrip')!.options[0].value);
    const { errori, provati } = annullaAlPasso({ passi: [{ azione: scelta('consciousMind'), prima: c, dopo: conMente },
        { azione: scelta('psiCantrip'), prima: conMente, dopo: conTrucchetto }] });
    const tornata = apri(conSottoclasse('racket_eldritch_trickster')(conSottoclasse('racket_thief')(conTrucchetto)!)!);
    expect(provati.sottoclasse).toBeGreaterThan(0);
    expect.soft(errori).toEqual([]);
    expect(casella(tornata, 'consciousMind')!.value).toBe('');
    expect(tornata.psychicArchetype?.selectedPsiCantrips ?? []).toEqual([]);
});

it('tolto il talento che alza la riserva di focalizzazione, il punto già speso resta speso', { timeout: 600000 }, () => {
    const prima = scheda('bard', 'muse_maestro');
    const presa = talento({ tipo: 'class', livello: 8 }, 'fortissimo-composition');
    const dopo = presa.metti(prima)!;
    expect(dopo.spellcasting!.focusPool!.max).toBe(prima.spellcasting!.focusPool!.max + 1);
    const passi = [{ azione: { a: 'talento', livello: 8, posto: 'class', nome: 'Fortissimo Composition' } as Azione, prima, dopo }];
    // Con ogni comando che lo toglie, sul PG che ha giocato come su quello appena fatto
    for (const seme of SEMI) {
        const { errori, provati } = annullaSpeso({ passi }, seme);
        expect(provati.speso, 'seme ' + seme).toBeGreaterThan(0);
        expect(errori, 'seme ' + seme).toEqual([]);
    }
    expect(annullaAlPasso({ passi }).errori).toEqual([]);
    // Il valore, senza passare dal contratto: 0/2, col talento 1/3, tolto lui di nuovo 0/2
    const punti = (c: Character) => [c.spellcasting!.focusPool!.current, c.spellcasting!.focusPool!.max];
    const vuota = prepareCharacterUpdate({ ...prima, spellcasting: { ...prima.spellcasting!, focusPool: { ...prima.spellcasting!.focusPool!, current: 0 } } });
    const con = presa.metti(vuota)!;
    const senza = prepareCharacterUpdate(rimuovi(con, con.feats.find(f => slug(f.featId) === 'fortissimo-composition')!, true)!);
    expect([vuota, con, senza].map(punti)).toEqual([[0, 2], [1, 3], [0, 2]]);

    // Con due talenti che la alzano «Svuota» li toglie entrambi: il massimo che resta non è quello di prima del passo
    const uno = talento({ tipo: 'class', livello: 8 }, "songbird's-call").metti(scheda('bard', 'muse_zoophonia'))!;
    const secondo = talento({ tipo: 'class', livello: 16 }, 'soothing-ballad').metti(uno)!;
    expect([uno, secondo].map(c => c.spellcasting!.focusPool!.max)).toEqual([2, 3]);
    const due = [{ azione: { a: 'talento', livello: 16, posto: 'class', nome: 'Soothing Ballad' } as Azione, prima: uno, dopo: secondo }];
    for (const seme of SEMI) expect(annullaSpeso({ passi: due }, seme).errori, 'due talenti, seme ' + seme).toEqual([]);
});

it('ciò che la scheda conserva senza usarlo non è un rilievo', { timeout: 600000 }, () => {
    // La tradizione nell'istantanea vuota dello Stregone, e i posti vuoti di choices del Convocatore
    for (const [archetipo, fonte] of [['sorcerer', 'bloodline'], ['summoner', 'eidolonType']]) {
        const { c, casella, scegli } = truffatore(archetipo);
        let condizionali = 0;
        for (const { value } of casella(c, fonte)!.options) {
            const dopo = scegli(c, fonte, value);
            const { errori, provati } = annullaAlPasso({ passi: [{ azione: scelta(fonte), prima: c, dopo }] });
            expect(provati.sottoclasse * provati.scelta, value).toBeGreaterThan(0);
            expect(errori, value).toEqual([]);

            // Tutte le sostituzioni nello stesso passo, come nel copione: la risposta nascosta può stare in mezzo a choices
            let piene = dopo;
            for (const pick of ['grantPick_0', 'grantPick_1', 'grantPick_2']) {
                const libera = casella(piene, pick)?.options.find(o => !Object.values(piene.feats.find(f => slug(f.featId) === archetipo + '-dedication')!.choiceMap ?? {}).includes(o.value));
                if (libera) piene = scegli(piene, pick, libera.value);
            }
            if (piene === dopo) continue;
            const insieme = annullaAlPasso({ passi: [{ azione: sostituzioni(archetipo + '-dedication'), prima: dopo, dopo: piene }] });
            condizionali += insieme.provati.condizionale;
            expect(insieme.errori, value).toEqual([]);
        }
        expect(condizionali, archetipo).toBeGreaterThan(0);
    }
});

// ---------- Le decisioni fuori dai talenti: un passo solo per volta, con le conferme della UI ----------

const testo = (flag: string, fonte: string) => ({ a: 'scelta', livello: 1, copia: 0, riservati: [], scelta: { fonte, flag, valore: null, variante: 0 } }) as Azione;
const DECISIONI: Record<string, () => Passo> = {
    divinità: () => {
        const prima = scheda('bard', 'muse_maestro');
        return { azione: testo('deity', 'Deity'), prima, dopo: prepareCharacterUpdate({ ...prima, deityId: getDeities()[0].id }) };
    },
    lingue: () => {
        const prima = scheda('bard', 'muse_maestro');
        const [posto] = getChoiceSlots(prima, 'languages');
        const dopo = prepareCharacterUpdate(applyCharacterChoice(prima, 'languages', undefined, [posto.options[0]]));
        return { azione: { a: 'lingue', livello: 1 } as Azione, prima, dopo };
    },
    'formula di Alchemical Crafting': () => {
        const prima = talento({ tipo: 'general', livello: 3 }, 'alchemical-crafting').metti(scheda('bard', 'muse_maestro'))!;
        const dopo = prepareCharacterUpdate(confirmAlchemicalCraftingFormula(prima, 0, getAlchemicalCraftingFormulaOptions(prima, 0)[0].id));
        return { azione: testo('testo:formula', 'Alchemical Crafting'), prima, dopo };
    },
    'formula del libro': () => {
        const prima = scheda('bard', 'muse_maestro'), catalogo = getCraftingFormulaItems();
        return { azione: testo('testo:formula', 'Magical Crafting'), prima, dopo: prepareCharacterUpdate(confirmFormulaBookChoice(prima, catalogo[0].id, catalogo)) };
    },
    'addestramento iniziale': () => {
        const prima = origine('bard'), offerta = getSkillTrainingOffer(prima);
        const d = buildSkillTraining(offerta, toggleSkillPick(offerta, offerta.initialPicks, 'Stealth'));
        return { azione: { a: 'addestramento', livello: 1 } as unknown as Azione, prima,
            dopo: prepareCharacterUpdate(applySkillTraining(prima, d.skills, d.manualSkillTraining, d.classSkillChoice)) };
    },
};

it('divinità, lingue, formule e addestramento iniziale si provano davvero, passo per passo', { timeout: 600000 }, () => {
    for (const [nome, passo] of Object.entries(DECISIONI)) {
        const p = passo();
        expect(p.dopo, nome).not.toEqual(p.prima);
        const { errori, provati, nonProvati } = annullaAlPasso({ passi: [p] });
        console.warn(nome, JSON.stringify(provati));
        expect.soft(provati.togli + provati.scelta, nome).toBeGreaterThan(0);
        expect.soft(errori, nome).toEqual([]);
        expect.soft(nonProvati, nome).toEqual({});
    }
});

it('un passo che nessun comando sa annullare si conta, non si salta', { timeout: 300000 }, () => {
    const prima = scheda('bard', 'muse_maestro');
    const { provati, nonProvati } = annullaAlPasso({ passi: [{ azione: { a: 'nuovo', nome: 'x', livello: 1 } as Azione, prima, dopo: { ...prima, chosenLanguages: ['Elven'] } }] });
    expect(Object.values(provati).every(n => n === 0)).toBe(true);
    expect(nonProvati).toEqual({ 'passo nuovo senza comando': 1 });
});

it('livello: il dono del Credo resta identico tornando sotto soglia, una copia in più o alterata è un rilievo', () => {
    const prima = prepareCharacterUpdate({ ...conSottoclasse('doctrine_battle_creed')(origine('cleric'))!, level: 8 });
    const dopo = prepareCharacterUpdate({ ...prima, level: 9 });
    const dono = dopo.feats.find(f => f.featId === 'reactive-strike')!;
    expect(dono.level).toBe(9);
    const passi = [{ azione: { a: 'livello', livello: 9 } as Azione, prima, dopo }];
    const sana = annullaAlPasso({ passi });
    expect(sana.provati.togli).toBeGreaterThan(0);
    expect.soft(sana.errori).toEqual([]);
    expect.soft(annullaSpeso({ passi }, 1).errori).toEqual([]);
    for (const feats of [[...dopo.feats, { ...dono }], dopo.feats.map(f => f === dono ? { ...f, level: 10 } : f)]) {
        const esito = annullaAlPasso({ passi: [{ ...passi[0], dopo: { ...dopo, feats } }] });
        expect(esito.errori.join()).toContain('togli livello');
    }
});

it('livello: resta di proposito la sola Dedizione bloccata del Vendicatore, ogni altro residuo è un rilievo', { timeout: 300000 }, () => {
    const prima = conSottoclasse('racket_avenger')(origine('rogue'))!;
    const dopo = prepareCharacterUpdate({ ...prima, level: 2 });
    const bloccata = dopo.feats.find(f => slug(f.featId) === 'avenger-dedication')!;
    expect(bloccata.level).toBe(2);
    const prova = (scheda: Character) => annullaAlPasso({ passi: [{ azione: { a: 'livello', livello: 2 } as Azione, prima, dopo: scheda }] });
    const sana = prova(dopo);
    expect(sana.provati.togli).toBeGreaterThan(0);
    expect(sana.errori).toEqual([]);
    // Un'altra voce del 2°, anche se la Dedizione l'ha concessa, e la Dedizione stessa se vale già al 1°
    const altra = { featId: 'toughness', level: 2, source: 'bonus' as const, grantedBy: 'avenger-dedication' };
    expect(prova({ ...dopo, feats: [...dopo.feats, altra] }).errori.join()).toContain('togli livello feats[toughness]');
    expect(prova({ ...dopo, feats: dopo.feats.map(f => f === bloccata ? { ...f, level: 1 } : f) }).errori.join()).toContain('feats[avenger-dedication]');
});

it('Quah Bond: cambiato il Quah, l’abilità sostitutiva di prima resta nascosta e non è un rilievo', { timeout: 300000 }, () => {
    const preso = talento({ tipo: 'ancestry', livello: 1 }, 'quah-bond').metti(scheda('rogue', 'racket_thief', [], skills.slice(0, 6)))!;
    const casella = (c: Character, nome: string) => getFeatPlanChoices(c, enLabels, c.feats.findIndex(f => slug(f.featId) === 'quah-bond')).find(b => b.id.endsWith('-' + nome));
    const scegli = (c: Character, nome: string, valore: string) => prepareCharacterUpdate(casella(c, nome)!.select(c, valore));
    // Un Quah con l'abilità già addestrata apre la sostitutiva: un'abilità, oppure una Conoscenza col suo nome
    const aperta = casella(preso, 'quahSkill')!.options.map(o => scegli(preso, 'quahSkill', o.value)).find(c => casella(c, 'grantPick_0'))!;
    const abilita = scegli(aperta, 'grantPick_0', casella(aperta, 'grantPick_0')!.options.find(o => o.value !== 'Lore')!.value);
    const conoscenza = scegli(scegli(aperta, 'grantPick_0', 'Lore'), 'quahLore', 'Dragon Lore');
    for (const dopo of [abilita, conoscenza]) {
        const { errori, provati } = annullaAlPasso({ passi: [{ azione: scelta('quahSkill'), prima: preso, dopo }] });
        expect(provati.scelta).toBeGreaterThan(0);
        expect(errori).toEqual([]);
    }
});

/** Il drago apre la domanda sulla tradizione: chi poi cambia eidolon non deve tenersi la risposta */
function drago() {
    const { c, casella, scegli } = truffatore('summoner');
    const con = casella(c, 'eidolonType')!.options.map(o => scegli(c, 'eidolonType', o.value)).find(x => casella(x, 'eidolonTradition'))!;
    const dopo = scegli(con, 'eidolonTradition', casella(con, 'eidolonTradition')!.options[0].value);
    return [{ azione: scelta('eidolonType'), prima: c, dopo: con }, { azione: scelta('eidolonTradition'), prima: con, dopo }];
}

// ---------- Prove positive: un difetto inventato per ogni chiave ----------

/** Difetti che un PG appena fatto non mostra: il comando cura, regala o si porta via ciò che il gioco ha consumato */
const DI_GIOCO = {
    curato: c => ({ ...c, hitPoints: { ...c.hitPoints, current: c.hitPoints.max } }),
    'condizioni perse': c => ({ ...c, conditions: [] }),
    'slot resi': c => ({ ...c, spellcasting: c.spellcasting && { ...c.spellcasting,
        spellSlots: Object.fromEntries(Object.entries(c.spellcasting.spellSlots).map(([k, s]) => [k, { ...s, used: 0 }])) } }),
    'risorsa resa': c => ({ ...c, customResources: c.customResources?.map(r => ({ ...r, current: r.max })) }),
    'bonus persi': c => ({ ...c, buffs: [] }),
    'mazzo rimescolato': c => ({ ...c, criticalDeck: undefined }),
    'vendita persa': c => ({ ...c, pendingSale: undefined }),
} satisfies Record<string, (c: Character) => Character>;
/** Le riserve sbagliate: il taglio al solo massimo, che ha una chiave sua, e quelle che il taglio non spiega. `prima` è la scheda col talento */
const conPunti = (c: Character, quanti: (max: number) => number): Character => {
    const magie = c.spellcasting!, focus = magie.focusPool!;
    return { ...c, spellcasting: { ...magie, focusPool: { ...focus, current: quanti(focus.max) } } };
};
const DI_FUOCO = {
    'fuoco tagliato': (c, prima) => conPunti(c, max => Math.min(max, prima.spellcasting!.focusPool!.current)),
    'fuoco reso': c => conPunti(c, max => max),
    'fuoco perso': c => conPunti(c, () => 0),
} satisfies Record<string, (c: Character, prima: Character) => Character>;

type Difetto = 'togli' | 'togli dal posto' | 'svuota' | 'sottoclasse' | 'scelta' | 'scelta che cura' | keyof typeof DI_FUOCO | 'condizionale' | 'persa' | 'livello' | 'comando' | 'dipendente' | 'lingua' | 'formula'
    | keyof typeof DI_GIOCO;
let attivo: Difetto | undefined;
let banco: { annulla: typeof annullaAlPasso; speso: typeof annullaSpeso; talento: Passo; risposta: Passo; condizionale: Passo[]; musa: Passo; bardo: Passo; fuoco: Passo };

/** Ricarica i comandi con i difetti spenti. Le schede di prova nascono dagli stessi moduli, prima di accenderne uno. */
async function difettosi() {
    if (banco) return banco;
    vi.resetModules();
    // Resta la voce che il talento tolto aveva concesso
    const orfane = (c: Character, r: Character | null) => r && { ...r, feats: [...r.feats, ...c.feats.filter(f => f.source === 'bonus' && f.grantedBy === 'general-training'
        && !r.feats.some(x => x.featId === f.featId))] };
    // setFeatPlanChoice senza la pulizia delle risposte dipendenti: quelle di prima restano salvate
    const sporche = (c: Character, r: Character): Character => ({ ...r, feats: r.feats.map((f, i) => {
        const vecchio = c.feats[i];
        return vecchio?.featId !== f.featId || !vecchio.choiceMap ? f : { ...f, choiceMap: { ...vecchio.choiceMap, ...f.choiceMap } };
    }) });
    vi.doMock('../../utils/featActions', async originale => {
        const m = await originale<typeof import('../../utils/featActions')>();
        return { ...m, removeFeat: (...a: Parameters<typeof m.removeFeat>) => {
            const r = m.removeFeat(...a);
            if (attivo === 'comando') return null;
            if (attivo === 'togli' || (attivo === 'togli dal posto' && a[1].entryIndex === null)) return orfane(a[0], r);
            // Il comando si porta via anche una scelta che col talento non c'entra, o lascia il valore di un altro livello
            if (attivo === 'persa') return r && { ...r, manualSkillTraining: r.manualSkillTraining?.slice(1) };
            if (attivo === 'livello') return r && { ...r, level: r.level - 1 };
            if (attivo && attivo in DI_GIOCO) return r && DI_GIOCO[attivo as keyof typeof DI_GIOCO](r);
            if (attivo && attivo in DI_FUOCO) return r && DI_FUOCO[attivo as keyof typeof DI_FUOCO](r, a[0]);
            return r;
        } };
    });
    vi.doMock('../../utils/featSelection', async originale => {
        const m = await originale<typeof import('../../utils/featSelection')>();
        return { ...m, clearFeatSlotType: (...a: Parameters<typeof m.clearFeatSlotType>) => attivo === 'svuota'
            ? orfane(a[0], m.clearFeatSlotType(...a)) : m.clearFeatSlotType(...a) };
    });
    vi.doMock('../../utils/characterSelections', async originale => {
        const m = await originale<typeof import('../../utils/characterSelections')>();
        // La nuova musa arriva, il talento della vecchia resta come copia del giocatore
        return { ...m, applyClassSpecializationSelection: (...a: Parameters<typeof m.applyClassSpecializationSelection>) => {
            const r = m.applyClassSpecializationSelection(...a);
            return attivo !== 'sottoclasse' ? r : { ...r, feats: [...r.feats, ...a[0].feats.filter(f => f.grantedBy && !r.feats.some(x => x.featId === f.featId))
                .map(({ grantedBy: _, ...f }) => f)] };
        } };
    });
    vi.doMock('../../utils/featPlanChoices', async originale => {
        const m = await originale<typeof import('../../utils/featPlanChoices')>();
        return { ...m, getFeatPlanChoices: (...a: Parameters<typeof m.getFeatPlanChoices>) => m.getFeatPlanChoices(...a).map(b => ({ ...b,
            select: (c: Character, v: string) => attivo === 'scelta che cura' && b.value ? DI_GIOCO['condizioni perse'](DI_GIOCO.curato(b.select(c, v))) : attivo === 'scelta' ? orfane(c, b.select(c, v))! : attivo === 'dipendente' ? sporche(c, b.select(c, v)) : b.select(c, v) })) };
    });
    vi.doMock('../../utils/choiceActions', async originale => {
        const m = await originale<typeof import('../../utils/choiceActions')>();
        return { ...m, applyCharacterChoice: (...a: Parameters<typeof m.applyCharacterChoice>) => {
            const r = m.applyCharacterChoice(...a);
            return attivo === 'lingua' ? { ...r, chosenLanguages: [...new Set([...r.chosenLanguages ?? [], ...a[0].chosenLanguages ?? []])] } : r;
        } };
    });
    vi.doMock('../../utils/alchemicalCraftingFormulas', async originale => {
        const m = await originale<typeof import('../../utils/alchemicalCraftingFormulas')>();
        return { ...m, confirmAlchemicalCraftingFormula: (...a: Parameters<typeof m.confirmAlchemicalCraftingFormula>) => {
            const r = m.confirmAlchemicalCraftingFormula(...a);
            return attivo === 'formula' ? { ...r, formulas: [...new Set([...r.formulas ?? [], ...a[0].formulas ?? []])] } : r;
        } };
    });
    vi.doMock('../../utils/skillActions', async originale => {
        const m = await originale<typeof import('../../utils/skillActions')>();
        // La risposta della casella che si chiude diventa un addestramento del giocatore
        return { ...m, applySkillTraining: (...a: Parameters<typeof m.applySkillTraining>) => {
            const r = m.applySkillTraining(...a);
            const nascoste = r.feats.flatMap(f => Object.entries(f.choiceMap ?? {}).flatMap(([k, v]) => k.includes('conditionalSkill') ? [v] : []));
            return attivo === 'condizionale' ? { ...r, manualSkillTraining: [...r.manualSkillTraining ?? [], ...nascoste] } : r;
        } };
    });
    const { annullaAlPasso: annulla, annullaSpeso: speso } = await import('./rimozione');
    const s = await import('./scenari');
    const { getFeatPlanChoices } = await import('../../utils/featPlanChoices');
    const { enLabels } = await import('../strati/scelte');
    const { prepareCharacterUpdate } = await import('../../utils/characterUpdate');
    const passo = (azione: unknown, prima: Character, dopo: Character | null): Passo => {
        if (!dopo) throw new Error('Passo di prova rifiutato ' + JSON.stringify(azione));
        return { azione: azione as Azione, prima, dopo };
    };
    const ladro = s.scheda('rogue', 'racket_thief');
    const posto = { tipo: 'ancestry', livello: 1 } as const;
    const preso = s.talento(posto, 'general-training').metti(ladro);
    const risposto = s.talento(posto, 'general-training', 'toughness').metti(ladro);
    // La Dedizione del Bardo (Carisma +2, qui dagli aumenti del 5°) su chi ha già Occultismo apre la casella sostitutiva
    const dedizione = s.talento({ tipo: 'class', livello: 6 }, 'bard-dedication').metti(ladro)!;
    const sostituta = getFeatPlanChoices(dedizione, enLabels).find(b => b.id.includes('conditionalSkill') && !b.value)!;
    const nudo = s.origine('bard');
    const bardo = s.scheda('bard', 'muse_maestro');
    const conUno = s.talento({ tipo: 'class', livello: 8 }, "songbird's-call").metti(s.scheda('bard', 'muse_zoophonia'))!;
    return banco = {
        annulla, speso,
        fuoco: passo({ a: 'talento', livello: 16, posto: 'class', nome: 'Soothing Ballad' }, conUno, s.talento({ tipo: 'class', livello: 16 }, 'soothing-ballad').metti(conUno)),
        bardo: passo({ a: 'talento', livello: 1, posto: 'ancestry', nome: 'General Training' }, bardo, s.talento(posto, 'general-training').metti(bardo)),
        talento: passo({ a: 'talento', livello: 1, posto: 'ancestry', nome: 'General Training' }, ladro, preso),
        risposta: passo({ a: 'scelta', livello: 1, copia: 0, riservati: [], scelta: { fonte: 'General Training', flag: 'feat', valore: 'toughness', variante: 0 } }, preso!, risposto),
        condizionale: [passo({ a: 'sostituzioni', livello: 6, nome: 'Bard Dedication', copia: 0, minime: 1, riservate: [] },
            dedizione, prepareCharacterUpdate(sostituta.select(dedizione, sostituta.options[0].value)))],
        musa: passo({ a: 'specializzazione', livello: 1, nome: 'Maestro' }, nudo, s.conSottoclasse('muse_maestro')(nudo)),
    };
}

/** Verde senza difetto, con almeno una prova. Col difetto è rosso, e solo sotto le chiavi indicate. */
async function positiva(difetto: Difetto, chiavi: string[], passi: (b: typeof banco) => Passo[]) {
    const b = await difettosi();
    const elenco = passi(b);
    attivo = undefined;
    const sano = b.annulla({ passi: elenco });
    expect(sano.errori).toEqual([]);
    for (const k of chiavi) expect(sano.provati[k], k).toBeGreaterThan(0);
    attivo = difetto;
    try {
        const { errori } = b.annulla({ passi: elenco });
        expect([...new Set(errori.map(e => e.split(' ')[0]))].sort()).toEqual([...chiavi].sort());
        return errori;
    } finally { attivo = undefined; }
}

it('speso: un comando che cura, regala o si porta via lo stato di gioco fa diventare rosso il contratto', { timeout: 600000 }, async () => {
    const b = await difettosi();
    const prova = (seme: number) => b.speso({ passi: [b.bardo] }, seme);
    const campi: Record<keyof typeof DI_GIOCO, string> = { curato: 'hitPoints', 'condizioni perse': 'conditions', 'slot resi': 'stato usi slot',
        'risorsa resa': 'customResources','bonus persi': 'buffs', 'mazzo rimescolato': 'criticalDeck', 'vendita persa': 'pendingSale' };
    for (const seme of SEMI) {
        attivo = undefined;
        const sano = prova(seme);
        expect(sano.errori, 'seme ' + seme).toEqual([]);
        // «Rimuovi» dalla riga e dal posto, «Svuota»
        expect(sano.provati.speso).toBe(3);
        for (const [difetto, campo] of Object.entries(campi)) {
            attivo = difetto as Difetto;
            try {
                const { errori } = prova(seme);
                expect.soft(errori.join('\n'), difetto + ' seme ' + seme).toContain(campo);
                // «Svuota» è un altro comando, senza difetto
                for (const e of errori) expect.soft(e, difetto).toMatch(/^speso togli /);
            } finally { attivo = undefined; }
        }
    }
});

it('speso: una risposta cambiata che cura e toglie le condizioni fa diventare rosso il contratto', { timeout: 600000 }, async () => {
    const b = await difettosi();
    // General Training, poi Toughness: la risposta aggiunge la voce, e cambiarla è un comando suo
    const prova = () => b.speso({ passi: [b.risposta] }, 1);
    attivo = undefined;
    expect(prova().errori).toEqual([]);
    attivo = 'scelta che cura';
    try {
        const { errori } = prova();
        expect(errori.join('\n')).toMatch(/conditions.*hitPoints/);
        for (const e of errori) expect.soft(e).toMatch(/^speso scelta /);
    } finally { attivo = undefined; }
});

it('speso: una riserva di focalizzazione tagliata, resa o persa fa diventare rosso il contratto, e il solo taglio ha la sua chiave', { timeout: 600000 }, async () => {
    const b = await difettosi();
    // Tutta spesa: resta 0/2, il taglio lascia 1/2, resa è 2/2. Spesa a metà: resta 1/2, il taglio lascia 2/2, persa è 0/2
    const taglio = 'speso focalizzazione solo tagliata al massimo';
    const altro = expect.stringMatching(/^speso togli .*spellcasting\.focusPool/);
    for (const [difetto, seme, atteso] of [['fuoco tagliato', 1, taglio], ['fuoco tagliato', 2, taglio], ['fuoco reso', 1, altro], ['fuoco perso', 2, altro]] as const) {
        const prova = () => b.speso({ passi: [b.fuoco] }, seme).errori;
        attivo = undefined;
        expect(prova(), difetto + ' seme ' + seme).toEqual([]);
        attivo = difetto;
        try { expect.soft(prova(), difetto + ' seme ' + seme).toEqual([atteso]); }
        finally { attivo = undefined; }
    }
});

it('speso: il residuo di un talento tolto da un PG che ha già giocato fa diventare rosso il contratto', { timeout: 600000 }, async () => {
    const b = await difettosi();
    for (const [difetto, atteso] of [['togli', ['togli']], ['togli dal posto', ['togli']], ['svuota', ['svuota']], ['comando', ['togli']], ['scelta', ['scelta']]] as const) {
        attivo = undefined;
        expect(b.speso({ passi: [b.talento, b.risposta] }, 1).errori, difetto).toEqual([]);
        attivo = difetto;
        try {
            const { errori } = b.speso({ passi: [b.talento, b.risposta] }, 1);
            expect.soft([...new Set(errori.map(e => e.split(' ')[1]))].sort(), difetto).toEqual([...atteso].sort());
        } finally { attivo = undefined; }
    }
});

it('togli: la voce concessa che resta dopo «Rimuovi» fa diventare rosso il contratto', { timeout: 300000 }, async () => {
    const errori = await positiva('togli', ['togli'], b => [b.talento, b.risposta]);
    expect(errori.join()).toContain('general-training');
});

it('togli: basta che il residuo resti dal posto aperto e non dalla riga', { timeout: 300000 }, async () => {
    await positiva('togli dal posto', ['togli'], b => [b.talento, b.risposta]);
});

it('togli: un comando rifiutato è un rilievo, non una prova saltata', { timeout: 300000 }, async () => {
    expect(await positiva('comando', ['togli'], b => [b.talento])).toEqual(['togli general-training comando rifiutato']);
});

it('togli: una scelta altrui persa e un valore di un altro livello sono rilievi, anche nei derivati', { timeout: 300000 }, async () => {
    expect((await positiva('persa', ['togli'], b => [b.talento])).join()).toContain('manualSkillTraining');
    const errori = await positiva('livello', ['togli'], b => [b.talento]);
    expect(errori.join()).toContain('level');
    expect(errori.join()).toContain('derivati.');
});

it('svuota: la voce concessa che resta dopo «Svuota» fa diventare rosso il contratto', { timeout: 300000 }, async () => {
    await positiva('svuota', ['svuota'], b => [b.talento, b.risposta]);
});

it('sottoclasse: il talento della musa lasciata fa diventare rosso il contratto', { timeout: 300000 }, async () => {
    const errori = await positiva('sottoclasse', ['sottoclasse'], b => [b.musa]);
    expect(errori.join()).toContain('lingering-composition');
});

it('scelta: la concessione della risposta precedente fa diventare rosso il contratto', { timeout: 300000 }, async () => {
    const errori = await positiva('scelta', ['scelta'], b => [b.risposta]);
    expect(errori.join()).toContain('toughness');
});

it('condizionale: la tradizione del drago che resta dopo il cambio di eidolon fa diventare rosso il contratto', { timeout: 300000 }, async () => {
    const errori = await positiva('dipendente', ['condizionale'], () => drago().slice(1));
    expect(errori.join()).toContain('summoner-dedication/eidolonTradition');
});

it('togli e scelta: la lingua di prima che resta fa diventare rosso il contratto', { timeout: 300000 }, async () => {
    expect((await positiva('lingua', ['scelta', 'togli'], () => [DECISIONI.lingue()])).join()).toContain('lingua');
});

it('scelta: la formula di prima che resta fa diventare rosso il contratto', { timeout: 300000 }, async () => {
    expect((await positiva('formula', ['scelta'], () => [DECISIONI['formula di Alchemical Crafting']()])).join()).toContain('formula');
});

it('condizionale: la risposta nascosta che continua a contare fa diventare rosso il contratto', { timeout: 300000 }, async () => {
    const errori = await positiva('condizionale', ['condizionale'], b => b.condizionale);
    expect(errori.join()).toContain('bard-dedication/conditionalSkill');
});
