/**
 * Strato 4 dell'audit «compagni»: compagni animali e cavalcature.
 * Oracoli (indipendenti da data/pets.ts):
 *  - blocchi giovani: compagniAnimaliOracle.ts, trascritto dal Player Core (16 tipi; gli altri tipi dell'app non sono verificati);
 *  - avanzamento (Player Core pp. 206-212), qui sotto: maturo, agile, selvaggio, prima specializzazione, sei specializzazioni;
 *  - talenti che fanno avanzare il compagno: livello e testo Foundry (STAGE_FEATS: sotto il livello del talento lo stadio resta quello di prima).
 * Controlla anche che le due strade della scheda (scheda Compagni = `pets`; modali di Ranger/Druido/Campione/Comandante = campi propri) mostrino
 * lo stesso compagno.
 */
import { createElement } from 'react';
import fs from 'node:fs';
import path from 'node:path';
import { PetsPanel } from '../components/desktop/PetsPanel';
import {
    animalCompanionTemplates, computeAnimalCompanionCombat, createAnimalCompanion, getAnimalCompanionAbilities, getAnimalCompanionById,
    type AnimalCompanionStage,
} from '../data/pets';
import type { Character, CompanionSpecialization, Proficiency } from '../types/character';
import { chooseCompanionType, chooseIncredibleAdvancement, getCompanionAdvancement, resolveCompanion, updateClassCompanion, type CompanionSource, COMPANION_FEAT_IDS } from '../utils/animalCompanion';
import { getCompanionSpecializationSlots, resolveCompanionStage } from '../utils/companionStage';
import { calculateCompanionStats, isAnimalCompanionPet } from '../utils/petStats';
import { getFeats } from '../data/pf2e-loader';
import { PLAYER_CORE_COMPANIONS, type OracleCompanion } from './compagniAnimaliOracle';
import { classCompanionShown, companionSenses, companionSkill, companionSpeed, companionSupport } from './compagniCarteLib';
import { Findings, LEVELS, master, renderUi, visibleText, withFeats } from './compagniLib';

type Attributes = { str: number; dex: number; con: number; int: number; wis: number; cha: number };
type Stage = 'young' | 'mature' | 'nimble' | 'savage';
const STAGES: Stage[] = ['young', 'mature', 'nimble', 'savage'];
const RANK: Record<Proficiency, number> = { untrained: 0, trained: 2, expert: 4, master: 6, legendary: 8 };
const SIZES = ['tiny', 'small', 'medium', 'large', 'huge'];

const STAGE_RULES: Record<Stage, { add: Partial<Attributes>; grows: number; dice: number; extra: number; saves: Proficiency }> = {
    young: { add: {}, grows: 0, dice: 1, extra: 0, saves: 'trained' },
    mature: { add: { str: 1, dex: 1, con: 1, wis: 1 }, grows: 1, dice: 2, extra: 0, saves: 'expert' },
    // agile e selvaggio si sommano al maturo
    nimble: { add: { str: 2, dex: 3, con: 2, wis: 2 }, grows: 1, dice: 2, extra: 2, saves: 'expert' },
    savage: { add: { str: 3, dex: 2, con: 2, wis: 2 }, grows: 2, dice: 2, extra: 3, saves: 'expert' },
};

const SPECIALIZATIONS: Partial<Record<CompanionSpecialization, { add: Partial<Attributes>; unarmored?: Proficiency; fortitude?: Proficiency }>> = {
    ambusher: { add: { dex: 1 }, unarmored: 'expert' },
    bully: { add: { str: 1, cha: 3 } },
    daredevil: { add: { dex: 1 }, unarmored: 'expert' },
    racer: { add: { con: 1 }, fortitude: 'legendary' },
    tracker: { add: { wis: 1 } },
    wrecker: { add: { str: 1 } },
};

export function expectedCompanion(oracle: OracleCompanion, level: number, stage: Stage, specialization?: CompanionSpecialization) {
    const base = oracle.attributes;
    const attributes: Attributes = { str: base[0], dex: base[1], con: base[2], int: base[3], wis: base[4], cha: base[5] };
    const add = (bonus: Partial<Attributes>) => { for (const [k, v] of Object.entries(bonus)) attributes[k as keyof Attributes] += v!; };
    const rules = STAGE_RULES[stage];
    add(rules.add);
    const spec = specialization ? SPECIALIZATIONS[specialization] : undefined;
    if (spec) { add({ dex: 1, int: 2 }); add(spec.add); }
    const prof = (rank: Proficiency) => (rank === 'untrained' ? 0 : RANK[rank] + level);
    let size = SIZES.indexOf(oracle.sizes[0]);
    for (let i = 0; i < rules.grows; i++) if (size < SIZES.indexOf('large')) size += 1;
    const saves: Proficiency = spec ? 'master' : rules.saves;
    const unarmed: Proficiency = spec ? 'expert' : 'trained';
    const dice = spec ? 3 : rules.dice;
    const extra = spec ? rules.extra * 2 : rules.extra;
    return {
        size: SIZES[size],
        hp: oracle.hp + (6 + attributes.con) * level,
        ac: 10 + attributes.dex + prof(spec?.unarmored ?? 'trained'),
        perception: attributes.wis + prof(saves),
        fortitude: attributes.con + prof(spec?.fortitude ?? saves),
        reflex: attributes.dex + prof(saves),
        will: attributes.wis + prof(saves),
        attacks: oracle.attacks.map(attack => {
            const bonus = (attack.traits.includes('finesse') ? Math.max(attributes.str, attributes.dex) : attributes.str) + prof(unarmed);
            const damage = attributes.str + extra;
            return {
                name: attack.name,
                attack: bonus,
                damage: `${dice}d${attack.die}${damage === 0 ? '' : damage > 0 ? `+${damage}` : damage}`
                    + (attack.poison ? ` + ${attack.poison[spec ? 1 : 0]}d4 poison` : ''),
                type: attack.type,
                traits: attack.traits,
            };
        }),
    };
}

function checkStatBlocks(findings: Findings): number {
    let cases = 0;
    for (const oracle of PLAYER_CORE_COMPANIONS) {
        const template = getAnimalCompanionById(oracle.id);
        if (!template) { findings.add(`compagno:tipo-mancante:${oracle.id}`, 'tipo del Player Core assente nell\'app'); continue; }
        const speeds = Object.fromEntries(Object.entries(template.speed).filter(([, v]) => typeof v === 'number' && v > 0));
        if (JSON.stringify(Object.entries(speeds).sort()) !== JSON.stringify(Object.entries(oracle.speed).sort())) {
            findings.add(`compagno:velocita:${oracle.id}`, `${JSON.stringify(speeds)}, manuale ${JSON.stringify(oracle.speed)}`);
        }
        if (template.skill !== oracle.skill) findings.add(`compagno:abilita-del-tipo:${oracle.id}`, `${template.skill}, manuale ${oracle.skill}`);
        const sheetSizes = template.sizeOptions ?? [template.size];
        if (JSON.stringify(sheetSizes) !== JSON.stringify(oracle.sizes)) findings.add(`compagno:taglia:${oracle.id}`, `${sheetSizes}, manuale ${oracle.sizes}`);
        const abilities = getAnimalCompanionAbilities(template);
        for (const sense of oracle.senses) {
            if (!abilities.some(a => a.kind === 'sense' && a.name.toLowerCase().includes(sense === 'low-light' ? 'low-light' : sense))) {
                findings.add(`compagno:senso-mancante:${oracle.id}:${sense}`, abilities.filter(a => a.kind === 'sense').map(a => a.name).join(', '));
            }
        }
        for (const kind of ['support', 'advanced-maneuver']) {
            if (!template.specialAbilities.some(a => a.kind === kind)) findings.add(`compagno:manca:${oracle.id}:${kind}`, kind);
        }

        for (const level of LEVELS) {
            for (const stage of STAGES) {
                const specs: Array<CompanionSpecialization | undefined> = stage === 'nimble' || stage === 'savage'
                    ? [undefined, ...(Object.keys(SPECIALIZATIONS) as CompanionSpecialization[])] : [undefined];
                for (const specialization of specs) {
                    cases += 1;
                    const want = expectedCompanion(oracle, level, stage, specialization);
                    const got = computeAnimalCompanionCombat(template, level, stage as AnimalCompanionStage, undefined,
                        specialization ? { specializations: [specialization] } : undefined);
                    const where = `${oracle.id} liv ${level} ${stage}${specialization ? `+${specialization}` : ''}`;
                    const numbers: Array<[string, unknown, unknown]> = [
                        ['taglia', got.size, want.size], ['pf', got.maxHP, want.hp], ['ca', got.armorClass, want.ac],
                        ['percezione', got.perception.modifier, want.perception], ['tempra', got.saves.fortitude.modifier, want.fortitude],
                        ['riflessi', got.saves.reflex.modifier, want.reflex], ['volonta', got.saves.will.modifier, want.will],
                    ];
                    for (const [field, value, expected] of numbers) {
                        if (value !== expected) findings.add(`compagno:numero:${field}`, `${where}: ${value}, atteso ${expected}`);
                    }
                    for (const attack of want.attacks) {
                        const row = got.attacks.find(x => x.name === attack.name);
                        if (!row) { findings.add(`compagno:colpo-mancante:${oracle.id}:${attack.name}`, `${where}: ${got.attacks.map(x => x.name).join(', ')}`); continue; }
                        if (row.attackBonus !== attack.attack) findings.add(`compagno:numero:attacco:${oracle.id}`, `${where} ${attack.name}: ${row.attackBonus}, atteso ${attack.attack}`);
                        if (row.damage !== attack.damage) findings.add(`compagno:numero:danno:${oracle.id}`, `${where} ${attack.name}: ${row.damage}, atteso ${attack.damage}`);
                        if (row.damageType !== attack.type) findings.add(`compagno:tipo-di-danno:${oracle.id}:${attack.name}`, row.damageType);
                        const traits = (row.traits ?? []).filter(t => t !== 'magical').sort();
                        if (JSON.stringify(traits) !== JSON.stringify([...attack.traits].sort())) findings.add(`compagno:tratti:${oracle.id}:${attack.name}`, `${traits}, manuale ${attack.traits}`);
                    }
                    // The Strike of the type's advanced maneuver (arboreal sapling, Throw Rock) is not in the manual's stat block:
                    // it is there only with the maneuver (nimble or savage), with the dice of the maneuver's text
                    const maneuver = template.maneuverAttack;
                    for (const row of got.attacks) {
                        if (maneuver && row.name === maneuver.name) {
                            const knows = stage === 'nimble' || stage === 'savage';
                            const dice = `${specialization ? maneuver.specializedDice : maneuver.dice}${maneuver.die}`;
                            if (!knows || !row.damage.startsWith(dice)) findings.add(`compagno:colpo-della-manovra:${oracle.id}:${row.name}`, `${where}: ${row.damage}`);
                            continue;
                        }
                        if (!want.attacks.some(x => x.name === row.name)) findings.add(`compagno:colpo-in-piu:${oracle.id}:${row.name}`, row.damage);
                    }
                    if (maneuver && (stage === 'nimble' || stage === 'savage') && !got.attacks.some(x => x.name === maneuver.name)) {
                        findings.add(`compagno:colpo-della-manovra:${oracle.id}:${maneuver.name}`, `${where}: manca`);
                    }
                }
            }
        }
    }
    return cases;
}

/** Talenti (con il livello Foundry) che fanno avanzare il compagno; `base` sono i talenti che servono prima */
const STAGE_FEATS: Array<{ feat: string; gives: 'mature' | 'incredible' | 'specialization'; base?: string[]; scope?: { megafauna?: boolean; trainedAnimal?: boolean } }> = [
    { feat: 'mature-animal-companion-druid', gives: 'mature' },
    { feat: 'mature-animal-companion-ranger', gives: 'mature' },
    { feat: 'mature-beastmaster-companion', gives: 'mature', base: ['beastmaster-dedication'] },
    { feat: 'impressive-mount', gives: 'mature', base: ['cavalier-dedication'] },
    { feat: 'loyal-warhorse', gives: 'mature' },
    { feat: 'battle-tested-companion', gives: 'mature' },
    { feat: 'mature-dragon-companion', gives: 'mature', base: ['drake-rider-dedication'] },
    { feat: 'impressive-unicorn', gives: 'mature', base: ['unicorn-rider-dedication'] },
    { feat: 'mature-megafauna-companion', gives: 'mature', base: ['mammoth-lord-dedication'], scope: { megafauna: true } },
    { feat: 'mature-trained-companion', gives: 'mature', base: ['animal-trainer-dedication'], scope: { trainedAnimal: true } },
    { feat: 'incredible-companion-druid', gives: 'incredible' },
    { feat: 'incredible-companion-ranger', gives: 'incredible' },
    { feat: 'incredible-beastmaster-companion', gives: 'incredible', base: ['beastmaster-dedication'] },
    { feat: 'incredible-mount', gives: 'incredible', base: ['cavalier-dedication'] },
    { feat: 'imposing-destrier', gives: 'incredible' },
    { feat: 'battle-hardened-companion', gives: 'incredible' },
    { feat: 'incredible-dragon-companion', gives: 'incredible', base: ['drake-rider-dedication'] },
    { feat: 'incredible-megafauna-companion', gives: 'incredible', base: ['mammoth-lord-dedication'], scope: { megafauna: true } },
    { feat: 'splendid-companion', gives: 'incredible', base: ['animal-trainer-dedication'], scope: { trainedAnimal: true } },
    { feat: 'specialized-companion-druid', gives: 'specialization' },
    { feat: 'specialized-companion-ranger', gives: 'specialization' },
    { feat: 'specialized-beastmaster-companion', gives: 'specialization', base: ['beastmaster-dedication'] },
    { feat: 'specialized-mount', gives: 'specialization', base: ['cavalier-dedication'] },
    { feat: 'peerless-mascot-companion', gives: 'specialization' },
    { feat: 'auspicious-mount', gives: 'specialization' },
    { feat: 'specialized-megafauna-companion', gives: 'specialization', base: ['mammoth-lord-dedication'], scope: { megafauna: true } },
    { feat: 'specialized-companion-animal-trainer', gives: 'specialization', base: ['animal-trainer-dedication'], scope: { trainedAnimal: true } },
    // Apocalypse Rider: the dedication gives a nimble or savage mount, Behold, a Pale Horse a specialization (slug with the comma)
    { feat: 'apocalypse-rider-dedication', gives: 'incredible' },
    { feat: 'behold,-a-pale-horse', gives: 'specialization', base: ['apocalypse-rider-dedication'] },
    // «If you have an animal companion, it gains one specialization» / «gains a unique specialization, spirit-blessed»
    { feat: 'reincarnated-companion', gives: 'specialization' },
    { feat: 'specialized-spirit-companion', gives: 'specialization', base: ['rivethun-involutionist-dedication'] },
];

function checkStageFeats(findings: Findings): number {
    let cases = 0;
    const feats = getFeats();
    for (const entry of STAGE_FEATS) {
        const feat = feats.find(f => f.id === entry.feat);
        if (!feat) { findings.add(`compagno:talento-non-trovato:${entry.feat}`, 'slug assente nei dati'); continue; }
        for (const featId of [entry.feat, feat.rawId || entry.feat]) {
            cases += 1;
            const owner = (level: number): Character => withFeats(master('fighter', level), [...(entry.base ?? []).map(b => [b, 2] as [string, number]), [featId, feat.level]]);
            const read = (character: Character) => (entry.gives === 'specialization'
                ? getCompanionSpecializationSlots(character, entry.scope) > 0
                : entry.gives === 'mature'
                    ? resolveCompanionStage(character, undefined, entry.scope) === 'mature'
                    : !['young', 'mature'].includes(resolveCompanionStage(character, undefined, entry.scope)));
            if (!read(owner(feat.level))) findings.add(`compagno:talento-senza-effetto:${entry.feat}`, `con ${featId} al livello ${feat.level} il compagno non avanza (${entry.gives})`);
            if (feat.level > 1 && read(owner(feat.level - 1))) findings.add(`compagno:talento-sotto-livello:${entry.feat}`, `attivo al livello ${feat.level - 1}`);
        }
    }
    return cases;
}

/** La strada dei modali di classe (animalCompanion.resolveCompanion) e quella della scheda Compagni devono dare lo stesso compagno */
const CLASS_PATHS: Array<{ source: CompanionSource; field: 'rangerCompanion' | 'druidCompanion' | 'championCompanion' | 'commanderCompanion'; masterId: 'ranger' | 'druid' | 'champion' | 'fighter' }> = [
    { source: 'ranger', field: 'rangerCompanion', masterId: 'ranger' },
    { source: 'druid', field: 'druidCompanion', masterId: 'druid' },
    { source: 'champion', field: 'championCompanion', masterId: 'champion' },
    { source: 'commander', field: 'commanderCompanion', masterId: 'fighter' },
];

function checkTwoPaths(findings: Findings): number {
    let cases = 0;
    const slugOf = new Map(getFeats().map(f => [f.rawId, f]));
    for (const { source, field, masterId } of CLASS_PATHS) {
        const ids = COMPANION_FEAT_IDS[source];
        for (const level of LEVELS) {
            const chosen = [ids.companion, ids.mature, ids.incredible, ids.specialized]
                .map(id => [id, slugOf.get(id)?.level ?? 1] as [string, number]).filter(([, l]) => l <= level);
            const owner = withFeats(master(masterId, level), chosen);
            // Lo stato di classe come lo salva il builder (utils/featurePlanChoices): chooseCompanionType e chooseIncredibleAdvancement
            const typed: Character = { ...owner, ...chooseCompanionType(owner, source, 'wolf') };
            const withClass: Character = level >= (slugOf.get(ids.incredible)?.level ?? 99) ? { ...typed, ...chooseIncredibleAdvancement(typed, source, 'savage') } : typed;
            if (!withClass[field]) { findings.add('compagno:il-builder-non-salva-il-compagno', `${source} liv ${level}`); continue; }
            const specializations: CompanionSpecialization[] = getCompanionAdvancement(withClass, source).specialized ? ['wrecker'] : [];
            // Lato modale: la specializzazione si sceglie nella finestra della classe (setter del campo di classe)
            const fromModal = resolveCompanion({ ...withClass, ...updateClassCompanion(withClass, source, { specializations }) }, source);
            const pet = createAnimalCompanion('Zanna', 'wolf', level);
            if (!isAnimalCompanionPet(pet)) continue;
            const fromPets = calculateCompanionStats({ ...pet, data: { ...pet.data, stage: 'savage', specializations } }, owner)!;
            cases += 1;
            if (!fromModal) { findings.add(`compagno:modale-senza-compagno:${source}`, `liv ${level}`); continue; }
            const pairs: Array<[string, unknown, unknown]> = [
                ['stadio', fromModal.stage, fromPets.stage], ['taglia', fromModal.combat.size, fromPets.size], ['pf', fromModal.hitPoints.max, fromPets.hitPoints.max],
                ['ca', fromModal.combat.armorClass, fromPets.armorClass], ['attacco', fromModal.combat.attacks[0].attackBonus, fromPets.attacks[0].attackBonus],
                ['danno', fromModal.combat.attacks[0].damage, fromPets.attacks[0].damage],
                ['atletica', fromModal.combat.skills?.find(s => s.id === 'athletics')?.modifier, fromPets.skills?.find(s => s.id === 'athletics')?.modifier],
            ];
            // Senza specializzazione le due strade devono coincidere; con la specializzazione il modale non ha dove salvarne la scelta
            for (const [name, modal, tab] of pairs) {
                if (modal === tab) continue;
                findings.add(specializations.length > 0 ? 'compagno:modale-senza-scelta-della-specializzazione' : `compagno:due-strade-diverse:${name}`,
                    `${source} liv ${level} ${name}: modale ${modal}, scheda Compagni con Distruttore ${tab}`);
            }
            const text = visibleText(renderUi(createElement(PetsPanel, { character: withClass, onCharacterUpdate: () => undefined }), 'en'));
            // Non basta la parola «Wolf»: la scheda Compagni deve avere il Colpo del compagno col suo bonus
            if (!classCompanionShown(text, fromModal.combat.attacks[0].attackBonus)) {
                findings.add('compagno:compagno-di-classe-assente-dalla-scheda-compagni', `${source} liv ${level}: ${text.slice(0, 90)}`);
            }
        }
    }
    return cases;
}

/** Cosa mostra la carta della scheda Compagni, oltre ai numeri */
function checkCard(findings: Findings): number {
    const owner = master('druid', 4);
    const pet = createAnimalCompanion('Zanna', 'wolf', 4);
    const text = visibleText(renderUi(createElement(PetsPanel, { character: { ...owner, pets: [pet] }, onCharacterUpdate: () => undefined }), 'en'));
    // Lupo giovane al 4°, dalla tabella del manuale: Atletica addestrata = Forza + 2 + livello; Velocita' del tipo
    const wolf = PLAYER_CORE_COMPANIONS.find(c => c.id === 'wolf')!;
    const shown: Array<[string, boolean]> = [
        ['sensi', companionSenses(text)], ['supporto', companionSupport(text)],
        ['abilita', companionSkill(text, 'Athletics', wolf.attributes[0] + 2 + 4)], ['velocita', companionSpeed(text, wolf.speed.land)],
    ];
    for (const [key, ok] of shown) if (!ok) findings.add(`compagno:carta:senza-${key}`, text.slice(0, 600));
    return 1;
}

function checkItalian(findings: Findings): number {
    let cases = 0;
    for (const template of animalCompanionTemplates) {
        cases += 1;
        if (!template.nameIt) findings.add(`testo:compagno-senza-nome-italiano:${template.id}`, template.name);
        for (const attack of template.attacks) if (!attack.nameIt) findings.add(`testo:compagno-colpo-senza-italiano:${template.id}:${attack.name}`, attack.name);
        for (const ability of getAnimalCompanionAbilities(template, 'savage')) {
            if (!ability.nameIt || !ability.descriptionIt) findings.add(`testo:compagno-abilita-senza-italiano:${ability.id}`, ability.name);
            else if (ability.descriptionIt === ability.description) findings.add(`testo:compagno-descrizione-in-inglese:${ability.id}`, ability.description);
            else if (/\b\d+\s*(feet|foot|ft)\b|\bpiedi\b/i.test(`${ability.nameIt} ${ability.descriptionIt}`)) findings.add(`testo:compagno-piedi-in-italiano:${ability.id}`, `${ability.nameIt}: ${ability.descriptionIt.slice(0, 120)}`);
        }
    }
    return cases;
}

/** Tipi che l'app offre e che l'oracolo del Player Core non copre: solo coerenza con le regole di avanzamento */
export function unverifiedTypes(): string[] {
    const known = new Set(PLAYER_CORE_COMPANIONS.map(c => c.id));
    return animalCompanionTemplates.filter(t => !known.has(t.id)).map(t => t.id);
}

/** Il file dell'oracolo non deve importare i dati che controlla */
export function oracleIsIndependent(): boolean {
    return !/^import /m.test(fs.readFileSync(path.resolve(__dirname, 'compagniAnimaliOracle.ts'), 'utf8'));
}

export function auditAnimali(): { findings: Findings; italian: Findings; counts: Record<string, number> } {
    const findings = new Findings();
    const italian = new Findings();
    const counts = {
        tipiManuale: PLAYER_CORE_COMPANIONS.length,
        tipiApp: animalCompanionTemplates.length,
        blocchi: checkStatBlocks(findings),
        talentiDiStadio: checkStageFeats(findings),
        dueStrade: checkTwoPaths(findings),
        carte: checkCard(findings),
        testoItaliano: checkItalian(italian),
    };
    return { findings, italian, counts };
}
