/**
 * Numeri di base di un PG a un livello, dalle sole scelte (oracolo.md §1). Ogni misura porta la regola che la produce.
 * Fonti: Player Core (PC) p. 19 aumenti, p. 400-406 competenza, CA, TS, Colpi; classi.ts per le tabelle di classe.
 */
import { ABILITA, caratteristicaAbilita } from './abilita';
import { ABILITA_BACKGROUND, CATEGORIE, conOracolo, dadiFurtivo, gradiClasse, PF_STIRPE, SENZA_TABELLA, senzaClasse, specializzazione, TABELLE, VELOCITA_STIRPE, type Categoria } from './classi';
import { grezzo } from './datiGrezzi';
import { copre, mascheraGrezzo, mascheraTalento, type Schema, type StatoPG } from './maschera';
import { applicaStrato, dadoDueMani, dormienteCopre, runeSantificate, schemiColpo, stratoArma, stratoArmatura, type Dormiente, type Ignote, type Strato } from './oggetti';
import { dannoASegno, modificatoreDanno, opzioniAttacco, opzioniDanno, propulsiva, senzaDannoDiretto, type Contesto } from './profili';
import { variazioni } from './situazioni';
import { CARATTERISTICHE, type Arma, type Caratteristica, type Esito, type Grado, type Scelte } from './tipi';

/** Il pugno (PC p. 277, tabella «Unarmed Attacks»): 1d4 contundenti, agile, accurato, non letale, senz'armi */
export const PUGNO: Arma = { nome: 'fist', categoria: 'unarmed', dado: 4, tratti: ['agile', 'finesse', 'nonlethal', 'unarmed'], tipoDanno: 'bludgeoning' };

/**
 * Modificatori dagli aumenti (PC p. 19): ogni aumento dà +1; da +4 in su ne servono due (aumento parziale).
 * Al 1° nessun modificatore supera +4.
 */
export function modificatori(s: Scelte, livello: number): Record<Caratteristica, number> {
    const mod = Object.fromEntries(CARATTERISTICHE.map(c => [c, 0])) as Record<Caratteristica, number>;
    const parziale = Object.fromEntries(CARATTERISTICHE.map(c => [c, false])) as Record<Caratteristica, boolean>;
    const applica = (gruppo: readonly Caratteristica[]) => {
        for (const c of gruppo) {
            if (mod[c] < 4) mod[c]++;
            else if (parziale[c]) { mod[c]++; parziale[c] = false; } else parziale[c] = true;
        }
    };
    const a = s.aumenti;
    // Il difetto della stirpe toglie 1 e si applica con gli aumenti del 1° (PC p. 19, «Attribute Flaws»)
    for (const c of a.difetti ?? []) mod[c]--;
    applica([...a.stirpe, ...a.background, a.classe, ...a.liberi]);
    for (const l of Object.keys(a.livelli).map(Number).sort((x, y) => x - y)) if (l <= livello) applica(a.livelli[l]);
    return mod;
}

/** Bonus di competenza (PC p. 400): 0 se non addestrato, altrimenti livello + 2/4/6/8 */
export const bonusCompetenza = (grado: Grado, livello: number) => grado === 0 ? 0 : livello + 2 * grado;

type Gradi = Record<Categoria, { grado: Grado; fonte: string }>;

/** Talenti modellati dal manuale. Gli altri passano dalla maschera. */
const MODELLATI: Record<string, string> = {
    'canny-acumen': 'Canny Acumen (PC p. 253): esperto in un TS o Percezione, maestro al 17°',
    'armor-proficiency': 'Armor Proficiency (PC p. 252): addestrato nella categoria successiva, esperto dal 13°',
    toughness: 'Toughness (PC p. 263): PF massimi + livello',
    'incredible-initiative': 'Incredible Initiative (PC p. 256): +2 di circostanza all’iniziativa',
    'elven-instincts': 'Elven Instincts (Lost Omens Character Guide): +2 di circostanza all’iniziativa con Percezione',
    fleet: 'Fleet (PC p. 256): Velocità + 5 piedi',
    'untrained-improvisation': 'Untrained Improvisation (PC p. 264): competenza da non addestrato = livello −2, −1 dal 5°, livello dal 7°',
    // Modellato dopo il confronto (bard-06): prima era mascherato, poi la regola con predicato lo ha esposto.
    'eclectic-skill': 'Eclectic Skill (PC p. 103-104, Bardo 8°): competenza da non addestrato = livello',
    // Questi danno solo un altro talento, che il PG salva come voce propria (con la sua maschera).
    'natural-ambition': 'Natural Ambition (PC p. 64): un talento di classe di 1° livello',
    'general-training': 'General Training (PC p. 64): un talento generale di 1° livello',
    'ancestral-paragon': 'Ancestral Paragon (PC p. 252): un talento di stirpe di 1° livello',
    'advanced-general-training': 'Advanced General Training: un talento generale fino al 7° livello',
};

function talentiAl(s: Scelte, livello: number) {
    return s.talenti.filter(t => t.livello <= livello).sort((a, b) => a.livello - b.livello);
}

function gradiAl(s: Scelte, livello: number): Gradi {
    const g = gradiClasse(s.classe, s.sottoclasse, livello);
    for (const t of talentiAl(s, livello)) {
        if (t.slug === 'canny-acumen') {
            const scelta = Object.values(t.scelte ?? {}).join(' ');
            const cat = (['fortitude', 'reflex', 'will', 'perception'] as const).find(k => scelta.includes(k));
            if (!cat) continue;
            const grado: Grado = livello >= 17 ? 3 : 2;
            if (grado > g[cat].grado) g[cat] = { grado, fonte: MODELLATI['canny-acumen'] };
        }
        if (t.slug === 'armor-proficiency') {
            const cat = (['light', 'medium', 'heavy'] as const).find(k => g[k].grado === 0);
            if (cat) g[cat] = { grado: livello >= 13 ? 2 : 1, fonte: MODELLATI['armor-proficiency'] };
        }
        if (t.slug === 'animal-skin' && g.unarmored.grado < 2) {
            g.unarmored = { grado: 2, fonte: 'Animal Skin (PC2), anche fuori Ira' };
        }
    }
    return g;
}

/**
 * Avenger (War of Immortals): addestrato nell'abilità della divinità (campo `system.skill` del JSON grezzo).
 * Con due abilità vale quella scelta; senza scelta nessuna, e la misura resta all'app.
 */
function abilitaDellaDivinita(s: Scelte): string[] {
    if (s.classe !== 'rogue' || s.sottoclasse !== 'Avenger' || !s.divinita) return [];
    const d = grezzo('deities', s.divinita);
    const abilita = Array.isArray(d?.system.skill) ? (d.system.skill as string[]) : [];
    if (abilita.length === 1) return abilita;
    return s.abilitaDivina && abilita.includes(s.abilitaDivina) ? [s.abilitaDivina] : [];
}

/**
 * Arma prediletta dell'Avenger (War of Immortals, racket Avenger; descrizione grezza di `class-features/avenger.json`):
 * addestrato nell'arma prediletta della divinità (campo `system.weapons` del JSON grezzo), e ogni grado di esperto o più
 * nelle armi semplici o da guerra dato da una capacità di classe vale anche per lei. Per il Ladro semplici e da guerra hanno
 * sempre lo stesso grado (classi.ts), quindi il grado è quello delle armi da guerra. `undefined`: l'arma non è prediletta.
 * `'ignota'`: divinità non scelta, e l'arma avanzata potrebbe esserlo (correttivo 1 della #823, R6).
 */
function prediletta(s: Scelte, arma: Arma): 'si' | 'ignota' | undefined {
    if (s.classe !== 'rogue' || s.sottoclasse !== 'Avenger' || arma.nome === 'fist') return;
    const armi = s.divinita ? grezzo('deities', s.divinita)?.system.weapons : undefined;
    // Il tipo base (`system.baseItem`): la Clockwork Macuahuitl è una macuahuitl (correttivo 2 della #823, R6).
    if (Array.isArray(armi)) return (armi as string[]).includes(arma.base ?? arma.nome) ? 'si' : undefined;
    return arma.categoria === 'advanced' ? 'ignota' : undefined;
}

type Origine = NonNullable<Scelte['origine']>;
const daDati = (cartella: 'ancestries' | 'heritages' | 'backgrounds', slug: string) => {
    const g = grezzo(cartella, slug);
    if (!g) throw new Error(`origine sconosciuta: ${cartella}/${slug}`);
    return g;
};
const vociOrigine = (o: Origine) => [daDati('ancestries', o.stirpe), daDati('heritages', o.retaggio), daDati('backgrounds', o.background)];

/** Abilità e Sapienze fisse: quelle dichiarate dal background e quelle che le regole di retaggio e background addestrano sempre */
export function abilitaOrigine(o: Origine): string[] {
    const [, retaggio, background] = vociOrigine(o);
    const dichiarate = background.system.trainedSkills as { value?: string[]; lore?: string[] } | undefined;
    const dalleRegole = [retaggio, background].flatMap(g => g.system.rules ?? [])
        .filter(r => r.key === 'ActiveEffectLike' && r.value === 1 && !r.predicate)
        .flatMap(r => /^system\.skills\.(\w+)\.rank$/.exec(String(r.path))?.[1] ?? []);
    // Il campo lore di Gladiator e Ruby Phoenix Enthusiast perde una i.
    // Rettificare il nome solo se la description conferma la grafia.
    const sapienze = (dichiarate?.lore ?? []).map(l => {
        const nome = l === 'Gladatorial Lore' && /\bGladiatorial Lore\b/.test(background.system.description?.value ?? '')
            ? 'Gladiatorial Lore' : l;
        return nome.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    });
    return [...dichiarate?.value ?? [], ...sapienze, ...dalleRegole];
}

/** Gradi delle abilità (PC p. 233 e regole degli aumenti di abilità della classe) */
export function gradiAbilita(s: Scelte, livello: number): Record<string, { grado: Grado; fonte: string }> {
    const out: Record<string, { grado: Grado; fonte: string }> = {};
    if (!conOracolo(s.classe)) return out;
    const t = TABELLE[s.classe];
    const addestra = (a: string, fonte: string) => { if (!out[a]) out[a] = { grado: 1, fonte }; };
    for (const a of t.abilitaFisse) addestra(a, 'abilità della classe');
    for (const a of t.abilitaSottoclasse[s.sottoclasse] ?? []) addestra(a, 'abilità della sottoclasse ' + s.sottoclasse);
    for (const a of s.abilitaSottoclasse) addestra(a, 'scelta della sottoclasse');
    for (const a of abilitaDellaDivinita(s)) addestra(a, 'abilità della divinità ' + s.divinita);
    if (s.origine) for (const a of [...abilitaOrigine(s.origine), ...s.origine.abilita]) addestra(a, 'stirpe, retaggio o background');
    else for (const a of ABILITA_BACKGROUND) addestra(a, 'background Tomb Born');
    for (const a of s.abilitaIniziali) addestra(a, 'scelta al 1°');
    for (const [l, nomi] of Object.entries(s.abilitaInt)) if (Number(l) <= livello) for (const a of nomi) addestra(a, 'aumento di Int al ' + l + '°');
    for (let l = 2; l <= livello; l++) {
        const a = s.aumentiAbilita[l];
        if (!a || !t.aumentiAbilita(l)) continue;
        const prima = out[a]?.grado ?? 0;
        // Maestro solo dal 7°, leggendario solo dal 15° (PC, Skill Increases del Ladro e del Bardo). Un aumento salvato oltre il
        // limite non si applica: l'oracolo non conferma ciò che l'app non dovrebbe permettere.
        const massimo = l >= 15 ? 4 : l >= 7 ? 3 : 2;
        if (prima + 1 > massimo) {
            out[a] = { grado: prima as Grado, fonte: `${out[a]?.fonte ?? 'non addestrato'}; aumento al ${l}° oltre il limite (maestro dal 7°, leggendario dal 15°), non applicato` };
            continue;
        }
        out[a] = { grado: (prima + 1) as Grado, fonte: 'aumento di abilità al ' + l + '°' };
    }
    return out;
}

const giudicata = (valore: number, regola: string): Esito => ({ tipo: 'giudicata', valore, regola });

export interface Calcolo {
    esiti: Record<string, Esito>;
    contesto: Contesto;
    mod: Record<Caratteristica, number>;
    /** talenti mascherati: slug → schemi */
    maschere: Record<string, Schema[]>;
    /** la parte di `maschere` che viene dagli oggetti concessi dal talento */
    concesse: Record<string, Schema[]>;
    /** perché un talento maschera tutto: «JSON assente» o le regole che la maschera non sa leggere (Codex R7) */
    perche: Record<string, string[]>;
    /**
     * Oggetti (oggetti.ts): chiavi che valgono 0 se l'app le produce (effetto di una runa incisa che non agisce) e chiavi
     * che l'oracolo non sa giudicare (effetto sconosciuto, ordine dei termini).
     */
    oggetti: { dormienti: Dormiente[]; ignote: Ignote[] };
}

export function calcola(s: Scelte, livello = s.livello): Calcolo {
    const L = livello;
    const mod = modificatori(s, L);
    const g = gradiAl(s, L);
    const t: Pick<typeof TABELLE['bard'], 'pf' | 'magia' | 'velocita'> = conOracolo(s.classe) ? TABELLE[s.classe] : { pf: 0 };
    const talenti = talentiAl(s, L);
    const ha = (slug: string) => talenti.some(x => x.slug === slug);
    const e: Record<string, Esito> = {};
    const inno = s.innoCoraggioso ? 1 : 0;
    const fonteInno = inno ? ' + 1 di stato da Inno di Coraggio (PC p. 370)' : '';
    const prof = (k: Categoria) => bonusCompetenza(g[k].grado, L);

    for (const k of CATEGORIE) e['proficiency:' + k] = giudicata(g[k].grado, g[k].fonte);
    if (!t.magia) for (const k of ['proficiency:spellAttack', 'proficiency:spellDC']) e[k] = { tipo: 'fuori dominio', motivo: 'magia da dedizione non modellata' };

    const stirpe = s.origine && daDati('ancestries', s.origine.stirpe);
    const pfStirpe = s.origine?.retaggio === 'new-moon-sarangay' ? 10 : stirpe ? Number(stirpe.system.hp) : PF_STIRPE.human;
    const passo = stirpe ? Number(stirpe.system.speed) : VELOCITA_STIRPE.human;
    const pf = pfStirpe + (t.pf + mod.con) * L + (ha('toughness') ? L : 0);
    e.maxHP = giudicata(pf, `PF: ${stirpe?.name ?? 'Umano'} ${pfStirpe} + (classe ${t.pf} + Cos) × livello (PC p. 63, ${s.classe})` + (ha('toughness') ? ' + Toughness' : ''));
    e.temporaryHP = giudicata(0, 'a riposo nessun PF temporaneo');
    const velocita = t.velocita && L >= t.velocita.da ? t.velocita.stato : 0;
    e.speed = giudicata(passo + velocita + (ha('fleet') ? 5 : 0), (stirpe ? `Velocità della stirpe ${stirpe.name} ${passo} piedi` : 'Velocità dell’Umano 25 piedi (PC p. 63)') + (ha('fleet') ? ' + Fleet' : '') + (velocita ? ' + Furious Footfalls' : ''));

    const arm = s.armatura;
    const catCA = arm ? arm.categoria : 'unarmored';
    const des = arm ? Math.min(mod.dex, arm.limiteDes) : mod.dex;
    if (!(['unarmored', 'light', 'medium', 'heavy'] as const).some(c => c === catCA)) {
        // Bardature e altre categorie fuori dal Player Core (correttivo 1 della #823, R8): nessuna competenza da leggere.
        e.ac = { tipo: 'fuori dominio', motivo: `categoria d’armatura ${catCA} non modellata` };
    } else {
        const cat = catCA as Categoria;
        // La runa di potenziamento aumenta il bonus d'oggetto dell'armatura (GM Core p. 226): un solo bonus d'oggetto, sommato.
        e.ac = giudicata(10 + des + prof(cat) + (arm ? arm.bonus + (arm.potenza ?? 0) : 0),
            'CA = 10 + Des (limite dell’armatura) + competenza + bonus d’oggetto dell’armatura e del potenziamento (PC p. 271, 404; GMC p. 226); '
            + g[cat].fonte);
    }

    // Runa resiliente (GM Core p. 226): bonus d'oggetto +1/+2/+3 a tutti i TS, l'unico bonus d'oggetto ai TS del PG a riposo.
    const resilienza = arm?.resilienza ?? 0;
    for (const [k, car] of [['fortitude', 'con'], ['reflex', 'dex'], ['will', 'wis'], ['perception', 'wis']] as const) {
        const r = k !== 'perception' ? resilienza : 0;
        e[k] = giudicata(prof(k) + mod[car] + r, `${k}: competenza + ${car} (PC p. 404); ${g[k].fonte}` + (r ? ` + ${r} d’oggetto della runa resiliente (GMC p. 226)` : ''));
    }
    // Entrambi di circostanza. La precedenza a parità di tiro di Elven Instincts non cambia il modificatore.
    const reazione = ha('incredible-initiative') ? 'incredible-initiative' : ha('elven-instincts') ? 'elven-instincts' : undefined;
    const iniziativa = prof('perception') + mod.wis + (reazione ? 2 : 0);
    e.initiative = giudicata(iniziativa, 'iniziativa con Percezione (PC p. 435)' + (reazione ? ' + ' + MODELLATI[reazione] : ''));
    e.classDC = giudicata(10 + mod[s.aumenti.classe] + prof('classDC'), 'CD di classe = 10 + chiave + competenza; ' + g.classDC.fonte);
    if (t.magia) {
        e.spellAttack = giudicata(prof('spellAttack') + mod[t.magia] + inno, 'attacco con incantesimi = competenza + Car (PC p. 403); ' + g.spellAttack.fonte + fonteInno);
        e.spellDC = giudicata(10 + prof('spellDC') + mod[t.magia], 'CD degli incantesimi = 10 + competenza + Car (PC p. 403)');
    } else {
        e.spellAttack = { tipo: 'fuori dominio', motivo: 'magia da dedizione non modellata' };
        e.spellDC = { tipo: 'fuori dominio', motivo: 'magia da dedizione non modellata' };
    }
    e.sneakAttack = giudicata(s.classe === 'rogue' ? dadiFurtivo(L) : 0, s.classe === 'rogue' ? 'Sneak Attack (PC p. 167)' : 'classe senza Attacco Furtivo');

    const abilita = gradiAbilita(s, L);
    // Due bonus di competenza da non addestrato: vale il migliore (PC p. 400, stesso tipo).
    const improvvisa = Math.max(ha('untrained-improvisation') ? (L >= 7 ? L : L >= 5 ? L - 1 : L - 2) : 0, ha('eclectic-skill') ? L : 0);
    for (const a of new Set([...Object.keys(ABILITA), ...Object.keys(abilita)])) {
        const car = caratteristicaAbilita(a);
        if (!car) continue;
        const gr = abilita[a]?.grado ?? 0;
        const bonus = gr ? bonusCompetenza(gr, L) : improvvisa;
        e['training:' + a] = giudicata(gr, abilita[a]?.fonte ?? 'non addestrato');
        const penalita = s.origine?.stirpe === 'android' && ['diplomacy', 'performance'].includes(a) ? 1 : 0;
        const memoria = !gr && s.origine?.stirpe === 'samsaran' ? 1 : 0;
        e['skill:' + a] = giudicata(bonus + mod[car] - penalita + memoria, `${a}: competenza + ${car}`
            + (memoria ? ' + 1 circostanza (Cryptomnesia)' : '')
            + (!gr && improvvisa ? ' + competenza da non addestrato (Untrained Improvisation / Eclectic Skill)' : ''));
    }

    // Armatura: penalità di prova e di Velocità con la Forza minima, Ponderous, rune di proprietà (oggetti.ts). Prima del
    // contesto, perché Encumbered parte dalla Velocità con la penalità (minimo 5 piedi).
    const oggetti: Calcolo['oggetti'] = { dormienti: [], ignote: [] };
    const strato = (st: Strato) => {
        oggetti.ignote.push(...applicaStrato(e, st));
        oggetti.dormienti.push(...st.dormienti);
    };
    const velocitaSenzaArmatura = (e.speed as { valore: number }).valore;
    if (arm) strato(stratoArmatura(arm, mod.str, Object.keys(e).filter(k => k.startsWith('skill:')).map(k => k.slice(6)), velocitaSenzaArmatura));

    const contesto: Contesto = { classe: s.classe, sottoclasse: s.sottoclasse, livello: L, mod, chiave: s.aumenti.classe,
        colpi: s.colpi, velocita: e.speed.tipo === 'giudicata' ? e.speed.valore : velocitaSenzaArmatura, talenti: talenti.map(t => t.slug) };
    for (const [id, arma] of Object.entries(s.colpi)) {
        const pred = prediletta(s, arma);
        const gr = pred === 'si' ? Math.max(g[arma.categoria].grado, 1, g.martial.grado) as Grado : g[arma.categoria].grado;
        const fonteGr = pred === 'si' ? `arma prediletta dell’Avenger (${s.divinita}): grado delle armi da guerra` : arma.categoria;
        const att = Math.max(...opzioniAttacco(arma).map(c => mod[c])) + bonusCompetenza(gr, L) + (arma.potenza ?? 0);
        e['attack:' + id] = giudicata(att + inno, `attacco = competenza (${fonteGr}) + For o Des per accurata + potenziamento (PC p. 402, 282)` + fonteInno);
        if (senzaDannoDiretto(arma)) {
            e['damage:' + id] = giudicata(0, 'nessun tiro di danno diretto');
        } else {
            const extra = dannoASegno(arma);
            if (extra) {
                const fonte = 'danno del Colpo a segno (PC pp. 292, 406–407)';
                e['tipo:' + id + ':' + extra.tipo] = giudicata(1, fonte);
                e['soloExtra:' + id] = giudicata(1, fonte);
                if (extra.dadi && extra.facce) {
                    e['dice:' + id] = giudicata(extra.dadi, fonte);
                    e['faces:' + id] = giudicata(extra.facce, fonte);
                }
            }
            const spec = specializzazione(s.classe, L, gr);
            const opz = opzioniDanno(arma, contesto);
            const fisso = extra?.fisso ?? arma.fisso ?? 0;
            const dan = fisso + modificatoreDanno(arma, contesto, mod) + spec.valore + inno;
            const car = propulsiva(arma) ? 'metà For se positiva (propulsiva, PC p. 282)' : opz.join(' o ') || 'nessuna caratteristica';
            e['damage:' + id] = giudicata(arma.dado || extra?.dadi ? dan : Math.max(1, dan),
                `danno fisso = ${fisso} + ${car} + ${spec.fonte} (PC p. 406)` + fonteInno);
        }
        if (arma.dado) {
            // Two-hand (PC p. 283): impugnata a due mani il dado cambia per tutti i dadi dell'arma.
            const dueMani = arma.dueMani ? dadoDueMani(arma) : undefined;
            e['dice:' + id] = giudicata(1 + (arma.colpo ?? 0), 'dadi dell’arma + runa Poderosa (GMC p. 236)');
            e['faces:' + id] = giudicata(dueMani ?? arma.dado, dueMani ? 'dado a due mani del tratto two-hand (PC p. 283)' : 'dado dell’arma');
        }
        const map = arma.tratti.includes('agile') ? 4 : 5;
        e['map:' + id + ':0'] = giudicata(0, 'primo attacco');
        e['map:' + id + ':1'] = giudicata(-map, 'penalità per attacchi multipli (PC p. 402)' + (map === 4 ? ', agile' : ''));
        e['map:' + id + ':2'] = giudicata(-2 * map, 'penalità per attacchi multipli (PC p. 402)' + (map === 4 ? ', agile' : ''));
        // Rune di proprietà dell'arma: termini di danno aggiunti, limite del potenziamento (oggetti.ts).
        strato(stratoArma(id, arma));
        if (pred === 'ignota') {
            strato({ insiemi: [{ ritocchi: {}, nuove: {}, ignote: { schemi: schemiColpo(id),
                motivo: 'Avenger senza divinità scelta: l’arma avanzata può essere la prediletta, con un altro grado' } }], dormienti: [] });
        }
    }

    // Rune holy e unholy (GMC p. 238-239, righe 13822 e 13876; AoN ID 2842 e 2851): chi ha la santificazione opposta è
    // Indebolito 2 mentre porta o impugna l'arma. L'oracolo non applica la condizione: con la santificazione opposta, o non
    // detta nelle scelte, le misure che Indebolito 2 cambia (PC p. 443) non si giudicano (correttivo 2 della #823, B1).
    const opposta = (r: string) => s.santificazione === undefined || s.santificazione === (r === 'holy' ? 'unholy' : 'holy');
    const contro = [...new Set(Object.values(s.colpi).flatMap(runeSantificate))].filter(opposta);
    if (contro.length) {
        const motivo = `runa ${contro.join(' e ')}: con la santificazione opposta Indebolito 2 mentre porti l’arma (GMC p. 238-239, AoN ID 2842 e 2851)`
            + (s.santificazione ? '' : '; santificazione del PG non nelle scelte');
        const v = variazioni('enfeebled', 2, Object.keys(e), contesto);
        // Anche le variazioni delle condizioni: con Indebolito 2 già attivo Spaventato 2 non cambia Atletica (delle penalità
        // dello stesso tipo vale la peggiore, PC p. 10, riga 615).
        contesto.infiacchitoRune = motivo;
        for (const k of Object.keys(e)) {
            const d = v[k];
            if (e[k].tipo === 'giudicata' && d?.tipo === 'giudicata' && d.valore !== 0) e[k] = { tipo: 'fuori dominio', motivo };
        }
    }

    // Senza la tabella della classe restano i termini dell'arma: tutto il resto dipende da gradi, PF e abilità che non si conoscono.
    if (!conOracolo(s.classe)) for (const k of Object.keys(e)) if (!senzaClasse(k)) e[k] = { tipo: 'fuori dominio', motivo: SENZA_TABELLA };

    // Maschera: misure che un talento non modellato può toccare.
    const maschere: Record<string, Schema[]> = {};
    const concesse: Record<string, Schema[]> = {};
    const perche: Record<string, string[]> = {};
    // Armi predilette della divinità del PG, per `item:deity-favored` (correttivo 3 della #823, R15)
    const armiDivinita = s.divinita ? grezzo('deities', s.divinita)?.system.weapons : undefined;
    const predilette = Array.isArray(armiDivinita) ? (armiDivinita as string[]) : undefined;
    const stato: StatoPG = {
        livello: L, gradi: Object.fromEntries(CATEGORIE.map(k => [k, g[k].grado])), talenti: talenti.map(x => x.slug), modellati: Object.keys(MODELLATI),
    };
    for (const tal of talenti) {
        if (MODELLATI[tal.slug]) continue;
        const { schemi, trovato, ignote, concesse: sue } = mascheraTalento(tal.slug, tal.scelte, s.classe, { colpi: s.colpi, armatura: !!arm, predilette }, stato);
        // Più copie dello stesso talento (Skill Training) sommano le maschere (verifica 1 della #819, R20).
        maschere[tal.slug] = [...new Set([...(maschere[tal.slug] ?? []), ...(trovato ? schemi : ['*'])])];
        concesse[tal.slug] = [...new Set([...(concesse[tal.slug] ?? []), ...sue])];
        const motivi = !trovato ? ['JSON del talento assente'] : ignote;
        if (motivi.length) perche[tal.slug] = [...new Set([...(perche[tal.slug] ?? []), ...motivi])];
    }
    // Le regole di stirpe, retaggio e background si mascherano come quelle di un talento non modellato
    for (const g of s.origine && !s.origine.senzaMaschere ? vociOrigine(s.origine) : []) {
        const nome = g.type + ' ' + g.name;
        const { schemi, ignote, concesse: sue } = mascheraGrezzo(g, s.origine!.scelte, s.classe, { colpi: s.colpi, armatura: !!arm, predilette }, stato);
        maschere[nome] = schemi;
        concesse[nome] = sue;
        if (ignote.length) perche[nome] = ignote;
    }
    for (const k of Object.keys(e)) {
        if (e[k].tipo !== 'giudicata') continue;
        const chi = Object.entries(maschere).filter(([, sc]) => copre(sc, k)).map(([n]) => n);
        if (chi.length) e[k] = { tipo: 'mascherata', motivo: chi.join(', ') };
    }
    contesto.base = Object.fromEntries(Object.entries(e).flatMap(([k, x]) => x.tipo === 'giudicata' ? [[k, x.valore]] : []));
    return { esiti: e, contesto, mod, maschere, concesse, perche, oggetti };
}

/** Esito di una chiave che l'oracolo non ha calcolato */
export function esitoDi(c: Calcolo, chiave: string): Esito {
    const e = c.esiti[chiave];
    if (e) return e;
    const chi = Object.entries(c.maschere).filter(([, sc]) => copre(sc, chiave)).map(([n]) => n);
    if (chi.length) return { tipo: 'mascherata', motivo: chi.join(', ') };
    // Una runa incisa che non agisce (oltre il limite, non adatta all'oggetto): il suo effetto nell'app è uno scarto.
    const dormiente = c.oggetti.dormienti.find(d => dormienteCopre(d, chiave));
    if (dormiente) return giudicata(0, dormiente.regola);
    const ignota = c.oggetti.ignote.find(i => copre(i.schemi, chiave));
    if (ignota) return { tipo: 'fuori dominio', motivo: ignota.motivo };
    // Il confronto interroga anche le chiavi presenti soltanto nell'app. Non richiediamo
    // misure di dadi per una base fissa, ma un dado o delle facce spurie sono uno scarto.
    const dado = /^(?:dice|faces):(.+)$/.exec(chiave);
    if (dado && c.contesto.colpi?.[dado[1]]?.dado === 0) return giudicata(0, 'base fissa senza dadi');
    return { tipo: 'fuori dominio', motivo: 'misura non calcolata dall’oracolo' };
}
