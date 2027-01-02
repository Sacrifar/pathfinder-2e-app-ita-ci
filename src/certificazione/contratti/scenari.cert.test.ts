// @vitest-environment node
import { afterAll, beforeAll, expect, it, vi } from 'vitest';
import { builtinEnvironments, type EnvironmentReturn } from 'vitest/environments';
import type { Character, CharacterFeat } from '../../types';
import { caricaEccezioni, type Eccezione } from '../atteso.schema';
import { prepareCharacterUpdate } from '../../utils/characterUpdate';
import { getFeatPlanChoices } from '../../utils/featPlanChoices';
import { getFeaturePlanChoices } from '../../utils/featurePlanChoices';
import { registroVoci } from '../progresso';
import { slug } from '../strati/proprieta';
import { enLabels } from '../strati/scelte';
import { annullaAlPasso } from './rimozione';
import { CASO, concessioneCondivisa, coppieFuori, diClasse, domandeDipendenti, genera, origine, PARTENZE, scenari, scheda, TIPI_SCENARIO as TIPI,
    type Partenze, type Scenario } from './scenari';

let dom: EnvironmentReturn;
beforeAll(async () => { dom = await builtinEnvironments['happy-dom'].setup(globalThis, {}); });
const COMANDI = ['featActions', 'featSelection', 'characterSelections', 'featPlanChoices', 'rogueChoices', 'redundantFeatCopies'].map(m => '../../utils/' + m);
afterAll(async () => {
    await dom.teardown(globalThis);
    for (const m of COMANDI) vi.doUnmock(m);
    vi.resetModules();
});

/** Le voci degli scenari hanno il prefisso «scenario»: le controlla per intero questo file, che gira in una parte sola */
const registro = caricaEccezioni().filter(e => e.controllo === 'rimozione' && e.voce.startsWith('scenario '));

/** I rilievi dichiarati, uno per caso: la causa da sola non basta, altrimenti una rottura nuova con la stessa forma resterebbe verde */
const casiDi = (voci: Pick<Eccezione, 'classe' | 'voce' | 'casi'>[]) => new Set(voci.flatMap(e => e.casi!.map(caso => e.classe + ' ' + e.voce + CASO + caso)));
const noti = casiDi(registro);
const nonNoti = (classe: string, rilievi: string[], dichiarati = noti) => rilievi.filter(e => !dichiarati.has(classe + ' ' + e));

/** I rilievi di K1 sulle domande dipendenti, che i PG del piano possono non aprire: stessa forma delle voci degli scenari */
function rilieviDipendenti(base: Character) {
    const { casi, esclusi } = domandeDipendenti(base);
    return { esclusi, casi: casi.map(({ nome, passi }) => {
        const { errori, provati } = annullaAlPasso({ passi });
        return { nome, condizionali: provati.condizionale, errori: errori.map(e => 'scenario domanda dipendente ' + e + CASO + nome) };
    }) };
}

it('la voce concessa da due genitori resta finché ne resta uno, con ogni comando e in ogni ordine', { timeout: 1800000 }, () => {
    const visti = new Set<string>(), nuovi = new Map<string, Set<string>>();
    const registra = (classe: string, rilievi: string[]) => {
        for (const e of rilievi) visti.add(classe + ' ' + e);
        for (const e of nonNoti(classe, rilievi)) {
            const [causa, caso] = (classe + ' ' + e).split(CASO);
            nuovi.set(causa, (nuovi.get(causa) ?? new Set()).add(caso));
        }
    };
    for (const s of scenari()) registra(s.classe, concessioneCondivisa(s));
    for (const [classe, sottoclasse] of PARTENZE) {
        const { casi, esclusi } = rilieviDipendenti(scheda(classe, sottoclasse));
        console.warn(classe, 'domande dipendenti', casi.map(c => c.nome + ' ' + c.condizionali).join(', '), 'mai offerte', esclusi.join(', '));
        for (const c of casi) {
            expect.soft(c.condizionali, c.nome).toBeGreaterThan(0);
            registra(classe, c.errori);
        }
    }
    console.warn('scenari', JSON.stringify(Object.fromEntries(TIPI.map(t => [t, scenari().filter(s => s.tipo === t).length]))));
    console.warn('coppie di genitori fuori dagli scenari', JSON.stringify(coppieFuori()));
    for (const [causa, casi] of nuovi) console.warn('NUOVO ' + causa, JSON.stringify([...casi].sort()));
    expect.soft([...nuovi.keys()]).toEqual([]);
    expect.soft([...noti].filter(e => !visti.has(e)), 'eccezioni superate').toEqual([]);
    // Per ultimo: il pacchetto pretende questo elenco, che esiste solo se questa prova è arrivata in fondo
    const { registra: scrivi } = registroVoci('scenari');
    for (const [classe] of PARTENZE)
        scrivi('scenari', classe, [...visti].filter(e => e.startsWith(classe + ' ')).map(e => e.slice(classe.length + 1).split(CASO)[0]));
});

/** Le classi che danno Shield Block al 1° */
const CON_SHIELD_BLOCK: Scenario['classe'][] = ['fighter', 'guardian'];

it('gli scenari coprono ogni tipo, i due ordini, i livelli diversi, la copia a mano e ogni comando', () => {
    const elenco = scenari();
    expect(new Set(elenco.map(s => s.id)).size).toBe(elenco.length);
    for (const tipo of TIPI) expect(elenco.filter(s => s.tipo === tipo).length, tipo).toBeGreaterThan(0);
    for (const [classe] of PARTENZE) {
        // la sottoclasse, il racket o l'archetipo di classe: la voce che danno arriva anche da un altro genitore
        if (classe === 'guardian') {
            expect(elenco.filter(s => s.classe === classe && s.tipo === 'sottoclasse')).toEqual([]);
        } else if (classe === 'sorcerer') {
            // PC2, linee di sangue. Danno magie e abilità, non un talento.
            // Una nuova linea che ne desse uno deve far rivedere la copertura.
            const base = origine(classe);
            const box = getFeaturePlanChoices(base, enLabels).find(b => b.id === 'classSpecialization')!;
            expect(box.options.length).toBeGreaterThan(0);
            for (const o of box.options) {
                const pg = prepareCharacterUpdate(box.select(base, o.value));
                expect(pg.classSpecializationId).toBe(o.value);
                expect(pg.feats, o.label).toEqual(base.feats);
            }
        } else {
            expect(elenco.some(s => s.classe === classe && s.tipo === (classe === 'rogue' ? 'racket' : 'sottoclasse')
                && (classe !== 'wizard' || s.voce === 'familiar')), classe).toBe(true);
        }
        const fissi = elenco.filter(s => s.classe === classe && s.tipo === 'GrantItem');
        const coppie = fissi.map(s => /^\S+ \S+ \S+ (\S+)@([a-z]+)(\d+) poi (\S+)@([a-z]+)(\d+) /.exec(s.id)!);
        expect(coppie.some(m => Number(m[3]) < Number(m[6]))).toBe(true);
        expect(coppie.some(m => Number(m[3]) > Number(m[6]))).toBe(true);
        expect(fissi.some((s, i) => coppie[i][1] === s.voce || coppie[i][4] === s.voce)).toBe(true);
        expect(fissi.some((s, i) => coppie[i][1] !== s.voce && coppie[i][4] !== s.voce)).toBe(true);
    }
    const usati = new Set(elenco.flatMap(s => [s.comandi.A, s.comandi.B]));
    expect([...usati].sort()).toEqual(['archetipo', 'posto', 'racket', 'riga', 'risposta', 'sottoclasse', 'svuota']);
    // Guerriero e Guardiano partono già con Shield Block. K2 richiede una partenza senza la voce contesa.
    for (const [classe] of PARTENZE) if (!CON_SHIELD_BLOCK.includes(classe)) for (const resta of ['viking-shieldbearer', 'viking-weapon-familiarity']) {
        expect(elenco.some(s => s.classe === classe && s.caso.A.startsWith('shield-block via viking-') && s.caso.A.includes(' resta ' + resta + ' '))).toBe(true);
    }
});

// ---------- Prove delle eccezioni: il caso più piccolo di ogni causa, sui comandi veri ----------

/** Gli errori del primo scenario che toglie A in quel modo, per ogni comando */
function errori(tipo: 'GrantItem' | 'scelta', classe: Scenario['classe'], base: Character, tolto: string, voce?: string) {
    const visti = new Map<string, string[]>();
    for (const s of diClasse(tipo, classe, base)) {
        if (voce && s.voce !== voce) continue;
        if (!visti.has(s.comandi.A) && s.tolto.A === s.comandi.A + ' ' + tolto) visti.set(s.comandi.A, concessioneCondivisa(s).map(e => e.split(CASO)[0]));
        if (visti.size === 3) break;
    }
    return Object.fromEntries(visti);
}

it('tolta la copia a mano presa prima, la voce che il talento rimasto concede torna', { timeout: 300000 }, () => {
    for (const [classe, sottoclasse] of PARTENZE) {
        expect(errori('GrantItem', classe, scheda(classe, sottoclasse), 'copia a mano presa prima', 'alchemical-crafting')).toEqual({ riga: [], posto: [], svuota: [] });
    }
});

it('tolto con «Rimuovi» il talento con la casella, la voce concessa anche da un altro resta come con «Svuota»', { timeout: 300000 }, () => {
    for (const [classe, sottoclasse] of PARTENZE) {
        expect(errori('scelta', classe, scheda(classe, sottoclasse), 'casella presa prima')).toEqual({
            riga: [], posto: [], svuota: [],
        });
    }
});

it('tolta la copia a mano di Pirate Dedication resta quella di Gray Corsair Training', { timeout: 300000 }, () => {
    expect(errori('GrantItem', 'rogue', scheda('rogue', 'racket_thief'), 'copia a mano presa prima', 'pirate-dedication')).toEqual({ riga: [], posto: [] });
});

it('tolta la copia a mano di Prescient Planner, quella di Predictive Purchase torna con la stessa fonte e lo stesso posto', { timeout: 300000 }, () => {
    expect(errori('GrantItem', 'rogue', scheda('rogue', 'racket_thief'), 'copia a mano presa prima', 'prescient-planner')).toEqual({ riga: [], posto: [], svuota: [] });
});

it('tolta la copia a mano di Prescient Consumable, quella di Predictive Purchase torna con la stessa fonte e lo stesso posto', { timeout: 300000 }, () => {
    // Prescient Planner, suo prerequisito, sta anche lui fra i talenti generali: «Svuota» toglierebbe entrambi
    expect(errori('GrantItem', 'rogue', scheda('rogue', 'racket_thief'), 'copia a mano presa prima', 'prescient-consumable')).toEqual({ riga: [], posto: [] });
});

it('tolto Viking Shieldbearer, Shield Block resta perché Viking Weapon Familiarity la concede ancora', { timeout: 300000 }, () => {
    for (const [classe, sottoclasse] of PARTENZE) {
        const base = scheda(classe, sottoclasse);
        const iniziali = base.feats.filter(f => slug(f.featId) === 'shield-block');
        expect(iniziali, classe).toHaveLength(CON_SHIELD_BLOCK.includes(classe) ? 1 : 0);
        if (CON_SHIELD_BLOCK.includes(classe)) continue;
        const viste = new Set<string>();
        for (const s of diClasse('GrantItem', classe, base)) {
            if (s.caso.A !== 'shield-block via viking-shieldbearer resta viking-weapon-familiarity più in alto' || s.comandi.A === 'svuota') continue;
            const senza = s.togliA(s.entrambi());
            expect(senza.feats.map(f => slug(f.featId))).toContain('viking-weapon-familiarity');
            expect(senza.feats.filter(f => slug(f.featId) === 'shield-block')).toEqual(s.soloB().feats.filter(f => slug(f.featId) === 'shield-block'));
            expect(concessioneCondivisa(s), s.id).toEqual([]);
            expect(s.soloB().feats.map(f => slug(f.featId))).toContain('shield-block');
            viste.add(s.comandi.A);
        }
        expect([...viste].sort(), classe).toEqual(['posto', 'riga']);
    }
});

it('Natural Skill: cambiata la Sapienza in un’altra abilità, il suo nome si cancella anche tornando a Lore', { timeout: 300000 }, () => {
    for (const [classe, sottoclasse] of PARTENZE) {
        const casi = domandeDipendenti(scheda(classe, sottoclasse)).casi.filter(c => c.nome.startsWith('natural-skill/'));
        expect(casi.map(c => c.nome)).toEqual(['natural-skill/naturalLoreOne', 'natural-skill/naturalLoreTwo']);
        for (const { nome, passi: [apre, riempie] } of casi) {
            const casella = (c: Character, flag: string) => getFeatPlanChoices(c, enLabels, c.feats.findIndex(f => slug(f.featId) === 'natural-skill')).find(b => b.id.endsWith('-' + flag));
            const flag = nome.split('/')[1], padre = (apre.azione as Extract<typeof apre.azione, { a: 'scelta' }>).scelta.flag;
            const conoscenza = casella(riempie.dopo, flag)!.value;
            expect(conoscenza).not.toBe('');
            const altra = casella(riempie.dopo, padre)!.options.find(o => o.value !== 'Lore')!.value;
            const via = prepareCharacterUpdate(casella(riempie.dopo, padre)!.select(riempie.dopo, altra));
            expect(casella(via, flag)).toBeUndefined();
            const tornata = prepareCharacterUpdate(casella(via, padre)!.select(via, 'Lore'));
            expect(casella(tornata, flag)!.value).toBe('');
            expect(casella(apre.dopo, flag)!.value).toBe('');
        }
    }
});

// ---------- Prove positive: un difetto inventato per ogni tipo ----------

let attivo: 'persa' | 'residuo' | 'persa e residuo' | 'doppia' | 'effetto' | undefined;
let voce = '';
const sua = (f: CharacterFeat) => slug(f.featId) === voce;
// Le prove positive guastano i comandi, che sono gli stessi per ogni classe: bastano il Ladro e il Bardo, che da soli li usano tutti
let banco: { genera: typeof genera; prova: typeof concessioneCondivisa; schede: Partenze };

async function difettosi() {
    if (banco) return banco;
    vi.resetModules();
    vi.doMock('../../utils/redundantFeatCopies', async originale => {
        const m = await originale<typeof import('../../utils/redundantFeatCopies')>();
        return { ...m, redundantFeatCopies: (...a: Parameters<typeof m.redundantFeatCopies>) => attivo === 'effetto' ? new Set() : m.redundantFeatCopies(...a) };
    });
    // Il comando porta via la voce, lascia una scelta del genitore tolto, oppure la mette una seconda volta
    const guasta = <T extends Character | null>(prima: Character, r: T): T => {
        if (!r || !attivo || attivo === 'effetto') return r;
        if (attivo === 'persa e residuo') return { ...r, feats: r.feats.filter(f => !sua(f)), chosenLanguages: [...r.chosenLanguages ?? [], 'Draconic'] };
        if (attivo === 'persa') return { ...r, feats: r.feats.filter(f => !sua(f)) };
        if (attivo === 'residuo') return { ...r, chosenLanguages: [...r.chosenLanguages ?? [], 'Draconic'] };
        const copia = r.feats.find(sua) ?? prima.feats.find(sua);
        return copia ? { ...r, feats: [...r.feats, { ...copia, level: 19, slotType: 'general', source: 'general', grantedBy: undefined }] } : r;
    };
    vi.doMock('../../utils/featActions', async originale => {
        const m = await originale<typeof import('../../utils/featActions')>();
        return { ...m, removeFeat: (...a: Parameters<typeof m.removeFeat>) => guasta(a[0], m.removeFeat(...a)) };
    });
    vi.doMock('../../utils/featSelection', async originale => {
        const m = await originale<typeof import('../../utils/featSelection')>();
        return { ...m, clearFeatSlotType: (...a: Parameters<typeof m.clearFeatSlotType>) => guasta(a[0], m.clearFeatSlotType(...a)) };
    });
    vi.doMock('../../utils/characterSelections', async originale => {
        const m = await originale<typeof import('../../utils/characterSelections')>();
        return { ...m, applyClassSpecializationSelection: (...a: Parameters<typeof m.applyClassSpecializationSelection>) =>
            guasta(a[0], m.applyClassSpecializationSelection(...a)) };
    });
    vi.doMock('../../utils/featPlanChoices', async originale => {
        const m = await originale<typeof import('../../utils/featPlanChoices')>();
        return { ...m, getFeatPlanChoices: (...a: Parameters<typeof m.getFeatPlanChoices>) => m.getFeatPlanChoices(...a)
            .map(b => ({ ...b, select: (c: Character, v: string) => guasta(c, b.select(c, v)) })) };
    });
    vi.doMock('../../utils/rogueChoices', async originale => {
        const m = await originale<typeof import('../../utils/rogueChoices')>();
        return { ...m, chooseEldritchArchetype: (...a: Parameters<typeof m.chooseEldritchArchetype>) => guasta(a[0], m.chooseEldritchArchetype(...a)) };
    });
    const m = await import('./scenari');
    return banco = { genera: m.genera, prova: m.concessioneCondivisa, schede: m.partenze(['rogue', 'bard']) };
}

/** Il primo scenario verde con quel comando diventa rosso con ciascuno dei tre difetti, nel punto giusto */
async function positiva(tipo: Scenario['tipo'], comando: string) {
    const b = await difettosi();
    attivo = undefined;
    let s!: Scenario;
    for (const x of b.genera(tipo, b.schede)) {
        // Sottoclasse e archetipo arrivano sempre per secondi: il selettore non offre una voce che danno già
        if (![x.comandi.A, x.comandi.B].includes(comando) || b.prova(x).length) continue;
        s = x;
        break;
    }
    expect(s, 'uno scenario verde da guastare').toBeDefined();
    voce = s.voce;
    const inizio = 'scenario ' + tipo + ' ' + (s.comandi.A === comando ? s.tolto.A : s.tolto.B) + ' ';
    const attesi = { persa: 'voce persa', residuo: 'chosenLanguages', doppia: 'feats[' + voce + ']' };
    try {
        for (const d of ['persa', 'residuo', 'doppia'] as const) {
            attivo = d;
            expect(b.prova(s).some(e => e.startsWith(inizio) && e.includes(attesi[d])), d + ' ' + s.id + ' ' + b.prova(s).join('; ')).toBe(true);
        }
    } finally { attivo = undefined; }
}

it('la seconda copia rimasta nel salvataggio che vale come una prima è rossa', { timeout: 600000 }, async () => {
    const b = await difettosi();
    attivo = undefined;
    let s!: Scenario;
    for (const x of b.genera('GrantItem', b.schede)) {
        voce = x.voce;
        if (x.entrambi().feats.filter(sua).length < 2 || b.prova(x).length) continue;
        s = x;
        break;
    }
    expect(s, 'uno scenario verde con due copie salvate').toBeDefined();
    attivo = 'effetto';
    try { expect(b.prova(s).map(e => e.split(CASO)[0])).toContain('scenario GrantItem presa di entrambi voce doppia'); } finally { attivo = undefined; }
});

it('una rottura nuova con la stessa forma di un difetto dichiarato non ricade nelle eccezioni', { timeout: 600000 }, async () => {
    // Shield Block a mano al 3° e Viking Shieldbearer al 1°: oggi la voce torna. Se si perde, una voce sintetica ne dichiara la causa per un
    // altro caso, e i rilievi restano nuovi; con i loro casi invece sono noti, ma solo per la stessa classe
    const b = await difettosi();
    attivo = undefined;
    voce = 'shield-block';
    let provati = 0;
    for (const s of b.genera('GrantItem', b.schede)) {
        if (s.voce !== voce || !s.id.includes('shield-block@general3') || !s.id.includes('viking-shieldbearer@ancestry1') || b.prova(s).length) continue;
        attivo = 'persa';
        try {
            const rilievi = b.prova(s);
            expect(rilievi.some(e => e.includes('voce persa')), s.id).toBe(true);
            const dichiara = (classe: Eccezione['classe'], casoDi: (caso: string) => string) => casiDi(rilievi.map(e => e.split(CASO))
                .map(([causa, caso]) => ({ classe, voce: causa, casi: [casoDi(caso)] })));
            expect(nonNoti(s.classe, rilievi, dichiara(s.classe, caso => caso + ' altro')), s.id).toEqual(rilievi);
            expect(nonNoti(s.classe, rilievi, dichiara(s.classe, caso => caso)), s.id).toEqual([]);
            expect(nonNoti(s.classe, rilievi, dichiara(s.classe === 'rogue' ? 'bard' : 'rogue', caso => caso)), s.id).toEqual(rilievi);
        } finally { attivo = undefined; }
        provati++;
    }
    expect(provati).toBeGreaterThan(0);
});

it('dopo una voce persa il confronto continua: un secondo danno si vede', { timeout: 600000 }, async () => {
    const b = await difettosi();
    attivo = undefined;
    let s!: Scenario;
    for (const x of b.genera('GrantItem', b.schede)) {
        if (x.comandi.A !== 'riga' || b.prova(x).length) continue;
        s = x;
        break;
    }
    voce = s.voce;
    attivo = 'persa e residuo';
    try {
        const sua = b.prova(s).filter(e => e.startsWith('scenario GrantItem ' + s.tolto.A + ' '));
        expect(sua.some(e => e.includes('voce persa'))).toBe(true);
        expect(sua.some(e => e.includes('chosenLanguages'))).toBe(true);
    } finally { attivo = undefined; }
});
it('GrantItem: «Svuota» che perde, lascia o raddoppia la voce condivisa è rosso', { timeout: 600000 }, async () => { await positiva('GrantItem', 'svuota'); });
it('GrantItem: «Rimuovi» che perde, lascia o raddoppia la voce condivisa è rosso', { timeout: 600000 }, async () => { await positiva('GrantItem', 'riga'); });
it('scelta: una risposta che perde, lascia o raddoppia la voce condivisa è rossa', { timeout: 600000 }, async () => { await positiva('scelta', 'risposta'); });
it('sottoclasse: una musa che perde, lascia o raddoppia la voce condivisa è rossa', { timeout: 600000 }, async () => { await positiva('sottoclasse', 'sottoclasse'); });
it('racket: un racket che perde, lascia o raddoppia la voce condivisa è rosso', { timeout: 600000 }, async () => { await positiva('racket', 'sottoclasse'); });
it('eldritch: un archetipo che perde, lascia o raddoppia la Dedizione condivisa è rosso', { timeout: 600000 }, async () => { await positiva('eldritch', 'archetipo'); });
