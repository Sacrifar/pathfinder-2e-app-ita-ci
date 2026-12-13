// Estensione ai TALENTI del controllo «prima della scelta non agisce niente» dell'audit di background ed eredità (G10 / C20 del
// confronto audit ↔ bug). Lo stato è quello di un talento appena preso e non ancora scelto: scheda di prova al 20° livello
// (backgroundHeritageLib.baseSheet) con la sola voce del talento. Due letture:
//   1. le righe del pannello e dei tiri del talento che dipendono dalla scelta non fatta (la condizione nomina l'opzione della
//      scelta: è la riga «solo se: <opzione>» del difetto);
//   2. l'ablazione delle regole che aspettano la scelta: toglierle non deve cambiare niente di ciò che il giocatore vede.
import type { Character, CharacterFeat } from '../types';
import { ancestries } from '../data';
import { getFeats } from '../data/pf2e-loader';
import type { LoadedFeat } from '../data/pf2e-loader';
import { defaultChoiceFlag } from '../utils/choiceFlag';
import { getFeatPlanChoices } from '../utils/featPlanChoices';
import { collectSituationalEffects, groupsForPanel, isDefenseDCOnlyEffect, listOptionalRollModifiers } from '../utils/situationalEffects';
import { Baseline, baseSheet, observedWithStrikes, planLabels, unreachable, type OriginSource } from './backgroundHeritageLib';
import { choiceDependentRules, ruleId } from './backgroundHeritageChecks';

type Rule = Record<string, unknown>;

export interface TalentSource {
    feat: LoadedFeat;
    /** La forma che le funzioni dell'audit di background ed eredità vogliono: di queste usano solo `name` e le regole VIVE */
    source: OriginSource;
    choiceSets: Rule[];
    /** Indici delle regole che aspettano una scelta del talento (le ChoiceSet escluse) */
    dependent: number[];
    /** Almeno una scelta ha un elenco fisso di opzioni */
    staticList: boolean;
}

let humanId: string | undefined;
const human = () => (humanId ??= ancestries.find(a => a.name === 'Human')!.id);

/** Tutti i talenti del gioco con almeno una ChoiceSet */
export function choiceTalents(): TalentSource[] {
    return getFeats().flatMap(feat => {
        const rules = (feat.rules ?? []) as unknown as Rule[];
        const choiceSets = rules.filter(r => r.key === 'ChoiceSet');
        if (!choiceSets.length) return [];
        const source = { kind: 'heritage', id: feat.id, name: feat.name, slug: feat.id, rules, ancestryId: human(), skillChoices: [] } as OriginSource;
        const dependent = choiceDependentRules(source).filter(index => rules[index].key !== 'ChoiceSet');
        return [{ feat, source, choiceSets, dependent, staticList: choiceSets.some(r => Array.isArray(r.choices)) }];
    }).sort((a, b) => a.feat.id.localeCompare(b.feat.id));
}

/** FNV-1a: il campione dipende solo dal nome del talento, non dall'ordine dei dati né da quanti sono */
export function stableHash(text: string): number {
    let hash = 0x811c9dc5;
    for (let i = 0; i < text.length; i++) hash = Math.imul(hash ^ text.charCodeAt(i), 0x01000193) >>> 0;
    return hash;
}

/** Come la voce «bonus» che `migrateCharacter` scrive al caricamento (il tipo non prevede quel `slotType`) */
export const featEntry = (feat: LoadedFeat): CharacterFeat =>
    ({ featId: feat.rawId || feat.id, level: Math.max(1, feat.level), source: 'bonus', slotType: 'bonus' }) as unknown as CharacterFeat;

/** La scheda di prova con il solo talento, senza alcuna scelta fatta (ricostruita a ogni chiamata: serve all'ablazione) */
export const sheetWith = (feat: LoadedFeat): Character => baseSheet(human(), 20, [featEntry(feat)]);

/** Le caselle del piano delle scelte dei talenti (sulla scheda di prova c'è un talento solo: sono tutte sue o di ciò che concede) */
export const talentBoxes = (character: Character) => getFeatPlanChoices(character, planLabels('it'));

/** Prende la prima opzione nell'ordine dei dati (non quella mostrata per prima) di ogni casella vuota, anche di quelle che compaiono dopo una scelta */
export function pickAll(character: Character): Character {
    let current = character;
    const tried = new Set<string>();
    for (let round = 0; round < 12; round++) {
        const box = getFeatPlanChoices(current, { ...planLabels('it'), dataOrder: true }).find(b => !b.value && !b.optional && b.options.length > 0 && !tried.has(b.id));
        if (!box) break;
        tried.add(box.id);
        current = box.select(current, box.options[0].value);
    }
    return current;
}

/** Una condizione di una riga che nomina un'opzione delle scelte del talento (rollOption, o un modello non risolto del suo flag) */
export function isPickAtom(talent: TalentSource, atom: string): boolean {
    const bare = atom.replace(/^(?:not|nor|nand):/, '');
    return talent.choiceSets.some(set => {
        const option = typeof set.rollOption === 'string' ? set.rollOption : undefined;
        if (option && (bare === option || bare.startsWith(`${option}:`))) return true;
        const flag = typeof set.flag === 'string' ? set.flag : defaultChoiceFlag(talent.feat.name);
        return bare.includes('{item|') && new RegExp(`\\.${flag}(?![A-Za-z0-9])`, 'i').test(bare);
    });
}

export interface PanelRow {
    /** `non-risolte` e `interruttore`: pannello situazionale; `tiri`: modificatore facoltativo sul tiro; `da-scegliere`: riga «scelta ancora da fare» */
    where: 'non-risolte' | 'interruttore' | 'tiri' | 'da-scegliere';
    /** Le condizioni della riga che nominano la scelta */
    atoms: string[];
}

/** Le righe del talento che parlano della sua scelta */
export function choiceRows(talent: TalentSource, character: Character): PanelRow[] {
    const mine = (name: string) => name === talent.feat.name;
    const picks = (atoms: string[]) => atoms.filter(atom => isPickAtom(talent, atom));
    const effects = collectSituationalEffects(character);
    const rows: PanelRow[] = [];
    // le stesse due selezioni del pannello (SituationalEffectsPanel): le voci non risolte che muovono solo una CD difensiva non si
    // disegnano, e i gruppi sono quelli di `groupsForPanel`
    for (const effect of effects.unresolved.filter(e => !isDefenseDCOnlyEffect(e))) {
        if (!mine(effect.source.name)) continue;
        const atoms = picks(effect.rollAtoms);
        if (atoms.length) rows.push({ where: 'non-risolte', atoms });
        else if (effect.needsChoice) rows.push({ where: 'da-scegliere', atoms: effect.rollAtoms });
    }
    for (const group of groupsForPanel(effects.groups)) {
        if (group.effects.some(e => mine(e.source.name)) && isPickAtom(talent, group.toggle)) rows.push({ where: 'interruttore', atoms: [group.toggle] });
    }
    for (const modifier of listOptionalRollModifiers(character, { forStrike: true })) {
        const atoms = mine(modifier.source) ? picks(modifier.conditions) : [];
        if (atoms.length) rows.push({ where: 'tiri', atoms });
    }
    return rows;
}

export interface TalentFinding {
    /** `scelta-talento:<talento>:solo-se` o `scelta-talento:<talento>:regola:<regola>@<superficie>` */
    key: string;
    cases: number;
    info: string;
}

export interface TalentResult {
    findings: TalentFinding[];
    /** Righe «scelta ancora da fare nella fonte»: contate a parte, non sono un difetto di questo controllo */
    pendingRows: number;
    /** Il piano offre almeno una casella per il talento */
    hasBox: boolean;
}

export function checkTalent(talent: TalentSource): TalentResult {
    const { feat, source, dependent } = talent;
    const baseline = new Baseline({ label: 'senza-scelta', run: () => sheetWith(feat) });
    const rows = choiceRows(talent, baseline.sheet());
    const onPick = rows.filter(r => r.where !== 'da-scegliere');
    const findings: TalentFinding[] = onPick.length
        ? [{ key: `scelta-talento:${feat.id}:solo-se`, cases: onPick.length, info: onPick.map(r => `${r.where}: ${r.atoms.join(', ')}`).join(' | ') }]
        : [];
    for (const index of dependent) {
        // le caselle sono escluse: la casella che chiede la scelta nasce dalle stesse regole che la aspettano
        const seen = observedWithStrikes(source, index, [baseline], new Set([...unreachable(String(source.rules[index].key)), 'scelte']), new Set());
        if (seen) findings.push({ key: `scelta-talento:${feat.id}:regola:${ruleId(source, index)}@${seen.split('/').pop()}`, cases: 1, info: JSON.stringify(source.rules[index]).slice(0, 240) });
    }
    return { findings, pendingRows: rows.length - onPick.length, hasBox: talentBoxes(baseline.sheet()).length > 0 };
}
