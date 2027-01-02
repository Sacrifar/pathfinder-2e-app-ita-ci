// @vitest-environment happy-dom
/**
 * Pannello Risorse e Riposo, coi pulsanti veri: lo speso resta speso e il nuovo arriva pieno quando cambia il massimo, vale l'ultimo gesto,
 * il riposo cancella ogni ricordo. Prima le Fiale Versatili («Carica risorse classe» le riporta all'Intelligenza di adesso), poi sequenze
 * casuali su Mago, Stregone, Oracolo, Bardo e Alchimista.
 *
 * L'atteso delle sequenze è una regola scritta qui dalle descrizioni dei talenti: quanti usi mancavano dopo l'ultimo gesto. La strada
 * fatta dopo (livelli, riaperture) non conta.
 */
import * as fc from 'fast-check';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { getClassIdByName } from '../../data/classMetadata';
import { getFeatById } from '../../data/pf2e-loader';
import { LanguageProvider } from '../../hooks/useLanguage';
import { createEmptyCharacter, type Character } from '../../types/character';
import { provaSequenze } from '../../utils/__fixtures__/sequenzeCasuali';
import { recoverVersatileVials, spendVersatileVials } from '../../utils/alchemistVials';
import { prepareCharacterUpdate as salva } from '../../utils/characterUpdate';
import { prepareStoredCharacter } from '../../utils/prepareStoredCharacter';
import { getWizardArcaneSchools } from '../../utils/wizardArcaneSchool';
import { spendDrainBondedItem } from '../../utils/wizardBond';
import { ResourcesPanel } from './ResourcesPanel';
import { RestModal } from './RestModal';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
vi.mock('../../hooks/useBackToClose', () => ({ useBackToClose: () => {} }));

let container: HTMLDivElement;
let root: Root;
beforeEach(() => {
    vi.spyOn(console, 'log').mockImplementation(() => {});
    localStorage.clear();
    localStorage.setItem('pf2e-language', 'en');
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
});
afterEach(() => {
    act(() => root.unmount());
    container.remove();
    localStorage.clear();
    vi.restoreAllMocks();
});

/** Mostra il pannello o il Riposo, preme il pulsante e salva come fa la scheda. Un pulsante spento o assente è un errore */
async function premi(c: Character, quale: (dentro: HTMLElement) => HTMLButtonElement | null | undefined, riposo = false): Promise<Character> {
    let dopo: Character | undefined;
    const cambia = (x: Character) => { dopo = x; };
    await act(async () => {
        root.render(<LanguageProvider>{riposo
            ? <RestModal character={c} onClose={() => {}} onCharacterUpdate={cambia} initialTab="long" />
            : <ResourcesPanel character={c} onCharacterUpdate={cambia} />}</LanguageProvider>);
    });
    const pulsante = quale(container);
    await act(async () => { pulsante?.click(); });
    await act(async () => { root.render(null); });
    if (!dopo) throw new Error('Pulsante spento o assente');
    return salva(dopo);
}
const conTitolo = (titolo: string) => (dentro: HTMLElement) => dentro.querySelector<HTMLButtonElement>(`button[title="${titolo}"]`);
const carica = (c: Character) => premi(c, dentro => Array.from(dentro.querySelectorAll('button')).find(b => /^Load/.test(b.textContent ?? '')));
const riposa = (c: Character) => premi(c, dentro => Array.from(dentro.querySelectorAll<HTMLButtonElement>('button.rest-action-btn'))
    .find(b => /Take Long Rest/i.test(b.textContent ?? '')), true);
const scheda = (dentro: HTMLElement, nome: string) => Array.from(dentro.querySelectorAll('.resource-card')).find(x => x.querySelector('.resource-name')?.textContent === nome);
const segno = (nome: string, quale: '−' | '+') => (c: Character) =>
    premi(c, dentro => Array.from(scheda(dentro, nome)?.querySelectorAll<HTMLButtonElement>('.resource-btn') ?? []).find(b => b.textContent === quale));
const riapri = (c: Character) => prepareStoredCharacter(JSON.parse(JSON.stringify(c)));
const usiDi = (c: Character, nome: string) => { const r = c.customResources.find(x => x.name === nome); return r && `${r.current}/${r.max}`; };

const FIALE = 'Versatile Vials';
const alchimista = (int: number) => conInt({ ...createEmptyCharacter(), classId: getClassIdByName('Alchemist')!, level: 5 } as Character, int);
/** L'Intelligenza si cambia sul punteggio di base, che il ricalcolo rilegge */
function conInt(c: Character, int: number): Character {
    const dopo = salva({ ...c, abilityBaseScores: { ...c.abilityBaseScores, int } as Character['abilityBaseScores'] });
    if (dopo.abilityScores.int !== int) throw new Error(`Intelligenza ${dopo.abilityScores.int} invece di ${int}`);
    return dopo;
}

describe('Fiale Versatili: il pulsante «Load»', () => {
    const meno = segno(FIALE, '−'), piu = segno(FIALE, '+');

    it('con Intelligenza da 18 a 20, 6/6 diventa 7/7 e 4/6 diventa 5/7', async () => {
        const piene = await carica(alchimista(18));
        expect(usiDi(piene, FIALE)).toBe('6/6');
        expect(usiDi(await carica(conInt(piene, 20)), FIALE)).toBe('7/7');
        const usate = await meno(await meno(piene));
        expect(usiDi(await carica(conInt(usate, 20)), FIALE)).toBe('5/7');
        expect(usiDi(await carica(riapri(conInt(usate, 20))), FIALE)).toBe('5/7');
        // A pari Intelligenza non cambia nulla
        expect(usiDi(await carica(await carica(usate)), FIALE)).toBe('4/6');
    });

    it('Intelligenza giù e su: si ritrova la situazione di prima, anche riaprendo', async () => {
        const c = await meno(await carica(alchimista(20)));
        const giu = await carica(conInt(c, 12));
        expect(usiDi(giu, FIALE)).toBe('3/3');
        expect(usiDi(await carica(conInt(giu, 20)), FIALE)).toBe('6/7');
        expect(usiDi(await carica(conInt(riapri(giu), 20)), FIALE)).toBe('6/7');
    });

    it('un gesto fatto in basso vale più del ricordo, anche se torna allo stesso numero', async () => {
        const giu = await carica(conInt(await meno(await carica(alchimista(20))), 12));
        expect(usiDi(await carica(conInt(await meno(giu), 20)), FIALE)).toBe('6/7');
        expect(usiDi(await carica(conInt(await piu(await meno(giu)), 20)), FIALE)).toBe('7/7');
        expect(usiDi(await carica(conInt(salva(recoverVersatileVials(salva(spendVersatileVials(giu)))), 20)), FIALE)).toBe('7/7');
        expect(usiDi(await carica(conInt(salva(spendVersatileVials(giu, 2)), 20)), FIALE)).toBe('5/7');
    });

    it('riposo, «Reset Daily» e cestino cancellano il ricordo', async () => {
        const quasiVuote = salva(spendVersatileVials(await carica(alchimista(20)), 5));
        const giu = await carica(conInt(quasiVuote, 12));
        expect(usiDi(giu, FIALE)).toBe('2/3');
        expect(giu.dormantResources).toHaveLength(1);
        for (const dopo of [await riposa(giu), await premi(giu, conTitolo('Reset all daily resources')), await premi(giu, conTitolo('Delete'))]) {
            expect(dopo.dormantResources).toBeUndefined();
            expect(usiDi(await carica(conInt(dopo, 20)), FIALE)).toBe('7/7');
        }
    });

    it('«Reset Encounter» non tocca il ricordo di una risorsa giornaliera', async () => {
        const scontro = { id: 'mia', name: 'Mia', max: 2, current: 1, frequency: 'per-encounter' as const };
        const c = await carica(conInt(await meno(await carica(alchimista(20))), 12));
        const dopo = await premi({ ...c, customResources: [...c.customResources, scontro] }, conTitolo('Reset all encounter resources'));
        expect(usiDi(dopo, 'Mia')).toBe('2/2');
        expect(usiDi(await carica(conInt(dopo, 20)), FIALE)).toBe('6/7');
    });
});

describe('Studious Capacity del Bardo, nascosta sotto il 16°', () => {
    const NOME = 'Studious Capacity';
    const mia = (frequency: 'daily' | 'per-encounter') => ({ id: 'mia', name: 'Mia', max: 2, current: 1, frequency });
    const bardo = (id: 'slug' | '_id', frequency: 'daily' | 'per-encounter' = 'daily') => {
        const def = getFeatById('studious-capacity')!;
        const vuoto = riapri({ ...createEmptyCharacter(), classId: getClassIdByName('Bard')!, level: 20, customResources: [mia(frequency)] } as Character);
        return salva({ ...vuoto, feats: [...vuoto.feats, { featId: id === 'slug' ? def.id : def.rawId!, source: 'class', slotType: 'class', level: 16 }] });
    };
    const a = (c: Character, level: number) => salva({ ...c, level });

    it('Reset Daily con la sola spesa nascosta', async () => {
        const spent = await segno(NOME, '−')(bardo('slug', 'per-encounter'));
        const low = riapri(a(spent, 15));
        expect(usiDi(a(low, 20), NOME)).toBe('0/1');
        const reset = await premi(low, conTitolo('Reset all daily resources'));
        expect(usiDi(reset, 'Mia')).toBe('1/2');
        expect(usiDi(a(riapri(reset), 20), NOME)).toBe('1/1');
    });

    it.each(['slug', '_id'] as const)('«Reset Daily» cancella anche la sua spesa, «Reset Encounter» no (%s)', async id => {
        const speso = await segno(NOME, '−')(bardo(id));
        expect(usiDi(speso, NOME)).toBe('0/1');
        for (const giu of [a(speso, 15), riapri(a(speso, 15)), riapri(a(speso, 1))]) {
            expect(usiDi(giu, NOME)).toBeUndefined();
            expect(usiDi(a(giu, 20), NOME)).toBe('0/1');
            const dopo = await premi(giu, conTitolo('Reset all daily resources'));
            expect(usiDi(dopo, 'Mia')).toBe('2/2');
            expect(usiDi(a(dopo, 20), NOME)).toBe('1/1');
            expect(usiDi(a(riapri(dopo), 20), NOME)).toBe('1/1');
        }
        const scontro = await premi(a(await segno(NOME, '−')(bardo(id, 'per-encounter')), 15), conTitolo('Reset all encounter resources'));
        expect(usiDi(scontro, 'Mia')).toBe('2/2');
        expect(usiDi(a(scontro, 20), NOME)).toBe('0/1');
    });

    it('una scheda salvata col vecchio campo tiene la spesa, e gli stessi comandi la cancellano', async () => {
        const { dormantResources: _ricordi, ...giu } = a(bardo('slug'), 15);
        const vecchia = riapri({ ...giu, dormantStudiousCapacity: true });
        expect(usiDi(a(vecchia, 20), NOME)).toBe('0/1');
        expect(usiDi(a(await premi(vecchia, conTitolo('Reset all daily resources')), 20), NOME)).toBe('1/1');
        expect(usiDi(a(await riposa(vecchia), 20), NOME)).toBe('1/1');
    });
});

interface Contatore { nome: string; talento?: string; livello: number; massimo: (livello: number) => number; frequenza?: 'scontro' }
/** Che cosa dà ogni privilegio o talento, dalla sua descrizione */
const CONTATORI: Record<'Wizard' | 'Sorcerer' | 'Oracle' | 'Bard', Contatore[]> = {
    Wizard: [
        { nome: 'Drain Bonded Item', livello: 1, massimo: () => 1 },
        { nome: 'Linked Focus', talento: 'linked-focus', livello: 4, massimo: () => 1 },
        { nome: 'Infinite Possibilities', talento: 'infinite-possibilities', livello: 18, massimo: () => 1 },
        { nome: 'Scroll Adept', talento: 'scroll-adept', livello: 10, massimo: l => l >= 19 ? 4 : l >= 15 ? 3 : 2 },
    ],
    Sorcerer: [
        { nome: 'Occult Evolution', talento: 'occult-evolution', livello: 4, massimo: () => 1 },
        { nome: 'Greater Physical Evolution', talento: 'greater-physical-evolution', livello: 12, massimo: () => 1 },
        { nome: 'Greater Vital Evolution', talento: 'greater-vital-evolution', livello: 16, massimo: () => 2 },
        { nome: 'Bloodline Conduit', talento: 'bloodline-conduit', livello: 20, massimo: () => 1, frequenza: 'scontro' },
    ],
    Oracle: [
        { nome: 'Forestall Curse', talento: 'forestall-curse', livello: 14, massimo: () => 1 },
        { nome: 'Divine Effusion', talento: 'divine-effusion', livello: 18, massimo: () => 2 },
    ],
    Bard: [{ nome: 'Studious Capacity', talento: 'studious-capacity', livello: 16, massimo: () => 1 }],
};
const LEGAME = { talento: 'superior-bond', livello: 14 };

const GESTI = ['livello', 'spendi', 'riprendi', 'togli o prendi', 'riposa', 'giornaliere', 'scontro', 'riapri', 'Classe Doppia'] as const;
interface Gesto { fai: typeof GESTI[number]; quale: number; livello: number }
/** `seconda`: la classe è la seconda di un Guerriero, con la variante Classe Doppia che si spegne e si riaccende */
interface Caso { classe: keyof typeof CONTATORI; seconda: boolean; unificata: boolean; livello: number; id: boolean; gesti: Gesto[] }

async function esegui({ classe, seconda, unificata, livello, id, gesti }: Caso, diario: string[]) {
    diario.push(`${seconda ? 'Guerriero e ' : ''}${classe}${classe === 'Wizard' && unificata ? ' della Teoria Unificata' : ''} di ${livello}°, talenti con ${id ? '_id' : 'slug'}`);
    let accesa = true;
    const contatori = CONTATORI[classe], conLegame = classe === 'Wizard';
    const talenti = [...contatori.filter(x => x.talento).map(x => ({ talento: x.talento!, livello: x.livello })), ...(conLegame ? [LEGAME] : [])];
    const presi = new Set(talenti.map(t => t.talento));
    const voce = (t: typeof LEGAME) => ({ featId: id ? getFeatById(t.talento)!.rawId! : t.talento, source: 'class' as const,
        slotType: seconda ? 'secondClass' as const : 'class' as const, level: t.livello });
    const scuola = conLegame ? Object.values(getWizardArcaneSchools()).find(s => (s.name === 'School of Unified Magical Theory') === unificata)!.id
        : classe === 'Sorcerer' ? 'bloodline_aberrant' : undefined;
    const variante = (dualClass: boolean) => ({ ...createEmptyCharacter().variantRules, dualClass });
    const vuoto = riapri({ ...createEmptyCharacter(), level: livello, ...(seconda
        ? { classId: getClassIdByName('Fighter')!, secondaryClassId: getClassIdByName(classe)!, secondaryClassSpecializationId: scuola, variantRules: variante(true) }
        : { classId: getClassIdByName(classe)!, ...(scuola ? { classSpecializationId: scuola } : {}) }) } as Character);
    let c = salva({ ...vuoto, feats: [...vuoto.feats, ...talenti.map(voce)] });

    /** Dopo l'ultimo gesto su un contatore: quanti usi c'erano e su quanti */
    const lasciati = new Map<string, { usi: number; su: number }>();
    const massimo = (x: Contatore) => {
        if (!accesa || x.livello > c.level || (x.talento && !presi.has(x.talento))) return 0;
        if (x.talento || !conLegame) return x.massimo(c.level);
        // Archwizard's Spellcraft esclude il 10° anche con Teoria Unificata.
        return (unificata ? Math.min(9, Math.ceil(c.level / 2)) : 1) + (presi.has(LEGAME.talento) && c.level >= LEGAME.livello ? 1 : 0);
    };
    const restano = (x: Contatore) => {
        const ultimo = lasciati.get(x.nome), max = massimo(x);
        if (!ultimo) return max;
        const mancavano = ultimo.su - ultimo.usi;
        return max >= ultimo.su ? max - mancavano : Math.min(ultimo.usi, max);
    };
    const segna = (x: Contatore, usi: number) => lasciati.set(x.nome, { usi, su: massimo(x) });
    const controlla = () => {
        for (const x of contatori) {
            const atteso = massimo(x) ? `${restano(x)}/${massimo(x)}` : undefined, avuto = usiDi(c, x.nome);
            if (avuto !== atteso) throw new Error(`${x.nome} al ${c.level}°: ${avuto} invece di ${atteso}`);
        }
        if (c.customResources.length !== contatori.filter(massimo).length) throw new Error('Righe in più: ' + c.customResources.map(r => r.name).join(', '));
        if (salva(c).customResources.some((r, i) => r.current !== c.customResources[i].current)) throw new Error('Un secondo salvataggio cambia gli usi');
    };

    controlla();
    for (const { fai, quale, livello: a } of gesti) {
        if (fai === 'livello') {
            diario.push(`livello ${a}`);
            c = salva({ ...c, level: a });
        } else if (fai === 'spendi' || fai === 'riprendi') {
            const possibili = contatori.filter(x => massimo(x) && (fai === 'spendi' ? restano(x) > 0 : restano(x) < massimo(x)));
            const x = possibili[quale % possibili.length];
            if (!x) continue;
            diario.push(`${fai} ${x.nome}`);
            const usi = restano(x) + (fai === 'spendi' ? -1 : 1);
            // Metà delle volte Drain si spende dal suo comando, senza incantesimo di curriculum (Linked Focus non c'entra)
            c = fai === 'spendi' && x.nome === 'Drain Bonded Item' && quale % 2 ? salva(spendDrainBondedItem(c, false)!)
                : await segno(x.nome, fai === 'spendi' ? '−' : '+')(c);
            segna(x, usi);
        } else if (fai === 'togli o prendi') {
            const t = talenti[quale % talenti.length], preso = presi.has(t.talento);
            diario.push(`${preso ? 'togli' : 'prendi'} ${t.talento}`);
            const suo = (f: Character['feats'][number]) => getFeatById(f.featId)?.id === getFeatById(t.talento)!.id;
            c = salva({ ...c, feats: preso ? c.feats.filter(f => !suo(f)) : [...c.feats, voce(t)] });
            if (preso) presi.delete(t.talento); else presi.add(t.talento);
            // La risorsa nata dal talento se ne va con lui; quella che resta senza (il legame arcano) tiene il ricordo
            const x = contatori.find(y => y.talento === t.talento);
            if (preso && x) lasciati.delete(x.nome);
        } else if (fai === 'riposa') {
            diario.push(fai);
            c = await riposa(c);
            lasciati.clear();
        } else if (fai === 'giornaliere' || fai === 'scontro') {
            const sue = contatori.filter(x => (x.frequenza === 'scontro') === (fai === 'scontro'));
            // Il pulsante si accende quando si vede qualcosa da ripristinare; allora vale anche per ciò che è nascosto
            if (sue.every(x => restano(x) === massimo(x))) continue;
            diario.push(`ripristina ${fai}`);
            c = await premi(c, conTitolo(fai === 'giornaliere' ? 'Reset all daily resources' : 'Reset all encounter resources'));
            for (const x of sue) lasciati.delete(x.nome);
        } else if (fai === 'Classe Doppia') {
            if (!seconda) continue;
            accesa = !accesa;
            diario.push(`${fai} ${accesa ? 'accesa' : 'spenta'}`);
            c = salva({ ...c, variantRules: variante(accesa) });
        } else {
            diario.push(fai);
            c = riapri(c);
        }
        controlla();
    }
}

const PESI: Partial<Record<Gesto['fai'], number>> = { livello: 6, spendi: 8, 'togli o prendi': 3, riapri: 2 };
const gesto = (fai: Gesto['fai'], livello = 1, quale = 0): Gesto => ({ fai, quale, livello });
/** Scritte a mano: spese viste sparire scendendo, e il riposo fatto dove la risorsa non si vede */
const SEMPRE = [
    [gesto('spendi'), gesto('livello'), gesto('livello', 20)],
    [gesto('spendi'), gesto('livello'), gesto('riposa'), gesto('livello', 20)],
    [gesto('spendi'), gesto('livello', 18), gesto('giornaliere'), gesto('scontro'), gesto('livello', 20)],
    [gesto('spendi'), gesto('livello'), gesto('togli o prendi'), gesto('togli o prendi'), gesto('livello', 20)],
    // Per il Mago il quarto talento è Superior Bond: la risorsa resta anche senza
    [gesto('spendi'), gesto('togli o prendi', 1, 3), gesto('riapri'), gesto('togli o prendi', 1, 3)],
    [gesto('spendi'), gesto('Classe Doppia'), gesto('livello'), gesto('riapri'), gesto('Classe Doppia'), gesto('livello', 20)],
];

describe('Sequenze casuali: gli usi seguono solo i gesti del giocatore', () => {
    it.each(Object.keys(CONTATORI) as (keyof typeof CONTATORI)[])('%s', async classe => {
        await provaSequenze(fc.record({
            classe: fc.constant(classe),
            seconda: fc.boolean(),
            unificata: fc.boolean(),
            livello: fc.constantFrom(5, 14, 18, 20),
            id: fc.boolean(),
            gesti: fc.array(fc.record({
                fai: fc.oneof(...GESTI.map(g => ({ weight: PESI[g] ?? 1, arbitrary: fc.constant(g) }))),
                quale: fc.nat({ max: 39 }),
                livello: fc.constantFrom(1, 3, 4, 9, 10, 13, 14, 15, 17, 18, 19, 20),
            }), { minLength: 1, maxLength: 12, size: 'max' }),
        }), { casi: 25, seme: 20261224, sempre: [false, true].flatMap(seconda => SEMPRE.map(gesti => ({ classe, seconda, unificata: true, livello: 20, id: false, gesti }))) }, esegui);
    }, 600_000);

    it('Alchimista: le Fiale Versatili seguono l\'Intelligenza solo quando si caricano', async () => {
        await provaSequenze(fc.array(fc.record({
            fai: fc.constantFrom('int', 'int', 'spendi', 'spendi', 'spendi', 'recupera', 'riposa', 'riapri'),
            int: fc.constantFrom(8, 12, 16, 18, 20),
        }), { minLength: 1, maxLength: 12, size: 'max' }), { casi: 25, seme: 20261224 }, async (gesti, diario) => {
            let c = await carica(alchimista(18)), max = 6, usi = 6, su = 6;
            const restano = () => max >= su ? max - (su - usi) : Math.min(usi, max);
            for (const { fai, int } of gesti) {
                const ora = restano();
                if ((fai === 'spendi' && !ora) || (fai === 'recupera' && ora === max)) continue;
                diario.push(fai === 'int' ? `Intelligenza ${int}` : fai);
                if (fai === 'int') {
                    c = await carica(conInt(c, int));
                    max = Math.max(1, 2 + Math.floor((int - 10) / 2));
                } else if (fai === 'riapri') c = riapri(c);
                else {
                    c = fai === 'spendi' ? salva(spendVersatileVials(c)) : fai === 'recupera' ? salva(recoverVersatileVials(c)) : await riposa(c);
                    usi = fai === 'spendi' ? ora - 1 : fai === 'recupera' ? Math.min(max, ora + 2) : max;
                    su = max;
                }
                if (usiDi(c, FIALE) !== `${restano()}/${max}`) throw new Error(`${usiDi(c, FIALE)} invece di ${restano()}/${max}`);
            }
        });
    }, 600_000);
});
