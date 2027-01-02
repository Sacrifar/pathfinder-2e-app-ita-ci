/**
 * Guardia del piano e dell'inventario del banco (lotto L5): solo dati, pochi secondi. Il piano si ricontrolla qui con una lettura
 * sua (abilità per livello, posti, requisiti, concessioni lette dai JSON grezzi), così un errore del pianificatore non si approva
 * da solo.
 */
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import ts from 'typescript';
import { beforeAll, describe, expect, expectTypeOf, it, vi } from 'vitest';
import * as loader from '../../data/pf2e-loader';
import { getDeityData } from '../../data/deities';
import { getGameData } from '../../data/gameDataStore';
import { emptyCustomPack, getCustomPack, setCustomPack } from '../../utils/customPack';
import { clausoleConScelta, etichetteDi, inventario, leggiGiaAddestrato, opzioniDi, risolviNome, scelteNelTesto, type Inventario, type Talento } from './inventario';
import { aumentiDellOrigine, dioSoddisfa, leggiPrerequisitoDiClasse, profiliDivini } from './assi';
import { REVISIONE, type VoceTesto } from './scelteTesto';
import { pianifica, programma, realizzabile, type Personaggio, type Piano, type SceltaPiano } from './piano';
import { ABILITA, GRADI, leggiPrerequisito, type Requisito } from './prerequisiti';
import { confronta, impronta, mulberry32 } from './seme';
import classi from '../classi.json';
import { magiaArchetipo } from './magiaArchetipo';
import { caricaAtteso } from '../atteso.schema';
import { tabellaDelPG } from './classi';
import { copione } from './azioni';
import type { ClasseScelta } from '../oracolo/tipi';

const SEME = 1;
/** Le classi del pilota: Umani Tomb Born con Ambizione Naturale e Addestramento Generale. Le altre hanno le origini a rotazione */
const configurazioni = Object.values(classi);
const PILOTA = configurazioni.filter(c => !('rotazione' in c)).map(c => c.nome);
const CLASSI = configurazioni.map(c => c.nome);

// Il confronto dei tipi rimane dal lato del banco: l'oracolo non legge il catalogo.
expectTypeOf<ClasseScelta>().toEqualTypeOf<keyof typeof classi>();

it('i requisiti di santificazione distinguono Sacro, Empio e nessuna santificazione', () => {
    const profili = profiliDivini();
    const casi = (['holy', 'unholy', 'none'] as const).map(s => profili.find(p => p.santita === s)!);
    const esiti = (testo: string) => {
        const r = leggiPrerequisitoDiClasse('cleric', testo);
        if (r?.tipo !== 'divino') throw new Error('Prerequisito divino non riconosciuto: ' + testo);
        return casi.map(p => dioSoddisfa(p, r.chiede, true));
    };
    expect(esiti('holy or unholy trait')).toEqual([true, true, false]);
    expect(esiti('holy')).toEqual([true, false, false]);
    expect(esiti('unholy')).toEqual([false, true, false]);
    expect(esiti('you follow a deity')).toEqual([true, true, true]);
});

/** Voci non coperte, a cricchetto: rosso se una sparisce o se ne compare un'altra. */
const SCOPERTE: Record<string, string[]> = Object.fromEntries(CLASSI.map(nome => [nome, []]));

/** Il banco legge i dati per conto suo: non passa dal codice che deve controllare */
const VIETATI = ['prereqValidator', 'featAvailability', 'characterAtLevel', 'classAbilityProgressions'];
function importVietati(file: string, sorgente: string): string[] {
    return ts.preProcessFile(sorgente, true, true).importedFiles
        .map(f => f.fileName).filter(f => VIETATI.includes(path.basename(f)) || /\/audit(\/|$)/.test(f)).map(f => `${file} -> ${f}`);
}

describe('il banco è indipendente dal codice che controlla', () => {
    it('è rossa su un import finto', () => {
        const finto = "import { a } from '../../utils/prereqValidator';\nconst b = () => import('../../utils/characterAtLevel');\n"
            + "export * from '../../audit/effetti';";
        expect(importVietati('x.ts', finto).sort()).toEqual(
            ['x.ts -> ../../audit/effetti', 'x.ts -> ../../utils/characterAtLevel', 'x.ts -> ../../utils/prereqValidator']);
    });

    it('non importa i lettori dell\'app', () => {
        const cartella = path.resolve(process.cwd(), 'src/certificazione/banco');
        const file = readdirSync(cartella).filter(f => f.endsWith('.ts') && !f.endsWith('.test.ts'));
        expect(file.length).toBeGreaterThanOrEqual(4);
        expect(file.flatMap(f => importVietati(f, readFileSync(path.join(cartella, f), 'utf8')))).toEqual([]);
    });
});

describe('lettura dei prerequisiti', () => {
    const armi = new Set(['sawtooth saber']);
    it.each<[string, Requisito]>([
        ['legendary in Deception', { tipo: 'abilita', abilita: ['deception'], grado: 'legendary' }],
        ['trained in Arcana, Nature, Occultism, or Religion', { tipo: 'abilita', abilita: ['arcana', 'nature', 'occultism', 'religion'], grado: 'trained' }],
        ['legendary in Thievery or master in Arcana, Nature, Occultism, or Religion', {
            tipo: 'oppure', alternative: [
                { tipo: 'abilita', abilita: ['thievery'], grado: 'legendary' },
                { tipo: 'abilita', abilita: ['arcana', 'nature', 'occultism', 'religion'], grado: 'master' },
            ],
        }],
        ['master in Perception', { tipo: 'percezione', grado: 'master' }],
        ['trained in at least one skill', { tipo: 'abilita', abilita: [...ABILITA], grado: 'trained' }],
        ['trained in sawtooth sabers', { tipo: 'arma', arma: 'sawtooth saber' }],
        ['Charisma +2', { tipo: 'caratteristica', alternative: [{ car: 'cha', minimo: 2 }] }],
        ['Strength or Dexterity +2', { tipo: 'caratteristica', alternative: [{ car: 'str', minimo: 2 }, { car: 'dex', minimo: 2 }] }],
        ['Intelligence +2 or Charisma +2', { tipo: 'caratteristica', alternative: [{ car: 'int', minimo: 2 }, { car: 'cha', minimo: 2 }] }],
        ['Dexterity 14', { tipo: 'caratteristica', alternative: [{ car: 'dex', minimo: 2 }] }],
        ['eldritch trickster racket', { tipo: 'sottoclasse', nome: 'eldritch trickster' }],
        ['maestro muse', { tipo: 'sottoclasse', nome: 'maestro' }],
        ['mature animal companion', { tipo: 'archetipo', talenti: ['Beastmaster Dedication', 'Mature Beastmaster Companion'] }],
        ['sneak attack 2d6', { tipo: 'dadi', nome: 'sneak attack', dadi: 2 }],
        // i dadi dell'Attacco Furtivo sono d6: un'altra faccia è una forma che il lettore non conosce
        ['sneak attack 2d8', { tipo: 'ignoto', testo: 'sneak attack 2d8' }],
        ['Nimble Dodge', { tipo: 'nome', nome: 'nimble dodge' }],
    ])('«%s»', (testo, atteso) => {
        expect(leggiPrerequisito(testo, armi)).toEqual(atteso);
    });

    it.each([
        'trained in Warfare Lore', 'expert in sawtooth sabers', 'at least one feat from the archetype', 'you have the ability to cast focus spells',
        'bloodline that grants divine or occult spells',
    ])('«%s» resta ignoto', testo => {
        expect(leggiPrerequisito(testo, armi).tipo).toBe('ignoto');
    });

    it('riconosce le concessioni «già addestrata» e segnala le forme nuove', () => {
        expect(leggiGiaAddestrato('You become trained in Arcana; if you were already trained in Arcana, you instead become trained in a skill of your choice.'))
            .toMatchObject({ abilita: ['arcana'], daScelta: false });
        expect(leggiGiaAddestrato("You become trained in Nature and your order's associated skill; for each of these skills in which you were already trained, you become trained in a skill of your choice."))
            .toMatchObject({ abilita: ['nature'], daScelta: true });
        expect(leggiGiaAddestrato('Your animal companion becomes trained in Performance (or expert if it was already trained).')).toBe('altro');
        expect(leggiGiaAddestrato('If you were already trained, you gain a skill feat.')).toBe('sconosciuta');
        expect(leggiGiaAddestrato('You are trained in Society.')).toBeNull();
    });

    it('un nome che è un privilegio della classe e un talento d\'archetipo vale il privilegio', () => {
        const talento = (nome: string, category: string, traits: string[]) => ({ name: nome, category, traits });
        const perNome = new Map([
            ['surprise attack', talento('Surprise Attack', 'class', ['archetype'])],
            ['nimble dodge', talento('Nimble Dodge', 'class', ['Rogue'])],
        ]);
        const privilegi = { 'surprise attack': 1, 'nimble dodge': 3 };
        expect(risolviNome('surprise attack', 'rogue', perNome, privilegi)).toEqual({ tipo: 'privilegio', nome: 'surprise attack', livello: 1 });
        expect(risolviNome('nimble dodge', 'rogue', perNome, privilegi)).toEqual({ tipo: 'talento', nome: 'Nimble Dodge' });
        expect(risolviNome('surprise attack', 'rogue', perNome, {})).toEqual({ tipo: 'talento', nome: 'Surprise Attack' });
    });

    it.each(['Druid', 'Ranger'])('Incredible Companion (%s) richiede il talento della propria classe', classe => {
        const inv = inventario(classe);
        const incredibile = inv.talenti.find(t => t.nome === `Incredible Companion (${classe})`);
        expect(incredibile?.requisiti).toEqual([{ tipo: 'talento', nome: `Mature Animal Companion (${classe})` }]);
    });

    it('una ChoiceSet con l\'elenco scritto in linea non rompe la ricerca delle sottoclassi', () => {
        expect(etichetteDi([
            { key: 'ChoiceSet', choices: [{ value: 'a' }] },
            { key: 'ChoiceSet', choices: { filter: ['item:tag:rogue-racket', { not: 'item:tag:class-archetype' }] } },
        ])).toEqual(['rogue-racket']);
    });
});

describe('programma delle abilità', () => {
    const livelli = Array.from({ length: 19 }, (_, i) => i + 2);
    const base = new Set(['stealth']);
    it('porta al grado entro la scadenza, un aumento per livello', () => {
        const esito = programma([{ abilita: 'deception', grado: 'legendary', entro: 16 }], base, 4, [], livelli)!;
        expect(esito.iniziali).toEqual(['deception']);
        expect(esito.aumenti).toEqual([{ livello: 2, abilita: 'deception', grado: 'expert' }, { livello: 7, abilita: 'deception', grado: 'master' }, { livello: 15, abilita: 'deception', grado: 'legendary' }]);
    });
    it.each([
        ['leggendaria prima del 15°', [{ abilita: 'stealth', grado: 'legendary' as const, entro: 14 }]],
        ['maestra prima del 7°', [{ abilita: 'stealth', grado: 'master' as const, entro: 6 }]],
        ['due leggendarie entro il 15°', [{ abilita: 'stealth', grado: 'legendary' as const, entro: 15 }, { abilita: 'deception', grado: 'legendary' as const, entro: 15 }]],
    ])('rifiuta: %s', (_, richieste) => {
        expect(programma(richieste, base, 4, [], livelli)).toBeNull();
    });
    it('gli aumenti vincolati sono sempre spesi, nelle loro abilità e mai due gradi in un livello', () => {
        const vincolo = { livelli: [3, 7, 15], abilita: ['acrobatics', 'deception'] };
        const dispari = livelli.filter(l => l % 2);
        const conBase = new Set(['acrobatics', 'deception']);
        const senza = programma([], conBase, 4, [], dispari, vincolo)!;
        expect(senza.aumenti).toEqual([]);
        expect(senza.extra).toEqual([{ livello: 3, abilita: 'acrobatics', grado: 'expert' }, { livello: 7, abilita: 'deception', grado: 'expert' },
            { livello: 15, abilita: 'acrobatics', grado: 'master' }]);
        // maestro in Raggirare al 7°: esperto con l'aumento vincolato del 3°, e quello del 5° resta libero
        const con = programma([{ abilita: 'deception', grado: 'master', entro: 7 }, { abilita: 'arcana', grado: 'expert', entro: 5 }], conBase, 4, [], dispari, vincolo)!;
        expect(con.extra!.slice(0, 2)).toEqual([{ livello: 3, abilita: 'deception', grado: 'expert' }, { livello: 7, abilita: 'deception', grado: 'master' }]);
        expect(con.aumenti).toEqual([{ livello: 3, abilita: 'arcana', grado: 'expert' }]);
        expect(programma([], conBase, 4, [], dispari)).not.toHaveProperty('extra');
    });
    it('rifiuta più abilità iniziali di quelle libere', () => {
        expect(programma([], base, 1, ['arcana', 'nature'], livelli)).toBeNull();
    });
});

describe('seme', () => {
    it('dà la stessa successione a parità di seme', () => {
        const a = mulberry32(7); const b = mulberry32(7);
        expect([a(), a(), a()]).toEqual([b(), b(), b()]);
        expect(impronta('a')).not.toBe(impronta('b'));
    });
});

interface Grezzo {
    name: string;
    type?: string;
    system: {
        category?: string;
        level?: { value: number };
        prerequisites?: { value: Array<{ value: string }> };
        description?: { value: string };
        traits?: { value?: string[]; otherTags?: string[] };
        rules?: Array<{ key?: string; path?: string; value?: unknown; uuid?: string; predicate?: unknown; choices?: { filter?: Array<{ nor?: string[] }> } }>;
    };
}

function moduli(categoria: 'feats' | 'class-features'): Grezzo[] {
    return Object.entries(getGameData('guardia del piano')[categoria])
        .filter(([p]) => !p.includes('_folders.json'))
        .map(([, m]) => ((m as { default?: unknown }).default ?? m) as Grezzo);
}

/** I dati grezzi, per contare senza passare dal loader */
const grezzi = () => moduli('feats');

let concessioniGrezze: Map<string, string[]> | undefined;
/** Talento → talenti che le sue regole danno sempre */
function concessioni(): Map<string, string[]> {
    return concessioniGrezze ??= new Map(grezzi().map(f => [f.name, (f.system.rules ?? [])
        .filter(r => r.key === 'GrantItem' && !r.predicate && /^Compendium\.pf2e\.feats-srd\.Item\./.test(r.uuid ?? ''))
        .map(r => r.uuid!.replace(/^.*\.Item\./, ''))]));
}

/**
 * Chi dà un'abilità decisa da un'altra scelta: casella del piano ed etichetta delle opzioni nei dati (senza etichetta: la divinità).
 * Scritta a mano dalle description di Dedizioni e sottoclasse.
 */
const SOTTOSCELTE: Record<string, { casella: string; etichetta?: string }> = {
    'Druid Dedication': { casella: 'druidicOrder', etichetta: 'druid-order' },
    'Oracle Dedication': { casella: 'mystery', etichetta: 'oracle-mystery' },
    'Sorcerer Dedication': { casella: 'bloodline', etichetta: 'sorcerer-bloodline' },
    'Summoner Dedication': { casella: 'eidolon', etichetta: 'summoner-eidolon' },
    'Witch Dedication': { casella: 'patron', etichetta: 'witch-patron' },
    'Cleric Dedication': { casella: 'deity' },
    Avenger: { casella: 'deity' },
};

function abilitaDellaScelta(fonte: string, valore: string): string[] {
    const { etichetta } = SOTTOSCELTE[fonte];
    if (!etichetta) return getDeityData().find(d => d.name === valore)?.skills ?? [];
    const privilegio = moduli('class-features').find(p => p.name === valore && p.system.traits?.otherTags?.includes(etichetta));
    if (fonte === 'Witch Dedication') {
        // «trained in the skill associated with the patron's tradition»: non l'abilità del patrono (Player Core p. 222)
        const tradizione = privilegio?.system.rules?.find(r => r.path === 'system.proficiencies.aliases.witch')?.value;
        const abilita = new Map<unknown, string>([['arcane', 'arcana'], ['divine', 'religion'], ['occult', 'occultism'], ['primal', 'nature']]).get(tradizione);
        return abilita ? [abilita] : [];
    }
    return (privilegio?.system.rules ?? []).map(r => /^system\.skills\.(\w+)\.rank$/.exec(r.path ?? '')?.[1]).filter((x): x is string => !!x);
}

const talentiDi = (inv: Inventario) => new Map(
    [...inv.riempimento.skill, ...inv.riempimento.general, ...inv.riempimento.ancestry, ...inv.dedizioni, ...inv.archetipi, ...inv.talenti].map(t => [t.nome, t]));

const CAR = ['str', 'dex', 'con', 'int', 'wis', 'cha'];
const combinazioni = (voci: string[], quante: number): string[][] => (quante === 0 ? [[]]
    : voci.flatMap((v, i) => combinazioni(voci.slice(i + 1), quante - 1).map(c => [v, ...c])));

/** Ci sono incrementi di 1° (stirpe 2, background 2, classe sulla chiave, 4 liberi; ogni gruppo senza doppioni) che danno i minimi? */
function raggiungibile(minimi: Record<string, number>, chiave: string): boolean {
    const due = combinazioni(CAR, 2);
    const quattro = combinazioni(CAR, 4);
    return due.some(a => due.some(b => quattro.some(c => {
        const tutti = [...a, ...b, ...c, chiave];
        return Object.entries(minimi).every(([car, m]) => tutti.filter(x => x === car).length >= m);
    })));
}

/** Caratteristiche da incantesimo di ogni Dedizione del Truffatore Mistico, scritte a mano dai prerequisiti */
const INCANTESIMO: Array<[string, string[]]> = [
    ['Animist', ['wis']], ['Bard', ['cha']], ['Cleric', ['wis']], ['Druid', ['wis']], ['Magus', ['int']], ['Oracle', ['cha']],
    ['Necromancer', ['int']], ['Psychic', ['int', 'cha']], ['Sorcerer', ['cha']], ['Summoner', ['cha']], ['Witch', ['int']], ['Wizard', ['int']],
];

/** Sottoclassi che addestrano nell'armatura media («trained in … medium armor»); la classe addestra nella leggera */
const CON_MEDIA = ['Avenger', 'Ruffian'];

/** Talenti che danno un altro talento «nella stessa abilità» scelta qui, scritti a mano dalla description (Quah Bond: «Assurance … in that skill») */
const STESSA_ABILITA: Record<string, string> = { 'Quah Bond': 'Assurance' };

/** Un talento che chiede la musa `musa` (anche in alternativa) */
const chiedeMusa = (t: Talento, musa: string): boolean => t.requisiti.some(function trovato(r): boolean {
    return r.tipo === 'sottoclasse' ? r.nome === musa : r.tipo === 'oppure' ? r.alternative.some(trovato) : false;
});

/**
 * Le scelte aperte di una voce usata danno due valori diversi. Una casella con un valore concreto conta per il suo valore (due uguali
 * sono uno solo, qualunque la variante); una con `valore: null` lo lascia alla sessione, e ogni variante è un valore a parte
 */
const duePerScelta = (caselle: SceltaPiano[]): boolean => {
    if (caselle[0]?.fonte === 'Beastmaster Dedication' && caselle[0].flag === 'companionType') {
        return caselle.length === 2 && caselle.every((s, i) => s.valore === null && s.variante === i);
    }
    return new Set(caselle.map(s => (s.valore !== null ? `valore:${s.valore}` : `sessione:${s.variante}`))).size >= 2;
};

/** Le ChoiceSet con l'elenco scritto in linea nei JSON grezzi (non quelle con un filtro) hanno nell'inventario esattamente quelle opzioni */
function elenchiInLinea(inv: Inventario): string[] {
    const esito: string[] = [];
    const grezziPerNome = new Map(grezzi().map(f => [f.name, f]));
    for (const t of talentiDi(inv).values()) {
        const regole = (grezziPerNome.get(t.nome)?.system.rules ?? []).filter(r => r.key === 'ChoiceSet');
        regole.forEach((r, i) => {
            const scelte = (r as { choices?: unknown }).choices;
            // le armature (`defense:`) le decide il piano, non un elenco
            if (!Array.isArray(scelte) || JSON.stringify(scelte).includes('"defense:')) return;
            const flag = (r as { flag?: string }).flag ?? `scelta${i}`;
            const valori = scelte.map(v => String((v as { value?: unknown }).value ?? v).replace(/^system\.skills\.(\w+)\.rank$/, '$1')).sort(confronta);
            const attese = valori.length <= 20 ? valori : null;
            const c = t.scelte.find(x => x.flag === flag);
            if (!c) esito.push(`${t.nome}|${flag}: la casella manca dall'inventario`);
            else if (JSON.stringify(c.opzioni) !== JSON.stringify(attese)) esito.push(`${t.nome}|${flag}: opzioni ${JSON.stringify(c.opzioni)} invece di ${JSON.stringify(attese)}`);
        });
    }
    return esito;
}

/** Lo stesso inventario con le scelte di un talento cambiate (anche nelle liste di riempimento e di Dedizioni) */
function conScelteDi(inv: Inventario, nome: string, cambia: (c: Talento['scelte'][number]) => Talento['scelte'][number]): Inventario {
    const f = (t: Talento) => (t.nome === nome ? { ...t, scelte: t.scelte.map(cambia) } : t);
    return {
        ...inv, talenti: inv.talenti.map(f), dedizioni: inv.dedizioni.map(d => f(d) as typeof d),
        riempimento: { skill: inv.riempimento.skill.map(f), general: inv.riempimento.general.map(f), ancestry: inv.riempimento.ancestry.map(f) },
    };
}

/**
 * Le caselle `testo:*` che un personaggio deve avere, ricavate dall'inventario senza la logica del piano: per ogni talento che ha
 * (preso o dato) e ogni oggetto riveduto delle sue frasi che non è deciso altrove (tavolo, chiave, sottoclasse), una casella per decisione e
 * per copia, a meno che una ChoiceSet del talento (o la scelta fissata dal piano per ordine, mistero, divinità…) lo copra già
 */
function testiAttesi(inv: Inventario, p: Personaggio): Array<{ fonte: string; flag: string; quante: number }> {
    const talenti = talentiDi(inv);
    const nomi = [...p.concessi.map(c => c.talento), ...p.posti.map(x => x.talento)];
    return [...new Set(nomi)].flatMap(nome => {
        // Automatic Knowledge dato da Enigma's Knowledge: «with any skill», si sceglie giocando
        if (nome === 'Automatic Knowledge' && p.concessi.some(c => c.talento === nome) && p.posti.some(x => x.talento === 'Enigma\'s Knowledge') && !p.posti.some(x => x.talento === nome)) return [];
        const copie = nomi.filter(n => n === nome).length;
        const scelte = talenti.get(nome)?.scelte ?? [];
        const coperte = new Set(scelte.flatMap(c => c.copre));
        if (SOTTOSCELTE[nome]) { coperte.add('divinita'); coperte.add('percorso'); }
        return inv.testiConScelta.filter(t => t.fonte === nome).flatMap(t => {
            const oggetto = t.oggetto ?? 'altro';
            if (['tavolo', 'chiave', 'sottoclasse', 'asse'].includes(oggetto) || coperte.has(oggetto)) return [];
            // Riscontro diretto con Impossible Magic, p. 241, indipendente dal requisito nella revisione.
            if (nome === 'Tattoo Artist' && t.decisione === '7'
                && !p.aumenti.some(a => a.abilita === 'crafting' && ['master', 'legendary'].includes(a.grado))) return [];
            const flag = ['testo', oggetto, t.decisione].filter(Boolean).join(':');
            return [{ fonte: nome, flag, quante: copie }];
        });
    });
}
const testiRichiesti = (inv: Inventario, personaggi: Personaggio[]): number => personaggi.flatMap(p => testiAttesi(inv, p)).length;
const testiMancanti = (inv: Inventario, personaggi: Personaggio[]): string[] => personaggi.flatMap(p => testiAttesi(inv, p)
    .filter(a => p.scelte.filter(s => s.fonte === a.fonte && s.flag === a.flag).length < a.quante)
    .map(a => `${p.id}: ${a.fonte}|${a.flag}`));

/** La competenza nell'arma preferita, dal livello in cui diventa esperta; dai testi di «Doctrine» (Player Core) e «Battle Creed» */
const ARMA_ESPERTA: Record<string, number> = { 'Cloistered Cleric': 11, Warpriest: 7, 'Battle Creed': 5 };
/** Che cosa sceglie la classe: abilità e gruppi d'armi del Guerriero (Player Core), che Warrior of Legend fissa da sé */
const SCEGLIE: Record<string, string[]> = { Fighter: ['acrobatics', 'athletics'] };
const GRUPPI_ARMI = ['axe', 'bomb', 'bow', 'brawling', 'club', 'crossbow', 'dart', 'firearm', 'flail', 'hammer', 'knife', 'pick', 'polearm', 'shield', 'sling', 'spear', 'sword'];
/**
 * Classi senza nessuna casella aperta e senza scelte scritte solo nel testo: le frasi con «choose» dei loro talenti sono tutte decisioni del
 * tavolo, prese al momento dell'uso (riviste una per una in scelteTesto.ts). Il Guerriero ha almeno le alternative del suo dettaglio.
 */
const SENZA_CASELLE = ['Guardian', 'Swashbuckler'];
const DOTTRINE = Object.keys(ARMA_ESPERTA);
/** L'abilità di ogni stile del Rodomonte (Player Core 2, pp. 160-162) */
const STILI: Record<string, string> = {
    Battledancer: 'performance', Braggart: 'intimidation', Fencer: 'deception', Gymnast: 'athletics', Rascal: 'thievery', Wit: 'diplomacy',
};
/** «Your deity's favored weapon is a simple weapon or an unarmed attack», dai dati della divinità e delle armi */
const armaSemplice = (dio: string | undefined): boolean => {
    const armi = getDeityData().find(d => d.name === dio)?.weapons ?? [];
    return armi.length > 0 && armi.every(a => ['simple', 'unarmed'].includes(loader.getWeapons().find(w => w.name === a.name)?.category ?? ''));
};

/** Origine, divinità e scelte di classe di un personaggio delle classi con le origini a rotazione, rilette da stirpi, background e divinità */
function erroriAssi(inv: Inventario, p: Personaggio): { esito: string[]; abilita: string[] } {
    const { origine: o, profilo, abilitaClasse, gruppi } = p.assi!;
    const esito: string[] = [];
    const stirpe = loader.getAncestries().find(a => a.name === o.stirpe);
    if (!stirpe || !loader.getHeritages().some(h => h.name === o.retaggio && h.ancestrySlug === o.tratto)) esito.push(`stirpe o retaggio sconosciuti: ${o.stirpe}, ${o.retaggio}`);
    const background = loader.getBackgrounds().find(b => b.name === o.background);
    if (background?.trainedSkills.map(s => s.toLowerCase()).join() !== o.abilitaBackground) esito.push(`${o.background} non dà ${o.abilitaBackground}`);
    if (!background?.featIds.some(id => loader.getFeatById(id)?.name === o.talentoBackground)) esito.push(`${o.background} non dà ${o.talentoBackground}`);
    // gli incrementi: quelli fissi della stirpe, i liberi su altre caratteristiche, uno dei due del background e uno libero, quattro liberi
    const chiave = p.chiave ?? inv.chiaveClasse[0];
    const aumenti = aumentiDellOrigine(o, chiave as never, p.caratteristicheMinime);
    if (!aumenti || !stirpe) esito.push(`caratteristiche impossibili: ${JSON.stringify(p.caratteristicheMinime)}`);
    else {
        const fissi = stirpe.boosts.filter(b => b !== 'free');
        const unici = (voci: string[]) => new Set(voci).size === voci.length;
        if (aumenti.stirpe.length !== stirpe.boosts.length || !fissi.every(b => (aumenti.stirpe as string[]).includes(b)) || !unici(aumenti.stirpe)) esito.push(`incrementi di stirpe illegali: ${aumenti.stirpe.join()}`);
        if (aumenti.background.length !== 2 || !background?.boosts.includes(aumenti.background[0]) || !unici(aumenti.background)) esito.push(`incrementi di background illegali: ${aumenti.background.join()}`);
        if (aumenti.liberi.length !== 4 || !unici(aumenti.liberi)) esito.push(`incrementi liberi illegali: ${aumenti.liberi.join()}`);
        const tutti: string[] = [aumenti.chiave, ...aumenti.stirpe, ...aumenti.background, ...aumenti.liberi];
        const valore = (a: string) => tutti.filter(x => x === a).length - stirpe.flaws.filter(x => x === a).length;
        for (const [car, m] of Object.entries(p.caratteristicheMinime)) if (valore(car) < m) esito.push(`${car} ${valore(car)} invece di ${m}`);
        if (valore('int') < 0) esito.push('Intelligenza negativa: le abilità iniziali sarebbero meno');
    }
    if (!!profilo !== DOTTRINE.includes(p.sottoclasse)) esito.push('divinità mancante o di troppo');
    if (profilo) {
        const dio = getDeityData().find(d => d.name === profilo.dio);
        const s = dio?.sanctification;
        const ammesse = !s ? ['none'] : [...s.what, ...(s.modal === 'can' ? ['none'] : [])];
        if (!dio?.remaster || dio.category !== 'deity') esito.push(`divinità non ammessa: ${profilo.dio}`);
        if (!dio?.skills?.includes(profilo.abilita) || profilo.sceltaAbilita !== dio.skills.length > 1) esito.push(`${profilo.dio} non dà ${profilo.abilita}`);
        if (dio?.font !== (profilo.doppia ? 'both' : profilo.fonte)) esito.push(`${profilo.dio}: fonte ${dio?.font}, non ${profilo.fonte}`);
        if (!ammesse.includes(profilo.santita) || profilo.sceltaSantita !== (s?.modal === 'can')) esito.push(`${profilo.dio}: santificazione ${profilo.santita}`);
        if (profilo.armaSemplice !== armaSemplice(profilo.dio)) esito.push(`${profilo.dio}: arma semplice ${profilo.armaSemplice}`);
    }
    const sceglie = SCEGLIE[p.sottoclasse];
    if (sceglie ? !sceglie.includes(abilitaClasse ?? '') : abilitaClasse) esito.push(`abilità di classe: ${abilitaClasse}`);
    if (sceglie ? !gruppi || gruppi.maestria === gruppi.leggenda || ![gruppi.maestria, gruppi.leggenda].every(g => GRUPPI_ARMI.includes(g)) : gruppi) esito.push(`gruppi d'armi: ${JSON.stringify(gruppi)}`);
    return { esito, abilita: [o.abilitaBackground, ...(profilo ? [profilo.abilita] : []), ...(abilitaClasse ? [abilitaClasse] : [])] };
}

/** Ciò che non torna in un personaggio del piano, ricalcolato dal piano, dai dati dell'inventario e dai JSON grezzi */
function errori(inv: Inventario, p: Personaggio): string[] {
    const talenti = talentiDi(inv);
    const sotto = inv.sottoclassi.find(s => s.nome === p.sottoclasse)!;
    const dio0 = p.assi?.profilo;
    // «If your deity's favored weapon is a simple weapon or an unarmed attack»: Deadly Simplicity non c'è per tutti
    const talentiDati = sotto.talentiDati.filter(t => !t.soloArmaSemplice || armaSemplice(dio0?.dio));
    if (p.assi?.dettaglio?.casella === 'furyFeat') {
        const nome = inv.talenti.find(t => t.nome.toLowerCase().replaceAll(' ', '-') === p.assi!.dettaglio!.valore)?.nome;
        if (!nome) return ['bonus di Furia sconosciuto'];
        talentiDati.push({ nome, livello: 1 });
    }
    const imposti = new Set(talentiDati.filter(t => t.posto !== undefined).map(t => t.nome));
    const dedizione = inv.dedizioni.find(d => p.concessi.some(c => c.talento === d.nome));
    const esito: string[] = [];
    const assi = p.assi ? erroriAssi(inv, p) : { esito: [], abilita: [] };
    esito.push(...assi.esito);
    // l'abilità data al 2° dalla Dedizione imposta (Battle Harbinger: Atletica o Acrobazia); senza casella chi le ha già entrambe
    const giaTradizione = !!sotto.percorsiImposti && !!p.giaAddestrato;
    const dallImposta = giaTradizione ? [] : p.scelte.filter(s => imposti.has(s.fonte) && s.flag === 'skill').map(s => s.valore!);
    const giaImposta = !!p.giaAddestrato && imposti.has(p.giaAddestrato.fonte);
    // abilità date da una scelta: il valore dev'essere nel piano
    const daScelta: string[] = [];
    for (const fonte of [sotto.nome, ...(dedizione ? [dedizione.nome] : [])]) {
        if (!SOTTOSCELTE[fonte]) continue;
        const valore = p.scelte.find(s => s.fonte === fonte && s.flag === SOTTOSCELTE[fonte].casella)?.valore;
        const abilita = valore ? abilitaDellaScelta(fonte, valore) : [];
        if (!abilita.length) { esito.push(`${fonte}: la scelta che dà l'abilità manca`); continue; }
        const gia = p.giaAddestrato?.fonte === fonte;
        const prima = [...inv.abilitaClasse, ...sotto.abilita, ...p.abilitaIniziali];
        if (!gia) for (const a of abilita) if (prima.includes(a)) esito.push(`caso «non addestrata» di ${fonte}: ${a} è già addestrata`);
        // «già addestrata»: l'abilità c'è prima della concessione, quindi viene dalla classe, dalla sottoclasse o dalle iniziali; non dalla scelta
        if (gia) {
            for (const a of abilita) if (!prima.includes(a)) esito.push(`caso «già addestrata» di ${fonte}: ${a} non è addestrata prima`);
        } else {
            daScelta.push(...abilita);
        }
    }

    for (const a of dallImposta) {
        if ([...inv.abilitaClasse, ...sotto.abilita, ...assi.abilita, ...p.abilitaIniziali].includes(a)) esito.push(`${a} della Dedizione imposta è già addestrata`);
    }
    if (p.assi && [...imposti].some(n => talenti.get(n)?.scelte.some(c => c.flag === 'skill')) && dallImposta.length !== Number(!giaImposta)) esito.push('la Dedizione imposta non ha la sua abilità');

    const base = new Set([...inv.abilitaClasse, ...sotto.abilita, ...daScelta, ...assi.abilita, ...dallImposta,
        ...p.scelte.flatMap(s => (s.fonte === sotto.nome && s.valore && (ABILITA as readonly string[]).includes(s.valore) ? [s.valore] : [])),
        ...(p.giaAddestrato && p.giaAddestrato.fonte === dedizione?.nome ? [] : dedizione?.giaAddestrato?.abilita ?? [])]);
    const grado = (abilita: string, livello: number) =>
        ((base.has(abilita) && !(livello < 2 && dallImposta.includes(abilita))) || p.abilitaIniziali.includes(abilita) ? 0 : -1)
        + [...p.aumenti, ...p.aumentiExtra ?? []].filter(a => a.abilita === abilita && a.livello <= livello).length;

    if (!p.assi && !raggiungibile(p.caratteristicheMinime, p.chiave ?? inv.chiaveClasse[0])) {
        esito.push(`caratteristiche impossibili: ${JSON.stringify(p.caratteristicheMinime)}`);
    }
    const magiche = sotto.chiaveDaDedizione ? INCANTESIMO.find(([c]) => `${c} Dedication` === dedizione?.nome)?.[1] ?? [] : [];
    if (p.chiave !== null && ![...sotto.chiavi, ...magiche].includes(p.chiave)) esito.push(`chiave non ammessa: ${p.chiave}`);
    // la caratteristica da incantesimo della Dedizione è quella con cui ci si qualifica: la chiave deve soddisfare il requisito
    if (sotto.chiaveDaDedizione && p.chiave !== null) {
        for (const r of dedizione?.requisiti ?? []) {
            if (r.tipo !== 'caratteristica') continue;
            const alt = r.alternative.find(a => a.car === p.chiave);
            if (alt && (p.caratteristicheMinime[p.chiave] ?? 0) < alt.minimo) esito.push(`chiave ${p.chiave}: la Dedizione non si qualifica con quella caratteristica`);
        }
    }
    if (p.abilitaIniziali.length > (sotto.abilitaLibere ?? inv.abilitaLibere)) esito.push('troppe abilità iniziali');
    if (new Set(p.abilitaIniziali).size !== p.abilitaIniziali.length) esito.push('abilità iniziale ripetuta');
    const date = new Set([...inv.abilitaClasse, ...sotto.abilita, ...assi.abilita]);
    for (const a of p.abilitaIniziali) if (date.has(a) || (base.has(a) && !daScelta.includes(a))) esito.push(`abilità iniziale già data: ${a}`);
    for (const a of p.giaAddestrato?.abilita ?? []) if (!base.has(a) && !p.abilitaIniziali.includes(a)) esito.push(`caso «già addestrata» senza ${a}`);
    if (new Set(p.aumenti.map(a => a.livello)).size !== p.aumenti.length) esito.push('due aumenti allo stesso livello');
    for (const a of p.aumenti) {
        const n = GRADI.indexOf(a.grado);
        if (!inv.posti.aumenti.includes(a.livello) || grado(a.abilita, a.livello) !== n || grado(a.abilita, a.livello - 1) !== n - 1
            || (a.grado === 'master' && a.livello < 7) || (a.grado === 'legendary' && a.livello < 15)) esito.push(`aumento illegale: ${a.abilita} ${a.grado} al ${a.livello}`);
    }
    // Stylish Tricks: un aumento in più al 3°, al 7° e al 15°, solo in Acrobazia o nell'abilità dello stile, e il talento di abilità di quei
    // livelli è di una delle due (elenco scritto qui dal manuale, Player Core 2 pp. 160-161)
    const eleganti = STILI[p.sottoclasse] && ['acrobatics', STILI[p.sottoclasse]];
    if ((p.aumentiExtra ?? []).map(a => a.livello).join() !== (eleganti ? '3,7,15' : '')) esito.push('aumenti in più: ' + JSON.stringify(p.aumentiExtra));
    for (const a of p.aumentiExtra ?? []) {
        const n = GRADI.indexOf(a.grado);
        if (!eleganti?.includes(a.abilita) || grado(a.abilita, a.livello) !== n || grado(a.abilita, a.livello - 1) !== n - 1
            || (a.grado === 'master' && a.livello < 7) || (a.grado === 'legendary' && a.livello < 15)) esito.push(`aumento in più illegale: ${a.abilita} ${a.grado} al ${a.livello}`);
    }
    if (eleganti) for (const x of p.posti.filter(y => y.tipo === 'skill' && [3, 7, 15].includes(y.livello))) {
        const chieste = talenti.get(x.talento)?.requisiti.filter(r => r.tipo === 'abilita') ?? [];
        // basta una delle due, e al grado chiesto: «Acrobazia o Atletica» vale per chi ha Acrobazia
        if (!chieste.some(r => r.abilita.some(a => eleganti.includes(a) && grado(a, x.livello) >= GRADI.indexOf(r.grado)))) esito.push(`${x.talento} al ${x.livello}: non è di ${eleganti.join(' o ')}`);
    }

    // le caselle con un elenco chiuso hanno un valore dell'elenco
    const chiuse = new Map([...inv.sottoclassi.flatMap(s => s.scelte), ...[...talenti.values()].flatMap(t => t.scelte)]
        .filter(c => c.opzioni).map(c => [`${c.fonte}|${c.flag}`, c.opzioni!]));
    for (const s of p.scelte) {
        const opzioni = chiuse.get(`${s.fonte}|${s.flag}`);
        if (opzioni && !opzioni.includes(s.valore ?? '')) esito.push(`${s.fonte}: «${s.valore}» non è fra le opzioni`);
    }

    // ordine di acquisizione: ciò che un talento chiede sta prima di lui nell'elenco
    const posseduti = new Map<string, number>();
    const acquista = (nome: string, livello: number) => posseduti.set(nome, Math.min(posseduti.get(nome) ?? 99, livello));
    for (const t of talentiDati) if (t.posto === undefined) acquista(t.nome, t.livello);
    if (p.assi) acquista(p.assi.origine.talentoBackground, 1);
    if (dedizione && !imposti.has(dedizione.nome)) acquista(dedizione.nome, 1);
    // muse: la propria dal 1°, quelle di «Multifarious Muse» dal livello del suo posto
    const muse = new Map([[sotto.nome.toLowerCase(), 1]]);
    const museScelte = p.scelte.filter(s => s.fonte === 'Multifarious Muse' && s.flag === 'muse').map(s => s.valore!.toLowerCase());

    const soddisfatto = (r: Requisito, livello: number): boolean => {
        switch (r.tipo) {
            case 'abilita': return r.abilita.some(a => grado(a, livello) >= GRADI.indexOf(r.grado)
                && (!r.dellaTradizione || p.scelte.some(x => imposti.has(x.fonte) && x.flag === 'skill' && x.valore === a)));
            case 'percezione': return GRADI.indexOf(r.grado) < inv.percezione.base
                || (r.grado === 'master' ? inv.percezione.master ?? 99 : inv.percezione.legendary ?? 99) <= livello;
            case 'arma': return inv.competenzeArmi[inv.armi[r.arma]] > 0 || (posseduti.get('Unconventional Weaponry') ?? 99) <= livello
                || (sotto.armaDivina && p.scelte.some(s => s.flag === 'deity' && !!inv.armiDivine[r.arma]?.includes(s.valore ?? '')));
            case 'caratteristica': return r.alternative.some(a => (p.caratteristicheMinime[a.car] ?? 0) >= a.minimo);
            case 'tradizione': return r.ammesse.includes(sotto.dettaglio?.tradizione ?? '');
            case 'culto': return p.assi?.culto === 'Sarenrae';
            case 'sottoclasse': return (muse.get(r.nome) ?? 99) <= livello;
            case 'talento': return (posseduti.get(r.nome) ?? 99) <= livello;
            case 'archetipo': return r.talenti.every(n => (posseduti.get(n) ?? 99) <= livello);
            case 'privilegio': return r.livello <= livello && !sotto.privilegiTolti.includes(r.nome);
            case 'oppure': return r.alternative.some(a => soddisfatto(a, livello));
            case 'divino': {
                const { fonte, doppia, santita, dio, armaSemplice: semplice, alternativi } = r.chiede;
                // il Credo di Battaglia ha la fonte di battaglia al posto di quella che guarisce o ferisce
                return !!dio0 && (!fonte || (p.sottoclasse !== 'Battle Creed' && (fonte === 'qualsiasi' || fonte === dio0.fonte)))
                    && (!doppia || dio0.doppia) && (!santita || (dio0.santita !== 'none' && (santita === 'qualsiasi' || santita === dio0.santita)))
                    && (!dio || dio.toLowerCase() === dio0.dio.toLowerCase())
                    && (!semplice || armaSemplice(dio0.dio)) && (!alternativi || dio0.alternativi.length > 0);
            }
            case 'armaDivina': return !!dio0 && (r.grado === 'trained' || (r.grado === 'expert' && livello >= ARMA_ESPERTA[p.sottoclasse]));
            default: return false;
        }
    };
    const controlla = (t: Talento, livello: number) => {
        for (const r of t.requisiti) if (!soddisfatto(r, livello)) esito.push(`${t.nome} al ${livello}: manca ${JSON.stringify(r)}`);
    };

    const dio = sotto.armaDivina ? p.scelte.find(s => s.flag === 'deity')?.valore : undefined;
    if (dio && (inv.abilitaDivine[dio] ?? []).some(a => date.has(a) || p.abilitaIniziali.includes(a)) !== (p.giaAddestrato?.fonte === sotto.nome)) {
        esito.push(`caso «già addestrata» discorde con ${dio}`);
    }

    const competenze = ['light', ...(CON_MEDIA.includes(sotto.nome) ? ['medium'] : [])];
    if (p.posti.some((x, i) => i > 0 && x.livello < p.posti[i - 1].livello)) esito.push('posti non in ordine di livello');
    let museFatte = 0;
    for (const posto of p.posti) {
        const t = talenti.get(posto.talento);
        if (!t) { esito.push(`talento sconosciuto: ${posto.talento}`); continue; }
        if (!imposti.has(t.nome)) {
            if (posto.origine === 'ambizione') {
                if (inv.esclusiAmbizione.includes(t.nome)) esito.push(`${t.nome}: Ambizione Naturale non lo può dare`);
                if (!posseduti.has('Natural Ambition')) esito.push(`${t.nome}: prima del talento che ne dà il posto`);
                if (!p.scelte.some(s => s.fonte === 'Natural Ambition' && s.valore === t.nome)) esito.push(`casella di Ambizione Naturale senza ${t.nome}`);
            }
            if (posto.origine === 'addestramento generale') {
                if (!posseduti.has('General Training')) esito.push(`${t.nome}: prima del talento che ne dà il posto`);
                if (!p.scelte.some(s => s.fonte === 'General Training' && s.valore === t.nome)) esito.push(`casella di Addestramento Generale senza ${t.nome}`);
            }
            const minimoSuo = sotto.livelliRidotti[t.nome] ?? t.livello;
            if (minimoSuo > (posto.origine ? 1 : posto.livello)) esito.push(`${t.nome}: livello ${minimoSuo} in un posto di ${posto.livello}`);
            const dove = posto.tipo === 'class' ? [...inv.talenti, ...inv.archetipi] : inv.riempimento[posto.tipo];
            if (!dove.some(x => x.nome === t.nome)) esito.push(`${t.nome} non è un talento di posto ${posto.tipo}`);
            if (p.assi && posto.tipo === 'ancestry'
                && !grezzi().find(f => f.name === t.nome)?.system.traits?.value?.includes(p.assi.origine.tratto)) esito.push(`${t.nome} non è un talento ${p.assi.origine.stirpe}`);
            if (posto.tipo === 'class' && posto.livello === 20) for (const nome of p.alternativeFinali ?? []) {
                const altra = inv.talenti.find(x => x.nome === nome);
                if (!altra || altra.livello !== 20 || altra.scelte.length || altra.concede.length || posseduti.has(nome)) {
                    esito.push('alternativa finale non valida: ' + nome);
                } else controlla(altra, posto.livello);
            }
            controlla(t, posto.livello);
        }
        if (t.nome === 'Armor Proficiency') {
            const attesa = ['light', 'medium', 'heavy'].find(a => !competenze.includes(a));
            const data = p.scelte.find(s => s.fonte === t.nome)?.valore;
            if (!attesa || data !== attesa) esito.push(`Armor Proficiency: ${data} invece di ${attesa}`);
        }
        acquista(t.nome, posto.livello);
        if (t.nome === 'Multifarious Muse') {
            const dono = p.scelte.filter(s => s.fonte === t.nome && s.flag !== 'muse' && s.valore)[museFatte]?.valore;
            const musa = museScelte[museFatte++];
            // ogni copia: una musa diversa dalla propria e dalle altre già scelte, e un talento di 1° che chiede proprio quella
            if (musa && (musa === sotto.nome.toLowerCase() || [...muse.keys()].includes(musa))) esito.push(`Multifarious Muse: la musa ${musa} è già una delle tue`);
            const datoT = dono ? talenti.get(dono) : undefined;
            if (musa && (!datoT || datoT.livello !== 1 || !chiedeMusa(datoT, musa))) esito.push(`Multifarious Muse: ${dono} non è un talento di 1° della musa ${musa}`);
            if (musa) muse.set(musa, Math.min(muse.get(musa) ?? 99, posto.livello));
            if (dono) acquista(dono, posto.livello);
        }
        for (const nome of concessioni().get(t.nome) ?? []) acquista(nome, posto.livello);
    }
    if (dedizione && p.concessi.some(c => c.talento === dedizione.nome)) {
        for (const r of dedizione.requisiti) if (!soddisfatto(r, 1)) esito.push(`${dedizione.nome}: manca ${JSON.stringify(r)}`);
    }

    // concessioni: né una in meno né una in più, e al livello giusto; chi ne dà un'altra la dà a sua volta (A → B → C)
    const attesi: string[] = [];
    const dai = (nome: string, livello: number) => {
        attesi.push(`${nome}@${livello}`);
        for (const x of concessioni().get(nome) ?? []) dai(x, livello);
    };
    for (const t of talentiDati) if (t.posto === undefined) dai(t.nome, t.livello);
    for (const s of p.scelte) if (s.fonte === sotto.nome && inv.dedizioni.some(d => d.nome === s.valore)) dai(s.valore!, 1);
    const museDonate = p.scelte.filter(s => s.fonte === 'Multifarious Muse' && s.flag !== 'muse' && s.valore).map(s => s.valore!);
    p.posti.filter(x => x.talento === 'Multifarious Muse').forEach((x, i) => { if (museDonate[i]) dai(museDonate[i], x.livello); });
    for (const posto of p.posti) for (const x of concessioni().get(posto.talento) ?? []) dai(x, posto.livello);
    const dati = p.concessi.map(c => `${c.talento}@${c.livello}`);
    if (JSON.stringify([...attesi].sort()) !== JSON.stringify([...dati].sort())) esito.push(`concessioni: attese ${[...attesi].sort().join()}, date ${[...dati].sort().join()}`);

    // una casella per ogni scelta di ogni copia di un talento (presa o data)
    const copie = new Map<string, number>();
    for (const nome of [...p.posti.map(x => x.talento), ...p.concessi.map(c => c.talento)]) copie.set(nome, (copie.get(nome) ?? 0) + 1);
    for (const [nome, n] of copie) {
        for (const c of talenti.get(nome)?.scelte ?? []) {
            if (giaImposta && nome === p.giaAddestrato!.fonte && c.flag === 'skill') continue; // le ha già tutte: la casella diventa quella sostitutiva
            const quante = p.scelte.filter(s => s.fonte === nome && s.flag === c.flag).length;
            if (nome === 'Bloodline Mutation') {
                const scelte = p.scelte.filter(s => s.fonte === nome).map(s => s.valore);
                const presente = c.flag === 'traitTwo' ? scelte.includes('second-trait')
                    : c.flag === 'damageType' ? scelte.includes('resistance')
                        : c.flag !== 'scelta1' || p.sottoclasse !== 'Bloodline: Aberrant';
                if (quante !== Number(presente)) esito.push(nome + ': casella condizionale ' + c.flag);
                continue;
            }
            if (c.inveceDi && imposti.has(nome)) {
                const livello = p.posti.find(x => x.talento === nome)!.livello;
                const gia = p.assi?.origine.talentoBackground === c.inveceDi || p.concessi.some(x => x.talento === c.inveceDi && x.livello < livello);
                if (quante !== Number(gia)) esito.push(nome + ': alternativa incoerente con ' + c.inveceDi);
                continue;
            }
            if (quante !== n) esito.push(`${nome}: ${quante} caselle «${c.flag}» per ${n} copie`);
        }
    }
    // Anche una casella testuale in più è illegale (es. formule da maestro senza il grado).
    const residue = new Map(testiAttesi(inv, p).map(t => [`${t.fonte}|${t.flag}`, t.quante]));
    for (const s of p.scelte) {
        if (!copie.has(s.fonte) || !s.flag.startsWith('testo:')) continue;
        const chiave = `${s.fonte}|${s.flag}`;
        residue.set(chiave, (residue.get(chiave) ?? 0) - 1);
    }
    for (const [chiave, n] of residue) {
        if (n !== 0) esito.push(`${chiave}: ${Math.abs(n)} caselle ${n > 0 ? 'mancanti' : 'in eccesso'}`);
    }
    // Consult the Spirits: ogni copia un'abilità diversa, in cui si è maestri al suo livello (un abbinamento posti → abilità)
    const livelliConsult = p.posti.filter(x => x.talento === 'Consult the Spirits').map(x => x.livello);
    const sceltiConsult = p.scelte.filter(s => s.fonte === 'Consult the Spirits' && s.flag === 'consultTheSpiritsSkill').map(s => s.valore ?? '');
    if (new Set(sceltiConsult).size !== sceltiConsult.length) esito.push('Consult the Spirits: abilità ripetuta');
    // il piano assegna le caselle alle copie nell'ordine dei livelli: la copia i-esima ha l'abilità i-esima, e ne è maestra al suo livello
    [...livelliConsult].sort((a, b) => a - b).forEach((livello, i) => {
        if (sceltiConsult[i] !== undefined && grado(sceltiConsult[i], livello) < GRADI.indexOf('master')) {
            esito.push(`Consult the Spirits: non maestro nell'abilità scelta (copia ${i + 1}, ${sceltiConsult[i]} al ${livello}°)`);
        }
    });
    // un talento che ne dà un altro «nella stessa abilità»: la casella del dato lo dice, e i due valori sono uguali
    for (const [donante, dato] of Object.entries(STESSA_ABILITA)) {
        if (!copie.has(donante)) continue;
        const origine = p.scelte.filter(s => s.fonte === donante && s.flag === 'testo:abilita');
        const legate = p.scelte.filter(s => s.fonte === dato && s.stessaDi === `${donante}|testo:abilita`);
        if (!legate.length) esito.push(`${dato} dato da ${donante}: manca il legame con la sua abilità`);
        // una copia del donante per ogni dato, nello stesso ordine (le caselle del dato stanno dopo quelle dei talenti presi ai posti)
        legate.forEach((l, i) => {
            if (!origine[i]) esito.push(`${dato} dato da ${donante}: il legame punta a una casella d'origine che non c'è (copia ${i + 1})`);
            else if (l.valore !== origine[i].valore) esito.push(`${dato} dato da ${donante}: ${l.valore} invece di ${origine[i].valore}`);
        });
    }
    for (const nome of new Set([...p.posti.map(x => x.talento), ...p.concessi.map(c => c.talento)])) {
        const n = (copie.get(nome) ?? 0) + Number(p.assi?.origine.talentoBackground === nome);
        if (n > (talenti.get(nome)?.volte ?? 1)) esito.push(`${nome} preso ${n} volte`);
    }

    // posti: quelli della classe senza origine, quelli dati da un talento con la loro
    for (const t of sotto.talentiDati) {
        if (t.posto !== undefined && !p.posti.some(x => x.tipo === 'class' && x.livello === t.posto && x.talento === t.nome && !x.origine)) {
            esito.push(`${t.nome} manca dal posto di classe di ${t.posto}`);
        }
    }
    const chiave = (tipo: string, livello: number, origine = '') => `${tipo} ${String(livello).padStart(2, '0')} ${origine}`;
    const posti = [
        ...inv.posti.class.map(l => chiave('class', l)), ...inv.posti.skill.map(l => chiave('skill', l)),
        ...inv.posti.general.map(l => chiave('general', l)), ...inv.posti.ancestry.map(l => chiave('ancestry', l)),
        ...p.posti.filter(x => x.talento === 'Natural Ambition').map(x => chiave('class', x.livello, 'ambizione')),
        ...p.posti.filter(x => x.talento === 'General Training').map(x => chiave('general', x.livello, 'addestramento generale')),
    ].sort(confronta);
    const pieni = p.posti.map(x => chiave(x.tipo, x.livello, x.origine)).sort(confronta);
    if (JSON.stringify(posti) !== JSON.stringify(pieni)) esito.push(`posti: attesi ${posti.length}, pieni ${pieni.length}`);
    return esito;
}

/** Regole delle sottoclassi del Ladro; i valori attesi sono scritti a mano da JSON e manuale (fonti nel report) */
describe('regole di sottoclasse del Ladro', () => {
    let inv: Inventario;
    let piano: Piano;
    const di = (sottoclasse: string) => piano.personaggi.filter(p => p.sottoclasse === sottoclasse);
    const con = (talento: string) => piano.personaggi.filter(p => p.posti.some(x => x.talento === talento));

    beforeAll(() => {
        inv = inventario('Rogue');
        piano = pianifica(inv, SEME);
    }, 60_000);

    it('l\'Avenger ha 3 abilità libere iniziali, non le 7 della classe', () => {
        expect(di('Avenger').length).toBeGreaterThan(0);
        for (const p of di('Avenger')) expect(p.abilitaIniziali.length, p.id).toBeLessThanOrEqual(3);
        const quattro = { ...di('Avenger')[0], abilitaIniziali: ['acrobatics', 'arcana', 'athletics', 'crafting'] };
        expect(errori(inv, quattro).join()).toContain('troppe abilità iniziali');
    });

    it('il Mastermind non ripete fra le iniziali l\'abilità che ha scelto', () => {
        expect(di('Mastermind').length).toBeGreaterThan(0);
        for (const p of di('Mastermind')) {
            const scelta = p.scelte.find(s => s.fonte === 'Mastermind')!.valore!;
            expect(p.abilitaIniziali, p.id).not.toContain(scelta);
            const doppia = { ...p, abilitaIniziali: [...p.abilitaIniziali.slice(1), scelta] };
            expect(errori(inv, doppia).join(), p.id).toContain(`abilità iniziale già data: ${scelta}`);
        }
    });

    it('Sawtooth Grapple arriva dall\'Avenger di Achaekek, senza il giudizio del GM', () => {
        const lo = con('Sawtooth Grapple');
        expect(lo.length).toBeGreaterThan(0);
        for (const p of lo) {
            expect(p.sottoclasse, p.id).toBe('Avenger');
            expect(p.scelte.find(s => s.flag === 'deity')?.valore, p.id).toBe('Achaekek');
            expect(p.posti.map(x => x.talento), p.id).not.toContain('Unconventional Weaponry');
        }
        const senzaDio = { ...lo[0], scelte: lo[0].scelte.filter(s => s.flag !== 'deity') };
        expect(errori(inv, senzaDio).join()).toContain('Sawtooth Grapple');
        // Achaekek dà Furtività, che il Ladro ha già: quel personaggio è nel caso «già addestrata»
        for (const p of lo) expect(p.giaAddestrato?.fonte, p.id).toBe('Avenger');
        expect(errori(inv, { ...lo[0], giaAddestrato: null }).join()).toContain('caso «già addestrata» discorde con Achaekek');
        expect(di('Avenger').some(p => !p.giaAddestrato)).toBe(true);
    });

    it('un Truffatore Mistico prende Magical Trickster al 2°, gli altri no', () => {
        const presto = (p: Personaggio) => p.posti.some(x => x.talento === 'Magical Trickster' && x.livello === 2);
        expect(di('Eldritch Trickster').some(presto)).toBe(true);
        const ladro = di('Thief')[0];
        const posti = ladro.posti.map(x => (x.tipo === 'class' && x.livello === 2 ? { ...x, talento: 'Magical Trickster' } : x));
        expect(errori(inv, { ...ladro, posti }).join()).toContain('Magical Trickster: livello 4');
    });

    it('la tabella delle caratteristiche da incantesimo ha tutte le Dedizioni del Truffatore Mistico', () => {
        const opzioni = inv.sottoclassi.find(s => s.nome === 'Eldritch Trickster')!.scelte.flatMap(c => c.opzioni ?? []);
        expect(INCANTESIMO.map(([classe]) => `${classe} Dedication`).sort()).toEqual([...opzioni].sort());
    });

    it.each(INCANTESIMO)('il Truffatore Mistico con %s Dedication usa Destrezza e la caratteristica da incantesimo', (classe, caratteristiche) => {
        const chiavi = new Set(di('Eldritch Trickster')
            .filter(p => p.concessi.some(c => c.talento === `${classe} Dedication`)).map(p => p.chiave));
        expect([...chiavi].map(String).sort()).toEqual(['null', ...caratteristiche].sort());
    });

    it('l\'Avenger non ha Surprise Attack', () => {
        const finto = {
            nome: 'Finto', livello: 1, volte: 1, scelte: [], concede: [], concedeLiberi: [], concedeStessaAbilita: [],
            requisiti: [{ tipo: 'privilegio' as const, nome: 'surprise attack', livello: 1 }],
        };
        const conFinto = { ...inv, riempimento: { ...inv.riempimento, general: [...inv.riempimento.general, finto] } };
        const conLui = (p: Personaggio) => errori(conFinto, { ...p, posti: [...p.posti, { livello: 20, tipo: 'general', talento: 'Finto' }] }).join();
        expect(conLui(di('Avenger')[0])).toContain('Finto al 20: manca');
        expect(conLui(di('Thief')[0])).not.toContain('Finto al 20: manca');
    });

    it('al 1° solo la caratteristica chiave arriva a +4, e gli incrementi bastano davvero', () => {
        const ladro = di('Thief')[0];
        const guasti = (caratteristicheMinime: Record<string, number>) => errori(inv, { ...ladro, caratteristicheMinime }).join();
        expect(guasti({ dex: 4, cha: 4 })).toContain('caratteristiche impossibili');
        expect(guasti({ dex: 4, cha: 3 })).not.toContain('caratteristiche impossibili');
        // l'incremento di classe va a Destrezza: tre caratteristiche a +3 non ci stanno, e nemmeno 4, 3 e 2
        expect(guasti({ str: 3, cha: 3, int: 3 })).toContain('caratteristiche impossibili');
        expect(guasti({ str: 3, cha: 3, int: 2 })).toContain('caratteristiche impossibili');
        expect(guasti({ str: 3, cha: 2, int: 2 })).not.toContain('caratteristiche impossibili');
        const doppia = { ...ladro, abilitaIniziali: [ladro.abilitaIniziali[0], ...ladro.abilitaIniziali.slice(0, -1)] };
        expect(errori(inv, doppia).join()).toContain('abilità iniziale ripetuta');
    });

    it('il piano non chiede caratteristiche che gli incrementi di 1° non possono dare', () => {
        for (const p of piano.personaggi) expect(raggiungibile(p.caratteristicheMinime, p.chiave ?? 'dex'), p.id).toBe(true);
    });

    it('Armor Proficiency addestra nel tipo di armatura successivo', () => {
        const lo = con('Armor Proficiency');
        expect(lo.length).toBeGreaterThan(0);
        // il ramo dell'armatura pesante: chi ha già la media (Avenger, Ruffian) lo prende, e almeno uno di loro nel piano
        expect(lo.some(p => CON_MEDIA.includes(p.sottoclasse)), 'una sottoclasse con la media').toBe(true);
        expect(lo.some(p => !CON_MEDIA.includes(p.sottoclasse)), 'una sottoclasse con la sola leggera').toBe(true);
        for (const p of lo) {
            const attesa = CON_MEDIA.includes(p.sottoclasse) ? 'heavy' : 'medium';
            expect(p.scelte.find(s => s.fonte === 'Armor Proficiency')?.valore, p.id).toBe(attesa);
        }
    });

    it('Consult the Spirits usa l\'abilità in cui il personaggio è maestro, una diversa per ogni copia', () => {
        const lo = con('Consult the Spirits');
        expect(lo.length).toBeGreaterThan(0);
        for (const p of lo) expect(errori(inv, p).filter(e => e.startsWith('Consult')), p.id).toEqual([]);
        // un personaggio con più copie: ognuna con la sua abilità
        const piu = lo.find(p => p.posti.filter(x => x.talento === 'Consult the Spirits').length >= 2)!;
        expect(piu, 'un personaggio con due copie').toBeTruthy();
        const caselle = piu.scelte.filter(s => s.fonte === 'Consult the Spirits' && s.flag === 'consultTheSpiritsSkill');
        expect(new Set(caselle.map(s => s.valore)).size).toBe(caselle.length);
        // la stessa abilità due volte
        const doppia = piu.scelte.map(s => (s === caselle[1] ? { ...s, valore: caselle[0].valore } : s));
        expect(errori(inv, { ...piu, scelte: doppia }).join()).toContain('Consult the Spirits: abilità ripetuta');
        // un'abilità in cui non è maestro
        const altra = piu.scelte.map(s => (s === caselle[1] ? { ...s, valore: 'nessuna-abilita' } : s));
        expect(errori(inv, { ...piu, scelte: altra }).join()).toContain('non maestro');
        // una casella in meno di quante sono le copie
        expect(errori(inv, { ...piu, scelte: piu.scelte.filter(s => s !== caselle[1]) }).join()).toContain('caselle «consultTheSpiritsSkill»');
    });

    it('Consult the Spirits: l\'abilità di ogni copia è maestra al livello di quella copia, non in una permutazione qualsiasi', () => {
        const maestra = (p: Personaggio, abilita: string, livello: number) =>
            p.aumenti.some(a => a.abilita === abilita && ['master', 'legendary'].includes(a.grado) && a.livello <= livello);
        let scambiati = 0;
        for (const p of con('Consult the Spirits')) {
            const livelli = p.posti.filter(x => x.talento === 'Consult the Spirits').map(x => x.livello).sort((a, b) => a - b);
            const caselle = p.scelte.filter(s => s.fonte === 'Consult the Spirits' && s.flag === 'consultTheSpiritsSkill');
            // ogni copia, nell'ordine dei livelli, ha la sua casella ed è maestra: così il piano le assegna
            livelli.forEach((l, i) => expect(maestra(p, caselle[i].valore!, l), `${p.id}: copia ${i + 1}`).toBe(true));
            // lo scambio di due abilità che porta una copia a un'abilità non ancora maestra al suo livello (la permutazione sarebbe valida)
            for (let i = 0; i < livelli.length; i++) {
                for (let j = i + 1; j < livelli.length; j++) {
                    if (maestra(p, caselle[j].valore!, livelli[i])) continue;
                    scambiati++;
                    const scambio = p.scelte.map(s => (s === caselle[i] ? { ...s, valore: caselle[j].valore } : s === caselle[j] ? { ...s, valore: caselle[i].valore } : s));
                    expect(errori(inv, { ...p, scelte: scambio }).join(), `${p.id}: ${i + 1}↔${j + 1}`).toContain('non maestro');
                }
            }
        }
        expect(scambiati, 'un personaggio con due copie in cui lo scambio è illegale').toBeGreaterThan(0);
    });

    it('l\'abilità di Quah Bond è la stessa di Assurance', () => {
        const lo = con('Quah Bond');
        expect(lo.length).toBeGreaterThan(0);
        for (const p of lo) {
            expect(errori(inv, p).filter(e => e.includes('Quah')), p.id).toEqual([]);
            const senza = p.scelte.map(s => ({ fonte: s.fonte, flag: s.flag, valore: s.valore, variante: s.variante }));
            expect(errori(inv, { ...p, scelte: senza }).join(), p.id).toContain('Assurance dato da Quah Bond');
            // il legame c'è ma i due valori sono diversi: non è la stessa abilità
            const valori = (quah: string, assurance: string) => p.scelte.map(s => (s.fonte === 'Quah Bond' && s.flag === 'testo:abilita' ? { ...s, valore: quah }
                : s.fonte === 'Assurance' && s.stessaDi ? { ...s, valore: assurance } : s));
            expect(errori(inv, { ...p, scelte: valori('medicine', 'stealth') }).join(), p.id).toContain('Assurance dato da Quah Bond');
            expect(errori(inv, { ...p, scelte: valori('medicine', 'medicine') }).filter(e => e.includes('Quah')), p.id).toEqual([]);
            // il legame c'è ma la casella d'origine di Quah Bond no: un riferimento senza origine è un errore
            const senzaOrigine = p.scelte.filter(s => !(s.fonte === 'Quah Bond' && s.flag === 'testo:abilita'));
            expect(errori(inv, { ...p, scelte: senzaOrigine }).join(), p.id).toContain('casella d\'origine che non c\'è');
        }
    });

    it('un talento ripetibile che sceglie un terreno (non un\'abilità) può ripetere lo stesso prerequisito', () => {
        // almeno un personaggio prende due volte Terrain Stalker (la sua scelta è un terreno): l'esclusione dell'abilità vale solo per Consult the Spirits
        const doppi = con('Terrain Stalker').filter(p => p.posti.filter(x => x.talento === 'Terrain Stalker').length >= 2);
        expect(doppi.length).toBeGreaterThan(0);
        for (const p of doppi) {
            expect(errori(inv, p), p.id).toEqual([]);
            const terreni = p.scelte.filter(s => s.fonte === 'Terrain Stalker').map(s => s.valore);
            expect(new Set(terreni).size, `${p.id}: un terreno diverso per copia`).toBe(terreni.length);
        }
    });

    it('anche un talento imposto dalla sottoclasse ha una casella per ogni sua scelta (Avenger Dedication con una scelta aperta)', () => {
        const conScelta = {
            ...inv, dedizioni: inv.dedizioni.map(d => (d.nome === 'Avenger Dedication'
                ? { ...d, scelte: [{ fonte: d.nome, flag: 'finta', opzioni: null, copre: [] }] } : d)),
        };
        const lo = di('Avenger').filter(p => [...p.concessi.map(c => c.talento), ...p.posti.map(x => x.talento)].includes('Avenger Dedication'));
        expect(lo.length).toBeGreaterThan(0);
        for (const p of lo) expect(errori(conScelta, p).join(), p.id).toContain('Avenger Dedication: 0 caselle «finta» per 1 copie');
    });

    it('anche la Dedizione data ha una casella per ogni sua scelta', () => {
        const conScelta = piano.personaggi.filter(p => {
            const d = inv.dedizioni.find(x => p.concessi.some(c => c.talento === x.nome));
            return d && d.scelte.some(c => p.scelte.some(s => s.fonte === d.nome && s.flag === c.flag));
        });
        expect(conScelta.length).toBeGreaterThan(0);
        for (const p of conScelta) {
            const d = inv.dedizioni.find(x => p.concessi.some(c => c.talento === x.nome))!;
            for (const c of d.scelte.filter(x => p.scelte.some(s => s.fonte === d.nome && s.flag === x.flag))) {
                const senza = p.scelte.filter(s => !(s.fonte === d.nome && s.flag === c.flag));
                expect(errori(inv, { ...p, scelte: senza }).join(), `${p.id}: ${d.nome}|${c.flag}`).toContain(`${d.nome}: 0 caselle «${c.flag}» per 1 copie`);
            }
        }
    });

    it('un talento imposto dalla sottoclasse dà a sua volta ciò che concede, e una concessione che si ripete è un errore', () => {
        const conDono = {
            ...inv, dedizioni: inv.dedizioni.map(d => (d.nome === 'Avenger Dedication' ? { ...d, concede: ['Shield Block'] } : d)),
        };
        const avenger = pianifica(conDono, SEME).personaggi.filter(p => p.sottoclasse === 'Avenger');
        expect(avenger.length).toBeGreaterThan(0);
        for (const p of avenger) expect(p.concessi, p.id).toContainEqual({ livello: 2, talento: 'Shield Block' });
        const doppia = {
            ...inv, sottoclassi: inv.sottoclassi.map(s => (s.nome === 'Thief'
                ? { ...s, talentiDati: [{ nome: 'Nimble Dodge', livello: 1 }, { nome: 'Nimble Dodge', livello: 1 }] } : s)),
        };
        expect(() => pianifica(doppia, SEME)).toThrow('è già stato dato');
    });

    it('le opzioni di un elenco chiuso non si ripetono nel risultato', () => {
        const aggiungi = (t: Talento): Talento => (t.nome === 'Consult the Spirits'
            ? { ...t, scelte: t.scelte.map(c => ({ ...c, opzioni: [...(c.opzioni ?? []), 'zzz'] })) } : t);
        const finto = { ...inv, riempimento: { skill: inv.riempimento.skill.map(aggiungi), general: inv.riempimento.general.map(aggiungi), ancestry: inv.riempimento.ancestry } };
        const conLui = pianifica(finto, SEME);
        expect(conLui.opzioniScoperte.filter(o => o === 'Consult the Spirits: zzz')).toEqual(['Consult the Spirits: zzz']);
    });

    it('la caratteristica da incantesimo della Dedizione è quella con cui ci si qualifica', () => {
        const psichico = di('Eldritch Trickster').find(p => p.concessi.some(c => c.talento === 'Psychic Dedication') && p.chiave !== null)!;
        expect(psichico).toBeTruthy();
        expect(errori(inv, psichico).join()).not.toContain('la Dedizione non si qualifica');
        const altra = psichico.chiave === 'int' ? 'cha' : 'int';
        expect(errori(inv, { ...psichico, caratteristicheMinime: { [altra]: 2 } }).join()).toContain('la Dedizione non si qualifica');
    });

    it('realizzabile() dice la stessa cosa del controllo indipendente', () => {
        const casi: Array<Record<string, number>> = [
            { dex: 4, cha: 4 }, { dex: 4, cha: 3 }, { str: 3, cha: 3, int: 3 }, { str: 3, cha: 3, int: 2 }, { str: 3, cha: 2, int: 2 },
            { dex: 4, int: 4 }, { dex: 4, wis: 3, int: 3 }, { cha: 4 }, { cha: 4, dex: 3, con: 2 }, { str: 4, dex: 4 }, { int: 3, wis: 3, cha: 3, con: 3 },
            { dex: 4, str: 3, wis: 3, cha: 2 }, { con: 2, wis: 2, int: 2, cha: 2, str: 2 },
        ];
        for (const chiave of ['dex', 'cha', 'int']) {
            for (const minimi of casi) expect(realizzabile(minimi, chiave), `${chiave} ${JSON.stringify(minimi)}`).toBe(raggiungibile(minimi, chiave));
        }
    });

    it('un\'abilità data da ordine, mistero, stirpe, patrono, eidolon o divinità è decisa nel piano', () => {
        for (const fonte of Object.keys(SOTTOSCELTE)) {
            const lo = piano.personaggi.filter(p => p.sottoclasse === fonte || p.concessi.some(c => c.talento === fonte));
            expect(lo.length, fonte).toBeGreaterThan(0);
            for (const p of lo) {
                expect(errori(inv, p).filter(e => e.includes(fonte)), p.id).toEqual([]);
            }
            const libero = lo.find(p => !p.giaAddestrato)!;
            expect(libero, `${fonte}: caso «non addestrata»`).toBeTruthy();
            const valore = libero.scelte.find(s => s.fonte === fonte && s.flag === SOTTOSCELTE[fonte].casella)!.valore!;
            const [abilita] = abilitaDellaScelta(fonte, valore);
            const guasto = { ...libero, abilitaIniziali: [...libero.abilitaIniziali, abilita] };
            expect(errori(inv, guasto).join(), fonte).toContain(`caso «non addestrata» di ${fonte}`);
            // caso «già addestrata»: senza le abilità iniziali che lo rendono tale, la concessione è fittizia
            const gia = lo.find(p => p.giaAddestrato?.fonte === fonte && p.abilitaIniziali.length > 0);
            if (gia && fonte !== 'Avenger') {
                const senza = { ...gia, abilitaIniziali: [] };
                expect(errori(inv, senza).join(), `${fonte}: già addestrata senza abilità iniziali`).toMatch(/non è addestrata prima|senza /);
            }
        }
    });

    it('i talenti dati da un altro talento stanno fra i concessi, e non si prendono due volte', () => {
        const attesi: Array<[string, string[]]> = [
            ['Viking Shieldbearer', ['Shield Block']], ['Clever Improviser', ['Untrained Improvisation']],
            ['Predictive Purchase (Rogue)', ['Prescient Planner', 'Prescient Consumable']],
        ];
        for (const [talento, dati] of attesi) {
            const lo = con(talento);
            expect(lo.length, talento).toBeGreaterThan(0);
            for (const p of lo) {
                expect(p.concessi.map(c => c.talento), p.id).toEqual(expect.arrayContaining(dati));
                for (const dato of dati) expect(p.posti.map(x => x.talento), p.id).not.toContain(dato);
                const senza = { ...p, concessi: p.concessi.filter(c => c.talento !== dati[0]) };
                expect(errori(inv, senza).join(), p.id).toContain('concessioni:');
            }
        }
    });

    it('un talento con una scelta aperta si prende due volte, per provare due valori', () => {
        const finto: Talento = {
            nome: 'Finto Aperto', livello: 20, volte: 1, concede: [], concedeLiberi: [], concedeStessaAbilita: [], requisiti: [],
            scelte: [{ fonte: 'Finto Aperto', flag: 'valore', opzioni: null, copre: [] }],
        };
        const conLui = pianifica({ ...inv, talenti: [...inv.talenti, finto] }, SEME);
        const caselle = conLui.personaggi.flatMap(p => p.scelte.filter(s => s.fonte === finto.nome));
        expect(new Set(caselle.map(s => s.variante)).size).toBeGreaterThanOrEqual(2);
        expect(conLui.aperteScoperte).toEqual([]);
    });

    it('il controllo è rosso se la sottoclasse o le scelte del piano sono guastate', () => {
        const vendicatore = di('Avenger')[0];
        const altro = vendicatore.posti.map(x => (x.talento === 'Avenger Dedication' ? { ...x, talento: 'Strong Arm' } : x));
        expect(errori(inv, { ...vendicatore, posti: altro }).join()).toContain('Avenger Dedication manca dal posto di classe di 2');

        const mente = di('Mastermind')[0];
        const banana = mente.scelte.map(s => (s.fonte === 'Mastermind' ? { ...s, valore: 'banana' } : s));
        expect(errori(inv, { ...mente, scelte: banana }).join()).toContain('«banana» non è fra le opzioni');
        expect(errori(inv, { ...di('Thief')[0], chiave: 'con' }).join()).toContain('chiave non ammessa');

        const mistico = di('Eldritch Trickster').find(p => p.concessi.some(c => c.talento === 'Wizard Dedication'))!;
        const diversa = mistico.scelte.map(s => (s.valore === 'Wizard Dedication' ? { ...s, valore: 'Bard Dedication' } : s));
        expect(errori(inv, { ...mistico, scelte: diversa }).join()).toContain('concessioni:');

        const ambizioso = piano.personaggi.find(p => p.posti.some(x => x.origine === 'ambizione'))!;
        const spoglio = {
            ...ambizioso, posti: ambizioso.posti.map(x => ({ livello: x.livello, tipo: x.tipo, talento: x.talento })),
            scelte: ambizioso.scelte.filter(s => s.fonte !== 'Natural Ambition' && s.fonte !== 'General Training'),
        };
        expect(errori(inv, spoglio).join()).toContain('posti: attesi');
    });
});

describe('regole delle muse', () => {
    let inv: Inventario;
    let piano: Piano;

    beforeAll(() => {
        inv = inventario('Bard');
        piano = pianifica(inv, SEME);
    }, 60_000);

    it('la via del compagno maturo corrisponde ai prerequisiti e agli effetti dei JSON grezzi', () => {
        const dati = new Map(grezzi().map(f => [f.name, f.system]));
        const coro = dati.get('Chorus Companion')!;
        expect(coro.level?.value).toBe(12);
        expect(coro.prerequisites?.value.map(r => r.value)).toEqual(['zoophonia muse', 'mature animal companion']);
        const via = leggiPrerequisito(coro.prerequisites!.value[1].value);
        expect(via.tipo).toBe('archetipo');
        if (via.tipo !== 'archetipo') return;
        const [dedizione, maturo] = via.talenti.map(n => dati.get(n)!);
        expect(dedizione).toMatchObject({
            category: 'class', level: { value: 2 }, traits: { value: ['archetype', 'dedication'] },
            prerequisites: { value: [{ value: 'trained in Nature' }] },
        });
        expect(dedizione.description?.value).toContain('gain the service of a young animal companion');
        expect(maturo).toMatchObject({
            category: 'class', level: { value: 4 }, traits: { value: ['archetype'] },
            prerequisites: { value: [{ value: via.talenti[0] }] },
        });
        expect(maturo.description?.value).toContain('becoming mature animal companions');
    });

    it('Chorus Companion usa i posti ordinari di classe e prova due tipi di compagno', () => {
        const via = ['Beastmaster Dedication', 'Mature Beastmaster Companion', 'Chorus Companion'];
        const dedizioni = new Set(grezzi().filter(f => f.system.traits?.value?.includes('dedication')).map(f => f.name));
        const bardi = piano.personaggi.filter(p => p.posti.some(x => via.includes(x.talento)));
        expect(bardi).toHaveLength(2);
        for (const p of bardi) {
            expect(p.sottoclasse).toBe('Zoophonia');
            expect(p.abilitaIniziali).toContain('nature');
            expect([...p.posti, ...p.concessi].map(x => x.talento).filter(n => dedizioni.has(n))).toEqual([via[0]]);
            expect(p.posti.filter(x => via.includes(x.talento))).toEqual(via.map((talento, i) => ({
                tipo: 'class', livello: [2, 4, 12][i], talento,
            })));
            expect(p.scelte.filter(s => s.fonte === via[0] && s.flag === 'companionType')).toHaveLength(1);
            expect(errori(inv, p)).toEqual([]);
            const senza = (nome: string) => errori(inv, { ...p, posti: p.posti.filter(x => x.talento !== nome) }).join();
            expect(senza(via[0])).toContain('Mature Beastmaster Companion al 4: manca');
            expect(senza(via[1])).toContain('Chorus Companion al 12: manca');
            const tardi = p.posti.map(x => x.talento === via[1] ? { ...x, livello: 14 } : x).sort((a, b) => a.livello - b.livello);
            expect(errori(inv, { ...p, posti: tardi }).join()).toContain('Chorus Companion al 12: manca');
            expect(errori(inv, { ...p, abilitaIniziali: p.abilitaIniziali.filter(a => a !== 'nature') }).join())
                .toContain('Beastmaster Dedication al 2: manca');
            expect(errori(inv, { ...p, scelte: p.scelte.filter(s => s.fonte !== via[0]) }).join()).toContain('0 caselle «companionType»');
        }
        const tipi = bardi.flatMap(p => p.scelte.filter(s => s.fonte === via[0] && s.flag === 'companionType'));
        expect(duePerScelta(tipi)).toBe(true);
        expect(duePerScelta(tipi.map((s, i) => ({ ...s, valore: i ? 'inesistente-B' : 'inesistente-A' })))).toBe(false);
        expect(duePerScelta(tipi.map(s => ({ ...s, variante: s.variante + 1 })))).toBe(false);
    });

    it('con la maturità al 14° riserva il primo posto successivo per Chorus Companion', () => {
        const archetipi = inv.archetipi.map(t => t.nome === 'Mature Beastmaster Companion' ? { ...t, livello: 14 } : t);
        const tardivo = { ...inv, archetipi };
        const risultato = pianifica(tardivo, SEME);
        expect(risultato.scoperti).toEqual([]);
        const via = ['Beastmaster Dedication', 'Mature Beastmaster Companion', 'Chorus Companion'];
        const bardi = risultato.personaggi.filter(p => p.posti.some(x => via.includes(x.talento)));
        expect(bardi).toHaveLength(2);
        for (const p of bardi) {
            expect(p.posti.filter(x => via.includes(x.talento))).toEqual(via.map((talento, i) => ({
                tipo: 'class', livello: [2, 14, 16][i], talento,
            })));
            expect(errori(tardivo, p)).toEqual([]);
        }
    });

    it('trova la via anche in un’alternativa quando Natura leggendaria è irraggiungibile al 12°', () => {
        const feats = loader.getFeats().map(f => f.name === 'Chorus Companion'
            ? { ...f, prerequisites: ['zoophonia muse', 'mature animal companion or legendary in Nature'] } : f);
        const lettura = vi.spyOn(loader, 'getFeats').mockReturnValueOnce(feats);
        let alternativo: Inventario;
        try {
            alternativo = inventario('Bard');
        } finally {
            lettura.mockRestore();
        }
        expect(alternativo.archetipi.map(t => t.nome)).toEqual(['Beastmaster Dedication', 'Mature Beastmaster Companion']);
        const risultato = pianifica(alternativo, SEME);
        const bardi = risultato.personaggi.filter(p => p.posti.some(x => x.talento === 'Chorus Companion' && x.livello === 12));
        expect(bardi).toHaveLength(2);
        for (const p of bardi) expect(errori(alternativo, p)).toEqual([]);
    });

    it('Zoophonia con una Dedizione incompatibile non acquisisce neanche parte della via', () => {
        const nome = 'Altra Dedication';
        const altra = { ...inv.archetipi[0], nome, requisiti: [], scelte: [], concede: [], giaAddestrato: null };
        const sottoclassi = inv.sottoclassi.map(s => s.nome === 'Zoophonia'
            ? { ...s, talentiDati: [...s.talentiDati, { nome, livello: 1 }] } : s);
        const risultato = pianifica({ ...inv, sottoclassi, dedizioni: [altra] }, SEME);
        expect(risultato.personaggi.some(p => p.sottoclasse === 'Zoophonia' && p.concessi.some(c => c.talento === nome))).toBe(true);
        expect(risultato.scoperti).toEqual(['Chorus Companion']);
        const via = ['Beastmaster Dedication', 'Mature Beastmaster Companion', 'Chorus Companion'];
        for (const p of risultato.personaggi) {
            expect([...p.posti, ...p.concessi].some(x => via.includes(x.talento))).toBe(false);
            expect(p.scelte.some(s => via.includes(s.fonte))).toBe(false);
        }
    });

    it('la via dipende dal prerequisito e viene scartata se la maturità occupa l’ultimo posto', () => {
        const nome = 'Talento di prova';
        const talenti = inv.talenti.map(t => t.nome === 'Chorus Companion' ? { ...t, nome } : t);
        const altro = pianifica({ ...inv, talenti }, SEME);
        expect(altro.scoperti).toEqual([]);
        expect(altro.personaggi.filter(p => p.posti.some(x => x.talento === nome))).toHaveLength(2);
        const archetipi = inv.archetipi.map(t => t.nome === 'Mature Beastmaster Companion' ? { ...t, livello: 20 } : t);
        const senzaPosto = pianifica({ ...inv, talenti, archetipi }, SEME);
        expect(senzaPosto.scoperti).toEqual([nome]);
        expect(senzaPosto.personaggi.some(p => p.posti.some(x => x.talento === 'Beastmaster Dedication'))).toBe(false);
    });

    it('ogni musa dà il suo talento, una volta sola', () => {
        // scritti a mano da `class-features/bard/*.json` (una musa = un privilegio con il suo GrantItem)
        const doni: Record<string, string> = {
            Enigma: 'Bardic Lore', Maestro: 'Lingering Composition', Polymath: 'Versatile Performance',
            Trickster: 'Bamboozling Performance', Warrior: 'Martial Performance', Zoophonia: 'Zoophonic Communication',
        };
        for (const [musa, dono] of Object.entries(doni)) {
            const p = piano.personaggi.find(x => x.sottoclasse === musa)!;
            expect(p.concessi.map(c => c.talento), musa).toContain(dono);
            expect(errori(inv, { ...p, concessi: p.concessi.filter(c => c.talento !== dono) }).join(), musa).toContain('concessioni:');
            expect(errori(inv, { ...p, concessi: [...p.concessi, { livello: 1, talento: dono }] }).join(), musa).toContain('concessioni:');
        }
    });

    it('la musa aggiunta vale dal livello di Multifarious Muse', () => {
        const muse = (t: Talento) => t.requisiti.flatMap(r => (r.tipo === 'sottoclasse' ? [r.nome] : []));
        const p = piano.personaggi.find(x => {
            const aggiunte = x.scelte.filter(s => s.fonte === 'Multifarious Muse' && s.flag === 'muse').map(s => s.valore!.toLowerCase());
            return x.posti.some(y => muse(talentiDi(inv).get(y.talento)!).some(m => aggiunte.includes(m) && m !== x.sottoclasse.toLowerCase()));
        })!;
        expect(p).toBeTruthy();
        expect(errori(inv, p)).toEqual([]);
        const tardi = p.posti.map(x => (x.talento === 'Multifarious Muse' ? { ...x, livello: 20 } : x)).sort((a, b) => a.livello - b.livello);
        expect(errori(inv, { ...p, posti: tardi }).join()).toContain('"tipo":"sottoclasse"');
    });

    it('Multifarious Muse: il talento è di 1° e della musa scelta, e ogni musa è nuova', () => {
        const con = piano.personaggi.filter(x => x.posti.some(y => y.talento === 'Multifarious Muse'));
        expect(con.length).toBeGreaterThan(0);
        // il primo personaggio: la sua prima musa aggiunta è una che non è Enigma (Bardic Lore chiede proprio la musa Enigma)
        const p = con.find(x => x.scelte.find(s => s.fonte === 'Multifarious Muse' && s.flag === 'muse')?.valore?.toLowerCase() !== 'enigma')!;
        expect(p, 'un personaggio la cui prima musa aggiunta non è Enigma').toBeTruthy();
        expect(errori(inv, p)).toEqual([]);
        // un talento di 1° che non è di quella musa al posto di quello giusto: Bardic Lore è di 1° ma è il talento della musa Enigma,
        // non di quella scelta
        const dono = p.scelte.find(s => s.fonte === 'Multifarious Muse' && s.flag !== 'muse')!.valore!;
        const altro = p.scelte.map(s => (s.fonte === 'Multifarious Muse' && s.valore === dono ? { ...s, valore: 'Bardic Lore' } : s));
        expect(errori(inv, { ...p, scelte: altro }).join()).toContain('Multifarious Muse:');
        // la musa scelta è la propria
        const propria = p.scelte.map(s => (s.fonte === 'Multifarious Muse' && s.flag === 'muse' ? { ...s, valore: p.sottoclasse } : s));
        expect(errori(inv, { ...p, scelte: propria }).join()).toContain('è già una delle tue');
    });

    it('un talento dato da una musa che ha una scelta la tiene: la casella non sparisce', () => {
        const conBardic = (t: Talento) => (t.nome === 'Bardic Lore' ? { ...t, scelte: [{ fonte: 'Bardic Lore', flag: 'sintetica', opzioni: null, copre: [] }] } : t);
        const finto = { ...inv, talenti: inv.talenti.map(conBardic) };
        const conLui = pianifica(finto, SEME);
        const enigma = conLui.personaggi.filter(x => x.concessi.some(c => c.talento === 'Bardic Lore'));
        expect(enigma.length).toBeGreaterThan(0);
        for (const x of enigma) expect(x.scelte.filter(s => s.fonte === 'Bardic Lore').length, x.id).toBe(1);
        expect(duePerScelta(enigma.flatMap(x => x.scelte.filter(s => s.fonte === 'Bardic Lore')))).toBe(true);
        expect(conLui.aperteScoperte).toEqual([]);
        expect(conLui.personaggi.flatMap(x => errori(finto, x))).toEqual([]);
    });

    it('le concessioni stanno al livello giusto', () => {
        const p = piano.personaggi.find(x => x.concessi.some(c => c.talento === 'Bardic Lore'))!;
        const tardi = p.concessi.map(c => (c.talento === 'Bardic Lore' ? { ...c, livello: 20 } : c));
        expect(errori(inv, { ...p, concessi: tardi }).join()).toContain('concessioni:');
        const talento = piano.personaggi.find(x => x.posti.some(y => y.talento === 'Viking Shieldbearer'));
        if (talento) {
            const presto = talento.concessi.map(c => (c.talento === 'Shield Block' ? { ...c, livello: 1 } : c));
            expect(errori(inv, { ...talento, concessi: presto }).join()).toContain('concessioni:');
        }
    });

    it('Enigma\'s Knowledge dà Automatic Knowledge con qualsiasi abilità: nessuna casella di abilità', () => {
        const lo = piano.personaggi.filter(x => x.posti.some(y => y.talento === 'Enigma\'s Knowledge'));
        expect(lo.length).toBeGreaterThan(0);
        for (const x of lo) {
            expect(x.concessi.map(c => c.talento), x.id).toContain('Automatic Knowledge');
            if (!x.posti.some(y => y.talento === 'Automatic Knowledge')) {
                expect(x.scelte.filter(s => s.fonte === 'Automatic Knowledge'), x.id).toEqual([]);
            }
        }
    });
});

/** Che cosa scegliere nel testo di talenti reali; i flag attesi sono scritti a mano dalle description (fonti nel report) */
describe('scelte scritte solo nel testo', () => {
    const piani = new Map<string, { inv: Inventario; piano: Piano }>();
    beforeAll(() => {
        for (const classe of PILOTA) { const inv = inventario(classe); piani.set(classe, { inv, piano: pianifica(inv, SEME) }); }
    }, 60_000);

    const inventarioPiano = (classe: string): Inventario => piani.get(classe)!.inv;

    /** Le caselle `testo:*` di ogni personaggio che ha il talento */
    const caselle = (classe: string, talento: string): string[][] => {
        const { piano } = piani.get(classe)!;
        const lo = piano.personaggi.filter(p => [...p.posti.map(x => x.talento), ...p.concessi.map(c => c.talento)].includes(talento));
        expect(lo.length, talento).toBeGreaterThan(0);
        return lo.map(p => p.scelte.filter(s => s.fonte === talento && s.flag.startsWith('testo:')).map(s => s.flag).sort());
    };

    it.each<[string, string, string[]]>([
        ['Rogue', 'Dispelling Slice', []], // l'incantesimo da controbilanciare si sceglie sul bersaglio, giocando
        ['Bard', 'Courageous Advance', []], ['Bard', 'Courageous Assault', []], ['Bard', 'Call and Response', []], // l'alleato si sceglie giocando
        ['Rogue', 'Additional Lore', ['testo:abilita']], // la frase «more than once» non è una scelta
        ['Rogue', 'Weapon Proficiency', ['testo:arma']], // l'arma avanzata
        ['Rogue', 'Multilingual', ['testo:lingua']], // le lingue
        ['Rogue', 'Minor Magic', ['testo:incantesimo', 'testo:tradizione']], // la tradizione e i due trucchetti
        ['Rogue', 'Quah Bond', ['testo:abilita']], // l'abilità del quah, o un'altra se già addestrato
        ['Rogue', 'Adopted Ancestry', []], ['Rogue', 'Canny Acumen', []], ['Rogue', 'Specialty Crafting', []],
        ['Rogue', 'Terrain Stalker', []], ['Rogue', 'Virtuosic Performer', []], ['Rogue', 'Wilderness Spotter', []],
        ['Rogue', 'Psychic Dedication', ['testo:incantesimo']], // il trucchetto psi, oltre alla mente cosciente
        ['Rogue', 'Witch Dedication', ['testo:incantesimo']], // i due trucchetti del famiglio, oltre al patrono
        ['Rogue', 'Bard Dedication', ['testo:incantesimo']], // «spell repertoire with two common cantrips»
        ['Rogue', 'Oracle Dedication', ['testo:incantesimo']],
        ['Rogue', 'Sorcerer Dedication', ['testo:incantesimo']],
        ['Rogue', 'Wizard Dedication', ['testo:incantesimo', 'testo:scuola']], // i quattro trucchetti e la scuola (non un talento)
        ['Rogue', 'Pet', ['testo:altro:acquatico', 'testo:altro:tipo', 'testo:elenco']], // il tipo di animale, se acquatico, le due capacità
    ])('%s, %s: %j', (classe, talento, attese) => {
        for (const lista of caselle(classe, talento)) expect(lista, talento).toEqual(attese);
    });

    it.each([['Secret Speech', 'testo:altro'], ['Pet', 'testo:elenco']])('%s: una ChoiceSet di abilità non copre %s', (fonte, flag) => {
        const base = inventarioPiano('Rogue');
        const aggiungi = (t: Talento) => (t.nome === fonte
            ? { ...t, scelte: [...t.scelte, { fonte, flag: 'skill', opzioni: null, copre: ['abilita'] }] } : t);
        const inv = { ...base, riempimento: {
            ...base.riempimento, skill: base.riempimento.skill.map(aggiungi), general: base.riempimento.general.map(aggiungi),
        } };
        const conTalento = pianifica(inv, SEME).personaggi.filter(p => p.posti.some(x => x.talento === fonte));
        expect(conTalento.length).toBeGreaterThan(0);
        const cercata = (s: SceltaPiano) => s.fonte === fonte && s.flag === flag;
        const senza = conTalento.map(p => ({ ...p, scelte: p.scelte.filter(s => !cercata(s)) }));
        expect.soft(testiMancanti(inv, senza)).toEqual(conTalento.map(p => `${p.id}: ${fonte}|${flag}`));
        expect(errori(inv, senza[0]).join()).toContain(`${fonte}|${flag}`);
        for (const p of conTalento) {
            expect(p.scelte.some(s => s.fonte === fonte && s.flag === 'skill')).toBe(true);
            expect(p.scelte.some(cercata), p.id).toBe(true);
        }
    });

    it.each(PILOTA)('%s: Tattoo Artist prova due valori per ciascuna concessione di formule', classe => {
        const { piano, inv } = piani.get(classe)!;
        const fonte = 'Tattoo Artist';
        const conTalento = piano.personaggi.filter(p => p.posti.some(x => x.talento === fonte));
        const formule = conTalento.flatMap(p => p.scelte.filter(s => s.fonte === fonte));
        expect([...new Set(formule.map(s => s.flag))].sort()).toEqual(['testo:formula:2', 'testo:formula:7']);
        for (const flag of ['testo:formula:2', 'testo:formula:7']) {
            const scelte = formule.filter(s => s.flag === flag);
            expect(duePerScelta(scelte), flag).toBe(true);
            expect(scelte.slice(0, 2).map(s => s.variante)).toEqual([0, 1]);
        }
        for (const p of conTalento) {
            const maestro = p.aumenti.some(a => a.abilita === 'crafting' && a.grado === 'master');
            const attese = maestro ? ['testo:formula:2', 'testo:formula:7'] : ['testo:formula:2'];
            expect(p.scelte.filter(s => s.fonte === fonte).map(s => s.flag), p.id).toEqual(attese);
            expect(testiAttesi(inv, p).filter(s => s.fonte === fonte).map(s => s.flag), p.id).toEqual(attese);
        }
    });

    it('Bardo, seme 3: Tattoo Artist senza maestro in Artigianato dà solo la prima concessione', () => {
        const inv = inventarioPiano('Bard');
        const piano = pianifica(inv, 3);
        const p = piano.personaggi.find(x => x.id === 'bard-05')!;
        const fonte = 'Tattoo Artist';
        expect(p.posti.find(x => x.talento === fonte)?.livello).toBe(8);
        expect(p.aumenti.some(a => a.abilita === 'crafting' && a.grado !== 'trained')).toBe(false);
        expect.soft(p.scelte.filter(s => s.fonte === fonte)).toHaveLength(1);
        expect.soft(testiAttesi(inv, p).filter(s => s.fonte === fonte).map(s => s.quante)).toEqual([1]);
        expect(p.scelte.filter(s => s.fonte === fonte).map(s => s.flag)).toEqual(['testo:formula:2']);
        expect(errori(inv, p)).toEqual([]);
        const indebita = { fonte, flag: 'testo:formula:7', valore: null, variante: 0 };
        expect(errori(inv, { ...p, scelte: [...p.scelte, indebita] }).join()).toContain('Tattoo Artist|testo:formula:7');
        expect(testiMancanti(inv, piano.personaggi)).toEqual([]);
        expect(piano.aperteScoperte).toEqual([]);
    });

    it('la sottoclasse che dà la Dedizione non chiede di sceglierne un\'altra', () => {
        for (const nome of ['Eldritch Trickster', 'Avenger']) {
            const lo = piani.get('Rogue')!.piano.personaggi.filter(p => p.sottoclasse === nome);
            expect(lo.length, nome).toBeGreaterThan(0);
            for (const p of lo) expect(p.scelte.filter(s => s.fonte === nome && s.flag.startsWith('testo:')), p.id).toEqual([]);
        }
    });

    /** Che oggetto hanno le frasi di un talento reale, scritto a mano dalla description (le frasi sono quelle di `testiConScelta`) */
    it.each<[string, string[]]>([
        ['Consult the Spirits', ['abilita']], // «Choose Nature, Occultism, or Religion when you select this feat»: non un talento
        ['Bargain Hunter', []], // «if you select Bargain Hunter during character creation»: l'effetto di un momento, non una scelta
        ['Trickster\'s Ace', ['tavolo']], // l'incantesimo si sceglie ai preparativi del giorno, e non ha una tradizione a parte
        ['Composition Spells', []], // rimanda ai trucchetti scelti con l'incantesimo da bardo
        ['Signature Spells', ['incantesimo']], // una scelta sola: la sostituzione eventuale non è un'altra casella
        ['Alchemical Crafting', ['formula']], ['Snare Crafting', ['formula']], ['Magical Crafting', ['formula']],
        ['Tattoo Artist', ['formula']], ['Graft Technician', ['formula']], // «when you select this feat, you add the formulas for four …»
        ['Bon Mot', ['tavolo']], ['Melodious Spell', ['tavolo']], ['Tame Animal', ['tavolo']], ['Triumphant Boast', ['tavolo']],
        ['Legendary Sneak', ['tavolo']], ['Cooperative Crafting', ['tavolo']], ['Paragon Battle Medicine', ['tavolo']],
        ['Ornate Tattoo', ['incantesimo']], // un incantesimo della stessa scuola, non la scuola
    ])('%s: oggetti %j', (talento, attesi) => {
        const frasi = [...piani.values()].flatMap(({ inv }) => inv.testiConScelta.filter(t => t.fonte === talento));
        expect(frasi.length > 0 || attesi.length === 0, `${talento} ha frasi nell'inventario`).toBe(true);
        expect([...new Set(frasi.map(t => t.oggetto))].sort(), talento).toEqual([...attesi].sort());
    });

    it.each(['Bard Dedication', 'Oracle Dedication', 'Sorcerer Dedication'])('%s: «spell repertoire with two cantrips» è una scelta di incantesimi', talento => {
        const frasi = inventarioPiano('Rogue').testiConScelta.filter(t => t.fonte === talento);
        expect(frasi.map(t => t.oggetto), talento).toContain('incantesimo');
    });

    describe('la revisione delle scelte nel testo (scelteTesto.ts)', () => {
        const testo = '<p>Choose a skill. Then you choose to attack. You select this feat at 1st level.</p>';

        it('una fonte non rivista dà una voce non classificata per frase, e una rivista dà i suoi oggetti', () => {
            expect(scelteNelTesto('Finto', testo, true, {}).map(s => s.oggetto)).toEqual([null, null]);
            const voce: Record<string, VoceTesto> = { Finto: [2, ['abilita', 'tavolo'], 'prova'] };
            expect(scelteNelTesto('Finto', testo, true, voce).map(s => s.oggetto)).toEqual(['abilita', 'tavolo']);
        });

        it('un testo che cambia (un\'altra quantità di frasi) torna non riveduto', () => {
            const cambiata: Record<string, VoceTesto> = { Finto: [1, ['abilita'], 'prova'] };
            expect(scelteNelTesto('Finto', testo, true, cambiata).map(s => s.oggetto)).toEqual([null, null]);
        });

        it('una fonte rivista che perde frasi, anche quelle filtrate dal caso «già addestrato», o tutte, torna non riveduta', () => {
            const voce: Record<string, VoceTesto> = { Finto: [2, ['abilita', 'incantesimo'], 'prova'] };
            // una frase sola invece di due: nessuna delle due viene scartata in silenzio
            const una = '<p>You gain a spell of your choice.</p>';
            expect(scelteNelTesto('Finto', una, false, voce).map(s => s.oggetto)).toEqual([null]);
            expect(scelteNelTesto('Finto', una, true, voce).map(s => s.oggetto)).toEqual([null]);
            // la frase rimasta è solo quella del caso «già addestrato», che con `conGiaAddestrato` falso verrebbe filtrata
            const gia = '<p>If you were already trained in that skill, you instead become trained in a skill of your choice.</p>';
            expect(scelteNelTesto('Finto', gia, false, voce).map(s => s.oggetto)).toEqual([null]);
            // nessuna frase: la fonte ne aveva due
            expect(scelteNelTesto('Finto', '<p>Nothing to see.</p>', false, voce).map(s => s.oggetto)).toEqual([null]);
            // una fonte senza voce e senza frasi non ha nulla da rivedere
            expect(scelteNelTesto('Altro', '<p>Nothing to see.</p>', false, voce)).toEqual([]);
        });

        it('«select this feat» non è una scelta, e una forma non vista dal rilevatore non è candidata', () => {
            expect(clausoleConScelta('<p>When you select this feat, you gain a bonus.</p>', true)).toEqual([]);
            expect(clausoleConScelta('<p>Pick a skill of your liking.</p>', true)).toEqual([]);
            expect(clausoleConScelta('<p>Select a school of magic.</p>', true)).toHaveLength(1);
        });

        it('ogni oggetto della revisione è uno di quelli che il piano sa trattare, e ogni fonte ha un perché', () => {
            const noti = new Set(['abilita', 'arma', 'lingua', 'incantesimo', 'scuola', 'formula', 'tradizione', 'talento', 'divinita', 'percorso', 'sottoclasse', 'chiave', 'elenco', 'altro', 'tavolo',
                'dominio', 'gruppo', 'asse']);
            for (const [fonte, [frasi, oggetti, perche]] of Object.entries(REVISIONE)) {
                expect(frasi, fonte).toBeGreaterThan(0);
                expect(perche.length, fonte).toBeGreaterThan(5);
                // glossario: Lore = Sapienza (non Conoscenza né Sapere)
                expect(perche, fonte).not.toMatch(/Conoscenza|Sapere/);
                const chiavi = oggetti.map(o => typeof o === 'string' ? o : `${o.oggetto}:${o.decisione}`);
                expect(new Set(chiavi).size, fonte).toBe(oggetti.length);
                for (const o of oggetti) {
                    const oggetto = typeof o === 'string' ? o : o.oggetto;
                    expect(noti.has(oggetto), `${fonte}: ${oggetto}`).toBe(true);
                }
            }
        });

        it('ogni fonte della revisione che i due piani usano ha ancora quel numero di frasi', () => {
            // una fonte rivista su un testo diverso torna null, e lo prende «ogni fonte con una frase di scelta è rivista»; qui solo la rete di sicurezza
            const viste = new Set([...piani.values()].flatMap(({ inv: i }) => i.testiConScelta.map(t => t.fonte)));
            expect([...viste].filter(f => !(f in REVISIONE))).toEqual([]);
        });
    });
});

/** Identità e caratteristiche chiave delle sottoclassi, scritte a mano dalle description */
const SOTTOCLASSI: Record<string, Record<string, string[]>> = Object.fromEntries(configurazioni.map(c => [c.nome, c.varianti]));
/** Dedizioni del Truffatore Mistico con la frase «se eri già addestrato»: tutte tranne l'Animista */
const CON_GIA = INCANTESIMO.map(([c]) => c).filter(c => c !== 'Animist').map(c => `${c} Dedication`);

describe.each(CLASSI)('inventario e piano: %s', nomeClasse => {
    let inv: Inventario;
    let piano: Piano;

    if (nomeClasse === 'Sorcerer') it('copre tutte le linee e risolve i doni delle 30 combinazioni, comprese le alternative', () => {
        const atteso = caricaAtteso();
        const prove = new Set<string>();
        expect(piano.personaggi.length).toBeLessThanOrEqual(20);
        for (const p of piano.personaggi) {
            const scelte = copione(nomeClasse, p).flatMap(a => a.a === 'privilegio' && a.casella === 'sorcerer-exemplar'
                ? [a.valore!, ...a.alternative ?? []] : []);
            const linea = atteso.classi.sorcerer.subclasses.find(s => s.name === p.sottoclasse)!;
            const attese = linea.tradition === 'exemplar' ? ['arcane', 'divine', 'occult', 'primal'] : Object.keys(linea.variants ?? {});
            expect(scelte.sort(), p.sottoclasse).toEqual(attese.sort());
            for (const valore of scelte.length ? scelte : ['']) {
                const assi = valore ? { ...p.assi!, dettaglio: { casella: 'sorcerer-exemplar', valore } } : p.assi;
                const t = tabellaDelPG(atteso, 'sorcerer', { ...p, assi });
                expect(t.base.spellcasting?.tradition).toBe(linea.tradition === 'exemplar' ? valore : linea.tradition);
                expect(new Set(t.subclasses[0].trainedSkills?.fixed).size).toBe(2);
                const doni = t.subclasses[0].grants.filter(g => g.type === 'repertoireSpell');
                expect(doni.map(g => g.rank).sort()).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]);
                expect(doni.every(g => !g.when || g.when === valore)).toBe(true);
                prove.add(p.sottoclasse + '/' + valore);
            }
        }
        expect(prove.size).toBe(30);
        const talenti = piano.personaggi.map(p => p.posti.map(x => x.talento));
        expect(talenti.some(t => t.includes('Greater Bloodline') && !t.includes('Advanced Bloodline'))).toBe(true);
        expect(talenti.some(t => t.includes('Advanced Bloodline') && !t.includes('Greater Bloodline'))).toBe(true);
        for (const n of ['Arcane Evolution', 'Occult Evolution']) {
            const pg = piano.personaggi.find(p => p.posti.some(x => x.talento === n))!;
            const gesti = copione(nomeClasse, pg);
            expect(gesti.some(a => a.a === 'scelta' && a.scelta.fonte === n && a.scelta.flag === 'testo:abilita')).toBe(true);
            expect(gesti.some(a => a.a === 'privilegio' && a.fonte === n && a.casella.endsWith('-spell-#'))).toBe(true);
        }
    });

    if (nomeClasse === 'Barbarian') it('prova gli animali, le coppie di tradizioni e le scelte dipendenti senza occupare il posto di Furia', () => {
        const pg = piano.personaggi;
        const atteso = caricaAtteso().classi.barbarian;
        const sangue = pg.filter(p => p.sottoclasse === 'Bloodrager');
        const abilita = (p: Personaggio) => p.scelte.find(s => s.fonte === 'Bloodrager Dedication' && s.flag === 'skill')!.valore!;
        expect(sangue.map(abilita).sort()).toEqual(['arcana', 'religion']);
        expect(sangue.filter(p => p.giaAddestrato)).toHaveLength(1);
        for (const p of sangue) {
            const azioni = copione(nomeClasse, p);
            expect(p.posti.find(x => x.tipo === 'class' && x.livello === 2)?.talento).toBe('Bloodrager Dedication');
            expect(azioni.some(a => a.a === 'sostituzioni' && a.nome === 'Bloodrager Dedication')).toBe(!!p.giaAddestrato);
            expect(azioni.some(a => a.a === 'scelta' && a.scelta.flag === 'skill' && a.scelta.valore === abilita(p))).toBe(true);
        }
        const completo = sangue.find(p => p.posti.some(x => x.talento === 'Exultant Blood Magic'))!;
        const azioni = copione(nomeClasse, completo);
        expect(azioni.filter(a => a.a === 'repertorio').map(a => a.livello)).toEqual([4, 6, 8, 12, 14, 16, 18, 20]);
        expect(azioni.filter(a => a.a === 'firma').map(a => a.livello)).toEqual([6, 12, 18]);
        const al = (livello: number) => magiaArchetipo(livello, completo.posti, abilita(completo));
        expect(al(1)).toBeUndefined();
        expect(al(17)?.slot).toEqual([1,1,1,1,1,1,0,0,0,0]);
        expect(al(18)?.slot).toEqual([2,2,2,2,2,2,2,0,0,0]);
        expect(al(20)?.slot).toEqual([2,2,2,2,2,2,2,2,0,0]);
        const valori = (id: string) => pg.flatMap(p => copione(nomeClasse, p).flatMap(a =>
            a.a === 'privilegio' && a.casella === id ? [a.valore!, ...a.alternative ?? []] : []));
        expect(new Set(valori('barbarian-animal'))).toEqual(new Set(Object.keys(atteso.choiceLists.animals!)));
        expect(new Set(valori('superstitionTraditions')).size).toBe(4);
        expect(new Set(valori('furyFeat')).size).toBe(2);
        for (const p of pg.filter(p => p.sottoclasse === 'Fury Instinct')) {
            const posto = p.posti.find(x => x.tipo === 'class' && x.livello === 1)!;
            expect(p.concessi.some(x => x.livello === 1 && x.talento !== posto.talento)).toBe(true);
            const collisione = { ...p, posti: p.posti.map(x => x === posto ? { ...x, talento: p.concessi[0].talento } : x) };
            expect(errori(inv, collisione).length).toBeGreaterThan(0);
        }
        for (const p of pg.filter(p => p.sottoclasse === 'Elemental Instinct')) {
            const [elemento, danno] = p.assi!.dettaglio!.valore.split('/');
            const tipi = atteso.choiceLists.elements![elemento];
            expect(tipi).toContain(danno);
            const extra = p.scelte.find(s => s.fonte === 'Elemental Evolution')?.valore;
            const aggiunta = { air: 'cold', earth: 'poison', fire: 'cold', metal: 'electricity', water: 'acid', wood: 'poison' }[elemento];
            expect([...tipi, aggiunta].filter(x => x !== danno)).toContain(extra);
        }
    });

    if (nomeClasse === 'Cleric') it('la concessione stessa non soddisfa il requisito del talento alternativo', () => {
        const conCredo = piano.personaggi.filter(p => p.sottoclasse === 'Battle Creed');
        expect(conCredo.length).toBeGreaterThan(0);
        for (const p of conCredo) {
            expect(p.concessi).toContainEqual({ livello: 2, talento: 'Toughness' });
            expect(p.scelte.some(s => s.flag === 'generalFeat')).toBe(false);
        }
    });

    beforeAll(() => {
        inv = inventario(nomeClasse);
        piano = pianifica(inv, SEME);
        console.info(`[piano ${nomeClasse}] ${inv.sottoclassi.length} sottoclassi, ${inv.talenti.length} talenti di classe, `
            + `${inv.dedizioni.length} dedizioni di sottoclasse, ${inv.archetipi.length} talenti d'archetipo per i prerequisiti, `
            + `${piano.personaggi.length} personaggi, impronta ${impronta(JSON.stringify(piano)).toString(16)}; `
            + `scoperti: ${piano.scoperti.join(', ') || 'nessuno'}; opzioni: ${piano.opzioniScoperte.join(', ') || 'tutte'}`);
    }, 60_000);

    it('l\'inventario ha tutti i talenti di classe e le sottoclassi dei dati', () => {
        const tratto = nomeClasse.toLowerCase();
        const tutti = grezzi();
        const grezziClasse = tutti.filter(f => f.type === 'feat' && f.system.category === 'class' && f.system.traits?.value?.includes(tratto));
        expect([...inv.talenti.map(t => t.nome), ...inv.soloAltreClassi ?? []].sort(confronta)).toEqual(grezziClasse.map(f => f.name).sort(confronta));

        const esclusi = tutti.find(f => f.name === 'Natural Ambition')!.system.rules!
            .flatMap(r => (r.choices?.filter ?? []).flatMap(x => x.nor ?? []));
        expect(esclusi).toContain('item:bardic-lore');
        const attesi = grezziClasse.map(f => f.name).filter(n => esclusi.includes(`item:${n.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`));
        expect([...inv.esclusiAmbizione].sort(confronta)).toEqual(attesi.sort(confronta));
    });

    it('ha le sottoclassi attese, con le loro caratteristiche chiave e le loro concessioni «già addestrata»', () => {
        const attese = SOTTOCLASSI[nomeClasse];
        expect(inv.sottoclassi.map(s => s.nome).sort(confronta)).toEqual(Object.keys(attese).sort(confronta));
        for (const s of inv.sottoclassi) expect([...s.chiavi].sort(), s.nome).toEqual(attese[s.nome]);
        expect(inv.sottoclassi.filter(s => s.chiaveDaDedizione).map(s => s.nome)).toEqual(nomeClasse === 'Rogue' ? ['Eldritch Trickster'] : []);
        expect(inv.dedizioni.filter(d => d.giaAddestrato && d.nome !== 'Avenger Dedication').map(d => d.nome).sort())
            .toEqual(nomeClasse === 'Rogue' ? [...CON_GIA].sort() : nomeClasse === 'Cleric' ? ['Battle Harbinger Dedication'] : nomeClasse === 'Barbarian' ? ['Bloodrager Dedication']
                : nomeClasse === 'Gunslinger' ? ['Spellshot Dedication'] : []);
    });

    /** Il pacchetto trovato prima della prova (un altro file con `isolate: false` può averne lasciato uno) torna com'era */
    const conPacchetto = <T>(pacchetto: ReturnType<typeof emptyCustomPack>, prova: () => T): T => {
        const trovato = getCustomPack();
        try {
            setCustomPack(pacchetto);
            return prova();
        } finally {
            setCustomPack(trovato);
        }
    };
    const dato = (id: string, nome: string, tratto: string) => ({
        ...emptyCustomPack(), feats: [{
            id, name: nome, description: 'Finto.', traits: [tratto], level: 1,
            timesTakable: 1, actionType: 'passive', requirements: [], category: 'class',
        } as never],
    });

    it('l\'inventario non dipende dai contenuti personalizzati in memoria', () => {
        const dentro = conPacchetto(dato('custom:finto-del-banco', 'Finto del Banco', nomeClasse.toLowerCase()), () => inventario(nomeClasse).talenti.map(t => t.nome));
        expect(dentro).toEqual(inv.talenti.map(t => t.nome));
    });

    it('la prova col pacchetto finto lascia quello che c\'era', () => {
        const iniziale = getCustomPack();
        try {
            setCustomPack(dato('custom:preesistente', 'Preesistente', 'fighter'));
            conPacchetto(dato('custom:finto-del-banco', 'Finto del Banco', nomeClasse.toLowerCase()), () => 0);
            expect(getCustomPack().feats.map(f => f.name)).toEqual(['Preesistente']);
        } finally {
            setCustomPack(iniziale);
        }
    });

    it('usa ogni caratteristica chiave di ogni sottoclasse', () => {
        for (const [nome, chiavi] of Object.entries(SOTTOCLASSI[nomeClasse])) {
            const usate = new Set(piano.personaggi.filter(p => p.sottoclasse === nome).map(p => p.chiave));
            for (const chiave of chiavi) expect(usate, `${nome}: ${chiave}`).toContain(chiave);
            if (nome === 'Eldritch Trickster') expect([usate.has(null), usate.size > 1], nome).toEqual([true, true]);
        }
    });

    it('ogni fonte con una frase di scelta nel testo è rivista in scelteTesto.ts (di classe, di Dedizione e di riempimento)', () => {
        expect(inv.testiConScelta.filter(t => !t.oggetto).map(t => `${t.fonte}: ${t.frase}`)).toEqual([]);
    });

    it('ogni concessione «già addestrata» ha una forma nota', () => {
        expect(inv.nonClassificate).toEqual([]);
    });

    it('i prerequisiti dei talenti di classe e delle dedizioni si leggono tutti, salvo quelli delle voci scoperte', () => {
        const ignoti = [...inv.talenti, ...inv.dedizioni, ...inv.archetipi]
            .filter(t => JSON.stringify(t.requisiti).includes('"ignoto"'))
            .map(t => t.nome);
        expect(ignoti.filter(n => !SCOPERTE[nomeClasse].includes(n))).toEqual([]);
    });

    it('lo stesso seme dà lo stesso piano', () => {
        expect(JSON.stringify(pianifica(inventario(nomeClasse), SEME))).toBe(JSON.stringify(piano));
    }, 60_000);

    it('copre ogni talento di classe e ogni opzione degli elenchi chiusi', () => {
        expect(piano.scoperti).toEqual(SCOPERTE[nomeClasse]);
        const presi = new Set(piano.personaggi.flatMap(p => [...p.posti.map(x => x.talento), ...p.concessi.map(x => x.talento), ...p.alternativeFinali ?? []]));
        expect(inv.talenti.filter(t => !presi.has(t.nome)).map(t => t.nome)).toEqual(SCOPERTE[nomeClasse]);
        expect(piano.opzioniScoperte).toEqual([]);
        expect(new Set(piano.personaggi.flatMap(p => [p.sottoclasse, ...p.assi?.scuola?.alternative?.map(x => x.nome) ?? []]))).toEqual(new Set(inv.sottoclassi.map(s => s.nome)));
    });

    it('le varianti in prova hanno un gesto, le scelte del secondo asse non spariscono', () => {
        const gesti = piano.personaggi.map(p => copione(inv.classe, p));
        const opzioni = gesti.flat().flatMap(a => a.a === 'privilegio' && a.casella === 'wizard-thesis' ? [a.valore] : []);
        expect(new Set(opzioni)).toEqual(new Set(inv.secondarie));
        for (const [i, p] of piano.personaggi.entries()) {
            const immesse = gesti[i].flatMap(a => a.a === 'talento' && a.livello === 20 && a.posto === 'class' ? a.alternative ?? [] : []);
            expect(immesse, p.id).toEqual(p.alternativeFinali ?? []);
            const scuola = p.assi?.scuola;
            if (scuola) {
                const alternative = gesti[i].flatMap(a => a.a === 'privilegio' && a.casella === 'wizard-school' ? a.alternative ?? [] : []);
                expect(alternative).toEqual((scuola.alternative ?? []).map(s => s.id));
                expect(!!scuola.tesi).toBe(p.sottoclasse !== 'Runelord');
                if (scuola.tesi === 'improved-familiar-attunement') expect(p.posti.some(x => x.talento === 'Familiar')).toBe(false);
                const corso = gesti[i].flatMap(a => a.a === 'privilegio' && a.casella.startsWith('wizard-curriculum-')
                    ? [[a.livello, a.casella.slice('wizard-curriculum-'.length)]] : []);
                expect(corso).toEqual(p.sottoclasse === 'School of Unified Magical Theory' ? [] : [
                    [1, '0-0'], [1, '1-0'], [1, '1-1'], [3, '2-0'], [5, '3-0'], [7, '4-0'], [9, '5-0'],
                    [11, '6-0'], [13, '7-0'], [15, '8-0'], [17, '9-0'],
                ]);
            }
            const posti = p.posti.map(x => x.talento);
            const terreni = gesti[i].flatMap(a => a.a === 'scelta' && a.scelta.flag === 'tracklessTerrain'
                ? [[a.livello, a.scelta.fonte, a.scelta.valore]] : []);
            expect(terreni).toEqual(p.sottoclasse === 'Vindicator'
                ? [[5, 'Vindicator Dedication', expect.stringMatching(/^(natural|urban)$/)]] : []);
            if (p.sottoclasse === 'Vindicator') expect(inv.abilitaClasse).not.toContain('nature');
            if (posti.includes('Awakened Jewel')) expect(gesti[i].filter(a => a.a === 'scelta'
                && a.scelta.fonte === 'Awakened Jewel' && a.scelta.flag === 'spell')).toHaveLength(1);
            for (const nome of posti.filter(n => /^(Initiate|Advanced|Masterful|Peerless) Warden$/.test(n))) {
                const scelte = gesti[i].flatMap(a => a.a === 'scelta' && a.scelta.fonte === nome && a.scelta.flag === 'wardenSpell' ? [a.scelta.valore] : []);
                expect(scelte.length, p.id).toBe(posti.filter(n => n === nome).length);
                if (nome === 'Advanced Warden' && posti.includes('Animal Strength')) expect(scelte).toContain('Animal Feature');
            }
            if (posti.some(n => ['Chiardmar Steed', 'Nidarrmar Steed'].includes(n))) {
                expect(gesti[i].some(a => a.a === 'privilegio' && a.casella === 'companion-ranger-type' && a.valore === 'horse')).toBe(true);
            }
        }
    });

    it('i talenti di riempimento usati hanno scelto ogni opzione del loro elenco chiuso', () => {
        const usati = new Set(piano.personaggi.flatMap(p => p.posti.map(x => x.talento)));
        const riempimento = [...inv.riempimento.skill, ...inv.riempimento.general, ...inv.riempimento.ancestry].filter(t => usati.has(t.nome));
        expect(riempimento.length).toBeGreaterThan(0);
        const mancanti: string[] = [];
        for (const t of riempimento) {
            // Armor Proficiency: il tipo lo decidono le armature già addestrate, non il piano
            for (const c of t.scelte.filter(x => x.opzioni && !x.difese)) {
                const scelti = new Set(piano.personaggi.flatMap(p => p.scelte.filter(s => s.fonte === c.fonte && s.flag === c.flag).map(s => s.valore)));
                for (const o of c.opzioni!) if (!scelti.has(o)) mancanti.push(`${c.fonte}: ${o}`);
            }
        }
        expect(mancanti).toEqual([]);
        // le opzioni, scritte a mano dai JSON dei talenti
        const scelti = (fonte: string) => new Set(piano.personaggi.flatMap(p => p.scelte.filter(s => s.fonte === fonte).map(s => s.valore)));
        if (nomeClasse === 'Rogue') {
            expect([...scelti('Terrain Expertise')].sort()).toEqual(['aquatic', 'arctic', 'desert', 'forest', 'mountain', 'plain', 'sky', 'swamp', 'underground']);
            expect(scelti('Specialty Crafting').size).toBe(12);
        }
        // con le origini a rotazione il riempimento è solo di talenti senza scelte
        expect([...scelti('Terrain Stalker')].sort()).toEqual(PILOTA.includes(nomeClasse) ? ['rubble', 'snow', 'underbrush'] : []);
    });

    it('gli elenchi chiusi dell\'inventario sono quelli dei JSON grezzi', () => {
        const terreni = ['aquatic', 'arctic', 'desert', 'forest', 'mountain', 'plain', 'sky', 'swamp', 'underground'];
        // scritte a mano dai JSON dei talenti
        const attese: Record<string, string[]> = {
            'Wilderness Spotter': terreni, 'Terrain Expertise': terreni, 'Terrain Stalker': ['rubble', 'snow', 'underbrush'],
            'Specialty Crafting': ['alchemy', 'artistry', 'blacksmithing', 'bookmaking', 'glassmaking', 'leatherworking', 'pottery', 'shipbuilding', 'stonemasonry', 'tailoring', 'weaving', 'woodworking'],
            'Virtuosic Performer': ['acting', 'comedy', 'dance', 'keyboards', 'oratory', 'percussion', 'singing', 'strings', 'winds'],
            'Arcane Tattoos': ['daze', 'electric-arc', 'ghost-sound', 'shield', 'sigil', 'tangle-vine', 'void-warp'],
            // la description ne elenca quattro: il filtro del JSON ha anche Produce Flame, che nel catalogo non esiste (c'è Ignition)
            'Dragon Spit': ['acid-splash', 'electric-arc', 'ignition', 'ray-of-frost'],
        };
        const tutti = talentiDi(inv);
        for (const [nome, opzioni] of Object.entries(attese)) {
            const t = tutti.get(nome);
            if (!t) continue; // il Bardo ha le stesse voci: ciò che nei dati non c'è non si controlla
            expect(t.scelte.flatMap(c => c.opzioni ?? []).sort(), nome).toEqual([...opzioni].sort());
        }
        // tutte le altre, ricavate dal JSON grezzo con una lettura a parte (le ChoiceSet con l'elenco in linea): si parte dai JSON, non
        // dall'inventario, così un elenco che l'inventario perde (opzioni null) è un errore
        expect(elenchiInLinea(inv)).toEqual([]);
        // Guasta un elenco chiuso scritto in linea, se i dati della classe ne hanno uno.
        const caso = [...tutti.values()].flatMap(t => t.scelte).find(c => c.opzioni && !c.difese &&
            grezzi().find(f => f.name === c.fonte)?.system.rules?.some(r => r.key === 'ChoiceSet' && Array.isArray(r.choices)));
        if (!caso) return;
        const { fonte: nome, flag } = caso;
        const guasto = conScelteDi(inv, nome, c => ({ ...c, opzioni: null }));
        expect(elenchiInLinea(guasto).join()).toContain(`${nome}|${flag}`);
        const senzaCasella = conScelteDi(inv, nome, c => ({ ...c, flag: 'altra' }));
        expect(elenchiInLinea(senzaCasella).join()).toContain(`${nome}|${flag}: la casella manca`);
    });

    it('un elenco chiuso di incantesimi si filtra col catalogo con gli slug di Foundry, e senza opzioni valide è un errore', () => {
        const regola = (slug: string[]) => ({ key: 'ChoiceSet', flag: 'finta', choices: { itemType: 'spell', filter: [{ or: slug.map(s => `item:slug:${s}`) }] } });
        const nessuna = () => [];
        // lo slug di Foundry toglie l'apostrofo («Cloud Dragon's Cloak» → cloud-dragons-cloak), non lo trasforma in un trattino
        expect(opzioniDi(regola(['cloud-dragons-cloak', 'fireball']), nessuna)).toEqual(['cloud-dragons-cloak', 'fireball']);
        // fuori dal catalogo (Produce Flame): non è un'opzione, ma le altre restano
        expect(opzioniDi(regola(['produce-flame', 'ignition']), nessuna)).toEqual(['ignition']);
        // un elenco chiuso senza nessuna opzione valida non diventa una scelta aperta
        expect(() => opzioniDi(regola(['produce-flame']), nessuna)).toThrow('nessuna delle opzioni');
    });

    it('prova due valori per ogni scelta aperta di ciò che usa (classe, sottoclassi, Dedizioni e riempimento)', () => {
        const aperte = [
            ...inv.sottoclassi.flatMap(s => s.scelte), ...inv.talenti.flatMap(t => t.scelte), ...inv.dedizioni.flatMap(d => d.scelte),
            ...inv.archetipi.flatMap(t => t.scelte),
            ...[...inv.riempimento.skill, ...inv.riempimento.general, ...inv.riempimento.ancestry].flatMap(t => t.scelte),
        ].filter(c => !c.opzioni);
        const ha = (p: Personaggio, fonte: string) => p.sottoclasse === fonte || p.posti.some(x => x.talento === fonte) || p.concessi.some(c => c.talento === fonte);
        let usate = 0;
        for (const c of aperte) {
            if (!piano.personaggi.some(p => ha(p, c.fonte) && (!c.inveceDi || p.assi?.origine.talentoBackground === c.inveceDi
                || p.concessi.some(x => x.talento === c.inveceDi && x.livello < (p.posti.find(y => y.talento === c.fonte)?.livello ?? 0))))) continue;
            usate++;
            const caselle = piano.personaggi.flatMap(p => p.scelte.filter(s => s.fonte === c.fonte && s.flag === c.flag));
            // se il piano usa la voce, la casella c'è, e due caselle valgono due valori solo se differiscono
            expect(duePerScelta(caselle), `${c.fonte}|${c.flag}: ${caselle.length} caselle`).toBe(true);
        }
        // Anche una classe senza ChoiceSet aperte deve avere decisioni realmente provate.
        if (SENZA_CASELLE.includes(nomeClasse)) expect(usate).toBe(0);
        else if (!usate) expect(piano.personaggi.some(p => p.assi?.dettaglio?.alternative?.length)).toBe(true);
        expect(piano.aperteScoperte).toEqual([]);
        // le caselle scritte solo nel testo (`testo:*`) contano come le altre: due valori ciascuna
        const delTesto = new Map<string, SceltaPiano[]>();
        for (const s of piano.personaggi.flatMap(p => p.scelte).filter(x => x.flag.startsWith('testo:'))) {
            delTesto.set(`${s.fonte}|${s.flag}`, [...(delTesto.get(`${s.fonte}|${s.flag}`) ?? []), s]);
        }
        expect(delTesto.size > 0).toBe(!['Fighter', ...SENZA_CASELLE].includes(nomeClasse));
        for (const [chiave, caselle] of delTesto) expect(duePerScelta(caselle), `${chiave}: ${caselle.length} caselle`).toBe(true);
        // le due caselle con la stessa variante e lo stesso valore non sono due valori
        expect(duePerScelta([{ fonte: 'a', flag: 'b', valore: null, variante: 0 }, { fonte: 'a', flag: 'b', valore: null, variante: 0 }])).toBe(false);
        expect(duePerScelta([])).toBe(false);
        // lo stesso valore concreto in due varianti non è «due valori»; due valori concreti diversi, o due varianti lasciate alla sessione, sì
        expect(duePerScelta([{ fonte: 'a', flag: 'b', valore: 'fear', variante: 0 }, { fonte: 'a', flag: 'b', valore: 'fear', variante: 1 }])).toBe(false);
        expect(duePerScelta([{ fonte: 'a', flag: 'b', valore: 'fear', variante: 0 }, { fonte: 'a', flag: 'b', valore: 'daze', variante: 1 }])).toBe(true);
        expect(duePerScelta([{ fonte: 'a', flag: 'b', valore: null, variante: 0 }, { fonte: 'a', flag: 'b', valore: null, variante: 1 }])).toBe(true);
        // il guasto del rilievo: le due caselle di Ornate Tattoo con lo stesso valore, varianti diverse
        const tatuaggi = piano.personaggi.flatMap(p => p.scelte.filter(s => s.fonte === 'Ornate Tattoo' && s.flag === 'spell'));
        if (tatuaggi.length >= 2) expect(duePerScelta(tatuaggi.map(s => ({ ...s, valore: 'fear' })))).toBe(false);
    });

    it('per ogni dedizione che dà «una abilità a scelta» ha i due casi', () => {
        for (const nome of nomeClasse === 'Rogue' ? CON_GIA : []) {
            const conLei = piano.personaggi.filter(p => p.concessi.some(c => c.talento === nome));
            expect(conLei.some(p => p.giaAddestrato?.fonte === nome), `${nome}, già addestrata`).toBe(true);
            expect(conLei.some(p => !p.giaAddestrato), `${nome}, non addestrata`).toBe(true);
        }
    });

    it('ogni personaggio è legale e ha tutti i posti pieni', () => {
        for (const pg of piano.personaggi.filter(p => p.alternativeFinali?.length)) {
            const guasto = { ...pg, posti: pg.posti.filter(t => t.talento !== 'Druid Dedication') };
            expect(errori(inv, guasto).join()).toContain(pg.alternativeFinali![0]);
        }
        expect(piano.personaggi.flatMap(p => errori(inv, p).map(e => `${p.id} (${p.sottoclasse}): ${e}`))).toEqual([]);
        expect(new Set(piano.personaggi.map(p => p.id)).size).toBe(piano.personaggi.length);
    });

    it('lascia alla sessione, senza ometterle, le scelte scritte solo nel testo di ciò che usa', () => {
        const mancanti = testiMancanti(inv, piano.personaggi);
        // il Guerriero non usa nessuna fonte con una scelta scritta solo nel testo: le sue sono assi, ChoiceSet o scelte del tavolo
        expect(testiRichiesti(inv, piano.personaggi) > 0).toBe(!['Fighter', ...SENZA_CASELLE].includes(nomeClasse));
        expect(mancanti).toEqual([]);
        // guasto: tolta da ogni occorrenza la casella del testo di una fonte con anche una ChoiceSet in altro (Quah Bond, Wizard Dedication, …)
        let provate = 0;
        for (const [fonte, flag] of [['Magus Dedication', 'testo:incantesimo'], ['Wizard Dedication', 'testo:scuola'], ['Quah Bond', 'testo:abilita']]) {
            const lo = piano.personaggi.filter(p => p.scelte.some(s => s.fonte === fonte && s.flag === flag));
            if (!lo.length) continue; // il Bardo non ha le Dedizioni del Ladro
            provate++;
            const senza = piano.personaggi.map(p => ({ ...p, scelte: p.scelte.filter(s => !(s.fonte === fonte && s.flag === flag)) }));
            expect(testiMancanti(inv, senza).filter(m => m.endsWith(`${fonte}|${flag}`)).length, `${fonte}|${flag}`).toBe(lo.length);
        }
        if (nomeClasse === 'Rogue') expect(provate).toBe(3);
    });

    if (!PILOTA.includes(nomeClasse)) it('il controllo di legalità è rosso su un piano con le origini guastato', () => {
        const p = piano.personaggi.find(x => x.aumenti.length > 1 && !x.giaAddestrato)!;
        const con = (cambio: Partial<Personaggio>) => errori(inv, { ...p, ...cambio }).join();
        const assi = p.assi!;
        expect(con({})).toBe('');
        expect(con({ posti: p.posti.slice(1) })).toContain('posti: attesi');
        expect(con({ aumenti: [...p.aumenti, p.aumenti[0]] })).toContain('due aumenti allo stesso livello');
        expect(con({ caratteristicheMinime: { dex: 4, cha: 4, wis: 4 } })).toContain('caratteristiche impossibili');
        expect(con({ abilitaIniziali: [assi.origine.abilitaBackground] })).toContain('abilità iniziale già data');
        expect(con({ assi: { ...assi, origine: { ...assi.origine, retaggio: 'Versatile Human' } } })).toContain('stirpe o retaggio sconosciuti');
        expect(con({ assi: { ...assi, origine: { ...assi.origine, abilitaBackground: 'performance' } } })).toContain('non dà performance');
        expect(con({ assi: { ...assi, origine: { ...assi.origine, tratto: 'human' } } })).toContain('non è un talento');
        if (assi.profilo) {
            expect(con({ assi: { ...assi, profilo: undefined } })).toContain('divinità mancante');
            expect(con({ assi: { ...assi, profilo: { ...assi.profilo, armaSemplice: !assi.profilo.armaSemplice } } })).toContain('arma semplice');
        } else if (inv.gruppiArmi.length) {
            const normale = piano.personaggi.find(x => x.assi?.gruppi)!;
            const stesso = { ...normale, assi: { ...normale.assi!, gruppi: { maestria: 'axe', leggenda: 'axe' } } };
            expect(errori(inv, stesso).join()).toContain('gruppi d\'armi');
        }
    });

    if (!PILOTA.includes(nomeClasse)) it('le stirpi, i background, le divinità e i gruppi d\'armi non si ripetono finché ce ne sono di nuovi', () => {
        const assi = piano.personaggi.map(p => p.assi!);
        expect(piano.personaggi).toHaveLength(configurazioni.find(c => c.nome === nomeClasse)!.pg);
        expect(new Set(assi.map(a => a.origine.stirpe)).size).toBe(piano.personaggi.length);
        expect(new Set(assi.map(a => a.origine.background)).size).toBe(piano.personaggi.length);
        if (nomeClasse === 'Cleric') {
            expect(new Set(assi.map(a => a.profilo!.dio)).size).toBe(piano.personaggi.length);
            expect([...new Set(assi.map(a => a.profilo!.fonte))].sort()).toEqual(['harm', 'heal']);
            expect([...new Set(assi.map(a => a.profilo!.santita))].sort()).toEqual(['holy', 'none', 'unholy']);
            // la Dedizione del Credo di Battaglia: con la casella dell'abilità, e con Atletica e Acrobazia già addestrate
            const credo = piano.personaggi.filter(p => p.sottoclasse === 'Battle Creed');
            expect([credo.some(p => p.giaAddestrato), credo.some(p => !p.giaAddestrato)]).toEqual([true, true]);
        } else if (inv.gruppiArmi.length) {
            expect([...new Set(assi.flatMap(a => (a.gruppi ? [a.gruppi.maestria, a.gruppi.leggenda] : [])))].sort()).toEqual(GRUPPI_ARMI);
            expect([...new Set(assi.flatMap(a => a.abilitaClasse ?? []))].sort()).toEqual(['acrobatics', 'athletics']);
        }
    });

    if (PILOTA.includes(nomeClasse)) it('il controllo di legalità è rosso su un piano guastato', () => {
        const conAumenti = piano.personaggi.find(p => p.aumenti.length > 1 && p.posti.some(x => x.origine === 'ambizione'))!;
        expect(errori(inv, { ...conAumenti, posti: conAumenti.posti.slice(1) })).not.toEqual([]);
        expect(errori(inv, { ...conAumenti, aumenti: [...conAumenti.aumenti, conAumenti.aumenti[0]] })).not.toEqual([]);
        const alto = inv.talenti.find(t => t.livello >= 10)!;
        expect(errori(inv, { ...conAumenti, posti: conAumenti.posti.map((x, i) => (i === 0 ? { ...x, talento: alto.nome } : x)) })).not.toEqual([]);
        expect(errori(inv, { ...conAumenti, caratteristicheMinime: { dex: 4, cha: 4, wis: 2 } }).join()).toContain('caratteristiche impossibili');
        expect(errori(inv, { ...conAumenti, posti: [...conAumenti.posti].reverse() }).join()).toContain('non in ordine');

        const senza = (p: Personaggio, fonte: string) => errori(inv, { ...p, scelte: p.scelte.filter(s => s.fonte !== fonte) }).join();
        expect(senza(conAumenti, 'Natural Ambition')).toContain('casella di Ambizione Naturale');
        const addestrato = piano.personaggi.find(p => p.posti.some(x => x.origine === 'addestramento generale'))!;
        expect(senza(addestrato, 'General Training')).toContain('casella di Addestramento Generale');
        const escluso = inv.talenti.find(t => inv.esclusiAmbizione.includes(t.nome));
        if (escluso) {
            const guasto = conAumenti.posti.map(x => (x.origine === 'ambizione' ? { ...x, talento: escluso.nome } : x));
            expect(errori(inv, { ...conAumenti, posti: guasto }).join()).toContain('Ambizione Naturale non lo può dare');
        }
    });
});
