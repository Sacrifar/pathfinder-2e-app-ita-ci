/**
 * Guardia dei PG vari: che cosa conta la misura dei meccanismi, e che le origini le sceglie lei. Le prove con voci finte cambiano la
 * misura e pretendono un'altra scelta: una scelta scritta a mano, o un conto che non guarda ciò che è già toccato, qui è rossa.
 */
import { beforeAll, describe, expect, it } from 'vitest';
import type { Grezzo } from '../oracolo/datiGrezzi';
import { copione } from './azioni';
import { inventario, type Inventario } from './inventario';
import { pianifica, type Personaggio, type Piano } from './piano';
import { aumentiDi, conOrigine, FASCE, fuoriPortata, pianoCompleto, scegliOrigini, toccatiDalPiano, type OrigineScelta } from './vari';
import { meccanismiDellaRegola, meccanismiDi, probabilita, voci, type Categoria, type Voce } from './varieta';

const grezzo = (name: string, system: Record<string, unknown> = {}): Grezzo => ({ _id: name, name, type: 'x', system });

describe('la misura dei meccanismi', () => {
    it('distingue la regola fissa da quella con condizione, e su che cosa agisce', () => {
        const regola = { key: 'FlatModifier', selector: 'fortitude', value: 1 };
        expect(meccanismiDellaRegola(regola)).toEqual(['FlatModifier su tiri salvezza']);
        expect(meccanismiDellaRegola({ ...regola, predicate: ['item:trait:poison'] })).toEqual(['FlatModifier su tiri salvezza se']);
        expect(meccanismiDellaRegola({ ...regola, selector: ['land-speed', 'initiative'] })).toEqual(['FlatModifier su Velocità', 'FlatModifier su iniziativa']);
        expect(meccanismiDellaRegola({ key: 'GrantItem', uuid: '{item|flags.system.rulesSelections.x}' })).toEqual(['GrantItem a scelta']);
        expect(meccanismiDellaRegola({ key: 'BaseSpeed', selector: 'swim' })).toEqual(['BaseSpeed swim']);
    });

    it('legge dal testo ciò che le regole non scrivono', () => {
        const con = (value: string) => meccanismiDi('talento di stirpe', grezzo('x', { description: { value } }));
        expect(con('<p>You can cast this spell as a primal innate spell at will.</p>')).toEqual(['talento di stirpe: incantesimo innato']);
        expect(con('<p>You gain a familiar.</p>')).toEqual(['talento di stirpe: famiglio']);
        expect(con('<p>You gain a +1 bonus.</p>')).toEqual([]);
    });

    it('un meccanismo portato da voci più comuni è più probabile', () => {
        const v = (nome: string, peso: number, m: string): Voce => ({ categoria: 'retaggio', nome, slug: nome, livello: 1, peso, meccanismi: ['retaggio: ' + m], g: grezzo(nome) });
        const p = probabilita([v('a', 1, 'comune'), v('b', 0.1, 'raro')]);
        expect(p.get('retaggio: comune')).toBeCloseTo(1 / 1.1);
        expect(p.get('retaggio: raro')).toBeCloseTo(0.1 / 1.1);
    });
});

describe('la scelta delle origini', () => {
    const aumenti = { 0: { value: ['str', 'dex'] }, 1: { value: ['str', 'dex', 'con', 'int', 'wis', 'cha'] } };
    const voce = (categoria: Categoria, nome: string, meccanismi: string[], system: Record<string, unknown> = {}): Voce =>
        ({ categoria, nome, slug: nome, livello: 1, peso: 1, meccanismi: meccanismi.map(m => categoria + ': ' + m), g: grezzo(nome, system) });
    // Nove stirpi, ognuna con un meccanismo suo; la nona ne ha due
    const finte = Array.from({ length: 9 }, (_, i) => [
        voce('stirpe', 's' + i, i === 8 ? ['m8', 'doppio'] : ['m' + i]), voce('retaggio', 'r' + i, [], { ancestry: { name: 's' + i } }),
        voce('background', 'b' + i, ['b' + i], { boosts: aumenti }),
    ]).flat();
    const stirpi = (toccati: string[]) => scegliOrigini(new Set(toccati), finte).map(o => o.stirpe.nome);

    it('prende per prima chi tocca di più, e non chi porta ciò che è già toccato', () => {
        expect(stirpi([])[0]).toBe('s8');
        expect(stirpi([])).toHaveLength(FASCE.reduce((n, f) => n + f.quanti, 0));
        expect(stirpi(['stirpe: m8', 'stirpe: doppio'])).not.toContain('s8');
        expect(stirpi(['stirpe: m3'])).not.toContain('s3');
    });

    it('un background che il banco non sa costruire non entra, e dice perché', () => {
        const b = (system: Record<string, unknown>) => fuoriPortata(voce('background', 'b', [], { boosts: aumenti, ...system }));
        expect(b({})).toBeUndefined();
        expect(b({ boosts: { 0: { value: ['str'] } } })).toContain('aumenti');
        expect(b({ rules: [{ key: 'GrantItem', uuid: '{item|flags.system.rulesSelections.feat}' }] })).toContain('altra scelta');
    });
});

describe('i PG vari sui dati veri', () => {
    let dati: { inv: Inventario; piano: Piano; completo: Piano }[];
    let vari: Personaggio[];
    beforeAll(() => {
        dati = ['Rogue', 'Bard'].map(classe => {
            const inv = inventario(classe);
            return { inv, piano: pianifica(inv, 1), completo: pianoCompleto(inv) };
        });
        vari = dati.flatMap(d => d.completo.personaggi.filter(p => p.origine));
    });

    it('si aggiungono in coda, e i PG del piano restano identici', () => {
        for (const { piano, completo } of dati) expect(completo.personaggi.slice(0, piano.personaggi.length)).toEqual(piano.personaggi);
        expect(vari.map(p => p.id)).toEqual(['rogue-38', 'rogue-39', 'rogue-40', 'rogue-41', 'bard-21', 'bard-22', 'bard-23', 'bard-24']);
    });

    it('sono diversi fra loro in stirpe, retaggio, background e sottoclasse, e vengono dalla misura', () => {
        for (const di of [(p: Personaggio) => p.origine!.stirpe, (p: Personaggio) => p.origine!.retaggio, (p: Personaggio) => p.origine!.background,
            (p: Personaggio) => p.sottoclasse]) expect(new Set(vari.map(di)).size).toBe(8);
        // La stessa misura rifatta da capo dà le stesse origini, a turno fra le due classi
        const scelte = scegliOrigini(toccatiDalPiano(dati.map(d => d.piano))).map(o => [o.stirpe.nome, o.retaggio.nome]);
        const [ladri, bardi] = [vari.slice(0, 4), vari.slice(4)];
        expect(scelte).toEqual(ladri.flatMap((p, i) => [p, bardi[i]]).map(p => [p.origine!.stirpe, p.origine!.retaggio]));
    });

    it('toccano molti meccanismi che i PG del piano non toccano', () => {
        const prima = toccatiDalPiano(dati.map(d => d.piano)), nomi = new Set(vari.flatMap(p => [p.origine!.stirpe, p.origine!.retaggio, p.origine!.background,
            ...p.posti.filter(x => x.tipo === 'ancestry').map(x => x.talento)]));
        const dopo = new Set([...prima, ...voci().filter(v => nomi.has(v.nome)).flatMap(v => v.meccanismi)]);
        expect(dopo.size - prima.size).toBeGreaterThan(60);
    });

    it('hanno un talento di stirpe in ogni posto e le caratteristiche che i loro talenti chiedono', () => {
        for (const { inv, completo } of dati) for (const p of completo.personaggi.filter(x => x.origine)) {
            expect(p.posti.filter(x => x.tipo === 'ancestry').map(x => x.livello), p.id).toEqual(inv.posti.ancestry);
            const { stirpe, background, liberi, difetti } = p.origine!.aumenti;
            const tutti = [p.chiave ?? inv.chiaveClasse[0], ...stirpe, ...background, ...liberi];
            for (const [car, minimo] of Object.entries(p.caratteristicheMinime)) {
                expect(tutti.filter(x => x === car).length - Number(difetti.includes(car as never)), p.id + ' ' + car).toBeGreaterThanOrEqual(minimo!);
            }
        }
    });

    it('un’origine che non raggiunge i minimi, o che dà un talento già preso, non diventa un PG', () => {
        const trova = (categoria: Categoria, nome: string) => voci().find(v => v.categoria === categoria && v.nome === nome)!;
        const o: OrigineScelta = { stirpe: trova('stirpe', 'Dwarf'), retaggio: trova('retaggio', 'Rock Dwarf'), background: trova('background', 'Acolyte') };
        expect(aumentiDi(o, 'dex', { dex: 3 })).not.toBeNull();
        expect(aumentiDi(o, 'dex', { dex: 4, con: 4, cha: 4 })).toBeNull();
        const { inv, piano } = dati[0], toccati = () => new Set<string>();
        const base = piano.personaggi.find(p => conOrigine(inv, p, o, 'prova', toccati()))!;
        expect(base).toBeDefined();
        const doppio = { ...base, concessi: [...base.concessi, { livello: 1, talento: 'Student of the Canon' }] };
        expect(conOrigine(inv, doppio, o, 'prova', toccati())).toBeNull();
    });

    it('la domanda del talento preso con Ancestral Paragon ha la sua risposta subito dopo', () => {
        const p = vari.find(x => x.id === 'bard-24')!;
        const scelte = copione('Bard', p).flatMap(a => a.a === 'scelta' ? [a.scelta.fonte + '|' + a.scelta.flag] : []);
        const i = scelte.indexOf('Ancestral Paragon|ancestralParagon');
        expect(scelte[i + 1]).toBe('Awakened Magic|cantrip');
    });

    it('ogni Bardo comincia il repertorio in un punto diverso dell’elenco', () => {
        const giri = dati[1].completo.personaggi.map(p => new Set(copione('Bard', p).flatMap(a => a.a === 'repertorio' ? [a.giro] : [])));
        expect(giri.every(g => g.size === 1)).toBe(true);
        expect(new Set(giri.flatMap(g => [...g])).size).toBe(giri.length);
    });
});
