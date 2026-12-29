// @vitest-environment happy-dom
/**
 * «Take Long Rest» premuto davvero: ciò che la notte ridà alle classi (usi al giorno, ogni ora, ogni 10 minuti, a scontro), gli oggetti
 * alchemici del giorno, l'attesa di Curare Ferite e la condizione Ferito. Le spese passano dagli stessi gesti dei pannelli.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { getGear } from '../../data';
import { getClassIdByName } from '../../data/classMetadata';
import { getFeatById } from '../../data/pf2e-loader';
import { LanguageProvider } from '../../hooks/useLanguage';
import { createEmptyCharacter, type Character, type CharacterFeat } from '../../types/character';
import { getAdvancedAlchemyRemainingSlots } from '../../utils/alchemistQuickAlchemy';
import { setRageBlastUsed } from '../../utils/barbarianRageBlasts';
import { prepareCharacterUpdate } from '../../utils/characterUpdate';
import { getConditionSlug } from '../../utils/conditionModifiers';
import { setEpithetUsed } from '../../utils/exemplarSpark';
import { applyImmortalTechniques } from '../../utils/monkImmortalTechniques';
import { addThralls, applyInevitableReturn, canConsumeThrall, consumeThrall, getThralls } from '../../utils/necromancerThralls';
import { prepareStoredCharacter } from '../../utils/prepareStoredCharacter';
import { applyPsycheAction, isPsycheActionActive } from '../../utils/psychicActions';
import { applyAmp, canUseStrainMind, clearActiveAmp } from '../../utils/psychicAmps';
import { canUnleashPsyche, decrementUnleashPsyche, getUnleashPsycheState, isPsycheUnleashed, unleashPsyche } from '../../utils/psychicUnleashPsyche';
import { canSwapLexiconRune, getRunesmithData, setTattooInvoked } from '../../utils/runesmithRunes';
import { applySecondaryClassModalUpdate, secondaryClassModalView } from '../../utils/secondaryClassView';
import { setSituationToggle } from '../../utils/situationalToggles';
import { DRAIN_RESOURCE_ID, spendDrainBondedItem } from '../../utils/wizardBond';
import { getStaffCharges, prepareStaff } from '../../utils/wizardThesisTools';
import { RestModal } from './RestModal';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
vi.mock('../../hooks/useBackToClose', () => ({ useBackToClose: () => {} }));

let container: HTMLDivElement;
let root: Root;
beforeEach(() => {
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
});

const riaperto = (c: Character): Character => prepareStoredCharacter(JSON.parse(JSON.stringify(c)));

/** Apre il Riposo e ne restituisce il pulsante cercato */
async function apri(c: Character, scheda: 'short' | 'long', pulsante: RegExp, salva: (c: Character) => void): Promise<HTMLButtonElement> {
    await act(async () => { root.render(null); });
    await act(async () => { root.render(<LanguageProvider><RestModal character={c} onClose={() => {}} onCharacterUpdate={salva} initialTab={scheda} /></LanguageProvider>); });
    const trovato = Array.from(container.querySelectorAll<HTMLButtonElement>('button.rest-action-btn')).find(b => pulsante.test((b.textContent ?? '').trim()));
    expect(trovato, `pulsante ${pulsante}`).toBeTruthy();
    return trovato!;
}
async function premi(c: Character, scheda: 'short' | 'long', pulsante: RegExp): Promise<Character> {
    let dopo: Character | undefined;
    const bottone = await apri(c, scheda, pulsante, x => { dopo = x; });
    await act(async () => { bottone.click(); });
    expect(dopo, 'il pulsante ha salvato').toBeTruthy();
    return dopo!;
}
/** Il riposo lungo, poi la scheda chiusa e riaperta */
const riposa = async (c: Character) => riaperto(prepareCharacterUpdate(await premi(c, 'long', /Take Long Rest/i)));
/** Curare Ferite, «successo»: 2 dadi per un totale di 2 */
async function cura(c: Character): Promise<Character> {
    let dopo: Character | undefined;
    const bottone = await apri(c, 'short', /Apply Treat Wounds/i, x => { dopo = x; });
    const dado = container.querySelector<HTMLInputElement>('#treat-wounds-roll')!;
    await act(async () => {
        Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(dado, '2');
        dado.dispatchEvent(new Event('input', { bubbles: true }));
    });
    expect(bottone.disabled, 'Curare Ferite si può premere').toBe(false);
    await act(async () => { bottone.click(); });
    return prepareCharacterUpdate(dopo!);
}
/** L'avviso dell'attesa di Curare Ferite; undefined = nessuna attesa */
async function attesa(c: Character): Promise<string | undefined> {
    await apri(c, 'short', /Apply Treat Wounds/i, () => {});
    return container.querySelector('.rest-cooldown-warning')?.textContent ?? undefined;
}

const talento = (featId: string, level: number): CharacterFeat => ({ featId, source: 'class', slotType: 'class', level });
const pg = (classe: string, level: number, extra: Partial<Character> = {}): Character =>
    prepareStoredCharacter({ ...createEmptyCharacter(), classId: getClassIdByName(classe)!, level, ...extra } as Character);
const senzaPunti = (c: Character): Character =>
    ({ ...c, spellcasting: { ...c.spellcasting!, focusPool: { ...c.spellcasting!.focusPool!, current: 0 } } });

describe('Riposo lungo: gli usi delle classi tornano', () => {
    it('Negromante: Consume Thrall di nuovo pronto e nessun servo rimasto', async () => {
        const speso = consumeThrall(...(() => { const c = addThralls(senzaPunti(pg('Necromancer', 5)), 3, 'medium'); return [c, getThralls(c)[0].id] as const; })());
        expect(speso.necromancerData).toMatchObject({ consumeThrallUsed: true });
        expect(getThralls(speso)).toHaveLength(2);
        const dopo = await riposa(speso);
        expect(dopo.necromancerData?.consumeThrallUsed).toBeFalsy();
        expect(getThralls(dopo)).toEqual([]);
        expect(canConsumeThrall(addThralls(senzaPunti(dopo), 1, 'medium'))).toBe(true);
    });

    it('la riserva di focalizzazione è piena e il ricordo delle fonti spese se ne va', async () => {
        const speso = riaperto(prepareCharacterUpdate(senzaPunti(pg('Necromancer', 5))));
        expect(speso.spellcasting!.focusPool!.current).toBe(0);
        expect(speso.spellcasting).toHaveProperty('focusSpentSources');
        const dopo = await riposa(speso);
        expect(dopo.spellcasting!.focusPool!.current).toBe(dopo.spellcasting!.focusPool!.max);
        expect(dopo.spellcasting).not.toHaveProperty('focusSpentSources');
    });

    // Inevitable Return non ha una frequenza: è una reazione, e le reazioni tornano all'inizio del proprio turno
    it.each([['senza Endless Return', [], 1], ['Endless Return, slug', ['endless-return'], 2],
        ['Endless Return, _id', [getFeatById('endless-return')!.rawId!], 2]] as const)('Negromante: le reazioni di Inevitable Return tornano tutte (%s)', async (_caso, talenti, reazioni) => {
        const nuovo = pg('Necromancer', 12, { feats: talenti.map(t => talento(t, 12)) });
        const usa = (c: Character) => Array.from({ length: 3 }).reduce<Character>(x => applyInevitableReturn(x), c);
        const speso = riaperto(usa(nuovo));
        expect(speso.necromancerData?.inevitableReturnUsed).toBe(reazioni);
        expect(getThralls(usa(speso))).toHaveLength(reazioni);
        const dopo = await riposa(speso);
        expect(getThralls(dopo)).toEqual([]);
        expect(getThralls(usa(dopo))).toHaveLength(reazioni);
        // Chi non ha usato nulla non cambia
        expect((await riposa(nuovo)).necromancerData).toEqual(nuovo.necromancerData);
    });

    it.each(['slug', '_id'])('Runesmith (%s): tatuaggio carico e scambio del Lessico pronto; tatuaggio, repertorio e runa scambiata restano', async come => {
        const [tatuaggio, lessico] = come === 'slug' ? ['runic-tattoo', 'living-lexicon'] : ['r3fOPLERrcog5X6J', 'C3Tt3ciAZiAFTyOe'];
        const c = pg('Runesmith', 10, { feats: [talento(tatuaggio, 1), talento(lessico, 2)] });
        const rune = getRunesmithData(c).repertoire;
        const speso = setTattooInvoked({ ...c, runesmithData: { ...getRunesmithData(c), repertoire: [...rune, { name: 'Atryl, Rune of Fire', level: 1 }],
            tattoo: 'Atryl, Rune of Fire', lexiconSwapUsed: true } }, true);
        expect(speso.runesmithData).toMatchObject({ tattooInvoked: true, lexiconSwapUsed: true });
        expect(canSwapLexiconRune(speso)).toBe(false);
        const dopo = await riposa(speso);
        expect(dopo.runesmithData?.tattooInvoked).toBeFalsy();
        expect(canSwapLexiconRune(dopo)).toBe(true);
        expect(dopo.runesmithData?.tattoo).toBe('Atryl, Rune of Fire');
        expect(dopo.runesmithData?.repertoire).toEqual(speso.runesmithData!.repertoire);
    });

    it('Barbaro: il soffio del drago è di nuovo pronto', async () => {
        const speso = setRageBlastUsed(pg('Barbarian', 10), 'dragons-rage-breath', true);
        expect(speso.barbarianBreathUsed).toBe(true);
        expect((await riposa(speso)).barbarianBreathUsed).toBeFalsy();
    });

    it('Psichico: Strain Mind si può rifare, la nota dell\'ultima amplificazione resta', async () => {
        const c = senzaPunti(pg('Psychic', 11, { feats: [talento('strain-mind', 10)], psychicConsciousMind: 'the-distant-grasp' } as Partial<Character>));
        const lancio = applyAmp(c, 'telekinetic-hand', 'strain-mind');
        expect(lancio.error).toBeUndefined();
        const speso = clearActiveAmp(lancio.character);
        expect(canUseStrainMind(speso)).toBe(false);
        const { strainMindAt, ...resto } = speso.psychicAmpTracking!;
        expect(strainMindAt).toBeTruthy();
        const dopo = await riposa(speso);
        expect(dopo.psychicAmpTracking).toEqual(resto);
        expect(canUseStrainMind(senzaPunti(dopo))).toBe(true);
    });

    it.each(['bloodline-conduit', '_id'])('Stregone: Bloodline Conduit (%s) e una risorsa a scontro creata a mano tornano piene', async come => {
        const id = come === '_id' ? (await import('../../data/pf2e-loader')).getFeatById('bloodline-conduit')!.rawId! : come;
        const c = pg('Sorcerer', 20, { feats: [talento(id, 20)] });
        expect(c.customResources?.map(r => r.id)).toEqual(['sorcerer-bloodline-conduit']);
        const speso = prepareCharacterUpdate({ ...c, customResources: [
            ...c.customResources!.map(r => ({ ...r, current: 0 })),
            { id: 'a-mano', name: 'Lampo', max: 3, current: 1, frequency: 'per-encounter' as const },
        ] });
        expect(speso.customResources!.map(r => r.current).sort()).toEqual([0, 1]);
        const dopo = await riposa(speso);
        expect(Object.fromEntries(dopo.customResources!.map(r => [r.id, r.current]))).toEqual({ 'a-mano': 3, 'sorcerer-bloodline-conduit': 1 });
    });

    it('Exemplar: le spunte «usato» degli epiteti si tolgono', async () => {
        const speso = setEpithetUsed(pg('Exemplar', 5), 'the-radiant', true);
        const dopo = await riposa(speso);
        expect(dopo.exemplarIkons?.epithetUsed).toEqual({});
        expect(dopo.exemplarIkons?.selectedIkons).toEqual(speso.exemplarIkons!.selectedIkons);
    });

    it('Mago del Legame del Bastone: le cariche svaniscono, il bastone va preparato di nuovo', async () => {
        const speso = prepareStaff(pg('Wizard', 10, { wizardArcaneThesis: 'staff-nexus' }), [3]);
        expect(getStaffCharges(speso)).toBe(3);
        const dopo = await riposa(speso);
        expect(dopo.wizardStaffNexus?.charges).toBe(0);
        expect(getStaffCharges(dopo)).toBe(0);
    });

    // Bond Conservation, Player Core p. 203: l'uso extra vale fino alla fine del turno successivo, poi si perde
    it.each([['slug', 'bond-conservation'], ['_id', getFeatById('bond-conservation')!.rawId!]])('Mago: l\'uso extra di Bond Conservation non passa la notte (%s)', async (_, id) => {
        const doppia = { variantRules: { ...createEmptyCharacter().variantRules, dualClass: true }, secondaryClassId: getClassIdByName('Wizard')! };
        const seconda = pg('Fighter', 8, { ...doppia, feats: [{ ...talento(id, 8), slotType: 'secondClass' }] });
        const prima = pg('Wizard', 8, { feats: [talento(id, 8)] });
        const vista = secondaryClassModalView(seconda)!;
        for (const speso of [spendDrainBondedItem(prima, false)!, applySecondaryClassModalUpdate(seconda, spendDrainBondedItem(vista, false)!)]) {
            expect(riaperto(speso).wizardBondConservation).toBe(true);
            const dopo = await riposa(speso);
            expect(dopo).not.toHaveProperty('wizardBondConservation');
            expect(dopo.customResources.find(r => r.id === DRAIN_RESOURCE_ID)).toMatchObject({ current: 1, max: 1 });
        }
    });

    // Le reazioni tornano all'inizio del turno (Player Core p. 436), anche quella in più di Tactical Reflexes (p. 148)
    it.each([['senza talento', [], 1], ['Tactical Reflexes, slug', ['tactical-reflexes'], 2],
        ['Tactical Reflexes, _id', [getFeatById('tactical-reflexes')!.rawId!], 2]] as const)('Guerriero: le reazioni usate tornano (%s)', async (_, talenti, reazioni) => {
        const nuovo = pg('Fighter', 10, { feats: talenti.map(t => talento(t, 10)) });
        const speso = riaperto({ ...nuovo, fighterReactionsUsed: reazioni });
        expect(speso.fighterReactionsUsed).toBe(reazioni);
        expect(await riposa(speso)).not.toHaveProperty('fighterReactionsUsed');
    });

    // Anche quella in più di Divine Reflexes (Player Core 2 p. 98): «usata nel round» non passa la notte, il resto del Campione sì
    it.each([['classe', 'Champion', {}, []], ['seconda classe', 'Fighter', { variantRules: { ...createEmptyCharacter().variantRules, dualClass: true }, secondaryClassId: getClassIdByName('Champion')! }, []],
        ['Divine Reflexes, slug', 'Champion', {}, [talento('divine-reflexes', 14)]], ['Divine Reflexes, _id', 'Champion', {}, [talento(getFeatById('divine-reflexes')!.rawId!, 14)]],
        ['archetipo, slug', 'Fighter', {}, [talento('champion-dedication', 2), talento(getFeatById('7wk6yVM3OJdc4LEU')!.id, 6)]], // Champion's Reaction
        ['archetipo, _id', 'Fighter', {}, [talento(getFeatById('champion-dedication')!.rawId!, 2), talento('7wk6yVM3OJdc4LEU', 6)]],
    ] as Array<[string, string, Partial<Character>, CharacterFeat[]]>)('Campione: la reazione usata nel round torna (%s)', async (_, classe, extra, feats) => {
        const scelte = { auraActive: true, blessingSelections: ['blessed-shield'], servitorTrait: 'angel' };
        const nuovo = pg(classe, 14, { ...extra, feats, championData: scelte });
        const usata = riaperto({ ...nuovo, championData: { ...nuovo.championData, reactionUsesThisRound: 1 } });
        expect(usata.championData).toEqual({ ...nuovo.championData, reactionUsesThisRound: 1 });
        for (const speso of [usata, riaperto(prepareCharacterUpdate({ ...usata, level: 1 }))]) {
            const dopo = await riposa(speso);
            expect(dopo.championData).toEqual(nuovo.championData);
            expect(riaperto(prepareCharacterUpdate({ ...dopo, level: 14 })).championData).toEqual(nuovo.championData);
        }
        expect((await riposa(nuovo)).championData).toEqual(nuovo.championData);
    });

    /** La condizione Occultato, messa dal pannello */
    const occulta = (c: Character) => setSituationToggle(c, 'self:condition:concealed', true);
    const occultato = (c: Character) => c.conditions.some(x => getConditionSlug(x.id) === 'concealed');

    // Unleash Psyche, Dark Archive: dura 2 round (4 con Twin Psyche), poi 2 round di recupero. La notte finisce l'una e l'altro
    describe.each([['prima classe', 'Psychic', {}], ['seconda classe', 'Fighter', { variantRules: { ...createEmptyCharacter().variantRules, dualClass: true }, secondaryClassId: getClassIdByName('Psychic')! }],
    ] as Array<[string, string, Partial<Character>]>)('Psichico: Psiche scatenata (%s)', (_, classe, extra) => {
        const psichico = (mente: string, feats: CharacterFeat[] = []) => pg(classe, 18, { ...extra, feats, psychicSubconsciousMind: mente });
        const calma = (c: Character) => [isPsycheUnleashed(c), canUnleashPsyche(c), getUnleashPsycheState(c)];
        const PRONTA = [false, true, { isActive: false, roundsRemaining: 0, roundsUntilRecover: 0 }];
        const turno = (c: Character, volte: number): Character => volte ? turno(decrementUnleashPsyche(c), volte - 1) : c;

        it.each([['slug', 'twin-psyche'], ['_id', getFeatById('twin-psyche')!.rawId!]])('scatenata o in recupero, al mattino è pronta, anche riaprendo e a un livello più basso (Twin Psyche, %s)', async (__, id) => {
            for (const [c, durata] of [[psichico('gathered-lore'), 2], [psichico('gathered-lore', [talento(id, 18)]), 4]] as const) {
                const scatenata = unleashPsyche(c);
                expect(getUnleashPsycheState(scatenata).roundsRemaining).toBe(durata);
                for (const passati of [0, 1, durata, durata + 1, durata + 2]) {
                    const speso = riaperto(turno(scatenata, passati));
                    for (const prima of [speso, riaperto(prepareCharacterUpdate({ ...speso, level: 1 }))]) {
                        expect(calma(await riposa(prima)), `${passati} turni, livello ${prima.level}`).toEqual(PRONTA);
                    }
                }
            }
        });

        it('l\'effetto della sua azione finisce con lei: Fade Into Daydreams e Calculate Threats', async () => {
            for (const [mente, azione] of [['wandering-reverie', 'fade-into-daydreams'], ['precise-discipline', 'calculate-threats']] as const) {
                const usata = applyPsycheAction(unleashPsyche(psichico(mente)), azione).character;
                expect(isPsycheActionActive(usata, azione)).toBe(true);
                // Anche se la Psiche è finita prima della notte
                for (const prima of [usata, turno(usata, 2), turno(usata, 4)]) {
                    expect(isPsycheActionActive(await riposa(riaperto(prima)), azione)).toBe(false);
                }
            }
        });

        it('le altre condizioni restano, e chi non l\'ha usata non si ritrova campi nuovi', async () => {
            expect(occultato(await riposa(occulta(psichico('gathered-lore'))))).toBe(true);
            const scatenata = unleashPsyche(psichico('wandering-reverie'));
            const stupefatto = riaperto({ ...scatenata, conditions: [{ id: 'stupefied', value: 2 }] });
            expect((await riposa(stupefatto)).conditions).toEqual(stupefatto.conditions);
            expect(await riposa(psichico('wandering-reverie'))).not.toHaveProperty('psychicUnleashPsyche');
        });
    });

    it('una mente inconscia rimasta da un cambio di classe non toglie l\'Occultato', async () => {
        expect(occultato(await riposa(occulta(pg('Fighter', 5, { psychicSubconsciousMind: 'wandering-reverie' }))))).toBe(true);
    });

    // Immortal Techniques, Player Core 2 p. 127: la prima volta in ogni round, PF temporanei fino all'inizio del turno dopo
    it.each([['slug', 'immortal-techniques'], ['_id', getFeatById('immortal-techniques')!.rawId!]])('Monaco: Immortal Techniques è di nuovo pronta e i suoi PF temporanei sono finiti (%s)', async (_, id) => {
        const nuovo = pg('Monk', 20, { feats: [talento(id, 20)] });
        const speso = riaperto(applyImmortalTechniques(nuovo));
        expect([speso.immortalTechniquesUsed, speso.hitPoints.temporary]).toEqual([true, 20]);
        const dopo = await riposa(speso);
        expect(dopo).not.toHaveProperty('immortalTechniquesUsed');
        expect(dopo.hitPoints.temporary).toBe(0);
        // Segnata «non usata» a mano: niente cambia
        expect((await riposa({ ...nuovo, immortalTechniquesUsed: false })).immortalTechniquesUsed).toBe(false);
    });

    it('chi non ha questi usi non si ritrova campi vuoti di altre classi', async () => {
        const dopo = await riposa(pg('Fighter', 5));
        for (const campo of ['necromancerData', 'runesmithData', 'psychicAmpTracking', 'exemplarIkons', 'wizardStaffNexus', 'barbarianBreathUsed', 'crafting',
            'wizardBondConservation', 'fighterReactionsUsed', 'immortalTechniquesUsed'] as const) {
            expect(dopo[campo], campo).toBeUndefined();
        }
    });

    it('non cambiano punti eroe, monete, munizioni e consumabili', async () => {
        const equipment = [
            { id: 'arrows', instanceId: 'frecce', name: 'Arrows', bulk: 0, quantity: 7 },
            { id: 'pozione', instanceId: 'pozione', name: 'Healing Potion (Minor)', bulk: 0, quantity: 2 },
        ];
        const c = pg('Fighter', 5, { heroPoints: 0, currency: { cp: 1, sp: 2, gp: 3, pp: 4 }, equipment } as Partial<Character>);
        const dopo = await riposa(c);
        expect(dopo.heroPoints).toBe(c.heroPoints);
        expect(dopo.currency).toEqual(c.currency);
        expect(dopo.equipment.map(e => [e.instanceId, e.quantity])).toEqual([['frecce', 7], ['pozione', 2]]);
    });

    it('Curare Ferite e Rifocalizzare non ridanno gli usi al giorno', async () => {
        const base = pg('Necromancer', 5, { manualSkillTraining: ['Medicine'] });
        const speso: Character = { ...senzaPunti(base), hitPoints: { ...base.hitPoints, current: 1 }, necromancerData: { consumeThrallUsed: true, thralls: [] } };
        expect((await cura(speso)).necromancerData?.consumeThrallUsed).toBe(true);
        expect((await premi(speso, 'short', /^Refocus$/i)).necromancerData?.consumeThrallUsed).toBe(true);
    });
});

describe('Riposo lungo: gli oggetti alchemici del giorno finiscono', () => {
    const elisir = () => getGear().find(g => g.level === 1 && g.traits.includes('elixir') && g.traits.includes('alchemical'))!;

    it('Alchimista di 5° con Intelligenza 10 e 3 oggetti: elenco vuoto, 4 posti; formule, progetti e oggetti comprati restano', async () => {
        const item = elisir();
        const progetto = { id: 'p1', name: item.name, targetValue: 30, progress: 10, daysSpent: 1, isFinished: false };
        const comprato = { id: item.id, instanceId: 'comprato', name: item.name, bulk: 0, quantity: 2 };
        const c = pg('Alchemist', 5, {
            formulas: [item.id], crafting: { dailyItems: [{ id: item.id, quantity: 3 }], projects: [progetto], herbalistPreparationsInWilderness: false },
            equipment: [comprato, { ...comprato, instanceId: 'rapido', quantity: 1, quickAlchemy: true }],
        } as Partial<Character>);
        const dopo = await riposa(c);
        expect(dopo.crafting).toEqual({ dailyItems: [], projects: [progetto], herbalistPreparationsInWilderness: false });
        expect(getAdvancedAlchemyRemainingSlots(dopo)).toBe(4);
        expect(dopo.formulas).toEqual(c.formulas);
        expect(dopo.equipment.filter(e => e.id === item.id).map(e => [e.instanceId, e.quantity, e.quickAlchemy])).toEqual([['comprato', 2, undefined]]);
    });

    it.each(['herbalist-dedication', 'poisoner-dedication', 'alchemist-dedication'])('vale anche per il Guerriero con %s', async dedizione => {
        const item = elisir();
        const c = pg('Fighter', 5, { feats: [talento(dedizione, 2)], crafting: { dailyItems: [{ id: item.id, quantity: 4 }], projects: [] } });
        expect((await riposa(c)).crafting?.dailyItems).toEqual([]);
    });
});

describe('Curare Ferite: l\'attesa', () => {
    const medico = (feats: CharacterFeat[] = [], level = 5) => {
        const c = pg('Fighter', level, { feats, manualSkillTraining: ['Medicine'] });
        return { ...c, hitPoints: { ...c.hitPoints, current: 1 } };
    };
    const recupero = (featId: string, level = 2): CharacterFeat => ({ featId, source: 'skill', slotType: 'skill', level });

    it('senza talento restano 50 minuti; dopo il riposo lungo non si aspetta', async () => {
        const curato = await cura(medico());
        expect(await attesa(curato)).toContain('50');
        const riposato = await riposa(curato);
        expect(await attesa(riposato)).toBeUndefined();
        await cura(riposato);
    });

    it('l\'orario dell\'ultima Rifocalizzazione resta', async () => {
        const c = { ...medico(), restCooldowns: { lastRefocusTime: 123, lastTreatWoundsTime: Date.now() } };
        expect((await riposa(c)).restCooldowns).toEqual({ lastRefocusTime: 123 });
    });

    it.each(['continual-recovery', 'c85a69mB1urW2Se2'])('Continual Recovery (%s): si può ripetere subito', async id => {
        const curato = await cura(medico([recupero(id)]));
        expect(await attesa(curato)).toBeUndefined();
        await cura(curato);
    });

    /** Orologio spostato indietro, o cura segnata da un altro dispositivo: l'ultima cura è `minuti` avanti (o indietro, se negativi) */
    const curatoTra = (c: Character, minuti: number): Character => ({ ...c, restCooldowns: { lastTreatWoundsTime: Date.now() + minuti * 60_000 } });

    it.each([3, 120])('l\'ultima cura risulta %i minuti avanti: vale come adesso, 50 minuti e non di più', async minuti => {
        expect((await attesa(curatoTra(medico(), minuti)))?.match(/\d+/)?.[0]).toBe('50');
        expect((await attesa(riaperto(curatoTra(medico(), minuti))))?.match(/\d+/)?.[0]).toBe('50');
    });

    it.each(['continual-recovery', 'c85a69mB1urW2Se2'].flatMap(id => [3, 120].map(minuti => [id, minuti] as const)))('Continual Recovery (%s) con l\'ultima cura %i minuti avanti: si cura subito', async (id, minuti) => {
        const c = curatoTra(medico([recupero(id)]), minuti);
        expect(await attesa(c)).toBeUndefined();
        await cura(c);
    });

    it('l\'attesa scorre: 20 minuti dopo ne restano 30, dopo 50 è finita', async () => {
        expect((await attesa(curatoTra(medico(), -20)))?.match(/\d+/)?.[0]).toBe('30');
        expect(await attesa(curatoTra(medico(), -50))).toBeUndefined();
    });

    it.each(['continual-recovery', 'c85a69mB1urW2Se2'])('Continual Recovery preso sopra il livello attuale (%s) non conta', async id => {
        expect(await attesa(await cura(medico([recupero(id, 6)])))).toContain('50');
    });
});

describe('Riposo lungo: Ferito', () => {
    const guerriero = (current: number | undefined, conditions: Character['conditions'], con = 10) => {
        const c = pg('Fighter', 5, { abilityScores: { ...createEmptyCharacter().abilityScores, con } });
        return prepareCharacterUpdate({ ...c, conditions, hitPoints: { ...c.hitPoints, current: current ?? c.hitPoints.max } });
    };
    const ferito = (c: Character) => c.conditions.find(x => x.id === 'wounded' || x.id === 'Yl48xTdMh3aeQYL2')?.value;

    it.each(['wounded', 'Yl48xTdMh3aeQYL2'])('Ferito 2 (%s) a PF pieni: tolto', async id => {
        const dopo = await riposa(guerriero(undefined, [{ id, value: 2 }]));
        expect(dopo.hitPoints.current).toBe(dopo.hitPoints.max);
        expect(ferito(dopo)).toBeUndefined();
    });

    it('da 1 PF con Costituzione 10 arriva a 6: ancora Ferito 2', async () => {
        const dopo = await riposa(guerriero(1, [{ id: 'wounded', value: 2 }]));
        expect(dopo.hitPoints.current).toBe(6);
        expect(ferito(dopo)).toBe(2);
    });

    it('è la notte a riportarlo al massimo: tolto', async () => {
        const pieno = guerriero(undefined, []).hitPoints.max;
        const dopo = await riposa(guerriero(pieno - 5, [{ id: 'wounded', value: 1 }]));
        expect(dopo.hitPoints.current).toBe(pieno);
        expect(ferito(dopo)).toBeUndefined();
    });

    it('conta il massimo dopo il ricalcolo, con Risucchiato già sceso di 1', async () => {
        // Risucchiato 2 → 1: il massimo risale di 5, i PF no; li riempie la cura della notte (5): al massimo e non più Ferito
        const pieno = await riposa(guerriero(undefined, [{ id: 'drained', value: 2 }, { id: 'wounded', value: 1 }]));
        expect(pieno.hitPoints.current).toBe(pieno.hitPoints.max);
        expect(ferito(pieno)).toBeUndefined();
        // Un PF sotto il massimo di prima: la cura della notte (5) non copre anche i 5 PF che il massimo riguadagna
        const c = guerriero(undefined, [{ id: 'drained', value: 2 }, { id: 'wounded', value: 1 }]);
        const sotto = await riposa({ ...c, hitPoints: { ...c.hitPoints, current: c.hitPoints.max - 1 } });
        expect(sotto.hitPoints.current).toBe(sotto.hitPoints.max - 1);
        expect(ferito(sotto)).toBe(1);
    });
});
