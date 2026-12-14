/**
 * Strato 1 dell'audit «compagni»: niente di cio' che riguarda compagni, evocazioni e forme di battaglia cambia le statistiche del PG.
 * Non serve un oracolo: si confronta la scheda ricalcolata con e senza.
 *  - famiglio, compagno animale, eidolon, evocazione, compagni di classe: nessun campo del PG cambia (tranne il campo che li contiene);
 *  - forma di battaglia (tutte le forme dei dati, con la prima scelta di ogni elenco): cambiano solo le voci di FORM_ALLOWED, e le due cose che la
 *    regola chiede (penalita' d'armatura alle prove e alla Velocita' ignorate) sono ASSERITE in positivo su un PG in armatura pesante;
 *  - uscendo dalla forma la scheda torna identica; calcolare la vista della forma non modifica il PG.
 */
import { createAnimalCompanion, createEidolon, createFamiliar } from '../data/pets';
import { getBattleForms, type BattleFormDef } from '../data/battleForms';
import { getArmor, getFeats } from '../data/pf2e-loader';
import { getAvailableWildShapeForms } from '../utils/druidWildShape';
import { endBattleFormAndWildShape, takeUntamedForm } from '../utils/druidWildShapeBattleForm';
import type { Character, ClassCompanionState, Pet } from '../types/character';
import { activateBattleForm, deactivateBattleForm, isActiveMorph, maxBattleFormRank } from '../utils/battleFormState';
import { computeBattleFormView } from '../utils/battleFormView';
import { recalculateCharacter } from '../utils/characterRecalculator';
import { createSummonedPet } from '../utils/summonedCreatures';
import { getEquippedArmorEntry } from '../utils/equippedDefense';
import { getEffectiveArmorPenalties, isInBattleForm, setManualBattleForm } from '../utils/inventorArmor';
import { readSheet } from '../utils/__reference__/readSheet';
import type { GMMonster } from '../data/gmMonsters';
import { diffPaths, Findings, LEVELS, master, MASTER_IDS, withFeats } from './compagniLib';

/** Campi che una forma di battaglia puo' cambiare, con il motivo (eccezioni volute) */
export const FORM_ALLOWED: ReadonlyArray<{ path: RegExp; reason: string }> = [
    { path: /^battleForm(\.|$)/, reason: 'lo stato della forma attiva' },
    { path: /^hitPoints\.temporary$/, reason: 'i PF temporanei della forma, concessi una volta all\'attivazione' },
];

const SUMMON_STATBLOCK = { id: 'audit-summon', name: 'Wolf', level: 1, ac: 15, hp: 24, size: 'med', traits: ['animal'] } as unknown as GMMonster;

function companionPets(level: number): Array<[string, Pet]> {
    return [
        ['famiglio', createFamiliar('Gufo', [])],
        ['compagno', createAnimalCompanion('Lupo', 'wolf', level)],
        ['eidolon', createEidolon('Angelo', 'angel', level)],
        ['evocazione', createSummonedPet(SUMMON_STATBLOCK, { creatureId: 'audit', sourceKind: 'spell', castRank: 2, tempHp: 5 })],
    ];
}

const without = (c: Character, keys: Array<keyof Character>): Record<string, unknown> => {
    const copy = { ...c } as Record<string, unknown>;
    for (const key of keys) delete copy[key];
    return copy;
};

function checkPets(findings: Findings): number {
    let cases = 0;
    for (const id of MASTER_IDS) {
        for (const level of LEVELS) {
            const base = recalculateCharacter(master(id, level));
            for (const [kind, pet] of companionPets(level)) {
                cases += 1;
                const after = recalculateCharacter({ ...master(id, level), pets: [pet] });
                for (const d of diffPaths(without(base, ['pets']), without(after, ['pets']))) {
                    findings.add(`pg:${kind}-cambia-il-pg:${d.path.replace(/\.\d+\b/g, '.N')}`, `${id} ${level}: ${JSON.stringify(d.before)} -> ${JSON.stringify(d.after)}`);
                }
            }
            // Compagni di classe salvati nei campi propri (modali Ranger, Druido, Comandante, Campione)
            for (const field of ['rangerCompanion', 'druidCompanion', 'commanderCompanion', 'championCompanion'] as const) {
                cases += 1;
                const state: ClassCompanionState = { companionTypeId: 'wolf', hitPoints: { current: 1, max: 1 } };
                const after = recalculateCharacter({ ...master(id, level), [field]: state });
                for (const d of diffPaths(without(base, [field]), without(after, [field]))) {
                    findings.add(`pg:${field}-cambia-il-pg:${d.path.replace(/\.\d+\b/g, '.N')}`, `${id} ${level}: ${JSON.stringify(d.before)} -> ${JSON.stringify(d.after)}`);
                }
            }
            // Costrutto dell'Inventore (utils/inventorConstruct): solo le scelte salvate sul PG
            cases += 1;
            const withConstruct = recalculateCharacter({ ...master(id, level), inventorConstruct: { size: 'large', secondAttackType: 'piercing', currentHp: 1 } });
            for (const d of diffPaths(base, without(withConstruct, ['inventorConstruct']))) {
                findings.add(`pg:costrutto-cambia-il-pg:${d.path.replace(/\.\d+\b/g, '.N')}`, `${id} ${level}: ${JSON.stringify(d.before)} -> ${JSON.stringify(d.after)}`);
            }
        }
    }
    return cases;
}

const firstChoices = (def: BattleFormDef): Record<string, string> =>
    Object.fromEntries(def.choices.map(c => [c.flag, c.options[0].key]));

function armorPenaltiesOf(character: Character) {
    const entry = getEquippedArmorEntry(character);
    const data = character.equippedArmor ? getArmor().find(a => a.id === character.equippedArmor) : undefined;
    return getEffectiveArmorPenalties(character, data, entry?.customization as { checkPenaltyOverride?: number; speedPenaltyOverride?: number } | undefined);
}

/** PG in armatura pesante con Forza sotto il requisito: penalita' alle prove e alla Velocita' entrambe presenti, che la forma deve togliere */
export function weakInHeavyArmor(level: number): Character {
    const c = master('fighter', level);
    return recalculateCharacter({
        ...c,
        abilityBoosts: { ...c.abilityBoosts, ancestry: ['dex', 'con'], background: [], class: 'dex', free: ['dex', 'con', 'wis', 'cha'], levelUp: {} },
    });
}

function checkForms(findings: Findings): number {
    let cases = 0;
    for (const level of LEVELS) {
        const subjects: Array<[string, Character]> = [['fighter', master('fighter', level)], ['druid', master('druid', level)], ['armatura-pesante', weakInHeavyArmor(level)]];
        for (const [label, subject] of subjects) {
            const before = recalculateCharacter(subject);
            const sheetBefore = readSheet(before);
            for (const def of getBattleForms()) {
                const rank = def.source === 'feat' ? def.rank : maxBattleFormRank(before);
                if (def.source !== 'feat' && def.rank > rank) continue;
                const on = activateBattleForm(before, { formId: def.id, rank, choices: firstChoices(def) });
                if (!on.battleForm) {
                    findings.add(`pg:forma-non-si-attiva:${def.name}`, `${label} ${level} rango ${rank}`);
                    continue;
                }
                cases += 1;
                const frozen = JSON.stringify(on);
                computeBattleFormView(on, { ...on.battleForm });
                if (JSON.stringify(on) !== frozen) findings.add('pg:vista-della-forma-modifica-il-pg', `${def.name} ${label} ${level}`);

                const after = recalculateCharacter(on);
                // Un morph non e' una forma di battaglia (Devouring Dark Form col tentacolo, War of Immortals: «uncommon animist focus morph»; solo
                // squalo ed elementale «loses the morph trait and gains the polymorph trait»): la penalita' d'armatura deve RESTARE
                const morph = isActiveMorph(on);
                // La forma ignora la riduzione di Velocita' dell'armatura: la Velocita' salvata deve risalire ESATTAMENTE di quella penalita'
                const expectedSpeed = morph ? before.speed.land : before.speed.land - armorPenaltiesOf(before).speedPenalty;
                if (after.speed.land !== expectedSpeed) {
                    findings.add('pg:forma-velocita-del-pg-sbagliata', `${def.name} ${label} ${level}: ${before.speed.land} -> ${after.speed.land}, attesa ${expectedSpeed}`);
                }
                for (const d of diffPaths(before, after)) {
                    if (d.path !== 'speed.land' && !FORM_ALLOWED.some(a => a.path.test(d.path))) {
                        findings.add(`pg:forma-cambia-il-pg:${d.path.replace(/\.\d+\b/g, '.N')}`, `${def.name} ${label} ${level}: ${JSON.stringify(d.before)} -> ${JSON.stringify(d.after)}`);
                    }
                }
                // I numeri letti dalla scheda: solo le abilita' possono cambiare, e solo per la penalita' d'armatura tolta
                const sheetAfter = readSheet(after);
                for (const d of diffPaths({ ...sheetBefore, skills: undefined, hp: sheetBefore.hp }, { ...sheetAfter, skills: undefined })) {
                    findings.add(`pg:forma-cambia-la-scheda:${d.path}`, `${def.name} ${label} ${level}: ${JSON.stringify(d.before)} -> ${JSON.stringify(d.after)}`);
                }
                for (const [skill, value] of Object.entries(sheetBefore.skills)) {
                    if (sheetAfter.skills[skill] < value) findings.add(`pg:forma-abbassa-abilita:${skill}`, `${def.name} ${label} ${level}`);
                }
                const penalties = armorPenaltiesOf(after);
                if (morph) {
                    if (isInBattleForm(after) || JSON.stringify(penalties) !== JSON.stringify(armorPenaltiesOf(before))) {
                        findings.add('pg:morph-ignora-penalita-armatura', `${def.name} ${label} ${level}: ${JSON.stringify(penalties)}`);
                    }
                } else if (!isInBattleForm(after) || penalties.checkPenalty !== 0 || penalties.speedPenalty !== 0 || penalties.noisy) {
                    findings.add('pg:forma-non-ignora-penalita-armatura', `${def.name} ${label} ${level}: ${JSON.stringify(penalties)}`);
                }
                if (!morph && label === 'armatura-pesante') {
                    const previous = armorPenaltiesOf(before);
                    if (previous.checkPenalty >= 0 || previous.speedPenalty >= 0) findings.add('pg:fixture-armatura-senza-penalita', `${level}: ${JSON.stringify(previous)}`);
                    else if (!(sheetAfter.skills.stealth > sheetBefore.skills.stealth)) {
                        findings.add('pg:forma-penalita-armatura-resta-sulle-abilita', `${def.name} ${level}: Furtivita' ${sheetBefore.skills.stealth} -> ${sheetAfter.skills.stealth}`);
                    }
                }

                const off = recalculateCharacter(deactivateBattleForm(after));
                for (const d of diffPaths(before, off)) {
                    findings.add(`pg:fine-forma-non-ripristina:${d.path.replace(/\.\d+\b/g, '.N')}`, `${def.name} ${label} ${level}: ${JSON.stringify(d.before)} -> ${JSON.stringify(d.after)}`);
                }
            }
        }
    }
    return cases;
}

/**
 * Forma Selvatica del Druido (utils/druidWildShapeBattleForm, il pulsante del modale): oltre alla forma di battaglia aggiunge, per i talenti,
 * bonus e resistenze in `buffs` e `resistances` (voluti: sono i bonus dei talenti finche' dura la forma). Il resto del PG non cambia, e uscendo torna identico.
 */
const WILD_SHAPE_ALLOWED: ReadonlyArray<{ path: RegExp; reason: string }> = [
    ...FORM_ALLOWED,
    { path: /^druidWildShape(\.|$)/, reason: 'lo stato della Forma Selvatica (resta spento dopo l\'uscita)' },
    { path: /^(buffs|resistances)(\.|$)/, reason: 'bonus e resistenze dei talenti di forma, solo mentre la forma e\' attiva' },
];

const SHAPE_FEATS = ['untamed-form', 'insect-shape', 'elemental-shape', 'dragon-shape', 'plant-shape', 'monstrosity-shape', 'soaring-shape', 'ferocious-shape'];

function checkWildShape(findings: Findings): number {
    let cases = 0;
    for (const level of LEVELS) {
        const subject = withFeats(master('druid', level), SHAPE_FEATS.map(slug => [slug, Math.min(level, getFeats().find(f => f.id === slug)?.level ?? 1)] as [string, number])
            .filter(([slug]) => (getFeats().find(f => f.id === slug)?.level ?? 99) <= level));
        // Armatura: la Velocita' puo' risalire della sola penalita' d'armatura, come per ogni forma di battaglia
        const expectedSpeed = subject.speed.land - armorPenaltiesOf(subject).speedPenalty;
        for (const form of getAvailableWildShapeForms(subject)) {
            const on = recalculateCharacter(takeUntamedForm(subject, form.id));
            if (!on.druidWildShape?.isActive) { findings.add(`pg:forma-selvatica-non-si-attiva:${form.id}`, `liv ${level}`); continue; }
            cases += 1;
            for (const d of diffPaths(subject, on)) {
                if (d.path === 'speed.land' && on.speed.land === expectedSpeed) continue;
                if (!WILD_SHAPE_ALLOWED.some(a => a.path.test(d.path))) {
                    findings.add(`pg:forma-selvatica-cambia-il-pg:${d.path.replace(/\.\d+\b/g, '.N')}`, `${form.id} liv ${level}: ${JSON.stringify(d.before)} -> ${JSON.stringify(d.after)}`);
                }
            }
            const off = recalculateCharacter(endBattleFormAndWildShape(on));
            for (const d of diffPaths(subject, off)) {
                if (!/^druidWildShape(\.|$)/.test(d.path)) {
                    findings.add(`pg:forma-selvatica-non-ripristina:${d.path.replace(/\.\d+\b/g, '.N')}`, `${form.id} liv ${level}: ${JSON.stringify(d.before)} -> ${JSON.stringify(d.after)}`);
                }
            }
        }
    }
    return cases;
}

/** Interruttore manuale «Forma da battaglia attiva» (incantesimi lanciati a mano): cambia solo la penalita' d'armatura */
function checkManualToggle(findings: Findings): number {
    let cases = 0;
    for (const level of LEVELS) {
        for (const subject of [master('fighter', level), weakInHeavyArmor(level)]) {
            cases += 1;
            const on = recalculateCharacter(setManualBattleForm(subject, true));
            const expectedSpeed = subject.speed.land - armorPenaltiesOf(subject).speedPenalty;
            for (const d of diffPaths(subject, on)) {
                if (d.path === 'manualBattleForm' || (d.path === 'speed.land' && on.speed.land === expectedSpeed)) continue;
                findings.add(`pg:interruttore-forma-cambia-il-pg:${d.path.replace(/\.\d+\b/g, '.N')}`, `liv ${level}: ${JSON.stringify(d.before)} -> ${JSON.stringify(d.after)}`);
            }
            const penalties = armorPenaltiesOf(on);
            if (penalties.checkPenalty !== 0 || penalties.speedPenalty !== 0 || penalties.noisy) findings.add('pg:interruttore-non-ignora-penalita-armatura', `liv ${level}`);
            for (const d of diffPaths(subject, recalculateCharacter(setManualBattleForm(on, false)))) {
                findings.add(`pg:interruttore-forma-non-ripristina:${d.path.replace(/\.\d+\b/g, '.N')}`, `liv ${level}: ${JSON.stringify(d.before)} -> ${JSON.stringify(d.after)}`);
            }
        }
    }
    return cases;
}

export function auditPg(): { findings: Findings; counts: Record<string, number> } {
    const findings = new Findings();
    return {
        findings,
        counts: {
            schedeConCompagni: checkPets(findings), attivazioniForma: checkForms(findings),
            formeSelvatiche: checkWildShape(findings), interruttoreManuale: checkManualToggle(findings),
        },
    };
}
