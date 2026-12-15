/**
 * Guardia del piano e dell'inventario del banco (lotto L5): solo dati, pochi secondi. Il piano si ricontrolla qui con una lettura
 * sua (abilità per livello, posti, requisiti), così un errore del pianificatore non si approva da solo.
 */
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import ts from 'typescript';
import { beforeAll, describe, expect, it } from 'vitest';
import { getGameData } from '../../data/gameDataStore';
import { inventario, leggiGiaAddestrato, type Inventario, type Talento } from './inventario';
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

interface TalentoGrezzo {
    name: string;
    type?: string;
    system: { category?: string; traits?: { value?: string[] }; rules?: Array<{ choices?: { filter?: Array<{ nor?: string[] }> } }> };
}

/** I dati grezzi, per contare senza passare dal loader */
function grezzi(): TalentoGrezzo[] {
    return Object.entries(getGameData('guardia del piano').feats)
        .filter(([p]) => !p.includes('_folders.json'))
        .map(([, m]) => ((m as { default?: unknown }).default ?? m) as TalentoGrezzo);
}

const talentiDi = (inv: Inventario) => new Map(
    [...inv.riempimento.skill, ...inv.riempimento.general, ...inv.riempimento.ancestry, ...inv.dedizioni, ...inv.talenti].map(t => [t.nome, t]));

/** Ciò che non torna in un personaggio del piano, ricalcolato dal solo piano e dai dati dell'inventario */
function errori(inv: Inventario, p: Personaggio): string[] {
    const talenti = talentiDi(inv);
    const sotto = inv.sottoclassi.find(s => s.nome === p.sottoclasse)!;
    const imposti = new Set(sotto.talentiDati.filter(t => t.posto !== undefined).map(t => t.nome));
    const dedizione = inv.dedizioni.find(d => p.concessi.some(c => c.talento === d.nome));
    const posseduti = new Map<string, number>();
    for (const c of [...p.concessi, ...p.posti]) posseduti.set(c.talento, Math.min(posseduti.get(c.talento) ?? 99, c.livello));
    const muse = new Set([sotto.nome.toLowerCase(), ...p.scelte.filter(s => s.fonte === 'Multifarious Muse' && s.flag === 'muse').map(s => s.valore!.toLowerCase())]);

    const base = new Set([...inv.abilitaClasse, ...sotto.abilita,
        ...p.scelte.flatMap(s => (s.fonte === sotto.nome && s.valore && (ABILITA as readonly string[]).includes(s.valore) ? [s.valore] : [])),
        ...(p.giaAddestrato && p.giaAddestrato.fonte === dedizione?.nome ? [] : dedizione?.giaAddestrato?.abilita ?? [])]);
    const grado = (abilita: string, livello: number) =>
        (base.has(abilita) || p.abilitaIniziali.includes(abilita) ? 0 : -1) + p.aumenti.filter(a => a.abilita === abilita && a.livello <= livello).length;

    const esito: string[] = [];
    // al 1° solo la chiave arriva a +4, le altre a +3, con nove incrementi in tutto (stirpe, background, classe, quattro liberi)
    const chiaveSua = p.chiave ?? inv.chiaveClasse[0];
    const minimi = Object.entries(p.caratteristicheMinime);
    if (minimi.some(([car, m]) => m > (car === chiaveSua ? 4 : 3)) || minimi.reduce((a, [, m]) => a + m, 0) > 9) {
        esito.push(`caratteristiche impossibili: ${JSON.stringify(p.caratteristicheMinime)}`);
    }
    if (p.abilitaIniziali.length > (sotto.abilitaLibere ?? inv.abilitaLibere)) esito.push('troppe abilità iniziali');
    for (const a of p.abilitaIniziali) if (base.has(a)) esito.push(`abilità iniziale già data: ${a}`);
    for (const a of p.giaAddestrato?.abilita ?? []) if (!base.has(a) && !p.abilitaIniziali.includes(a)) esito.push(`caso «già addestrata» senza ${a}`);
    if (new Set(p.aumenti.map(a => a.livello)).size !== p.aumenti.length) esito.push('due aumenti allo stesso livello');
    for (const a of p.aumenti) {
        const n = GRADI.indexOf(a.grado);
        if (!inv.posti.aumenti.includes(a.livello) || grado(a.abilita, a.livello) !== n || grado(a.abilita, a.livello - 1) !== n - 1
            || (a.grado === 'master' && a.livello < 7) || (a.grado === 'legendary' && a.livello < 15)) esito.push(`aumento illegale: ${a.abilita} ${a.grado} al ${a.livello}`);
    }

    const soddisfatto = (r: Requisito, livello: number): boolean => {
        switch (r.tipo) {
            case 'abilita': return r.abilita.some(a => grado(a, livello) >= GRADI.indexOf(r.grado));
            case 'percezione': return GRADI.indexOf(r.grado) < inv.percezione.base
                || (r.grado === 'master' ? inv.percezione.master ?? 99 : inv.percezione.legendary ?? 99) <= livello;
            case 'arma': return inv.competenzeArmi[inv.armi[r.arma]] > 0 || (posseduti.get('Unconventional Weaponry') ?? 99) <= livello
                || (sotto.armaDivina && p.scelte.some(s => s.flag === 'deity' && !!inv.armiDivine[r.arma]?.includes(s.valore ?? '')));
            case 'caratteristica': return r.alternative.some(a => (p.caratteristicheMinime[a.car] ?? 0) >= a.minimo);
            case 'sottoclasse': return muse.has(r.nome);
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
    if (dio && (inv.abilitaDivine[dio] ?? []).some(a => base.has(a)) !== (p.giaAddestrato?.fonte === sotto.nome)) {
        esito.push(`caso «già addestrata» discorde con ${dio}`);
    }

    const copie = new Map<string, number>();
    for (const posto of p.posti) {
        const t = talenti.get(posto.talento);
        if (!t) { esito.push(`talento sconosciuto: ${posto.talento}`); continue; }
        copie.set(t.nome, (copie.get(t.nome) ?? 0) + 1);
        if (imposti.has(t.nome)) continue;
        if (posto.origine === 'ambizione') {
            if (inv.esclusiAmbizione.includes(t.nome)) esito.push(`${t.nome}: Ambizione Naturale non lo può dare`);
            if (!p.scelte.some(s => s.fonte === 'Natural Ambition' && s.valore === t.nome)) esito.push(`casella di Ambizione Naturale senza ${t.nome}`);
        }
        if (posto.origine === 'addestramento generale' && !p.scelte.some(s => s.fonte === 'General Training' && s.valore === t.nome)) {
            esito.push(`casella di Addestramento Generale senza ${t.nome}`);
        }
        const minimoSuo = sotto.livelliRidotti[t.nome] ?? t.livello;
        if (minimoSuo > (posto.origine ? 1 : posto.livello)) esito.push(`${t.nome}: livello ${minimoSuo} in un posto di ${posto.livello}`);
        const dove = posto.tipo === 'class' ? inv.talenti : inv.riempimento[posto.tipo];
        if (!dove.some(x => x.nome === t.nome)) esito.push(`${t.nome} non è un talento di posto ${posto.tipo}`);
        controlla(t, posto.livello);
    }
    for (const c of p.concessi) if (dedizione?.nome === c.talento) for (const r of dedizione.requisiti) if (!soddisfatto(r, 1)) esito.push(`${c.talento}: manca ${JSON.stringify(r)}`);
    for (const [nome, n] of copie) if (n + p.concessi.filter(c => c.talento === nome).length > talenti.get(nome)!.volte) esito.push(`${nome} preso ${n} volte`);

    const chiave = (tipo: string, livello: number) => `${tipo} ${String(livello).padStart(2, '0')}`;
    const attesi = [
        ...inv.posti.class.map(l => chiave('class', l)), ...inv.posti.skill.map(l => chiave('skill', l)),
        ...inv.posti.general.map(l => chiave('general', l)), ...inv.posti.ancestry.map(l => chiave('ancestry', l)),
        ...p.posti.filter(x => x.talento === 'Natural Ambition').map(x => chiave('class', x.livello)),
        ...p.posti.filter(x => x.talento === 'General Training').map(x => chiave('general', x.livello)),
    ].sort(confronta);
    const pieni = p.posti.map(x => chiave(x.tipo, x.livello)).sort(confronta);
    if (JSON.stringify(attesi) !== JSON.stringify(pieni)) esito.push(`posti: attesi ${attesi.length}, pieni ${pieni.length}`);
    return esito;
}

/** Regole delle sottoclassi del Ladro; i valori attesi sono scritti a mano da JSON e manuale (fonti nel report) */
describe('regole di sottoclasse del Ladro', () => {
    let inv: Inventario;
    let piano: Piano;
    const di = (sottoclasse: string) => piano.personaggi.filter(p => p.sottoclasse === sottoclasse);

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
        const lo = piano.personaggi.filter(p => p.posti.some(x => x.talento === 'Sawtooth Grapple'));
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

    const INCANTESIMO: Array<[string, string[]]> = [
        ['Animist', ['wis']], ['Bard', ['cha']], ['Cleric', ['wis']], ['Druid', ['wis']], ['Magus', ['int']], ['Oracle', ['cha']],
        ['Psychic', ['int', 'cha']], ['Sorcerer', ['cha']], ['Summoner', ['cha']], ['Witch', ['int']], ['Wizard', ['int']],
    ];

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
        const finto = { nome: 'Finto', livello: 1, volte: 1, scelte: [], requisiti: [{ tipo: 'privilegio' as const, nome: 'surprise attack', livello: 1 }] };
        const con = { ...inv, riempimento: { ...inv.riempimento, general: [...inv.riempimento.general, finto] } };
        const conLui = (p: Personaggio) => errori(con, { ...p, posti: [...p.posti, { livello: 3, tipo: 'general', talento: 'Finto' }] }).join();
        expect(conLui(di('Avenger')[0])).toContain('Finto al 3: manca');
        expect(conLui(di('Thief')[0])).not.toContain('Finto al 3: manca');
    });

    it('al 1° solo la caratteristica chiave arriva a +4', () => {
        const ladro = di('Thief')[0];
        expect(errori(inv, { ...ladro, caratteristicheMinime: { dex: 4, cha: 4 } }).join()).toContain('caratteristiche impossibili');
        expect(errori(inv, { ...ladro, caratteristicheMinime: { dex: 4, cha: 3 } }).join()).not.toContain('caratteristiche impossibili');
    });
});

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
        expect(inv.sottoclassi.length).toBeGreaterThanOrEqual(6);
        for (const s of inv.sottoclassi) expect(s.nome).toBeTruthy();

        const esclusi = tutti.find(f => f.name === 'Natural Ambition')!.system.rules!
            .flatMap(r => (r.choices?.filter ?? []).flatMap(x => x.nor ?? []));
        expect(esclusi).toContain('item:bardic-lore');
        const attesi = grezziClasse.map(f => f.name).filter(n => esclusi.includes(`item:${n.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`));
        expect([...inv.esclusiAmbizione].sort(confronta)).toEqual(attesi.sort(confronta));
    });

    it('usa ogni caratteristica chiave di ogni sottoclasse', () => {
        for (const s of inv.sottoclassi) {
            const usate = new Set(piano.personaggi.filter(p => p.sottoclasse === s.nome).map(p => p.chiave));
            for (const chiave of s.chiavi) expect(usate, `${s.nome}: ${chiave}`).toContain(chiave);
            if (s.chiaveDaDedizione) expect([usate.has(null), usate.size > 1], s.nome).toEqual([true, true]);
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

    it('per ogni dedizione che dà «una abilità a scelta» ha i due casi', () => {
        for (const d of inv.dedizioni.filter(x => x.giaAddestrato)) {
            const conLei = piano.personaggi.filter(p => p.concessi.some(c => c.talento === d.nome));
            if (!inv.sottoclassi.some(s => s.scelte.some(c => c.opzioni?.includes(d.nome)))) continue;
            expect(conLei.some(p => p.giaAddestrato?.fonte === d.nome), `${d.nome}, già addestrata`).toBe(true);
            expect(conLei.some(p => !p.giaAddestrato), `${d.nome}, non addestrata`).toBe(true);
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
            .filter(nome => conTesto.has(nome) && !p.scelte.some(s => s.fonte === nome && s.flag.startsWith('testo:')))
            .map(nome => `${p.id}: ${nome}`));
        expect(conTesto.size).toBeGreaterThan(0);
        expect(mancanti).toEqual([]);
    });

    it('il controllo di legalità è rosso su un piano guastato', () => {
        const conAumenti = piano.personaggi.find(p => p.aumenti.length > 1)!;
        expect(errori(inv, { ...conAumenti, posti: conAumenti.posti.slice(1) })).not.toEqual([]);
        expect(errori(inv, { ...conAumenti, aumenti: [...conAumenti.aumenti, conAumenti.aumenti[0]] })).not.toEqual([]);
        const alto = inv.talenti.find(t => t.livello >= 10)!;
        expect(errori(inv, { ...conAumenti, posti: conAumenti.posti.map((x, i) => (i === 0 ? { ...x, talento: alto.nome } : x)) })).not.toEqual([]);
        expect(errori(inv, { ...conAumenti, caratteristicheMinime: { dex: 4, cha: 4, wis: 2 } }).join()).toContain('caratteristiche impossibili');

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
