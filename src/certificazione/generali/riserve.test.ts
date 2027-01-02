import { afterEach, expect, it, vi } from 'vitest';
import { createEmptyCharacter, migrateCharacter, type Character, type RestrictedSlot } from '../../types/character';
import { getClassIdByName } from '../../data/classMetadata';
import { getClasses, getFeats, getSpells } from '../../data/pf2e-loader';
import { getInnateSpellSource, getSpellSelections, type InnateSpellFilter } from '../../data/innateSpellSources';
import { applyBardStudiousCapacity } from '../../utils/bardFeatEffects';
import { applyWizardBondResources } from '../../utils/wizardBond';
import { applySorcererFreeCasts } from '../../utils/sorcererEvolutions';
import { applyOracleResources } from '../../utils/oracleExtras';
import { setResources } from '../../utils/classResources';
import { updateFocusPool, processInnateSpells } from '../../utils/recalcSpells';
import { calculateMaxFocusPoints, getFocusSources } from '../../utils/focusCalculator';
import { withFocusPoints } from '../../utils/focusRecovery';
import { innateRowKey, spendInnateUse } from '../../utils/innateRows';
import { updateSpellSlotsForLevel } from '../../utils/spellcastingInitializer';
import { carryDormantSlotUses } from '../../utils/classSpellExtras';
import { armBarSpellshape, consumeArmedSpellshape, getAvailableBarSpellshapes, getSpellshapeUses, SPELLSHAPE_FREQUENCY } from '../../utils/spellshapeBar';
import { getTrueHypercognitionActions, getAvailableTrueHypercognitionActions, useTrueHypercognitionAction } from '../../utils/trueHypercognition';
import { hasToughToKill, setToughToKillUsed } from '../../utils/guardianToughToKill';
import { hasImmortalTechniques } from '../../utils/monkSimpleFeats';
import { applyImmortalTechniques } from '../../utils/monkImmortalTechniques';
import { RUNESMITH_RUNES } from '../../data/runesmithRunes';
import { hasLivingLexicon } from '../../utils/runesmithSimpleFeats';
import { canSwapLexiconRune, swapLexiconRune } from '../../utils/runesmithRunes';
import { applyPoisonWeapon, getPoisonWeaponMax, getPoisonWeaponRemaining, hasInspiredStratagem, getStratagemAllies,
    getStratagemUsed, setStratagemAllies, setStratagemUsed } from '../../utils/rogueDailyResources';
import { grezzi } from '../dati/grezzi';
import { verifica } from './noti';

// Estensione di K5 e resourceLevelChanges. Si entra direttamente nel passo che
// proietta ciascuna risorsa. Ricarica = JSON e migrazione, nessun riposo.
const ricarica = (c: Character) => migrateCharacter(JSON.parse(JSON.stringify(c)));
const magico = (base: Character): Character => ({ ...base, spellcasting: {
    tradition: 'arcane', spellcastingType: 'prepared', keyAbility: 'int',
    proficiency: 'trained', spellSlots: {}, knownSpells: [],
} });
const lettori = {
    Wizard: applyWizardBondResources, Bard: applyBardStudiousCapacity,
    Sorcerer: applySorcererFreeCasts, Oracle: applyOracleResources,
};
const contatori = {
    Wizard: ['linked-focus', 'scroll-adept', 'infinite-possibilities'],
    Sorcerer: ['greater-vital-evolution', 'greater-physical-evolution', 'occult-evolution', 'bloodline-conduit'],
    Oracle: ['divine-effusion', 'forestall-curse'], Bard: ['studious-capacity'],
};
// Confronto bidirezionale, inclusi duplicati e righe consumate fino a zero.
type Riga = [chiave: string, massimo: number, usati: number];
function confronto(id: string, prima: Riga[], dopo: Riga[]) {
    const firme = (righe: Riga[]) => righe.map(r => JSON.stringify(r)).sort().join(' ');
    return firme(prima) === firme(dopo) ? [] : [id + ' [chiave, massimo, spesi] ' + firme(prima) + ' → ' + firme(dopo)];
}
function scelta(spells: ReturnType<typeof getSpells>, f: InnateSpellFilter = {}) {
    return spells.find(s => (!f.spellIds?.length || f.spellIds.includes(s.id))
        && !f.excludeSpellIds?.includes(s.id) && (f.rank === undefined || s.rank === f.rank)
        && (!f.maxRank || (s.rank > 0 && s.rank <= f.maxRank)) && (!f.rarity || f.rarity === s.rarity)
        && (!f.traditions || f.traditions.some(t => s.traditions.includes(t))))?.id;
}

afterEach(() => { vi.restoreAllMocks(); });
it('ricaricare a massimo zero conserva la spesa per ogni forma di riserva', () => {
    vi.spyOn(console, 'log').mockImplementation(() => undefined);
    const base = magico({ ...createEmptyCharacter(), level: 20 });
    const errori: string[] = [];
    const prove = { focus: 0, innati: 0, risorse: 0, slot: 0, vincolati: 0, plasmaggi: 0, veleni: 0, altriUsi: 0 };
    const spells = [...getSpells()].sort((a, b) => a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
    const talenti = new Map(grezzi('feats').map(v => [v._id, v]));
    function verificaSpesa(id: string, basso: number, alto: number) {
        if (basso !== 0 || alto !== 0) errori.push(id + ' disponibile sotto/dopo ' + basso + '/' + alto);
    }
    // Questi contatori si salvano fuori da customResources. Un uso disponibile
    // al livello alto, esaurito dal comando, non ricompare alla riapertura.
    function uso(nome: string, c: Character, spendi: (a: Character) => Character, disponibile: (a: Character) => boolean,
        stato: (a: Character) => Riga) {
        expect(disponibile(c), nome).toBe(true);
        const spesa = spendi(c);
        expect(disponibile(spesa), nome).toBe(false);
        const basso = ricarica({ ...spesa, level: 1 });
        const alto = { ...basso, level: 20 };
        verificaSpesa(nome, Number(disponibile(basso)), Number(disponibile(alto)));
        errori.push(...confronto(nome, [stato(spesa)], [stato(alto)]));
        expect(disponibile({ ...c, level: 1 }), nome).toBe(false);
        expect(disponibile({ ...ricarica({ ...c, level: 1 }), level: 20 }), nome).toBe(true);
        prove.altriUsi++;
    }
    uso('tough-to-kill', { ...base, classId: getClassIdByName('Guardian')! },
        c => setToughToKillUsed(c, true), c => hasToughToKill(c) && !c.toughToKillUsed,
        c => ['tough-to-kill', Number(hasToughToKill(c)), Number(c.toughToKillUsed)]);
    for (const f of getFeats()) {
        const fonte = talenti.get(f.rawId ?? '');
        const livello = (fonte?.system.level as { value: number } | undefined)?.value ?? 0;
        if (!fonte || livello <= 1 || livello > 20) continue;
        const id = fonte.file;
        const feat = { featId: fonte._id, source: 'class' as const, level: livello, customSlot: true };
        const dominio = id === 'blessing-of-the-sun-gods';
        const solo = { ...base, feats: [dominio ? { ...feat, choiceMap: { sunGodsDomain: 'moon' } } : feat] };
        // Il piano consente un solo talento per volta. Si provano anche le fonti
        // prive di un ActiveEffectLike nel JSON (punto implicito nello spell).
        const max = calculateMaxFocusPoints(solo);
        if (dominio) expect(max).toBe(1);
        if (max) {
            const piena = updateFocusPool(solo);
            prove.focus++;
            const spesa = updateFocusPool({ ...piena, spellcasting: withFocusPoints(piena.spellcasting!, 0) });
            const basso = ricarica(updateFocusPool({ ...spesa, level: 1 }));
            const ripresa = updateFocusPool({ ...basso, level: 20 });
            const alto = ripresa.spellcasting!.focusPool!;
            const focus = (c: Character): Riga => {
                const p = c.spellcasting!.focusPool!;
                return [JSON.stringify(getFocusSources(c)), p.max, p.max - p.current];
            };
            errori.push(...confronto(id, [focus(spesa)], [focus(ripresa)]));
            if (dominio) {
                const copia = structuredClone(basso);
                delete copia.spellcasting!.focusPool!.dormantCurrent;
                const ricaricato = updateFocusPool({ ...copia, level: 20 });
                verificaSpesa('ricarica indebita', 0, ricaricato.spellcasting!.focusPool!.current);
                expect(() => verifica('riserve', errori)).toThrow('ricarica indebita');
                errori.pop();
            }
            verificaSpesa('focus ' + id, basso.spellcasting!.focusPool!.max, alto.current);
            if (!alto.max || max !== alto.max || piena.spellcasting!.focusPool!.current !== max) errori.push(id + ' capienza focus');
        }
        const innato = getInnateSpellSource(fonte._id);
        if (innato) {
            const picks = getSpellSelections(fonte._id, solo).map(s => [s.key, scelta(spells, s.filter)]);
            const singolo = innato.spellSelection && scelta(spells, innato.spellSelection.filter);
            const c = processInnateSpells({ ...solo, feats: [{ ...feat, choiceMap: Object.fromEntries(picks),
                ...(singolo && { choices: [singolo] }) }] });
            const righe = c.spellcasting!.innateSpells ?? [];
            for (const r of righe) {
                if (!(r.maxUses > 0 && r.maxUses < 999)) continue;
                prove.innati++;
                const key = innateRowKey(r);
                let spese = righe;
                for (let i = 0; i < r.maxUses; i++) spese = spendInnateUse(spese, key);
                const basso = ricarica(processInnateSpells({ ...c, level: 1, spellcasting: { ...c.spellcasting!, innateSpells: spese } }));
                const alto = processInnateSpells({ ...basso, level: 20 });
                const innati = (rows: typeof righe): Riga[] => rows.map(t => [innateRowKey(t), t.maxUses, t.maxUses - t.uses]);
                errori.push(...confronto(id, innati(spese), innati(alto.spellcasting!.innateSpells ?? [])));
                const cerca = (a: Character) => a.spellcasting!.innateSpells?.find(t => innateRowKey(t) === key);
                verificaSpesa('innato ' + id + ' ' + key, cerca(basso)?.maxUses ?? 0, cerca(alto)?.uses ?? -1);
            }
        }
        for (const classe of Object.keys(contatori) as (keyof typeof contatori)[]) {
            if (!contatori[classe].includes(id)) continue;
            const pg = {
                ...solo, classId: getClassIdByName(classe)!,
                // Evoluzione Occulta richiede un lignaggio che conceda incantesimi occulti.
                ...(id === 'occult-evolution' && { classSpecializationId: 'bloodline_aberrant' }),
            };
            const leggi = (a: Character) => lettori[classe](a, () => pg);
            const iniziale = leggi(pg);
            const riga = (c: Character) => c.customResources.find(r => r.id.endsWith(id));
            const riserva = riga(iniziale);
            expect(riserva, id).toBeDefined();
            expect(riserva!.current, id).toBeGreaterThan(0);
            const speso = setResources(iniziale, iniziale.customResources.map(r => ({ ...r, current: 0 })), () => true);
            const basso = ricarica(leggi({ ...speso, level: 1 }));
            const alto = leggi({ ...basso, level: 20 });
            const risorse = (c: Character): Riga[] => c.customResources.map(r => [r.id, r.max, r.max - r.current]);
            errori.push(...confronto(id, risorse(speso), risorse(alto)));
            verificaSpesa(id, riga(basso)?.max ?? 0, riga(alto)?.current ?? -1);
            prove.risorse++;
        }
        if (Object.prototype.hasOwnProperty.call(SPELLSHAPE_FREQUENCY, f.id)) {
            const spesa = consumeArmedSpellshape(armBarSpellshape(solo, f.id));
            const basso = ricarica({ ...spesa, level: 1 });
            const presente = (c: Character) => getAvailableBarSpellshapes(c).some(s => s.id === f.id);
            const alto = { ...basso, level: 20 };
            verificaSpesa(id, Number(presente(basso)), presente(alto) ? 1 - getSpellshapeUses(alto, f.id) : -1);
            const plasmaggi = (c: Character): Riga[] => getAvailableBarSpellshapes(c).map(s => [s.id, 1, getSpellshapeUses(c, s.id)]);
            errori.push(...confronto(id, plasmaggi(spesa), plasmaggi(alto)));
            prove.plasmaggi++;
        }
        if (id === 'true-hypercognition') uso(id, solo, c => useTrueHypercognitionAction(c, 1),
            c => getAvailableTrueHypercognitionActions(c).includes(1),
            c => [id + '/' + getAvailableTrueHypercognitionActions(c).join(','), getTrueHypercognitionActions(c),
                c.dailyFeatUses?.trueHypercognition?.actionsUsed.length ?? 0]);
        if (id === 'inspired-stratagem') uso(id, setStratagemAllies(solo, 1), c => setStratagemUsed(c, 1),
            c => hasInspiredStratagem(c) && getStratagemAllies(c) > getStratagemUsed(c),
            c => [id, getStratagemAllies(c), getStratagemUsed(c)]);
        if (id === 'immortal-techniques') uso(id, solo, applyImmortalTechniques,
            c => hasImmortalTechniques(c) && !c.immortalTechniquesUsed,
            c => [id, Number(hasImmortalTechniques(c)), Number(c.immortalTechniquesUsed)]);
        if (id === 'living-lexicon') {
            const a = RUNESMITH_RUNES[0];
            const b = RUNESMITH_RUNES.find(r => r.level === a.level && r.name !== a.name)!;
            uso(id, { ...solo, classId: getClassIdByName('Runesmith')!,
                runesmithData: { repertoire: [{ name: a.name, level: a.level }], etched: [] } },
            c => swapLexiconRune(c, a.name, b.id), canSwapLexiconRune,
            c => [id + '/' + JSON.stringify(c.runesmithData?.repertoire), Number(hasLivingLexicon(c)), Number(c.runesmithData?.lexiconSwapUsed)]);
        }
        if (['poison-weapon', 'poisoned-sticks-and-stones'].includes(id)) {
            const spesa = applyPoisonWeapon(solo);
            const basso = ricarica({ ...spesa, level: 1 });
            const veleno = (c: Character): Riga => [id, getPoisonWeaponMax(c), c.roguePoisonWeaponUsed ?? 0];
            errori.push(...confronto(id, [veleno(spesa)], [veleno({ ...basso, level: 20 })]));
            verificaSpesa(id, getPoisonWeaponRemaining(basso), getPoisonWeaponRemaining({ ...basso, level: 20 }) - 19);
            prove.veleni++;
        }
    }

    // Tutte le tabelle di classe: un uso per grado che scompare al 1°.
    let parziali = 0;
    for (const classe of getClasses()) {
        const alto = updateSpellSlotsForLevel({ ...base, classId: classe.id });
        const slot = alto.spellcasting!.spellSlots;
        const spesi = Object.fromEntries(Object.entries(slot).map(([k, v]) => [k, { ...v, used: v.max }]));
        const basso = ricarica(updateSpellSlotsForLevel({ ...alto, level: 1, spellcasting: { ...alto.spellcasting!, spellSlots: spesi } }));
        const su = updateSpellSlotsForLevel({ ...basso, level: 20 });
        const normali = (mappa: typeof slot): Riga[] => Object.entries(mappa).map(([k, v]) => [k, v.max, v.used]);
        errori.push(...confronto(classe.name, normali(spesi), normali(su.spellcasting!.spellSlots)));
        if (slot[3]?.max > 1) {
            const parte = { ...slot, 3: { ...slot[3], used: 1 } };
            const giu = ricarica(updateSpellSlotsForLevel({ ...alto, level: 1, spellcasting: { ...alto.spellcasting!, spellSlots: parte } }));
            expect(giu.spellcasting!.spellSlots[3]?.max ?? 0).toBe(0);
            const ritorno = updateSpellSlotsForLevel({ ...giu, level: 20 });
            errori.push(...confronto(classe.name + ' parziale', normali(parte), normali(ritorno.spellcasting!.spellSlots)));
            parziali++;
        }
        for (const [k, s] of Object.entries(slot)) {
            if (+k < 2 || !s.max) continue;
            const finale = su.spellcasting!.spellSlots[+k];
            verificaSpesa(classe.name + ' ' + k, basso.spellcasting!.spellSlots[+k]?.max ?? 0, finale ? finale.max - finale.used : -1);
            prove.slot++;
        }
    }
    const fonti: RestrictedSlot['source'][] = ['conjurer-of-corpses', 'unholy-resurrection', 'conscious-spell-specialization',
        'master-summoner', 'sorcerer-divine-evolution', 'sorcerer-primal-evolution', 'oracle-gifted-power', 'spell-mastery'];
    for (const source of fonti) {
        const ranghi = ['conscious-spell-specialization', 'spell-mastery'].includes(source) ? [2, 3] : [2];
        const righe = ranghi.map(rank => ({ source, rank, max: 1, used: 1, allowed: [] }));
        const basso = ricarica(carryDormantSlotUses({ ...base.spellcasting!, restrictedSlots: righe }, { ...base, level: 1 }));
        const su = carryDormantSlotUses(basso.spellcasting, { ...base, spellcasting: { ...base.spellcasting!,
            restrictedSlots: righe.map(r => ({ ...r, used: 0 })) } });
        const vincolati = (slots: RestrictedSlot[]): Riga[] => slots.map(r => [r.source + '/' + r.rank, r.max, r.used]);
        errori.push(...confronto(source, vincolati(righe), vincolati(su.spellcasting!.restrictedSlots ?? [])));
        expect(basso.spellcasting!.restrictedSlots ?? [], source).toEqual([]);
        prove.vincolati += righe.length;
    }
    console.info('Cicli', prove, 'parziali', parziali);
    expect(parziali).toBeGreaterThanOrEqual(12);
    expect(prove.slot).toBeGreaterThanOrEqual(105);
    expect(prove.vincolati).toBe(10);
    expect(prove.risorse).toBe(Object.values(contatori).flat().length);
    expect(prove.plasmaggi).toBe(Object.keys(SPELLSHAPE_FREQUENCY).length);
    expect(Math.min(...Object.values(prove))).toBeGreaterThan(0);
    expect(prove.altriUsi).toBe(5);
    expect(prove.focus).toBeGreaterThanOrEqual(110);
    expect(prove.innati).toBeGreaterThanOrEqual(419);
    verifica('riserve', errori);
}, 60_000);
