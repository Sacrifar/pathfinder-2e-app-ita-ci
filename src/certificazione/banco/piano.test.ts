/**
 * Guardia del piano e dell'inventario del banco (lotto L5): solo dati, pochi secondi. Il piano si ricontrolla qui con una lettura
 * sua (abilità per livello, posti, requisiti, concessioni lette dai JSON grezzi), così un errore del pianificatore non si approva
 * da solo.
 */
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import ts from 'typescript';
import { beforeAll, describe, expect, it } from 'vitest';
import { getDeityData } from '../../data/deities';
import { getGameData } from '../../data/gameDataStore';
import { emptyCustomPack, setCustomPack } from '../../utils/customPack';
import { etichetteDi, inventario, leggiGiaAddestrato, risolviNome, type Inventario, type Talento } from './inventario';
import { pianifica, programma, type Personaggio, type Piano } from './piano';
import { ABILITA, GRADI, leggiPrerequisito, type Requisito } from './prerequisiti';
import { confronta, impronta, mulberry32 } from './seme';

const SEME = 1;
const CLASSI = ['Rogue', 'Bard'];

/**
 * Voci che il piano oggi non può coprire, a cricchetto: rosso se una diventa copribile o se ne compare un'altra.
 * Dopo L4 passano in `eccezioni.json`.
 */
const SCOPERTE: Record<string, string[]> = {
    Rogue: [],
    // chiede «mature animal companion», che un Bardo ottiene solo con talenti d'archetipo (fuori dal pilota)
    Bard: ['Chorus Companion'],
};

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
        ['trained in sawtooth sabers', { tipo: 'arma', arma: 'sawtooth saber' }],
        ['Charisma +2', { tipo: 'caratteristica', alternative: [{ car: 'cha', minimo: 2 }] }],
        ['Strength or Dexterity +2', { tipo: 'caratteristica', alternative: [{ car: 'str', minimo: 2 }, { car: 'dex', minimo: 2 }] }],
        ['Intelligence +2 or Charisma +2', { tipo: 'caratteristica', alternative: [{ car: 'int', minimo: 2 }, { car: 'cha', minimo: 2 }] }],
        ['Dexterity 14', { tipo: 'caratteristica', alternative: [{ car: 'dex', minimo: 2 }] }],
        ['eldritch trickster racket', { tipo: 'sottoclasse', nome: 'eldritch trickster' }],
        ['maestro muse', { tipo: 'sottoclasse', nome: 'maestro' }],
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
        traits?: { value?: string[]; otherTags?: string[] };
        rules?: Array<{ key?: string; path?: string; uuid?: string; predicate?: unknown; choices?: { filter?: Array<{ nor?: string[] }> } }>;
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
    return (privilegio?.system.rules ?? []).map(r => /^system\.skills\.(\w+)\.rank$/.exec(r.path ?? '')?.[1]).filter((x): x is string => !!x);
}

const talentiDi = (inv: Inventario) => new Map(
    [...inv.riempimento.skill, ...inv.riempimento.general, ...inv.riempimento.ancestry, ...inv.dedizioni, ...inv.talenti].map(t => [t.nome, t]));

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
    ['Psychic', ['int', 'cha']], ['Sorcerer', ['cha']], ['Summoner', ['cha']], ['Witch', ['int']], ['Wizard', ['int']],
];

/** Sottoclassi che addestrano nell'armatura media («trained in … medium armor»); la classe addestra nella leggera */
const CON_MEDIA = ['Avenger', 'Ruffian'];

/** Ciò che non torna in un personaggio del piano, ricalcolato dal piano, dai dati dell'inventario e dai JSON grezzi */
function errori(inv: Inventario, p: Personaggio): string[] {
    const talenti = talentiDi(inv);
    const sotto = inv.sottoclassi.find(s => s.nome === p.sottoclasse)!;
    const imposti = new Set(sotto.talentiDati.filter(t => t.posto !== undefined).map(t => t.nome));
    const dedizione = inv.dedizioni.find(d => p.concessi.some(c => c.talento === d.nome));
    const esito: string[] = [];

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
        daScelta.push(...abilita);
    }

    const base = new Set([...inv.abilitaClasse, ...sotto.abilita, ...daScelta,
        ...p.scelte.flatMap(s => (s.fonte === sotto.nome && s.valore && (ABILITA as readonly string[]).includes(s.valore) ? [s.valore] : [])),
        ...(p.giaAddestrato && p.giaAddestrato.fonte === dedizione?.nome ? [] : dedizione?.giaAddestrato?.abilita ?? [])]);
    const grado = (abilita: string, livello: number) =>
        (base.has(abilita) || p.abilitaIniziali.includes(abilita) ? 0 : -1) + p.aumenti.filter(a => a.abilita === abilita && a.livello <= livello).length;

    if (!raggiungibile(p.caratteristicheMinime, p.chiave ?? inv.chiaveClasse[0])) {
        esito.push(`caratteristiche impossibili: ${JSON.stringify(p.caratteristicheMinime)}`);
    }
    const magiche = sotto.chiaveDaDedizione ? INCANTESIMO.find(([c]) => `${c} Dedication` === dedizione?.nome)?.[1] ?? [] : [];
    if (p.chiave !== null && ![...sotto.chiavi, ...magiche].includes(p.chiave)) esito.push(`chiave non ammessa: ${p.chiave}`);
    if (p.abilitaIniziali.length > (sotto.abilitaLibere ?? inv.abilitaLibere)) esito.push('troppe abilità iniziali');
    if (new Set(p.abilitaIniziali).size !== p.abilitaIniziali.length) esito.push('abilità iniziale ripetuta');
    const date = new Set([...inv.abilitaClasse, ...sotto.abilita]);
    for (const a of p.abilitaIniziali) if (date.has(a) || (base.has(a) && !daScelta.includes(a))) esito.push(`abilità iniziale già data: ${a}`);
    for (const a of p.giaAddestrato?.abilita ?? []) if (!base.has(a) && !p.abilitaIniziali.includes(a)) esito.push(`caso «già addestrata» senza ${a}`);
    if (new Set(p.aumenti.map(a => a.livello)).size !== p.aumenti.length) esito.push('due aumenti allo stesso livello');
    for (const a of p.aumenti) {
        const n = GRADI.indexOf(a.grado);
        if (!inv.posti.aumenti.includes(a.livello) || grado(a.abilita, a.livello) !== n || grado(a.abilita, a.livello - 1) !== n - 1
            || (a.grado === 'master' && a.livello < 7) || (a.grado === 'legendary' && a.livello < 15)) esito.push(`aumento illegale: ${a.abilita} ${a.grado} al ${a.livello}`);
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
    for (const t of sotto.talentiDati) if (t.posto === undefined) acquista(t.nome, t.livello);
    if (dedizione && !imposti.has(dedizione.nome)) acquista(dedizione.nome, 1);
    // muse: la propria dal 1°, quelle di «Multifarious Muse» dal livello del suo posto
    const muse = new Map([[sotto.nome.toLowerCase(), 1]]);
    const museScelte = p.scelte.filter(s => s.fonte === 'Multifarious Muse' && s.flag === 'muse').map(s => s.valore!.toLowerCase());

    const soddisfatto = (r: Requisito, livello: number): boolean => {
        switch (r.tipo) {
            case 'abilita': return r.abilita.some(a => grado(a, livello) >= GRADI.indexOf(r.grado));
            case 'percezione': return GRADI.indexOf(r.grado) < inv.percezione.base
                || (r.grado === 'master' ? inv.percezione.master ?? 99 : inv.percezione.legendary ?? 99) <= livello;
            case 'arma': return inv.competenzeArmi[inv.armi[r.arma]] > 0 || (posseduti.get('Unconventional Weaponry') ?? 99) <= livello
                || (sotto.armaDivina && p.scelte.some(s => s.flag === 'deity' && !!inv.armiDivine[r.arma]?.includes(s.valore ?? '')));
            case 'caratteristica': return r.alternative.some(a => (p.caratteristicheMinime[a.car] ?? 0) >= a.minimo);
            case 'sottoclasse': return (muse.get(r.nome) ?? 99) <= livello;
            case 'talento': return (posseduti.get(r.nome) ?? 99) <= livello;
            case 'privilegio': return r.livello <= livello && !sotto.privilegiTolti.includes(r.nome);
            case 'oppure': return r.alternative.some(a => soddisfatto(a, livello));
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
            const dove = posto.tipo === 'class' ? inv.talenti : inv.riempimento[posto.tipo];
            if (!dove.some(x => x.nome === t.nome)) esito.push(`${t.nome} non è un talento di posto ${posto.tipo}`);
            controlla(t, posto.livello);
        }
        if (t.nome === 'Armor Proficiency') {
            const attesa = ['light', 'medium', 'heavy'].find(a => !competenze.includes(a));
            const data = p.scelte.find(s => s.fonte === t.nome)?.valore;
            if (!attesa || data !== attesa) esito.push(`Armor Proficiency: ${data} invece di ${attesa}`);
        }
        if (t.nome === 'Consult the Spirits') {
            const scelta = p.scelte.find(s => s.fonte === t.nome && s.flag === 'consultTheSpiritsSkill')?.valore ?? '';
            if (grado(scelta, posto.livello) < GRADI.indexOf('master')) esito.push(`Consult the Spirits: non maestro in ${scelta}`);
        }
        acquista(t.nome, posto.livello);
        if (t.nome === 'Multifarious Muse') {
            const dono = p.scelte.filter(s => s.fonte === t.nome && s.flag !== 'muse' && s.valore)[museFatte]?.valore;
            const musa = museScelte[museFatte++];
            if (musa) muse.set(musa, Math.min(muse.get(musa) ?? 99, posto.livello));
            if (dono) acquista(dono, posto.livello);
        }
        for (const nome of concessioni().get(t.nome) ?? []) acquista(nome, posto.livello);
    }
    if (dedizione && p.concessi.some(c => c.talento === dedizione.nome)) {
        for (const r of dedizione.requisiti) if (!soddisfatto(r, 1)) esito.push(`${dedizione.nome}: manca ${JSON.stringify(r)}`);
    }

    // concessioni: né una in meno né una in più
    const attesi = [
        ...sotto.talentiDati.filter(t => t.posto === undefined).map(t => t.nome),
        ...p.scelte.filter(s => s.fonte === sotto.nome && inv.dedizioni.some(d => d.nome === s.valore)).map(s => s.valore!),
        ...p.scelte.filter(s => s.fonte === 'Multifarious Muse' && s.flag !== 'muse' && s.valore).map(s => s.valore!),
    ];
    for (const nome of [...p.posti.map(x => x.talento), ...attesi]) attesi.push(...concessioni().get(nome) ?? []);
    const dati = p.concessi.map(c => c.talento);
    if (JSON.stringify([...attesi].sort()) !== JSON.stringify([...dati].sort())) esito.push(`concessioni: attese ${attesi.join()}, date ${dati.join()}`);
    for (const nome of new Set([...p.posti.map(x => x.talento), ...dati])) {
        const n = p.posti.filter(x => x.talento === nome).length + dati.filter(x => x === nome).length;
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
        const finto = { nome: 'Finto', livello: 1, volte: 1, scelte: [], concede: [], requisiti: [{ tipo: 'privilegio' as const, nome: 'surprise attack', livello: 1 }] };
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
        for (const p of lo) {
            const attesa = CON_MEDIA.includes(p.sottoclasse) ? 'heavy' : 'medium';
            expect(p.scelte.find(s => s.fonte === 'Armor Proficiency')?.valore, p.id).toBe(attesa);
        }
    });

    it('Consult the Spirits usa l\'abilità in cui il personaggio è maestro', () => {
        const lo = con('Consult the Spirits');
        expect(lo.length).toBeGreaterThan(0);
        for (const p of lo) expect(errori(inv, p).filter(e => e.startsWith('Consult')), p.id).toEqual([]);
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
            nome: 'Finto Aperto', livello: 20, volte: 1, concede: [], requisiti: [],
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

    it('ogni musa dà il suo talento, una volta sola', () => {
        const doni: Record<string, string> = {
            Enigma: 'Bardic Lore', Maestro: 'Lingering Composition', Polymath: 'Versatile Performance',
            Warrior: 'Martial Performance', Zoophonia: 'Zoophonic Communication',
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
});

/** Che cosa scegliere nel testo di talenti reali; i flag attesi sono scritti a mano dalle description (fonti nel report) */
describe('scelte scritte solo nel testo', () => {
    const piani = new Map<string, { inv: Inventario; piano: Piano }>();
    beforeAll(() => {
        for (const classe of CLASSI) { const inv = inventario(classe); piani.set(classe, { inv, piano: pianifica(inv, SEME) }); }
    }, 60_000);

    /** Le caselle `testo:*` di ogni personaggio che ha il talento */
    const caselle = (classe: string, talento: string): string[][] => {
        const { piano } = piani.get(classe)!;
        const lo = piano.personaggi.filter(p => [...p.posti.map(x => x.talento), ...p.concessi.map(c => c.talento)].includes(talento));
        expect(lo.length, talento).toBeGreaterThan(0);
        return lo.map(p => p.scelte.filter(s => s.fonte === talento && s.flag.startsWith('testo:')).map(s => s.flag).sort());
    };

    it.each<[string, string, string[]]>([
        ['Rogue', 'Dispelling Slice', []], // il contrasto si sceglie sul bersaglio, giocando
        ['Bard', 'Courageous Advance', []], ['Bard', 'Courageous Assault', []], ['Bard', 'Call and Response', []], // l'alleato si sceglie giocando
        ['Rogue', 'Additional Lore', ['testo:abilita']], // la frase «more than once» non è una scelta
        ['Rogue', 'Weapon Proficiency', ['testo:arma']], // l'arma avanzata
        ['Rogue', 'Multilingual', ['testo:lingua']], // le lingue
        ['Rogue', 'Minor Magic', ['testo:incantesimo', 'testo:tradizione']], // la tradizione e i due trucchetti
        ['Rogue', 'Quah Bond', ['testo:abilita']], // l'abilità del quah, o un'altra se già addestrato
        ['Rogue', 'Psychic Dedication', ['testo:incantesimo']], // il trucchetto psi, oltre alla mente cosciente
        ['Rogue', 'Wizard Dedication', ['testo:incantesimo', 'testo:scuola']], // i quattro trucchetti e la scuola (non un talento)
    ])('%s, %s: %j', (classe, talento, attese) => {
        for (const lista of caselle(classe, talento)) expect(lista, talento).toEqual(attese);
    });
});

/** Identità e caratteristiche chiave delle sottoclassi, scritte a mano dalle description */
const SOTTOCLASSI: Record<string, Record<string, string[]>> = {
    Rogue: {
        Avenger: ['dex', 'str'], 'Eldritch Trickster': [], Mastermind: ['dex', 'int'], Ruffian: ['dex', 'str'], Scoundrel: ['cha', 'dex'], Thief: [],
    },
    Bard: { Enigma: [], Maestro: [], Polymath: [], Trickster: [], Warrior: [], Zoophonia: [] },
};
/** Dedizioni del Truffatore Mistico con la frase «se eri già addestrato»: tutte tranne l'Animista */
const CON_GIA = INCANTESIMO.map(([c]) => c).filter(c => c !== 'Animist').map(c => `${c} Dedication`);

describe.each(CLASSI)('inventario e piano: %s', nomeClasse => {
    let inv: Inventario;
    let piano: Piano;

    beforeAll(() => {
        inv = inventario(nomeClasse);
        piano = pianifica(inv, SEME);
        console.info(`[piano ${nomeClasse}] ${inv.sottoclassi.length} sottoclassi, ${inv.talenti.length} talenti di classe, `
            + `${inv.dedizioni.length} dedizioni, ${piano.personaggi.length} personaggi, impronta ${impronta(JSON.stringify(piano)).toString(16)}; `
            + `scoperti: ${piano.scoperti.join(', ') || 'nessuno'}; opzioni: ${piano.opzioniScoperte.join(', ') || 'tutte'}`);
    }, 60_000);

    it('l\'inventario ha tutti i talenti di classe e le sottoclassi dei dati', () => {
        const tratto = nomeClasse.toLowerCase();
        const tutti = grezzi();
        const grezziClasse = tutti.filter(f => f.type === 'feat' && f.system.category === 'class' && f.system.traits?.value?.includes(tratto));
        expect(inv.talenti.map(t => t.nome).sort(confronta)).toEqual(grezziClasse.map(f => f.name).sort(confronta));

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
            .toEqual(nomeClasse === 'Rogue' ? [...CON_GIA].sort() : []);
    });

    it('l\'inventario non dipende dai contenuti personalizzati in memoria', () => {
        try {
            setCustomPack({
                ...emptyCustomPack(), feats: [{
                    id: 'custom:finto-del-banco', name: 'Finto del Banco', description: 'Finto.', traits: [nomeClasse.toLowerCase()], level: 1,
                    timesTakable: 1, actionType: 'passive', requirements: [], category: 'class',
                } as never],
            });
            expect(inventario(nomeClasse).talenti.map(t => t.nome)).toEqual(inv.talenti.map(t => t.nome));
        } finally {
            setCustomPack(emptyCustomPack());
        }
    });

    it('usa ogni caratteristica chiave di ogni sottoclasse', () => {
        for (const [nome, chiavi] of Object.entries(SOTTOCLASSI[nomeClasse])) {
            const usate = new Set(piano.personaggi.filter(p => p.sottoclasse === nome).map(p => p.chiave));
            for (const chiave of chiavi) expect(usate, `${nome}: ${chiave}`).toContain(chiave);
            if (nome === 'Eldritch Trickster') expect([usate.has(null), usate.size > 1], nome).toEqual([true, true]);
        }
    });

    it('ogni scelta scritta nel testo di ciò che è della classe è classificata', () => {
        const dellaClasse = new Set([...inv.privilegiDiClasse, ...inv.sottoclassi.map(s => s.nome), ...[...inv.talenti, ...inv.dedizioni].map(t => t.nome)]);
        expect(inv.testiConScelta.filter(t => !t.oggetto && dellaClasse.has(t.fonte)).map(t => `${t.fonte}: ${t.frase}`)).toEqual([]);
    });

    it('ogni concessione «già addestrata» ha una forma nota', () => {
        expect(inv.nonClassificate).toEqual([]);
    });

    it('i prerequisiti dei talenti di classe e delle dedizioni si leggono tutti, salvo quelli delle voci scoperte', () => {
        const ignoti = [...inv.talenti, ...inv.dedizioni]
            .filter(t => JSON.stringify(t.requisiti).includes('"ignoto"'))
            .map(t => t.nome);
        expect(ignoti.filter(n => !SCOPERTE[nomeClasse].includes(n))).toEqual([]);
    });

    it('lo stesso seme dà lo stesso piano', () => {
        expect(JSON.stringify(pianifica(inventario(nomeClasse), SEME))).toBe(JSON.stringify(piano));
    }, 60_000);

    it('copre ogni talento di classe e ogni opzione degli elenchi chiusi', () => {
        expect(piano.scoperti).toEqual(SCOPERTE[nomeClasse]);
        expect(piano.opzioniScoperte).toEqual([]);
        expect(new Set(piano.personaggi.map(p => p.sottoclasse))).toEqual(new Set(inv.sottoclassi.map(s => s.nome)));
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
        expect([...scelti('Terrain Stalker')].sort()).toEqual(['rubble', 'snow', 'underbrush']);
    });

    it('prova due valori per ogni scelta aperta di classe che usa', () => {
        const aperte = [...inv.sottoclassi.flatMap(s => s.scelte), ...inv.talenti.flatMap(t => t.scelte)].filter(c => !c.opzioni);
        for (const c of aperte) {
            const caselle = piano.personaggi.flatMap(p => p.scelte.filter(s => s.fonte === c.fonte && s.flag === c.flag));
            if (caselle.length) expect(caselle.length, `${c.fonte}|${c.flag}`).toBeGreaterThanOrEqual(2);
        }
        expect(piano.aperteScoperte).toEqual([]);
    });

    it('per ogni dedizione che dà «una abilità a scelta» ha i due casi', () => {
        for (const nome of nomeClasse === 'Rogue' ? CON_GIA : []) {
            const conLei = piano.personaggi.filter(p => p.concessi.some(c => c.talento === nome));
            expect(conLei.some(p => p.giaAddestrato?.fonte === nome), `${nome}, già addestrata`).toBe(true);
            expect(conLei.some(p => !p.giaAddestrato), `${nome}, non addestrata`).toBe(true);
        }
    });

    it('ogni personaggio è legale e ha tutti i posti pieni', () => {
        expect(piano.personaggi.flatMap(p => errori(inv, p).map(e => `${p.id} (${p.sottoclasse}): ${e}`))).toEqual([]);
        expect(new Set(piano.personaggi.map(p => p.id)).size).toBe(piano.personaggi.length);
    });

    it('lascia alla sessione, senza ometterle, le scelte scritte solo nel testo di ciò che usa', () => {
        const conTesto = new Set(inv.testiConScelta
            .filter(t => !['tavolo', 'chiave', 'sottoclasse'].includes(t.oggetto ?? '') && !talentiDi(inv).get(t.fonte)?.scelte.length)
            .map(t => t.fonte));
        const mancanti = piano.personaggi.flatMap(p => [...p.concessi.map(c => c.talento), ...p.posti.map(x => x.talento)]
            // l'ordine, la divinità o l'eidolon fissati dal piano stanno al posto della casella nel testo
            .filter(nome => conTesto.has(nome) && !p.scelte.some(s => s.fonte === nome && (s.flag.startsWith('testo:') || s.flag === SOTTOSCELTE[nome]?.casella)))
            .map(nome => `${p.id}: ${nome}`));
        expect(conTesto.size).toBeGreaterThan(0);
        expect(mancanti).toEqual([]);
    });

    it('il controllo di legalità è rosso su un piano guastato', () => {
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
