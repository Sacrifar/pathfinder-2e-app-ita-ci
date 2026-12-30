/**
 * I PG vari: pochi personaggi con stirpe, retaggio, background e talenti di stirpe diversi, aggiunti in coda a quelli del piano. Il piano
 * copre ogni voce della classe ma tiene fissa l'origine (Umano versatile, Tomb Born); questi tengono la classe di un PG del piano e
 * cambiano l'origine. Li sceglie il conto di varieta.ts, un PG alla volta: l'origine che tocca più meccanismi mai toccati, pesati per
 * quanto è probabile incontrarli.
 */
import { abilitaDelle, inventario, type Inventario, type TalentoDiStirpe } from './inventario';
import { pianifica, type Origine, type Personaggio, type Piano, type Posto } from './piano';
import type { Requisito } from './prerequisiti';
import { confronta } from './seme';
import { probabilita, voci, type Voce } from './varieta';

type Car = Origine['aumenti']['liberi'][number];
const CAR: Car[] = ['dex', 'con', 'wis', 'cha', 'str', 'int'];

/** Prima le origini che ogni tavolo ha (comuni, dei due Player Core), poi due fra tutte: taglie, forme e scelte rare. */
export const FASCE = [{ quanti: 6, soloComuni: true }, { quanti: 2, soloComuni: false }] as const;
const comune = (v: Voce) => v.peso === 1;

const valori = (x: unknown): string[][] => Object.values((x ?? {}) as Record<string, { value: string[] }>).map(b => b.value).filter(v => v.length);

/** I meccanismi che i PG del piano toccano: la loro origine, uguale per tutti, e i talenti di stirpe che prendono. */
export function toccatiDalPiano(piani: readonly Piano[], tutte: readonly Voce[] = voci()): Set<string> {
    const presi = new Set(piani.flatMap(x => x.personaggi).flatMap(p => [...p.posti, ...p.concessi].map(t => t.talento)));
    const fissi: Record<string, string> = { stirpe: 'Human', retaggio: 'Versatile Human', background: 'Tomb Born' };
    return new Set(tutte.filter(v => fissi[v.categoria] ? v.nome === fissi[v.categoria] : presi.has(v.nome)).flatMap(v => v.meccanismi));
}

export interface OrigineScelta { stirpe: Voce; retaggio: Voce; background: Voce }

/** Perché il banco non sa costruire un'origine: il background non entra fra i candidati, e il motivo si dichiara. */
export function fuoriPortata(v: Voce): string | undefined {
    if (v.categoria !== 'background') return undefined;
    const regole = (v.g.system.rules ?? []) as Array<{ key?: string; uuid?: string; preselectChoices?: Record<string, string> }>;
    if (regole.some(r => r.key === 'GrantItem' && [r.uuid ?? '', ...Object.values(r.preselectChoices ?? {})].some(x => x.includes('{')))) {
        return 'il talento dato dipende da un’altra scelta';
    }
    return valori(v.g.system.boosts).map(b => b.length).join('+') === '2+6' ? undefined : 'aumenti diversi da due a scelta più uno libero';
}

/**
 * Le origini, dalla misura. Stirpe e retaggio insieme, perché un retaggio vuole la sua stirpe; il background a parte. A parità di guadagno
 * la più probabile, poi il nome. Aggiorna `toccati`.
 */
export function scegliOrigini(toccati: Set<string>, tutte: readonly Voce[] = voci()): OrigineScelta[] {
    const prob = probabilita(tutte);
    const di = (c: Voce['categoria']) => tutte.filter(v => v.categoria === c);
    const stirpeDi = (r: Voce) => (r.g.system.ancestry as { name?: string } | null | undefined)?.name;
    const coppie = di('stirpe').filter(s => s.nome !== 'Human').flatMap(s => di('retaggio').filter(r => (stirpeDi(r) ?? s.nome) === s.nome).map(r => [s, r]));
    const background = di('background').filter(b => !fuoriPortata(b)).map(b => [b]);
    const usate = new Set<string>();
    const migliore = (lista: Voce[][], soloComuni: boolean) => {
        const guadagno = (vv: Voce[]) => [...new Set(vv.flatMap(v => v.meccanismi))].filter(m => !toccati.has(m)).reduce((n, m) => n + prob.get(m)!, 0);
        const nome = (vv: Voce[]) => vv.map(v => v.nome).join('/');
        const [prima] = lista.filter(vv => !usate.has(vv[0].nome) && (!soloComuni || vv.every(comune)))
            .map(vv => ({ vv, g: guadagno(vv), p: vv.reduce((n, v) => n * v.peso, 1) }))
            .sort((a, b) => b.g - a.g || b.p - a.p || confronta(nome(a.vv), nome(b.vv)));
        if (!prima) throw new Error('Nessuna origine da scegliere');
        usate.add(prima.vv[0].nome);
        for (const m of prima.vv.flatMap(v => v.meccanismi)) toccati.add(m);
        return prima.vv;
    };
    return FASCE.flatMap(f => Array.from({ length: f.quanti }, () => {
        const [stirpe, retaggio] = migliore(coppie, f.soloComuni);
        return { stirpe, retaggio, background: migliore(background, f.soloComuni)[0] };
    }));
}

/** Gli aumenti del 1° che raggiungono i minimi con la chiave più alta possibile, poi Des, Cos e il resto; `null` se non ci sono. */
export function aumentiDi(o: OrigineScelta, chiave: Car, minimi: Record<string, number>): Origine['aumenti'] | null {
    const difetti = valori(o.stirpe.g.system.flaws).map(v => v[0] as Car);
    const fissi = valori(o.stirpe.g.system.boosts).filter(v => v.length === 1).map(v => v[0] as Car);
    const liberiStirpe = valori(o.stirpe.g.system.boosts).length - fissi.length;
    const [aScelta] = valori(o.background.g.system.boosts) as Car[][];
    const gruppi = (n: number, fra: Car[]): Car[][] => n === 0 ? [[]] : fra.flatMap((a, i) => gruppi(n - 1, fra.slice(i + 1)).map(r => [a, ...r]));
    let scelti: { voto: number; aumenti: Origine['aumenti'] } | undefined;
    for (const s of gruppi(liberiStirpe, CAR.filter(a => !fissi.includes(a)))) for (const b of CAR.filter(a => aScelta.includes(a))) {
        for (const l of CAR.filter(a => a !== b)) for (const liberi of gruppi(4, CAR)) {
            const stirpe = [...fissi, ...s], background = [b, l];
            const mod = (a: Car) => [chiave, ...stirpe, ...background, ...liberi].filter(x => x === a).length - Number(difetti.includes(a));
            if (CAR.some(a => mod(a) < (minimi[a] ?? -9))) continue;
            const voto = 1000 * mod(chiave) + 30 * mod('dex') + 20 * mod('con') + 3 * mod('wis') + mod('cha');
            if (!scelti || voto > scelti.voto) scelti = { voto, aumenti: { stirpe, background, liberi, difetti } };
        }
    }
    return scelti?.aumenti ?? null;
}

const slugDi = (v: Voce) => v.slug;
const TRUCCHETTO = /Choose one (?:common )?cantrip from the \w+ spell list/;

/** Un PG del piano con un'altra origine; `null` se la sua classe ha bisogno dell'origine che perde. */
export function conOrigine(inv: Inventario, base: Personaggio, o: OrigineScelta, id: string, toccati: Set<string>, tutte: readonly Voce[] = voci()): Personaggio | null {
    const diStirpe = (x: Posto) => x.tipo === 'ancestry' || !!x.origine;
    const tolti = new Set(base.posti.filter(diStirpe).map(x => x.talento));
    const posti = base.posti.filter(x => !diStirpe(x));
    const noti = new Map([...inv.talenti, ...inv.riempimento.general, ...inv.riempimento.skill].map(t => [t.nome, t]));
    const chiede = (r: Requisito): string[] => r.tipo === 'talento' ? [r.nome] : r.tipo === 'oppure' ? r.alternative.flatMap(chiede) : [];
    const restano = new Set([...posti, ...base.concessi].map(x => x.talento));
    // Un talento che resta e vuole uno di quelli tolti, o una concessione che veniva da loro: serve un'altra base
    if (posti.some(x => noti.get(x.talento)?.requisiti.flatMap(chiede).some(n => tolti.has(n) && !restano.has(n)))) return null;
    if ([...tolti].some(n => (noti.get(n)?.concede ?? inv.riempimento.ancestry.find(t => t.nome === n)?.concede ?? []).length)) return null;
    // Il talento che il background regala non si prende una seconda volta in un posto
    const regalati = [o.retaggio, o.background].flatMap(v => [
        ...Object.values((v.g.system.items ?? {}) as Record<string, { name: string }>).map(x => x.name),
        ...((v.g.system.rules ?? []) as Array<{ uuid?: string }>).flatMap(r => /\.Item\.([^.{]+)$/.exec(r.uuid ?? '')?.[1] ?? []),
    ]);
    if (regalati.some(n => restano.has(n))) return null;
    const chiave = (base.chiave ?? inv.chiaveClasse[0]) as Car;
    const aumenti = aumentiDi(o, chiave, base.caratteristicheMinime);
    if (!aumenti) return null;

    // Le abilità di background e retaggio non si addestrano di nuovo, né al 1° né con un aumento
    const delBackground = [...((o.background.g.system.trainedSkills as { value?: string[] } | undefined)?.value ?? []),
        ...[o.retaggio, o.background].flatMap(v => abilitaDelle((v.g.system.rules ?? []) as Parameters<typeof abilitaDelle>[0]))];
    const abilitaIniziali = base.abilitaIniziali.filter(a => !delBackground.includes(a));
    const saliti = base.aumenti.filter(a => !(a.grado === 'trained' && delBackground.includes(a.abilita)));
    const impegnate = new Set([...inv.abilitaClasse, ...inv.sottoclassi.find(s => s.nome === base.sottoclasse)!.abilita, ...delBackground,
        ...abilitaIniziali, ...saliti.map(a => a.abilita)]);

    // Ogni loro abilità, anche a scelta, occupa un posto (il suo o quello che la sostituisce); un aumento tolto lo libera
    const aScelta = [o.retaggio, o.background].flatMap(v => (v.g.system.rules ?? []) as Array<{ key?: string; mode?: string; path?: string }>)
        .filter(r => r.key === 'ActiveEffectLike' && /^system\.skills\.\{.+\}\.rank$/.test(r.path ?? '')).length;
    const spazioInt = Math.max(0, base.spazioInt - delBackground.length - aScelta + base.aumenti.length - saliti.length);
    const p: Personaggio = { ...base, id, posti, abilitaIniziali, aumenti: saliti, spazioInt, concessi: [...base.concessi],
        scelte: base.scelte.filter(s => !tolti.has(s.fonte) || restano.has(s.fonte)) };
    const mod = (a: string) => [chiave, ...aumenti.stirpe, ...aumenti.background, ...aumenti.liberi].filter(x => x === a).length
        - Number(aumenti.difetti.includes(a as Car));
    const prob = probabilita(tutte), voce = new Map(tutte.filter(v => v.categoria === 'talento di stirpe').map(v => [v.nome, v]));
    const candidati = inv.diStirpe([slugDi(o.stirpe), slugDi(o.retaggio)]);
    const riservate: string[] = [];
    const possiede = (nome: string, livello: number) => [...p.posti, ...p.concessi].some(x => x.talento === nome && x.livello <= livello);
    const soddisfatto = (r: Requisito, livello: number): boolean => {
        switch (r.tipo) {
            case 'abilita': return r.grado === 'trained' && r.abilita.some(a => inv.abilitaClasse.includes(a) || abilitaIniziali.includes(a) || delBackground.includes(a));
            case 'talento': return possiede(r.nome, livello);
            case 'caratteristica': return r.alternative.some(a => mod(a.car) >= a.minimo);
            case 'oppure': return r.alternative.some(x => soddisfatto(x, livello));
            default: return false;
        }
    };
    const prendibile = (t: TalentoDiStirpe, livello: number) => t.livello <= livello && !t.aperta && !possiede(t.nome, 20)
        && t.requisiti.every(r => soddisfatto(r, livello))
        && t.concede.every(n => !possiede(n, 20) && !noti.get(n)?.scelte.length && !!noti.get(n))
        // un addestramento arriva solo al 1°, su abilità che nessun altro dà: dopo, dipenderebbe da come il banco spende gli aumenti
        && (!t.abilita.length || (livello === 1 && t.abilita.every(a => !impegnate.has(a))));
    for (const livello of inv.posti.ancestry) {
        const [t] = candidati.filter(x => prendibile(x, livello))
            .map(x => ({ x, v: voce.get(x.nome)! }))
            .map(({ x, v }) => ({ x, v, g: v.meccanismi.filter(m => !toccati.has(m)).reduce((n, m) => n + prob.get(m)!, 0) }))
            .sort((a, b) => b.g - a.g || b.v.peso - a.v.peso || b.x.livello - a.x.livello || confronta(a.x.nome, b.x.nome));
        if (!t) return null;
        p.posti.push({ livello, tipo: 'ancestry', talento: t.x.nome });
        for (const n of t.x.concede) p.concessi.push({ livello, talento: n });
        for (const c of t.x.scelte) p.scelte.push({ fonte: c.fonte, flag: c.flag, valore: null, variante: 0 });
        for (const a of t.x.abilita) { riservate.push(a); impegnate.add(a); }
        for (const m of t.v.meccanismi) toccati.add(m);
    }
    // Ancestral Paragon: un talento di stirpe del 1° che non apre altre domande, sempre dal conto. Se non ce n'è, uno che fa scegliere solo
    // un trucchetto innato (Awakened Magic): la sua domanda è nel testo, e il copione le risponde
    p.scelte = p.scelte.flatMap(s => {
        if (s.flag !== 'ancestralParagon') return [s];
        const trucchetto = (x: TalentoDiStirpe) => x.aperta && TRUCCHETTO.test(voce.get(x.nome)!.g.system.description?.value ?? '');
        const semplici = candidati.filter(x => !x.scelte.length && !x.concede.length && !x.abilita.length);
        const chiusi = semplici.filter(x => prendibile(x, 1));
        const [t] = (chiusi.length ? chiusi : semplici.filter(x => trucchetto(x) && prendibile({ ...x, aperta: false }, 1)))
            .map(x => ({ x, nome: x.nome, v: voce.get(x.nome)! }))
            .map(x => ({ ...x, g: x.v.meccanismi.filter(m => !toccati.has(m)).reduce((n, m) => n + prob.get(m)!, 0) }))
            .sort((a, b) => b.g - a.g || b.v.peso - a.v.peso || confronta(a.nome, b.nome));
        if (!t) return [s];
        for (const m of t.v.meccanismi) toccati.add(m);
        const risposta = { fonte: t.nome, flag: 'cantrip', valore: null, variante: 0 };
        return [{ ...s, valore: t.nome }, ...(t.x.aperta ? [risposta] : [])];
    });
    // I talenti dati dal background senza condizioni: le loro scelte sono del PG
    const dati = Object.values((o.background.g.system.items ?? {}) as Record<string, { name: string }>).map(x => noti.get(x.name));
    const regalatiConScelte = dati.filter(t => t && t.scelte.length > 0).map(t => t!);
    for (const c of regalatiConScelte.flatMap(t => t.scelte)) p.scelte.push({ fonte: c.fonte, flag: c.flag, valore: null, variante: 0 });

    const scelte = [o.retaggio, o.background].flatMap(v => (v.g.system.rules ?? []) as Array<Record<string, unknown>>);
    p.origine = {
        stirpe: o.stirpe.nome, retaggio: o.retaggio.nome, background: o.background.nome, aumenti, riservate,
        regalati: regalatiConScelte.map(t => t.nome),
        caselle: scelte.filter(r => r.key === 'ChoiceSet' && !r.predicate).length,
    };
    p.caratteristicheMinime = { ...base.caratteristicheMinime };
    return p;
}

let scelte: { piani: Map<string, Piano>; vari: Map<string, Personaggio[]> } | undefined;

/** Il piano di una classe con i suoi PG vari in coda. Le origini si dividono a turno fra le classi, nell'ordine in cui la misura le sceglie. */
export function pianoCompleto(inv: Inventario): Piano {
    if (inv.origini.length) return pianifica(inv, 1);
    if (!scelte) {
        const classi = ['Rogue', 'Bard'].map(nome => nome === inv.classe ? inv : inventario(nome)).map(i => ({ inv: i, piano: pianifica(i, 1) }));
        const toccati = toccatiDalPiano(classi.map(x => x.piano));
        const vari = new Map<string, Personaggio[]>(classi.map(x => [x.inv.classe, []]));
        const basi = classi.map(({ piano }) => {
            const quanti = (s: string) => piano.personaggi.filter(p => p.sottoclasse === s).length;
            // Prima le sottoclassi che il piano prova meno. Il caso «già addestrato» dipende dalle abilità dell'origine del piano.
            return piano.personaggi.filter(p => !p.giaAddestrato)
                .sort((a, b) => quanti(a.sottoclasse) - quanti(b.sottoclasse) || confronta(a.sottoclasse, b.sottoclasse) || confronta(a.id, b.id));
        });
        const usate = new Set<string>();
        for (const [i, o] of scegliOrigini(toccati).entries()) {
            const n = i % classi.length, { inv, piano } = classi[n], miei = vari.get(inv.classe)!;
            const id = `${inv.classe.toLowerCase()}-${piano.personaggi.length + miei.length + 1}`;
            let p: Personaggio | null = null;
            for (const base of [...basi[n].filter(b => !usate.has(inv.classe + b.sottoclasse)), ...basi[n]]) {
                p = conOrigine(inv, base, o, id, toccati);
                if (p) { usate.add(inv.classe + base.sottoclasse); break; }
            }
            if (!p) throw new Error(`${o.stirpe.nome}/${o.retaggio.nome}/${o.background.nome}: nessun PG del piano la può avere`);
            miei.push(p);
        }
        scelte = { piani: new Map(classi.map(x => [x.inv.classe, x.piano])), vari };
    }
    const piano = scelte.piani.get(inv.classe);
    if (!piano) throw new Error('Classe senza PG vari ' + inv.classe);
    return { ...piano, personaggi: [...piano.personaggi, ...scelte.vari.get(inv.classe)!] };
}
