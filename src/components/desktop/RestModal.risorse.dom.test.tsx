// @vitest-environment happy-dom
/**
 * Ciò che è speso resta speso: sequenze casuali di livelli, talenti tolti e ripresi, spese, ricariche, riposi (coi pulsanti veri del
 * Riposo), riaperture ed esportazioni. Risorse seguite: focalizzazione, innati giornalieri, Studious Capacity, PF.
 *
 * L'atteso è l'ultimo gesto del giocatore riportato al massimo di adesso, più una spesa per ogni innato: la strada fatta non conta.
 * Riserva: a un massimo più alto i punti spesi restano spesi, a uno più basso si tagliano i rimasti; la spesa è delle fonti attive
 * all'ultimo gesto, e una che ne sostituisce un'altra arriva piena. PF: chi è illeso resta illeso.
 *
 * I PF temporanei personalizzati non ci sono, nessun gesto li crea: li prova `customTempHp.test.ts`.
 */
import * as fc from 'fast-check';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, it, vi } from 'vitest';
import { getClassIdByName } from '../../data/classMetadata';
import { getFeatById } from '../../data/pf2e-loader';
import { LanguageProvider } from '../../hooks/useLanguage';
import { createEmptyCharacter, type Character, type CharacterFeat } from '../../types/character';
import { provaSequenze } from '../../utils/__fixtures__/sequenzeCasuali';
import { importCharacterFromJSON, prepareImportedCharacter, withUsedCustomDefinitions } from '../../utils/characterExport';
import { prepareCharacterUpdate } from '../../utils/characterUpdate';
import { removeFeat } from '../../utils/featActions';
import { parseGrantedItems } from '../../utils/featChoiceParsing';
import { setFeatPlanChoice } from '../../utils/featPlanChoices';
import { applyFeatSelection, openedFeatTarget } from '../../utils/featSelection';
import { innateRowKey, spendInnateUse } from '../../utils/innateRows';
import { prepareStoredCharacter } from '../../utils/prepareStoredCharacter';
import { applyHpChange } from '../../utils/sheetCharacterActions';
import { RestModal } from './RestModal';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
vi.mock('../../hooks/useBackToClose', () => ({ useBackToClose: () => {} }));

type Risorsa = 'fuoco' | 'innato' | 'capacita' | 'pf';
interface Fonte { talento: string; livello: number; tipo: 'class' | 'ancestry' | 'general'; da: Risorsa; dominio?: string; classe?: string }
/** Che cosa dà ogni talento, dalla sua descrizione: un punto di focalizzazione, un innato al giorno, un uso al giorno o PF pari al livello */
const FONTI: Fonte[] = [
    { talento: "listener's-boon", livello: 4, tipo: 'class', da: 'fuoco', dominio: 'travel' },
    { talento: "listener's-boon", livello: 6, tipo: 'class', da: 'fuoco', dominio: 'fire' },
    { talento: "listener's-boon", livello: 8, tipo: 'class', da: 'fuoco', dominio: 'knowledge' },
    { talento: 'hymn-of-healing', livello: 1, tipo: 'class', da: 'fuoco', classe: 'Bard' },
    { talento: 'fey-disguise', livello: 5, tipo: 'ancestry', da: 'innato' },
    { talento: 'summon-air-elemental', livello: 13, tipo: 'ancestry', da: 'innato' },
    { talento: 'summon-water-elemental', livello: 17, tipo: 'ancestry', da: 'innato' },
    { talento: 'studious-capacity', livello: 16, tipo: 'class', da: 'capacita', classe: 'Bard' },
    { talento: 'toughness', livello: 3, tipo: 'general', da: 'pf' },
];
/** Punti di focalizzazione della classe e PF a livello (senza Costituzione né stirpe) */
const CLASSI = { Bard: { fuoco: 1, pf: 8 }, Fighter: { fuoco: 0, pf: 10 } };
type Classe = keyof typeof CLASSI;

const GESTI = ['togli o prendi', 'livello', 'spendi', 'danno', 'cura', 'rifocalizza', 'riposa', 'riapri', 'esporta e importa'] as const;
interface Gesto { fai: typeof GESTI[number]; quale: number; livello: number }
interface Caso { classe: Classe; livello: number; prese: Fonte[]; gesti: Gesto[] }

const nome = (f: Fonte) => `${f.talento}${f.dominio ? ` ${f.dominio}` : ''} (${f.livello}°)`;
const rigaDi = (c: Character, f: Fonte) => c.feats.findIndex(x => getFeatById(x.featId)?.id === getFeatById(f.talento)!.id && !x.grantedBy && x.level === f.livello);
const innatoDi = (c: Character, f: Fonte) => c.spellcasting?.innateSpells?.find(r => r.sourceKey?.startsWith(getFeatById(f.talento)!.rawId!));
const capacitaDi = (c: Character) => c.customResources?.find(r => r.id === 'bard-studious-capacity');
const riservaDi = (c: Character) => ({ current: c.spellcasting?.focusPool?.current ?? 0, max: c.spellcasting?.focusPool?.max ?? 0 });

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

/** Apre il Riposo e preme il pulsante; undefined se è spento o non c'è */
async function premi(c: Character, scheda: 'short' | 'long', pulsante: RegExp): Promise<Character | undefined> {
    let dopo: Character | undefined;
    await act(async () => { root.render(<LanguageProvider><RestModal character={c} onClose={() => {}} onCharacterUpdate={x => { dopo = x; }} initialTab={scheda} /></LanguageProvider>); });
    const trovato = Array.from(container.querySelectorAll<HTMLButtonElement>('button.rest-action-btn')).find(b => pulsante.test((b.textContent ?? '').trim()));
    await act(async () => { trovato?.click(); });
    await act(async () => { root.render(null); });
    return dopo;
}

function prendi(c: Character, f: Fonte): Character {
    const feat = getFeatById(f.talento)!;
    const preso = applyFeatSelection(c, { feat, source: f.tipo as CharacterFeat['source'], slotType: f.tipo, level: f.livello, grantedItems: parseGrantedItems(feat) }, 0)!;
    return f.dominio ? setFeatPlanChoice(preso, rigaDi(preso, f), 'listenersBoonDomain', f.dominio) : preso;
}
function togli(c: Character, f: Fonte): Character {
    const entryIndex = rigaDi(c, f), posto = openedFeatTarget(c, entryIndex)!;
    return removeFeat(c, { entryIndex, selectionType: posto.pickerType ?? null, selectionLevel: f.livello, selectionSlotIndex: posto.slotIndex }, c.feats[entryIndex].featId)!;
}
async function importata(c: Character): Promise<Character> {
    const file = new File([JSON.stringify(withUsedCustomDefinitions(c))], 'pg.json', { type: 'application/json' });
    return prepareStoredCharacter(prepareImportedCharacter(await importCharacterFromJSON(file)));
}

async function esegui({ classe, livello, prese: iniziali, gesti }: Caso, diario: string[]) {
    let prese = iniziali.filter(f => !f.classe || f.classe === classe);
    const possibili = FONTI.filter(f => !f.classe || f.classe === classe);
    diario.push(`${classe} di ${livello}° con ${prese.map(nome).join(', ') || 'nessun talento'}`);
    const base = prepareCharacterUpdate({ ...createEmptyCharacter(), classId: getClassIdByName(classe)!, level: livello,
        feats: [{ featId: 'campfire-chronicler-dedication', source: 'class', slotType: 'class', level: 2 }],
    } as Character);
    let c = prepareCharacterUpdate(prese.reduce(prendi, base));

    /** L'ultimo gesto sulla riserva: con quali fonti attive, a che massimo e quanti punti ha lasciato. Senza, è piena */
    let fuoco: { fonti: Fonte[]; max: number; current: number } | undefined;
    /** I PF lasciati dall'ultima ferita o cura; undefined = illeso */
    let ferito: number | undefined;
    const spese = new Set<Fonte>();
    const attive = (da: Risorsa) => prese.filter(f => f.da === da && f.livello <= c.level);
    const pfMassimi = () => c.level * (CLASSI[classe].pf + attive('pf').length);
    /** I punti di adesso che c'erano già all'ultimo gesto: quello della classe c'è sempre */
    const diAllora = () => CLASSI[classe].fuoco + attive('fuoco').filter(f => fuoco!.fonti.includes(f)).length;

    const controlla = () => {
        const uguale = (che: string, avuto: unknown, atteso: unknown) => {
            if (JSON.stringify(avuto) !== JSON.stringify(atteso)) throw new Error(`${che}: ${JSON.stringify(avuto)} invece di ${JSON.stringify(atteso)}`);
        };
        const max = Math.min(3, CLASSI[classe].fuoco + attive('fuoco').length);
        // Chiusa la riserva, il ricordo resta finché nel piano c'è una delle sue fonti
        if (fuoco && !max && !prese.some(f => fuoco!.fonti.includes(f))) fuoco = undefined;
        let current = max;
        if (fuoco) {
            // Se le fonti di allora non bastano più a coprire i punti di allora, gli altri vengono da fonti nuove
            const nuovi = diAllora() < Math.min(fuoco.max, max) ? max - diAllora() : 0, resto = max - nuovi;
            current = nuovi + (resto >= fuoco.max ? fuoco.current + resto - fuoco.max : Math.min(fuoco.current, resto));
        }
        uguale('riserva di focalizzazione', riservaDi(c), { current, max });
        for (const f of possibili.filter(x => x.da === 'innato')) {
            const riga = innatoDi(c, f);
            uguale(`usi di ${f.talento}`, riga && [riga.uses, riga.maxUses], attive('innato').includes(f) ? [spese.has(f) ? 0 : 1, 1] : undefined);
        }
        const [studio] = attive('capacita');
        uguale('usi di Studious Capacity', capacitaDi(c)?.current, studio && (spese.has(studio) ? 0 : 1));
        uguale('punti ferita', [c.hitPoints.current, c.hitPoints.max], [Math.min(ferito ?? Infinity, pfMassimi()), pfMassimi()]);
    };
    /** Un gesto sui PF vale più del ricordo */
    const cambiaPf = (current: number, evento: 'danno' | 'cura') => {
        diario.push(`${evento}: da ${c.hitPoints.current} a ${current} PF`);
        c = prepareCharacterUpdate(applyHpChange(c, { current }, evento === 'danno' ? 'damage' : 'healing'));
        ferito = current < pfMassimi() ? current : undefined;
    };

    controlla();
    for (const { fai, quale, livello: a } of gesti) {
        const { hitPoints: pf, spellcasting } = c, riserva = riservaDi(c);
        const segnaFuoco = (current: number) => {
            // Un altro gesto allo stesso massimo, coperto dalle stesse fonti, continua quello di prima
            const continua = fuoco && fuoco.max === riserva.max && diAllora() >= riserva.max;
            fuoco = current < riserva.max ? { fonti: continua ? fuoco!.fonti : attive('fuoco'), max: riserva.max, current } : undefined;
        };
        if (fai === 'togli o prendi') {
            const f = possibili[quale % possibili.length], presa = prese.includes(f);
            diario.push(`${presa ? 'togli' : 'prendi'} ${nome(f)}`);
            c = prepareCharacterUpdate(presa ? togli(c, f) : prendi(c, f));
            prese = presa ? prese.filter(x => x !== f) : [...prese, f];
            // Tolto il talento non resta nessun ricordo
            spese.delete(f);
        } else if (fai === 'livello') {
            diario.push(`livello ${a}`);
            c = prepareCharacterUpdate({ ...c, level: a });
        } else if (fai === 'spendi') {
            const piene = [...attive('innato'), ...attive('capacita')].filter(f => !spese.has(f));
            const f = [...(riserva.current ? ['fuoco' as const, 'fuoco' as const] : []), ...piene][quale % (piene.length + (riserva.current ? 2 : 0))];
            if (!f) continue;
            diario.push(f === 'fuoco' ? 'spendi un punto di focalizzazione' : `usa ${f.talento}`);
            if (f === 'fuoco') {
                c = { ...c, spellcasting: { ...spellcasting!, focusPool: { ...spellcasting!.focusPool!, current: riserva.current - 1 } } };
                segnaFuoco(riserva.current - 1);
            } else {
                c = f.da === 'innato' ? { ...c, spellcasting: { ...spellcasting!, innateSpells: spendInnateUse(spellcasting!.innateSpells!, innateRowKey(innatoDi(c, f)!)) } }
                    : { ...c, customResources: c.customResources!.map(r => r === capacitaDi(c) ? { ...r, current: 0 } : r) };
                spese.add(f);
            }
            c = prepareCharacterUpdate(c);
        } else if (fai === 'danno') {
            if (pf.current) cambiaPf(Math.max(0, pf.current - 1 - quale), fai);
        } else if (fai === 'cura') {
            if (pf.current < pf.max) cambiaPf(Math.min(pf.max, pf.current + 1 + quale), fai);
        } else if (fai === 'rifocalizza') {
            const dopo = await premi(c, 'short', /^Refocus$/);
            if ((riserva.current < riserva.max) !== !!dopo) throw new Error(`«Rifocalizzare» ${dopo ? 'acceso' : 'spento'} con ${riserva.current}/${riserva.max}`);
            if (!dopo) continue;
            diario.push(fai);
            c = prepareCharacterUpdate(dopo);
            segnaFuoco(riserva.current + 1);
        } else if (fai === 'riposa') {
            diario.push(fai);
            c = prepareCharacterUpdate((await premi(c, 'long', /Take Long Rest/i))!);
            // Torna tutto, anche ciò che a questo livello non si vede; i PF di 1 per livello
            spese.clear();
            fuoco = undefined;
            ferito = pf.current + c.level < pfMassimi() ? pf.current + c.level : undefined;
        } else {
            diario.push(fai);
            c = fai === 'riapri' ? prepareStoredCharacter(JSON.parse(JSON.stringify(c))) : await importata(c);
        }
        controlla();
    }
}

/** Sequenze scritte a mano: ciò che si spende e il riposo, anche fatto dove la risorsa non si vede. Troppo rare fra quelle casuali */
const CON = Object.fromEntries((['innato', 'capacita'] as const).map(da => [da, FONTI.filter(f => f.da === da).slice(0, 1)]));
const gesto = (fai: Gesto['fai'], livello = 1, quale = fai === 'danno' ? 39 : 2): Gesto => ({ fai, quale, livello });
const INNO = FONTI.findIndex(f => f.talento === 'hymn-of-healing');
const SEMPRE: Omit<Caso, 'classe'>[] = [
    { livello: 18, prese: CON.innato, gesti: [gesto('spendi'), gesto('livello'), gesto('livello', 18)] },
    { livello: 18, prese: CON.innato, gesti: [gesto('spendi'), gesto('riposa')] },
    { livello: 18, prese: CON.innato, gesti: [gesto('spendi'), gesto('livello'), gesto('riposa'), gesto('livello', 18)] },
    { livello: 18, prese: CON.capacita, gesti: [gesto('spendi'), gesto('livello'), gesto('riposa'), gesto('livello', 18)] },
    { livello: 18, prese: [], gesti: [gesto('danno'), gesto('livello'), gesto('riposa'), gesto('livello', 18)] },
    // Due punti spesi, poi una fonte nuova (al Guerriero all'8°, al Bardo già al 6°): un Rifocalizzarsi ne ridà uno solo
    ...[[6, 8], [4, 6]].map(([livello, dopo]) => ({ livello, prese: FONTI.filter(f => f.dominio),
        gesti: [gesto('spendi'), gesto('spendi'), gesto('livello', dopo), gesto('rifocalizza'), gesto('riapri'), gesto('livello'), gesto('livello', dopo), gesto('rifocalizza')] })),
    // Riserva già a 3: il Bardo spende due punti, prende l'inno, si rifocalizza e toglie una fonte di prima. Il punto recuperato resta: 1/3 → 2/3 → 3/3
    { livello: 18, prese: FONTI.filter(f => f.dominio && f.livello > 4),
        gesti: [gesto('spendi'), gesto('spendi'), gesto('togli o prendi', 1, INNO), gesto('rifocalizza'), gesto('riapri'), gesto('togli o prendi')] },
];

const PESI: Partial<Record<Gesto['fai'], number>> = { 'togli o prendi': 4, livello: 4, spendi: 4, danno: 2 };

it.each(Object.keys(CLASSI) as Classe[])('%s: le risorse seguono solo i gesti del giocatore', async classe => {
    await provaSequenze(fc.record({
        classe: fc.constant(classe),
        livello: fc.constantFrom(8, 14, 18),
        prese: fc.subarray(FONTI),
        gesti: fc.array(fc.record({
            fai: fc.oneof(...GESTI.map(g => ({ weight: PESI[g] ?? 1, arbitrary: fc.constant(g) }))),
            quale: fc.nat({ max: 39 }),
            livello: fc.constantFrom(1, 3, 5, 7, 12, 14, 18),
        }), { minLength: 1, maxLength: 12, size: 'max' }),
    }), { casi: 50, seme: 20261223, sempre: SEMPRE.map(s => ({ ...s, classe })) }, esegui);
}, 600_000);
