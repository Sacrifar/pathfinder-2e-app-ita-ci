// @vitest-environment node
import { afterAll, afterEach, beforeAll, beforeEach, expect, it, vi } from 'vitest';
import { builtinEnvironments, type EnvironmentReturn } from 'vitest/environments';
import type { Character, CharacterFeat } from '../../types';
import { getFeatById } from '../../data';
import { _resetCharacterStorageForTests, CHARACTERS_STORAGE_KEY } from '../../utils/characterStorage';
import { caricaAtteso, caricaEccezioni, confrontaEccezioni } from '../atteso.schema';
import { copione } from '../banco/azioni';
import { pianifica } from '../banco/piano';
import { inventario } from '../banco/inventario';
import { NonOfferta, Sessione } from '../banco/sessione';
import {
    abilitaDivina, bonusEclettico, chiaveMagica, concessioniPerse, conteggioPagina, daScelta, danni, deltaDi,
    gradiAbilita, riservaAbilita, verificaConcesso, verificaConoscenza, verificaDistintivi, verificaGrado, verificaPugno,
    richiediLivelli, verificaFormule, slug, applicaDelta, confrontaLivello, confrontaTalenti, parte, Risultato, verificaDelta, voceDi,
} from './numeri';
import { confrontaSituazioni } from './situazioni';

let dom: EnvironmentReturn;
beforeAll(async () => { dom = await builtinEnvironments['happy-dom'].setup(globalThis, {}); });
function pulisci() {
    _resetCharacterStorageForTests();
    localStorage.removeItem(CHARACTERS_STORAGE_KEY);
}
beforeEach(() => pulisci());
afterEach(() => pulisci());
afterAll(async () => {
    await dom.teardown(globalThis);
    vi.resetModules();
});

it('divide il piano concatenato senza perdere né ripetere indici', () => {
    expect(parte([0, 1, 2, 3, 4], 1, 2)).toEqual([1, 3]);
    expect(() => parte([], 2, 2)).toThrow();
    expect(() => parte([], 0, 0)).toThrow();
});

it('distingue uno scarto numerico da una voce senza atteso', () => {
    const r = new Risultato();
    r.verifica('PF', 10, 11);
    r.verifica('CA', 15, 15);
    r.manca('condizione');
    expect(r.confronti).toBe(2);
    expect(r.rossi).toHaveLength(1);
    expect(r.mancanti).toEqual(['condizione']);
});

it('il delta vuoto scopre una variazione e una riga aggiunta o perduta', () => {
    const r = new Risultato();
    verificaDelta('copia', { ac: 10, speed: 25 }, { ac: 11, cantrips: 2 }, new Set(), r);
    expect(r.rossi).toEqual(['copia/ac (10 → 11)', 'copia/speed (25 → 0)', 'copia/cantrips (0 → 2)']);
});

it('distingue tetto, minimo di competenza e rango del singolo slot', () => {
    const r = new Risultato();
    const base = { focusPoints: 3, 'proficiency:light': 2, 'spellSlots:9': 3 };
    const { previsto } = applicaDelta('copia', base, [
        { stat: 'focusPoints', cap: 3, value: '+1' },
        { stat: 'proficiency:light', value: '1' },
        { stat: 'spellSlots', rank: 10, value: '+1' },
    ], r);
    expect(previsto).toEqual({ ...base, 'spellSlots:10': 1 });
    expect(r.mancanti).toEqual([]);
});

it('24 rileva anche una riga di valore zero', () => {
    const r = new Risultato();
    verificaDelta('copia', { 'attack:pugno': 0 }, {}, new Set(), r);
    expect(r.rossi).toHaveLength(1);
});

it('30 rifiuta una parte vuota anche con indici validi', () => {
    expect(() => parte(Array.from({ length: 55 }), 55, 56)).toThrow();
});

function scoperti(atteso: ReturnType<typeof caricaAtteso>, nomi: string[]) {
    const piano = new Set(nomi.map(slug));
    return [...atteso.talenti.values()].filter(v => !piano.has(v.slug) && !piano.has(slug(getFeatById(v.id)?.name ?? v.slug)));
}

it('25 identifica le voci senza copione nel piano completo', () => {
    const atteso = caricaAtteso();
    const nomi = Object.values(atteso.classi).flatMap(t => pianifica(inventario(t.class.name), 1).personaggi
        .flatMap(p => [...p.posti, ...p.concessi].map(x => x.talento)));
    const registro = caricaEccezioni().filter(e => e.controllo === 'numeri' && e.voce.startsWith('piano/'));
    expect(scoperti(atteso, nomi).map(x => 'piano/' + x.slug).sort()).toEqual(registro.map(e => e.voce).sort());
    const senzaMago = nomi.filter(n => n !== 'Wizard Dedication');
    expect(scoperti(atteso, senzaMago).some(x => x.slug === 'wizard-dedication')).toBe(true);
});

it('32 rileva il cambio di caratteristica a parità di operatori', () => {
    const { comune } = caricaAtteso();
    const r = new Risultato();
    verificaFormule(comune, r);
    expect(r.rossi).toEqual([]);
    comune.formulas.fortitude.formula = comune.formulas.fortitude.formula.replace('conMod', 'wisMod');
    verificaFormule(comune, r);
    expect(r.rossi).toHaveLength(1);
});

function eseguiTutti<T>(scelti: T[], esegui: (x: T) => void, rifiuto: (x: T, e: NonOfferta) => void) {
    for (const x of scelti) {
        try {
            esegui(x);
        } catch (e) {
            if (!(e instanceof NonOfferta)) throw e;
            rifiuto(x, e);
        }
    }
}

// Le prove negative iniettano un risultato difettoso nel confronto di produzione.
function guasto(n: number, prova: (r: Risultato) => void) {
    const r = new Risultato();
    prova(r);
    expect(r.scarti()).toHaveLength(n);
}

it('1 Deep Lore perde il nono e il decimo rango', () => guasto(2, r => {
    const t = caricaAtteso();
    for (const lv of [18, 19]) {
        const stato = t.classi.bard.levels[lv - 1].state;
        const delta = deltaDi(t.talenti.get('deep-lore')!, stato, r);
        const { previsto } = applicaDelta('copia', {}, delta, r);
        expect(Object.values(previsto)).toEqual(Array(lv === 18 ? 9 : 10).fill(1));
        verificaDelta('copia', previsto, { ...previsto, ['repertoire:' + (lv === 18 ? 9 : 10)]: 0 }, new Set(), r);
    }
}));

it('2 Faceless Trickster mette entrambi gli incantesimi al primo rango', () => guasto(2, r => {
    const t = caricaAtteso();
    const delta = deltaDi(t.talenti.get('faceless-trickster')!, t.classi.bard.levels[7].state, r);
    const { previsto } = applicaDelta('copia', { 'repertoire:1': 4, 'repertoire:2': 3 }, delta, r);
    expect(previsto).toEqual({ 'repertoire:1': 5, 'repertoire:2': 4 });
    verificaDelta('copia', previsto, { 'repertoire:1': 6, 'repertoire:2': 3 }, new Set(), r);
}));

it('3 Eclectic Skill non aumenta Atletica senza addestramento', () => guasto(1, r => {
    const voci = [caricaAtteso().talenti.get('eclectic-skill')!];
    expect(bonusEclettico(8, 1, voci)).toBe(0);
    r.verifica('athletics', bonusEclettico(8, 0, voci), 0);
}));

it('4 Maestro perde Lingering Composition senza il suo punto', () => guasto(1, r => {
    const t = caricaAtteso();
    const v = t.talenti.get('multifarious-muse')!;
    const f: CharacterFeat = { featId: 'lingering-composition', level: 2, source: 'bonus', grantedBy: v.id };
    expect(concessioniPerse([f], [f], v)).toEqual([]);
    const delta = concessioniPerse([f], [], v).flatMap(x => voceDi(x, t)!.delta);
    const { previsto } = applicaDelta('copia', { focusPoints: 1 }, delta, r);
    r.verifica('focus', previsto.focusPoints, 1);
}));

it('5 la Dedizione del Mago usa Carisma nel blocco principale', () => guasto(1, r => {
    const t = caricaAtteso();
    chiaveMagica(t.classi.rogue, [t.talenti.get('wizard-dedication')!], 'dex', 'cha', r, 'class');
}));

it('6 aumento di Occultismo salvato ma ignorato', () => guasto(1, r => {
    const g = gradiAbilita({ level: 7, intBonusSkills: {}, skillIncreases: { 7: 'Occultism' } },
        [{ a: 'abilità', nome: 'occultism', livello: 7, grado: 'master', riservate: [] }],
        ['occultism'], caricaAtteso().classi.bard, r);
    r.verifica('occultism', g.occultism, 2);
}));

it('7 Vendicatore senza posto sostitutivo', () => guasto(1, r => {
    riservaAbilita(['stealth'], ['stealth'], 3, ['arcana', 'society', 'crafting'], r);
}));

it('8 Conoscenze Bardiche rimangono addestrate', () => guasto(1, r => {
    verificaConoscenza({ occultism: 4, 'bardic-lore': 1 }, 1, r, 'bardic-lore');
}));

it('9 Ultimate Polymath non riconosciuto con dieci scelte normali', () => guasto(2, r => {
    verificaDistintivi(true, { all: false, active: Array(10).fill('id') }, 10, [{}], r, 'incantesimi distintivi');
}));

it('10 Canny Acumen dà maestro al terzo livello', () => guasto(1, r => {
    verificaGrado(r, 'Tempra', 1, 3, true, 2);
}));

it('11 una stirpe addestra la seconda abilità sbagliata', () => guasto(1, r => {
    const inv = inventario('Rogue');
    const fonte = inv.dedizioni.find(x => x.nome === 'Sorcerer Dedication')!;
    const { flag, opzioni } = fonte.daScelta!;
    const [valore, nomi] = Object.entries(opzioni).find(([, elenco]) => elenco.length === 2)!;
    const attese = daScelta(inv, [{ a: 'scelta', livello: 1, copia: 0, riservati: [],
        scelta: { fonte: fonte.nome, flag, valore, variante: 0 } }], 'sorcerer-dedication');
    expect(attese).toEqual(nomi.map(slug));
    r.verifica('stirpe', attese[1], attese[0]);
}));

it('19 Pugno con dado maggiore e penalità non agile', () => guasto(2, r => {
    verificaPugno(r, 'pugno', '1d6+3 bludgeoning', '+9/+4/-1', 9, { dadi: '1d4', penalita: [-4, -8] });
}));

it('20 il danno acquisisce una seconda componente', () => guasto(1, r => {
    verificaDelta('copia', danni('pugno', '1d4+3 bludgeoning'), danni('pugno', '1d4+3 bludgeoning +2 precision'), new Set(), r);
}));

it('21 Shelyn concede Artigianato invece di Esibizione', () => guasto(1, r => {
    const scelta = abilitaDivina(['crafting', 'performance'], ['performance'], {});
    expect(scelta).toBe('performance');
    r.verifica('Shelyn', scelta, 'crafting');
}));

it('22 Lingering Composition manca malgrado i punti', () => guasto(2, r => {
    verificaConcesso(r, 'L1/', 'lingering-composition', ['counter-performance'], []);
}));

it('23 conteggi errati sulla quarta pagina', () => guasto(2, r => {
    conteggioPagina(r, 'trucchetti', 5, '4/5');
    conteggioPagina(r, 'repertorio', 3, '3/4');
}));

it('31 esegue il secondo copione anche dopo NonOfferta', () => {
    const visite: string[] = [];
    eseguiTutti(['primo', 'secondo'], id => {
        if (id === 'primo') throw new NonOfferta({ name: id, level: 1 } as Character, 'abilità', 'Occultism');
        visite.push(id);
    }, (_, e) => visite.push(e.rilievo));
    expect(visite).toEqual(['primo L1 [abilità] non offerta: Occultism', 'secondo']);
});

// L'unico giro dei copioni serve entrambi i controlli, anche in CI a parti.
it('misura tutti i livelli, le copie dei talenti e le situazioni della parte', () => {
    const atteso = caricaAtteso();
    const eccezioni = caricaEccezioni();
    const tutti = (['rogue', 'bard'] as const).flatMap(classe => {
        const inv = inventario(atteso.classi[classe].class.name);
        const piano = pianifica(inv, 1);
        return piano.personaggi.map(pg => ({ classe, inv, pg, azioni: copione(piano.classe, pg) }));
    });
    const scelti = parte(tutti);
    const errori: string[] = [];
    const talenti = new Set<string>();
    const senzaCopione = scoperti(atteso, tutti.flatMap(({ pg }) => [...pg.posti, ...pg.concessi].map(x => x.talento)));
    process.stdout.write('senza copione ' + senzaCopione.map(v => v.slug).join(' ') + '\n');
    const senza = new Set(senzaCopione.map(v => v.slug));
    for (const classe of ['rogue', 'bard'] as const) {
        const t = atteso.classi[classe];
        const ambito = [
            ...t.choiceLists.eldritchDedications ?? [],
            ...t.subclasses.flatMap(x => [...x.archetypeFeats ?? [], ...x.additionalClassFeats ?? []]),
            ...t.classArchetypes.flatMap(x => x.forcedFeats),
        ];
        const voci = ambito.filter(x => senza.delete(x.slug)).map(x => 'piano/' + x.slug);
        const registro = eccezioni.filter(e => e.voce.startsWith('piano/'));
        const esito = confrontaEccezioni(registro, 'numeri', classe, voci);
        errori.push(...esito.nonDichiarati, ...esito.superate.map(e => 'superata ' + e.voce));
    }
    errori.push(...[...senza].map(x => 'talento senza copione ' + x));
    eseguiTutti(scelti, ({ classe, inv, pg, azioni }) => {
        pulisci();
        const t = atteso.classi[classe];
        const sessione = new Sessione();
        const numeri = new Risultato();
        richiediLivelli(t, numeri);
        const situazioni = new Risultato();
        const inizio = performance.now();
        const livelli: number[] = [];
        const salvati = [];
        for (const a of azioni) {
            const c = sessione.esegui(a);
            if (a.a === 'abilità' && a.nome && a.grado) {
                const nome = a.nome;
                const letta = c.skills.find(x => slug(x.name) === slug(nome));
                numeri.verifica('L' + a.livello + '/subito dopo aumento/' + nome, a.grado, letta?.proficiency);
            }
            if (a.a === 'salva') {
                livelli.push(c.level);
                salvati.push(c);
                confrontaLivello(c, azioni, t, atteso, numeri, inv);
            }
        }
        expect(livelli).toEqual(t.levels.map(l => l.level));
        // Controprova sull'ingresso reale, senza modificare il salvataggio della sessione.
        const primo = salvati[0];
        const alterato = { ...primo, hitPoints: { ...primo.hitPoints, max: primo.hitPoints.max + 1 } };
        const prova = new Risultato();
        confrontaLivello(alterato, azioni, t, atteso, prova, inv);
        expect(prova.rossi.some(x => x.startsWith('L1/PF ('))).toBe(true);
        const fineLivelli = performance.now();
        for (const pg of salvati) confrontaTalenti(pg, azioni, t, atteso, numeri, inv);
        const previste = [...pg.posti, ...pg.concessi].flatMap(x => {
            const v = atteso.talenti.get(slug(x.talento))
                ?? [...atteso.talenti.values()].find(v => getFeatById(v.id)?.name === x.talento);
            return v?.slug ?? [];
        });
        for (const nome of new Set(previste)) {
            numeri.verifica('copione/' + nome, previste.filter(x => x === nome).length, numeri.talenti.filter(x => x === nome).length);
        }
        const finali = sessione.personaggio.feats.flatMap(f => voceDi(f, atteso)?.slug ?? []);
        for (const slug of new Set([...finali, ...numeri.talenti])) {
            numeri.verifica('copie misurate/' + slug, finali.filter(x => x === slug).length, numeri.talenti.filter(x => x === slug).length);
            const voce = atteso.talenti.get(slug)!;
            const feat = getFeatById(voce.id)!;
            for (const featId of [feat.id, voce.id]) {
                expect(voceDi({ featId, level: voce.level, source: 'class' }, atteso)?.slug).toBe(slug);
            }
        }
        const fineTalenti = performance.now();
        situazioni.richiedi('condizioni/copertura');
        situazioni.richiedi('composizione/disponibile');
        confrontaSituazioni(sessione.personaggio, t, atteso, situazioni, pg.sottoclasse);
        const fine = performance.now();
        numeri.talenti.forEach(v => talenti.add(v));
        const ms = [fineLivelli - inizio, fineTalenti - fineLivelli, fine - fineTalenti].map(Math.round);
        process.stdout.write(`\n${pg.id} ms=${ms} T=${numeri.talenti.length} S=${situazioni.situazioni}\n`);
        for (const controllo of ['numeri', 'situazioni'] as const) {
            const r = controllo === 'numeri' ? numeri : situazioni;
            const prefisso = pg.id + '/';
            const rilievi = r.scarti();
            const scarti = rilievi.map(x => prefisso + x);
            const pertinenti = eccezioni.filter(e => e.voce.startsWith(prefisso));
            const { nonDichiarati, superate } = confrontaEccezioni(pertinenti, controllo, classe, scarti);
            errori.push(...nonDichiarati, ...superate.map(e => 'superata ' + e.voce));
            const raggruppa = (lista: string[]) => [...new Set(lista.map(x => x.replace(/^L\d+\//, '')))];
            process.stdout.write(`${controllo} N=${r.confronti} R=${rilievi.length} M=${r.mancanti.length}\n`);
            if (rilievi.length) process.stdout.write('scarti ' + raggruppa(rilievi).join(' | ') + '\n');
            if (r.mancanti.length) process.stdout.write('atteso mancante ' + raggruppa(r.mancanti).join(' | ') + '\n');
        }
    }, ({ classe }, e) => {
        process.stdout.write(e.message + '\n');
        errori.push(...confrontaEccezioni(eccezioni, 'sessione', classe, [e.rilievo]).nonDichiarati);
    });
    for (const e of eccezioni.filter(e => e.controllo === 'numeri' || e.controllo === 'situazioni')) {
        if (!e.voce.startsWith('piano/') && !tutti.some(x => e.classe === x.classe && e.voce.startsWith(x.pg.id + '/'))) errori.push('eccezione senza copione ' + e.id);
    }
    process.stdout.write(`personaggi=${scelti.length} talenti distinti=${talenti.size} ${[...talenti].sort().join(' ')}\n`);
    expect(errori).toEqual([]);
});
