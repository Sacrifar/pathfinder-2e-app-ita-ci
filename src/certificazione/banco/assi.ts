/**
 * Ciò che varia da un personaggio all'altro fuori dai talenti, per le classi entrate dopo il pilota: l'origine (stirpe, retaggio,
 * background), la divinità con la sua fonte e la sua santificazione, i gruppi d'armi. Il Ladro e il Bardo restano Umani Tomb Born: i loro
 * copioni non cambiano. Tutto si legge dai dati; ciò che non si sa prevedere senza chiedere all'app (scelte dentro stirpe, retaggio e
 * background) resta fuori dalla rotazione e lo dichiara il report.
 */
import { getAncestries, getBackgrounds, getHeritages, getWeapons, type LoadedFeat } from '../../data/pf2e-loader';
import { getDeityData } from '../../data/deities';
import type { AbilityName } from '../../types';
import { ABILITA, type Grado, type Requisito } from './prerequisiti';
import { confronta, sorte } from './seme';

// ---------------------------------------------------------------------------------------------
// Origine
// ---------------------------------------------------------------------------------------------

export interface Origine {
    stirpe: string;
    /** Il tratto dei talenti di stirpe */
    tratto: string;
    retaggio: string;
    background: string;
    /** Il talento di abilità che dà il background */
    talentoBackground: string;
    abilitaBackground: string;
    aumentiStirpe: { fissi: AbilityName[]; liberi: number; difetti: AbilityName[] };
    /** Le due caratteristiche fra cui il background ne fa scegliere una; l'altro incremento è libero */
    aumentiBackground: AbilityName[];
}

type Regole = ReadonlyArray<{ key?: string; path?: string }> | undefined;
/** Una scelta o una concessione nelle regole: il banco non la sa rispondere per un'origine */
const conScelta = (regole: Regole) => (regole ?? []).some(r => r.key === 'ChoiceSet' || r.key === 'GrantItem');
const caratteristiche = (voci: string[]) => voci.filter(b => b !== 'free') as AbilityName[];

/** Il testo non fa scegliere nulla (stesso rilevatore dell'inventario, passato da chi chiama) */
export type SenzaScelte = (html: string) => boolean;

/** Un talento di stirpe che si prende e basta: niente scelte, niente concessioni, niente prerequisiti */
export const talentoSemplice = (f: LoadedFeat, senzaScelte: SenzaScelte): boolean => f.category === 'ancestry'
    && !conScelta(f.rules as Regole) && !f.prerequisites.length && senzaScelte(f.rawDescription ?? f.description);

/**
 * Le origini della rotazione, una per stirpe, prima le stirpi comuni: `resto` divide l'elenco fra le classi, così due classi non usano le
 * stesse. Una stirpe entra se i suoi talenti semplici bastano a riempire i posti.
 */
export function elencoOrigini(
    feats: LoadedFeat[], posti: number[], abilitaVietate: ReadonlySet<string>, resto: number, senzaScelte: SenzaScelte, postiMinimi = 0,
): Origine[] {
    const semplici = feats.filter(f => talentoSemplice(f, senzaScelte));
    const perNome = new Map(feats.map(f => [f.id, f]));
    const perId = new Map(feats.map(f => [f.rawId, f]));
    // Esaurita la metà assegnata alla classe si continua dall'altra, prima di ripetere una voce.
    const rotazione = <T>(elenco: T[]) => {
        const proprie = elenco.filter((_, i) => i % 2 === resto);
        return proprie.concat(elenco.filter((_, i) => i % 2 !== resto).slice(0, Math.max(0, postiMinimi - proprie.length)));
    };
    const stirpi = rotazione(getAncestries().filter(a => a.name !== 'Human' && !conScelta(a.rules as Regole) && a.boosts.length >= 2)
        .map(a => ({
            a, tratto: a.name.toLowerCase().replace(/ /g, '-'),
            // un retaggio che addestra un'abilità cambierebbe i conti del piano: resta fuori dalla rotazione
            retaggi: getHeritages().filter(h => h.ancestrySlug === a.name.toLowerCase().replace(/ /g, '-') && !conScelta(h.rules as Regole)
                && !(h.rules as Regole ?? []).some(r => r.path?.startsWith('system.skills.')) && senzaScelte(h.description)
                // «one cantrip from the occult spell list»: quale, lo sceglie il giocatore anche se il testo non dice «choose»
                && !/\bone (?:\w+ )?cantrip\b/i.test(h.description))
                .sort((x, y) => sorte(1, x.name) - sorte(1, y.name)),
        }))
        .filter(({ tratto, retaggi }) => retaggi.length && posti.every((livello, i) =>
            semplici.filter(f => f.level <= livello && f.traits.some(t => t.toLowerCase() === tratto)).length > i))
        .sort((x, y) => Number(x.a.rarity !== 'common') - Number(y.a.rarity !== 'common') || sorte(1, x.a.name) - sorte(1, y.a.name)));
    const background = getBackgrounds().flatMap(b => {
        const dato = b.featIds.length === 1 ? perNome.get(b.featIds[0]) ?? perId.get(b.featIds[0]) : undefined;
        const semplice = b.rarity === 'common' && !b.rules?.length && b.trainedSkills.length === 1 && b.loreOptions.length === 1
            && !b.skillChoices.length && caratteristiche(b.boosts).length === 2 && b.boosts.includes('free')
            && dato && !conScelta(dato.rules as Regole) && senzaScelte(dato.rawDescription ?? dato.description)
            // la frase sui due incrementi c'è in tutti e la gestisce `aumentiBackground`
            && senzaScelte(b.description.replace(/Choose two (?:attribute|ability) boosts\.[^.]*\./i, ''));
        const abilita = b.trainedSkills[0]?.toLowerCase();
        return semplice && !abilitaVietate.has(abilita) && (ABILITA as readonly string[]).includes(abilita)
            ? [{ b, abilita, talento: dato!.name }] : [];
    }).sort((x, y) => sorte(1, x.b.name) - sorte(1, y.b.name) || confronta(x.b.name, y.b.name));
    // le abilità a turno: il primo background di ogni abilità, poi il secondo
    const giri = new Map<string, number>();
    const inGiro = rotazione(background.map(x => {
        const giro = giri.get(x.abilita) ?? 0;
        giri.set(x.abilita, giro + 1);
        return { ...x, giro };
    }).sort((x, y) => x.giro - y.giro));
    return stirpi.map(({ a, tratto, retaggi }, i): Origine => {
        const { b, abilita, talento } = inGiro[i % inGiro.length];
        return {
            stirpe: a.name, tratto, retaggio: retaggi[0].name, background: b.name, talentoBackground: talento, abilitaBackground: abilita,
            aumentiStirpe: { fissi: caratteristiche(a.boosts), liberi: a.boosts.filter(x => x === 'free').length, difetti: a.flaws as AbilityName[] },
            aumentiBackground: caratteristiche(b.boosts),
        };
    });
}

const ATTRIBUTI: AbilityName[] = ['str', 'dex', 'con', 'int', 'wis', 'cha'];
const gruppi = <T>(voci: T[], quanti: number): T[][] => (quanti === 0 ? [[]]
    : voci.flatMap((v, i) => gruppi(voci.slice(i + 1), quanti - 1).map(g => [v, ...g])));

export interface AumentiIniziali { chiave: AbilityName; stirpe: AbilityName[]; background: AbilityName[]; liberi: AbilityName[] }

/**
 * Gli incrementi di 1° di un'origine che danno i minimi richiesti; `null` se non ce ne sono. Fra quelli validi vince chi ha la chiave più
 * alta, poi Costituzione, Destrezza e Saggezza.
 */
export function aumentiDellOrigine(o: Origine, chiave: AbilityName, minimi: Record<string, number>): AumentiIniziali | null {
    let migliore: { punti: number; esito: AumentiIniziali } | undefined;
    const libereStirpe = ATTRIBUTI.filter(a => !o.aumentiStirpe.fissi.includes(a));
    const peso: Record<AbilityName, number> = { str: 1, dex: 3, con: 4, int: 0, wis: 2, cha: 0 };
    for (const sceltaStirpe of gruppi(libereStirpe, o.aumentiStirpe.liberi)) {
        const stirpe = [...o.aumentiStirpe.fissi, ...sceltaStirpe];
        for (const primo of o.aumentiBackground) for (const secondo of ATTRIBUTI) {
            if (secondo === primo) continue;
            for (const liberi of gruppi(ATTRIBUTI, 4)) {
                const tutti = [chiave, ...stirpe, primo, secondo, ...liberi];
                const valore = (a: AbilityName) => tutti.filter(x => x === a).length - Number(o.aumentiStirpe.difetti.includes(a));
                // con Intelligenza negativa le abilità iniziali sarebbero meno di quelle che il piano programma
                if (valore('int') < 0 || Object.entries(minimi).some(([a, m]) => valore(a as AbilityName) < m)) continue;
                const punti = valore(chiave) * 100 + ATTRIBUTI.reduce((n, a) => n + valore(a) * peso[a], 0);
                if (!migliore || punti > migliore.punti) migliore = { punti, esito: { chiave, stirpe, background: [primo, secondo], liberi } };
            }
        }
    }
    return migliore?.esito ?? null;
}

// ---------------------------------------------------------------------------------------------
// Divinità
// ---------------------------------------------------------------------------------------------

export type Fonte = 'heal' | 'harm';
export type Santita = 'holy' | 'unholy' | 'none';

/** La divinità di un Chierico con ciò che il giocatore sceglie di lei */
export interface Profilo {
    dio: string;
    /** L'abilità divina; `sceltaAbilita` se la divinità ne ha due */
    abilita: string;
    sceltaAbilita: boolean;
    fonte: Fonte;
    /** La divinità dà entrambe le fonti: si sceglie */
    doppia: boolean;
    santita: Santita;
    /** La divinità lascia scegliere se santificarsi */
    sceltaSantita: boolean;
    armi: string[];
    armaSemplice: boolean;
    domini: string[];
    alternativi: string[];
}

/** Che cosa chiede alla divinità un prerequisito. Un oggetto vuoto è sempre vero per un Chierico («you follow a deity») */
export interface RichiestaDivina {
    fonte?: Fonte | 'qualsiasi';
    doppia?: true;
    /** 'qualsiasi' richiede una santificazione, mentre il campo assente ammette anche 'none'. */
    santita?: Exclude<Santita, 'none'> | 'qualsiasi';
    dio?: string;
    armaSemplice?: true;
    alternativi?: true;
}

let profiliLetti: { dati: unknown; profili: Profilo[] } | undefined;

/** Ogni divinità con ogni fonte e ogni santificazione che ammette. Fuori chi non ha fonte, abilità, domini o arma */
export function profiliDivini(): Profilo[] {
    const dati = getDeityData();
    if (profiliLetti?.dati === dati) return profiliLetti.profili;
    const categoria = new Map(getWeapons().map(w => [w.name.toLowerCase(), w.category]));
    const profili = dati.filter(d => d.remaster && d.category === 'deity' && d.font !== 'none').flatMap(d => {
        const armi = (d.weapons ?? []).map(w => w.name);
        if (!armi.length || !d.skills?.length || (d.domains?.length ?? 0) < 2) return [];
        const fonti: Fonte[] = d.font === 'both' ? ['heal', 'harm'] : [d.font as Fonte];
        const s = d.sanctification;
        // nei dati nessuna divinità obbliga a una santificazione lasciandone due fra cui scegliere
        const santita: Santita[] = !s ? ['none'] : s.modal === 'must' ? s.what : [...s.what, 'none'];
        return fonti.flatMap(fonte => santita.map((x): Profilo => ({
            dio: d.name, abilita: [...d.skills!].sort(confronta)[0], sceltaAbilita: d.skills!.length > 1, fonte, doppia: d.font === 'both',
            santita: x, sceltaSantita: s?.modal === 'can', armi,
            armaSemplice: armi.every(a => ['simple', 'unarmed'].includes(categoria.get(a.toLowerCase()) ?? '')),
            domini: d.domains ?? [], alternativi: d.alternateDomains ?? [],
        })));
    });
    profiliLetti = { dati, profili };
    return profili;
}

/** `fonteSua`: la dottrina tiene la fonte divina (Battle Creed la sostituisce con la fonte da battaglia) */
export function dioSoddisfa(p: Profilo, r: RichiestaDivina, fonteSua: boolean): boolean {
    return (!r.fonte || (fonteSua && (r.fonte === 'qualsiasi' || r.fonte === p.fonte)))
        && (!r.doppia || p.doppia)
        && (!r.santita || (r.santita === 'qualsiasi' ? p.santita !== 'none' : p.santita === r.santita))
        && (!r.dio || r.dio.toLowerCase() === p.dio.toLowerCase())
        && (!r.armaSemplice || p.armaSemplice)
        && (!r.alternativi || p.alternativi.length > 0);
}

// ---------------------------------------------------------------------------------------------
// Prerequisiti specifici della classe
// ---------------------------------------------------------------------------------------------

const divino = (chiede: RichiestaDivina): Requisito => ({ tipo: 'divino', chiede });
const talento = (nome: string): Requisito => ({ tipo: 'talento', nome });

/**
 * Le frasi che il lettore generale lascia ignote, a elenco chiuso. Le frasi di prima della Remaster («evil alignment», «good-aligned deity»)
 * usano la santificazione solo per scegliere un PG plausibile. Nessun verdetto sull’allineamento (D11).
 */
const sotto = (nome: string): Requisito => ({ tipo: 'sottoclasse', nome: nome.toLowerCase() });
const unoDi = (...nomi: string[]): Requisito => ({ tipo: 'oppure', alternative: nomi.map(sotto) });
const addestrato = (nome: string): Requisito => ({ tipo: 'abilita', abilita: [nome], grado: 'trained' });

const FRASI: Record<string, Array<[RegExp, (m: RegExpExecArray) => Requisito]>> = {
    barbarian: [
        [/^(\w+ instinct)(?: or untamed order)?$/i, m => sotto(m[1])],
        [/^an instinct that allows you to change your additional damage from Rage to a different damage type$/i,
            () => unoDi('Dragon Instinct', 'Elemental Instinct', 'Spirit Instinct', 'Decay Instinct')],
        [/^(?:Acute Scent|low-light vision) or scent$/i, () => talento('Acute Scent')],
        [/^trained in Medicine or Tian Xia Lore$/i, () => addestrato('medicine')],
        // Armatura media e Tempra esperta sono competenze iniziali della classe.
        [/^trained in Acrobatics and medium armor$/i, () => addestrato('acrobatics')],
        [/^expert in Fortitude saves$/i, () => ({ tipo: 'privilegio', nome: 'expert fortitude', livello: 1 })],
        [/^Come and Get Me$/i, () => talento('Come and Get Me')],
    ],
    sorcerer: [
        [/^(?:bloodline th(?:at|e) grants )?((?:arcane|divine|occult|primal)(?: or occult)?) spells$/i,
            m => ({ tipo: 'tradizione', ammesse: m[1].toLowerCase().split(' or ') })],
        [/^a familiar$/i, () => talento('Familiar')],
        [/^counterspell$/i, () => talento('Counterspell (Spontaneous)')],
        [/^(\w+ Evolution) or (\w+ Evolution)$/i, m => ({ tipo: 'oppure', alternative: m.slice(1).map(talento) })],
        [/^ability to cast focus spells$/i, () => ({ tipo: 'privilegio', nome: 'bloodline spells', livello: 1 })],
        [/^dispel magic in your spell repertoire$/i, () => sotto('Bloodline: Imperial')],
        [/^you follow a (?:good-aligned )?deity(?: or patron)?$/i, () => ({ tipo: 'culto' })],
        [/^a bloodline (?:based on a specific type of creature|that corresponds with a creature trait)$/i,
            () => unoDi(...['Angelic', 'Demonic', 'Diabolic', 'Draconic', 'Fey', 'Genie', 'Undead', 'Aberrant'].map(n => 'Bloodline: ' + n))],
    ],
    cleric: [
        [/^(?:you follow a deity|divine spells|divine font|Embodiment of Balance or Cleric)$/i, m =>
            divino(/font/i.test(m[0]) ? { fonte: 'qualsiasi' } : {})],
        [/^harmful font or healing font$/i, () => divino({ fonte: 'qualsiasi' })],
        [/^healing font$/i, () => divino({ fonte: 'heal' })],
        [/^harmful font$/i, () => divino({ fonte: 'harm' })],
        [/^cleric with a negative font, oracle of bones, or necromancer wizard$/i, () => divino({ fonte: 'harm' })],
        [/^deity that allows clerics to have both fonts$/i, () => divino({ doppia: true })],
        [/^holy or unholy trait$/i, () => divino({ santita: 'qualsiasi' })],
        [/^(?:holy|you follow a good-aligned deity)$/i, () => divino({ santita: 'holy' })],
        [/^(?:unholy|evil alignment)$/i, () => divino({ santita: 'unholy' })],
        [/^worshipper of (.+)$/i, m => divino({ dio: m[1] })],
        [/^deity with a simple or unarmed attack favored weapon$/i, () => divino({ armaSemplice: true })],
        [/^(trained|expert) (?:with|in) your deity's favou?red weapon$/i, m => ({ tipo: 'armaDivina', grado: m[1].toLowerCase() as Grado })],
        [/^warpriest doctrine$/i, () => ({ tipo: 'sottoclasse', nome: 'warpriest' })],
        [/^(?:ability to cast focus spells|one or more domain spells)$/i, () => talento('Domain Initiate')],
        [/^(?:able|ability) to (?:permanently )?create or control undead$/i, () => talento('Command Undead')],
    ],
    ranger: [
        [/^(?:an |horse )?animal companion$/i, () => talento('Animal Companion (Ranger)')],
        [/^animal feature warden spell$/i, () => talento('Advanced Warden')],
        [/^warden spells$/i, () => talento('Initiate Warden')],
        // Armatura media fra le competenze iniziali del Ranger.
        [/^trained in Acrobatics and medium armor$/i, () => ({ tipo: 'abilita', abilita: ['acrobatics'], grado: 'trained' })],
    ],
    wizard: [
        [/^a familiar$/i, () => talento('Familiar')],
        [/^counterspell$/i, () => talento('Counterspell (Prepared)')],
        [/^(focus pool|curriculum spells)$/i, m => ({ tipo: 'privilegio', nome: m[1].toLowerCase(), livello: 1 })],
        [/^Druid Dedication or Wizard Dedication$/i, () => ({ tipo: 'archetipo', talenti: ['Druid Dedication'] })],
    ],
    fighter: [
        [/^trained in Acrobatics and medium armor$/i, () => ({ tipo: 'abilita', abilita: ['acrobatics'], grado: 'trained' })],
        // il Guerriero è esperto in Tempra dal 1° (Player Core, «Initial Proficiencies»)
        [/^expert in Fortitude saves$/i, () => ({ tipo: 'privilegio', nome: 'expert in fortitude saves', livello: 1 })],
        // Master of Many Styles è condiviso col Monaco: ogni classe ha il suo prerequisito (Player Core: «Opening Stance»; Player Core 2:
        // «Reflexive Stance»), e quello dell'altra non riguarda il Guerriero
        [/^Opening Stance \(Fighter\)$/i, () => talento('Opening Stance')],
        [/^Reflexive Stance \(Monk\)$/i, () => ({ tipo: 'privilegio', nome: 'prerequisito del Monaco', livello: 1 })],
        [/^([A-Z][\w' ]+?)(?:, ([A-Z][\w' ]+?),)? or ([A-Z][\w' ]+)$/, m => ({
            tipo: 'oppure', alternative: m.slice(1).filter(Boolean).map(talento),
        })],
    ],
    guardian: [
        // Battlecry! pp. 42 e 45: il primo ramo è la classe stessa, non una Dedizione
        [/^Guardian or (?:Knight Vigilant|Sentinel) Dedication$/i, () => ({ tipo: 'privilegio', nome: 'classe guardian', livello: 1 })],
        // l'azione è della classe dal 1° (Guardian's Techniques)
        [/^Intercept Attack or Shield Block$/i, () => ({
            tipo: 'oppure', alternative: [{ tipo: 'privilegio', nome: 'intercept attack', livello: 1 }, talento('Shield Block')],
        })],
    ],
    swashbuckler: [
        [/^(Extravagant Parry) or (Dueling Parry)$/i, m => ({ tipo: 'oppure', alternative: m.slice(1).map(talento) })],
    ],
    gunslinger: [
        [/^Way of the \w+$/i, m => sotto(m[0])],
        // Il primo ramo è la classe stessa, non una Dedizione
        [/^Gunslinger or Dual-Weapon Warrior Dedication$/i, () => ({ tipo: 'privilegio', nome: 'classe gunslinger', livello: 1 })],
        // Ogni via dà dal 1° un'impresa iniziale con cui si può estrarre un'arma (Guns & Gears, «Gunslinger's Way»)
        [/^initial deed that allows you to Interact to draw a weapon$/i, () => ({ tipo: 'privilegio', nome: 'impresa iniziale', livello: 1 })],
        [/^Hit the Dirt!$/i, () => talento('Hit the Dirt!')],
    ],
    investigator: [
        [/^empiricism or interrogation methodology$/i, () => unoDi('empiricism methodology', 'interrogation methodology')],
        [/^.+ methodology$/i, m => sotto(m[0])],
        // Affiliazione narrativa: la concede il GM, la scheda non ha una casella per dirla
        [/^member of the Red Mantis assassins$/i, () => ({ tipo: 'privilegio', nome: 'affiliazione ai Mantis Rossi', livello: 1 })],
    ],
};

/** La lettura della classe per una frase che il lettore generale non conosce */
export function leggiPrerequisitoDiClasse(tratto: string, testo: string): Requisito | undefined {
    for (const [forma, leggi] of FRASI[tratto] ?? []) {
        const m = forma.exec(testo.trim());
        if (m) return leggi(m);
    }
    return undefined;
}

/** I gruppi d'armi dei dati, in ordine. «other» segna le armi senza gruppo: non è un gruppo da scegliere */
export const gruppiArmi = (): string[] => [...new Set(getWeapons().map(w => w.group).filter(g => g && g !== 'other'))].sort(confronta);
