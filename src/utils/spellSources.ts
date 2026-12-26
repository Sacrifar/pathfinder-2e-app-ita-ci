/**
 * Fonti di incantesimi del personaggio, derivate (mai salvate): ogni fonte porta la SUA tradizione, la SUA caratteristica
 * e la SUA competenza di attacco/CD.
 *
 * Regola (Player Core p.403, "Spell Attack Rolls": con incantesimi da più fonti o tradizioni la caratteristica e anche il
 * grado di competenza possono variare da un incantesimo all'altro; p.298, "Focus Spells": avere Punti Focus da più fonti non
 * cambia la tradizione degli incantesimi, e si usa la caratteristica della fonte che concede l'incantesimo di focalizzazione).
 * `character.spellcasting.tradition/keyAbility/proficiency` è invece UN solo blocco: qui vale solo per la fonte "di classe"
 * (o dedica-blocco), non per le altre fonti che non hanno slot propri (focus di dedica/talento, innati).
 *
 * Grado di una fonte (modello «una statistica base unica», decisione del coordinatore 2026-11-19, come Foundry): la competenza in attacco e CD degli
 * incantesimi è UNA statistica del personaggio, qualunque sia la tradizione (`getSpellBaseProficiency`: massimo tra classe, dediche, apparizione, innato
 * se ci sono innati, e i talenti con `subfeatures.proficiencies.spellcasting.rank`). Ogni voce (classe, dedica, apparizione, devozione, focus-feat, innato)
 * prende il massimo tra il proprio grado e la base; devozione e talento focus partono addestrati (o come dice il loro talento). La tradizione di una fonte
 * resta per l'etichetta e l'elenco, la caratteristica è la sua. Righe: Player Core 1 22951-22954 e 31019-31024 (nessuna tradizione); Foundry
 * `item/spellcasting-entry/document.ts:167-171`, `actor/creature/document.ts:435-437`, `item/feat/document.ts:171-174`, migrazione 884.
 * Unica eccezione, applicata dopo e solo alle fonti di quella tradizione: il «Set Proficiency» del Custom Pack per tradizione (SR19). Perfect Ki alza la base
 * come ogni altro talento (rank 2 / 2 / 3).
 */

import type { AbilityName, Character, Proficiency } from '../types/character';
import { DEVOTION_SPELL_SOURCES } from '../data/devotionSpellSources';
import { getFeatById, getSpellById } from '../data/pf2e-loader';
import { isSpellcasterClass } from '../data/spellSlotProgression';
import { activeSecondClassView, hasClassFeatureOf } from './classFeatureOf';
import { isVindicator } from './rangerHuntersEdge';
import { getClassIdByName, getClassNameById } from '../data/classMetadata';
import { getFocusOnlyClassCasting } from '../data/focusOnlyClassCasting';
import { getSpellcastingProficiencyAtLevel, proficiencyLevelToName } from '../data/classProgressions';
import { ARCHETYPE_SPELL_FEATS, getArchetypeCasting, getArchetypeFeatFocusGrants, getFeatSpellcastingRank, getNonMonkQiTradition, getStudentOfPerfectionSpellIds, hasQiSpells, hasWardenSpells, withQiTraditionInUse, QI_SPELL_FEATS } from './archetypeSpellFeats';
import { getInnateBaseProficiency, getInnateSpellProficiency } from './innateSpellStats';import { getCustomSpellRankForTradition } from './customEffects';
import { getEffectiveFeats } from './featSlotUsage';
import { getSecondaryCasterClassId } from './secondaryClassView';

export type SpellTradition = 'arcane' | 'divine' | 'occult' | 'primal';
export type SpellSourceKind = 'class' | 'secondary-class' | 'archetype' | 'apparition' | 'devotion' | 'focus-feat' | 'innate';

export interface SpellSourceStats {
    /** `class`, `archetype:<slug>`, `apparition`, `devotion:<feat slug>`, `focus-feat:<feat>`, `innate:<tradition>:<caratteristica>` */
    id: string;
    kind: SpellSourceKind;
    tradition: SpellTradition;
    keyAbility: AbilityName;
    proficiency: Proficiency;
    /** Incantesimi di focalizzazione concessi da questa fonte (devozione e talenti focus con tradizione propria). */
    focusSpellIds?: string[];
}

const ORDER: Proficiency[] = ['untrained', 'trained', 'expert', 'master', 'legendary'];
const maxProf = (a: Proficiency, b: Proficiency): Proficiency => (ORDER.indexOf(a) >= ORDER.indexOf(b) ? a : b);

const DEF_BY_FEAT = new Map(ARCHETYPE_SPELL_FEATS.map(d => [d.feat, d]));

/**
 * Classi con soli incantesimi di focalizzazione (stessa lista di FOCUS_ONLY_CLASS_CASTING, src/data/focusOnlyClassCasting.ts) il cui blocco è davvero una fonte:
 * Campione sempre (ha sempre il suo incantesimo devozione), Monaco solo con un incantesimo qi (B376/B417), Ranger solo con un
 * incantesimo del guardiano (SR8b). Per ogni altra classe `false`.
 */
export function hasFocusOnlyClassSource(character: Character): boolean {
    if (!character.classId) return false;
    if (character.classId === getClassIdByName('Champion')) return true;
    if (character.classId === getClassIdByName('Monk')) return hasQiSpells(character);
    if (character.classId === getClassIdByName('Ranger')) return hasWardenSpells(character);
    return false;
}

/**
 * Dual Class: the character as the focus-only class that owns the single block sees it: the character (first class), or the view of a
 * focus-only second class when the first class casts no spells of its own. `undefined` without either.
 */
export function focusOnlyClassView(character: Character): Character | undefined {
    if (hasFocusOnlyClassSource(character)) return character;
    if (character.classId && isSpellcasterClass(character.classId)) return undefined;
    const second = activeSecondClassView(character);
    return second && hasFocusOnlyClassSource(second) ? second : undefined;
}

/** Class values for the shared block, its baseline and the class source beside a dedication. */
export function focusOnlyCasting(character: Character) {
    const owner = focusOnlyClassView(character);
    if (!owner?.classId) return undefined;
    const name = getClassNameById(owner.classId) ?? '';
    const casting = getFocusOnlyClassCasting(withQiTraditionInUse(owner), name);
    return casting && name === 'Ranger' && isVindicator(owner) ? { ...casting, tradition: 'divine' as const } : casting;
}

/**
 * Dual Class (Gamemastery Guide p. 193): a focus-only second class has no spell block of its own. Its source comes from the class tables
 * and owns the focus spells of that class (the spell's class trait; Vindicator's Mark has none), as the first class's block does.
 */
function focusOnlySecondClassSource(character: Character): SpellSourceStats | undefined {
    const view = activeSecondClassView(character);
    if (!view?.classId) return undefined;
    const own = focusOnlyClassSourceBesideDedication(view);
    if (!own) return undefined;
    return { ...own, id: 'secondary-class', kind: 'secondary-class', focusSpellIds: secondClassFocusSpellIds(character, view) };
}

const classTraitOf = (view: Character | undefined): string => (view?.classId ? getClassNameById(view.classId)?.toLowerCase() : '') ?? '';

/**
 * The second class's focus spells in the shared list: those with its trait, and those a feat of the class (or Vindication) gives
 * without it (Deity's Domain, Domain Acumen: domain spells). `view` is the second class's view.
 */
function secondClassFocusSpellIds(character: Character, view: Character): string[] {
    const trait = classTraitOf(view);
    const classFeats = new Set(getEffectiveFeats(view).map(f => getFeatById(f.featId)).filter(f => f?.traits?.includes(trait)).map(f => f!.name));
    const mine = new Set(getArchetypeFeatFocusGrants(view).filter(g => g.feat === 'Vindication' || classFeats.has(g.feat)).map(g => g.spellId));
    const perfection = getStudentOfPerfectionSpellIds(character); // qi spells, but of the archetype: their own occult source
    return (character.spellcasting?.focusSpells ?? []).filter(id => !perfection.has(id) && (mine.has(id) || getSpellById(id)?.traits?.includes(trait)));
}

/**
 * A Champion (or a Monk with qi / a Ranger with warden spells) with a caster dedication: the single block holds the dedication, so
 * the class source is rebuilt from the class table and the class progression rank (Champion Expertise, etc.), not read from the block.
 */
function focusOnlyClassSourceBesideDedication(character: Character): SpellSourceStats | undefined {
    if (!character.classId || !hasFocusOnlyClassSource(character)) return undefined;
    const values = focusOnlyCasting(character);
    if (!values) return undefined;
    const rank = getSpellcastingProficiencyAtLevel(character.classId, character.level || 1, character.classSpecializationId as string | undefined);
    return { id: 'class', kind: 'class', ...values, proficiency: rank === undefined ? 'trained' : proficiencyLevelToName(rank) };
}

function hasClassSource(character: Character): boolean {
    const sc = character.spellcasting;
    if (!sc || !character.classId) return false;
    if (sc.archetypeCasting) return false; // il blocco appartiene a una dedica (vedi sotto)
    if (Object.keys(sc.spellSlots || {}).length > 0) return true;
    return hasFocusOnlyClassSource(character);
}

/**
 * Fonti di devozione / talento focus. Le voci del registro con `followsClassCasting` (compositions del Bardo, dediche che dicono
 * "stessa tradizione dei tuoi incantesimi") non hanno numeri propri: prendono tradizione, caratteristica e grado della fonte di classe
 * (o, in mancanza, del blocco di dedica) già presente in `base`; se il personaggio non ne ha nessuna restano i valori fissi del registro.
 */
function devotionSourcesOf(character: Character, base: SpellSourceStats[]): SpellSourceStats[] {
    const out: SpellSourceStats[] = [];
    const level = character.level || 1;
    // A Dedication hand-picked in an archetype slot with Free Archetype off (or what it grants) is shown as "Inactive": no source
    for (const feat of getEffectiveFeats(character)) {
        if ((feat.level ?? 1) > level) continue;
        let source = DEVOTION_SPELL_SOURCES[feat.featId];
        if (!source) {
            const data = getFeatById(feat.featId);
            if (data) source = DEVOTION_SPELL_SOURCES[data.id];
        }
        const grant = source?.devotionSpell;
        if (!source || !grant) continue;
        const id = `devotion:${source.featId}`;
        const existing = out.find(s => s.id === id);
        if (existing) { existing.focusSpellIds!.push(grant.spellId); continue; }
        const follow = source.followsClassCasting ? followedSourceOf(base, character, getFeatById(feat.featId)?.traits) : undefined;
        out.push({
            id, kind: 'devotion', focusSpellIds: [grant.spellId],
            tradition: follow?.tradition ?? grant.tradition,
            keyAbility: follow?.keyAbility ?? grant.keyAbility,
            proficiency: follow?.proficiency ?? 'trained',
        });
    }
    return out;
}

function focusFeatSourcesOf(character: Character, base: SpellSourceStats[]): SpellSourceStats[] {
    const out: SpellSourceStats[] = [];
    const traitsOf = (name: string) => getEffectiveFeats(character).map(f => getFeatById(f.featId)).find(f => f?.name === name)?.traits;
    for (const g of getArchetypeFeatFocusGrants(character)) {
        const def = DEF_BY_FEAT.get(g.feat);
        // I qi spell di un non-Monaco (Monk Dedication + Basic Kata, Bullet Dancer, Student of Perfection) hanno la loro fonte, Saggezza,
        // qualunque sia la sua classe (SR8b/SR8c); il Monaco li legge dalla classe (getNonMonkQiTradition), salvo quello di Student of
        // Perfection, occulto qualunque sia la sua scelta
        const isQi = !!g.spellId && QI_SPELL_FEATS.has(g.feat);
        const nonMonk = isQi ? getNonMonkQiTradition(character) : undefined;
        const qiTradition = nonMonk ?? (isQi && g.studentOfPerfection ? 'occult' : undefined);
        if (g.spellId && qiTradition) {
            const qiId = nonMonk ? 'focus-feat:Qi Spells' : 'focus-feat:Student of Perfection';
            const qi = out.find(s => s.id === qiId);
            if (qi) { if (!qi.focusSpellIds!.includes(g.spellId)) qi.focusSpellIds!.push(g.spellId); }
            else out.push({ id: qiId, kind: 'focus-feat', tradition: qiTradition, keyAbility: 'wis', proficiency: 'trained', focusSpellIds: [g.spellId] });
            continue;
        }
        // Gli incantesimi di un archetipo multiclasse (malefici, legame, ordine, stirpe…): tradizione e caratteristica dell'archetipo,
        // anche accanto a una classe incantatrice («witch spells of your patron's tradition», «druid archetype spells… Wisdom»)
        const casting = g.archetype ? getArchetypeCasting(character, g.archetype) : undefined;
        if (g.spellId && casting) {
            const archetypeId = `focus-feat:archetype:${g.archetype}`;
            const same = out.find(s => s.id === archetypeId);
            if (same) { if (!same.focusSpellIds!.includes(g.spellId)) same.focusSpellIds!.push(g.spellId); }
            else out.push({ id: archetypeId, kind: 'focus-feat', tradition: casting.tradition, keyAbility: casting.keyAbility, proficiency: casting.proficiency, focusSpellIds: [g.spellId] });
            continue;
        }
        // Solo i talenti che dichiarano una tradizione propria: gli altri (Qi Spells, Arcane School Spell...) seguono la loro dedica o la classe
        if (!def?.tradition || !g.spellId) continue;
        // SR8b: i talenti che dichiarano la tradizione ma non attributo né grado (guardiano del Ranger, Advanced Elemental Spell) seguono la fonte di classe
        const only = typeof def.followsClassCasting === 'string' ? def.followsClassCasting : undefined;
        const follow = def.followsClassCasting && (!only || hasClassFeatureOf(character, only)) ? followedSourceOf(base, character, traitsOf(g.feat)) : undefined;
        const id = `focus-feat:${g.feat}`;
        const existing = out.find(s => s.id === id);
        if (existing) { if (!existing.focusSpellIds!.includes(g.spellId)) existing.focusSpellIds!.push(g.spellId); continue; }
        out.push({
            id, kind: 'focus-feat', focusSpellIds: [g.spellId],
            tradition: follow?.tradition ?? def.tradition,
            keyAbility: follow?.keyAbility ?? def.keyAbility ?? 'cha',
            proficiency: follow?.proficiency ?? 'trained',
        });
    }
    return out;
}

function innateSourcesOf(character: Character): SpellSourceStats[] {
    const sc = character.spellcasting;
    const innate = sc?.innateSpells ?? [];
    if (innate.length === 0) return [];
    const proficiency = getInnateSpellProficiency(character);
    const out: SpellSourceStats[] = [];
    for (const sp of innate) {
        const tradition: SpellTradition = sp.tradition ?? sc?.tradition ?? 'arcane';
        const keyAbility: AbilityName = sp.keyAbility ?? 'cha';
        const id = `innate:${tradition}:${keyAbility}`;
        if (!out.some(s => s.id === id)) out.push({ id, kind: 'innate', tradition, keyAbility, proficiency });
    }
    return out;
}

/** Le fonti con una voce di incantesimi propria (classe, dedica, apparizione): quelle che fissano il grado del personaggio. */
function castingSourcesOf(character: Character): SpellSourceStats[] {
    const sc = character.spellcasting;
    const sources: SpellSourceStats[] = [];
    if (sc) {
        if (hasClassSource(character)) {
            sources.push({ id: 'class', kind: 'class', tradition: sc.tradition, keyAbility: sc.keyAbility, proficiency: sc.proficiency });
        } else if (sc.archetypeCasting) {
            // SR8c (c): the block belongs to a caster dedication, but a focus-only class with its own source keeps it as a source of its own
            const own = focusOnlyClassSourceBesideDedication(character);
            if (own) sources.push(own);
            sources.push({ id: `archetype:${sc.archetypeCasting}`, kind: 'archetype', tradition: sc.tradition, keyAbility: sc.keyAbility, proficiency: sc.proficiency });
        }
        const entries = [...(sc.archetypeEntry ? [sc.archetypeEntry] : []), ...(sc.archetypeEntries ?? [])];
        for (const e of entries) {
            sources.push({ id: `archetype:${e.archetypeSlug || e.archetype}`, kind: 'archetype', tradition: e.tradition, keyAbility: e.keyAbility, proficiency: e.proficiency });
        }
        if (sc.apparitionEntry) {
            const e = sc.apparitionEntry;
            sources.push({ id: 'apparition', kind: 'apparition', tradition: e.tradition, keyAbility: e.keyAbility, proficiency: e.proficiency });
        }
    }
    // Dual Class (Gamemastery Guide p. 192): the second class is a source of its own, with its tradition, attribute and rank; the focus
    // spells it added to the shared list use its numbers. Its Animist apparitions too, when the Animist is the second class
    const second = character.secondarySpellcasting;
    if (second && getSecondaryCasterClassId(character)) {
        const view = activeSecondClassView(character);
        const own = [...new Set([...(second.classFocusSpells ?? []), ...(view ? secondClassFocusSpellIds(character, view) : [])])];
        sources.push({
            id: 'secondary-class', kind: 'secondary-class', tradition: second.tradition, keyAbility: second.keyAbility, proficiency: second.proficiency,
            ...(own.length ? { focusSpellIds: own } : {}),
        });
        const e = second.apparitionEntry;
        if (e && !sources.some(s => s.id === 'apparition')) {
            sources.push({ id: 'apparition', kind: 'apparition', tradition: e.tradition, keyAbility: e.keyAbility, proficiency: e.proficiency });
        }
    }
    const focusOnlySecond = getSecondaryCasterClassId(character) ? undefined : focusOnlySecondClassSource(character);
    if (focusOnlySecond) sources.push(focusOnlySecond);
    return sources;
}

/**
 * The class source a "same tradition as your spells" grant follows: for a feat of the second class (its trait), that class; otherwise the
 * first class, else the second class, else a dedication block.
 */
function followedSourceOf(base: SpellSourceStats[], character: Character, featTraits: string[] | undefined): SpellSourceStats | undefined {
    const trait = classTraitOf(activeSecondClassView(character));
    const own = trait && featTraits?.includes(trait) ? base.find(s => s.kind === 'secondary-class') : undefined;
    return own ?? base.find(s => s.kind === 'class') ?? base.find(s => s.kind === 'secondary-class') ?? base.find(s => s.kind === 'archetype');
}

/**
 * LA STATISTICA BASE (modello «una statistica base unica», decisione del coordinatore 2026-11-19, come Foundry): la competenza in attacco e CD degli
 * incantesimi e' una statistica sola del personaggio, qualunque sia la tradizione. E' il massimo tra: il grado della classe, delle dediche e dell'apparizione
 * (le voci con incantesimi propri); l'innato (addestrato, esperto dal 12°, SOLO se il personaggio ha incantesimi innati: Foundry actor/creature/document.ts:435-437);
 * i talenti con `subfeatures.proficiencies.spellcasting.rank` (`getFeatSpellcastingRank`: Crimson Oath Devotion...). Righe: Player Core 1 22951-22954 e
 * 31019-31024, i privilegi di classe «Your proficiency ranks for spell attack modifier and spell DC increase to expert»; Foundry item/spellcasting-entry/document.ts:167-171
 * (ogni voce prende `Math.max(this.rank, baseStat.rank)`) e migrazione 884 (tolti i gradi per tradizione). Unica eccezione: il «Set Proficiency» del Custom Pack
 * per tradizione (SR19), che si applica dopo, alle sole fonti di quella tradizione.
 * Una sola definizione: fonti, `getSpellcastingStats` (classe e dedica) e i lettori diretti (Eldritch Shot, Magus Spellstrike, Wizard Bond, prerequisiti) la usano
 * tutti, IN LETTURA: il blocco salvato non viene mai scritto con la base (sarebbe appiccicoso). `untrained` se il personaggio non ha nulla.
 */
export function getSpellBaseProficiency(character: Character): Proficiency {
    let base: Proficiency = 'untrained';
    for (const s of castingSourcesOf(character)) base = maxProf(base, s.proficiency);
    if ((character.spellcasting?.innateSpells?.length ?? 0) > 0) base = maxProf(base, getInnateBaseProficiency(character.level || 1));
    const fromFeats = getFeatSpellcastingRank(character);
    return fromFeats ? maxProf(base, fromFeats) : base;
}

/** Tutte le fonti del personaggio (derivate da zero a ogni chiamata). */
export function getSpellSources(character: Character): SpellSourceStats[] {
    const sources = castingSourcesOf(character);
    const devotionAndFocus = [...devotionSourcesOf(character, sources), ...focusFeatSourcesOf(character, sources)];
    sources.push(...devotionAndFocus, ...innateSourcesOf(character));
    // Ogni voce prende il massimo tra il proprio grado e la statistica base (classe, dedica, apparizione, devozione, focus-feat, innato): la tradizione di una
    // fonte resta per l'etichetta e l'elenco, la caratteristica e' la sua. Devozione e focus-feat partono addestrate (o come dice il loro talento).
    const base = getSpellBaseProficiency(character);
    for (const s of sources) s.proficiency = maxProf(s.proficiency, base);
    // (Perfect Ki: il suo `subfeatures` rank 2 / 2 / 3 alza la base come ogni altro talento, `getFeatSpellcastingRank`; la vecchia regola «solo occulto»
    // di B092 / SR8b / SR21 e' superata dal modello «una statistica base unica», 2026-11-19)
    // SR19: Custom Pack "Set Proficiency" on spell attack / DC with a tradition raises only the sources of that tradition
    for (const s of sources) {
        const custom = getCustomSpellRankForTradition(character, s.tradition);
        if (custom) s.proficiency = maxProf(s.proficiency, custom);
    }
    return sources;
}

/** Le tradizioni degli incantesimi che il personaggio lancia da una classe, una dedica o un'apparizione (non dagli innati) */
export const getCastTraditions = (character: Character): SpellTradition[] => [...new Set(castingSourcesOf(character).map(s => s.tradition))];

/** Grado di attacco/CD per tradizione: il più alto fra le fonti di quella tradizione (untrained se il personaggio non ne ha). */
export function getTraditionProficiency(character: Character, tradition: SpellTradition): Proficiency {
    let best: Proficiency = 'untrained';
    for (const s of getSpellSources(character)) if (s.tradition === tradition) best = maxProf(best, s.proficiency);
    return best;
}

/**
 * La fonte di un incantesimo di focalizzazione: quella di devozione / talento che lo concede, altrimenti la fonte di classe (o di dedica-blocco)
 * se c'è. `undefined` se il personaggio non ha nessuna fonte per quell'incantesimo.
 */
export function getFocusSpellSource(character: Character, spellId: string): SpellSourceStats | undefined {
    const sources = getSpellSources(character);
    return sources.find(s => s.focusSpellIds?.includes(spellId))
        ?? sources.find(s => s.kind === 'class')
        ?? sources.find(s => s.kind === 'secondary-class')
        ?? sources.find(s => s.kind === 'archetype' && s.id.startsWith('archetype:'));
}
