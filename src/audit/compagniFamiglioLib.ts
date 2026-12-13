/**
 * Strato 2 dell'audit «compagni»: famigli.
 * Oracoli (indipendenti da utils/petStats):
 *  - Player Core p. 212 («Familiars») e p. 259 («Pet»): CA e tiri salvezza = quelli del padrone prima di bonus e penalita' di circostanza e di stato
 *    (cioe' i numeri della scheda del PG senza buff, letti con readSheet); Percezione, Acrobazia e Furtivita' = livello + 3, o livello + modificatore
 *    di caratteristica degli incantesimi se piu' alto; PF = 5 x livello (+2 per livello con Robusto); Velocita' 25 piedi; visione crepuscolare;
 *    le abilita' del famiglio (Volatore: volo 25; Scalatore: scalata 25; Movimento Rapido: 40; Scavatore: scavo 5; Scurovisione...).
 *  - Numero di abilita' al giorno: Pet = 2; Famiglio Potenziato (base 4) e Famiglio Incredibile (base 6), dal testo Foundry dei talenti;
 *    Strega: una in piu' selezionabile al 1°, un'altra al 6°, 12° e 18° (privilegio «Familiar (Witch)»; quella unica del patrono e' a parte);
 *    tesi Sintonia Famigliare Migliorata: una in piu' al 1°, 6°, 12° e 18°.
 *  - Elenco delle abilita': il pacchetto Foundry src/data/pf2e/familiar-abilities.
 */
import { createElement } from 'react';
import fs from 'node:fs';
import path from 'node:path';
import { PetsPanel } from '../components/desktop/PetsPanel';
import { createFamiliar, getFamiliarAbilities } from '../data/pets';
import { getClassIdByName } from '../data/classMetadata';
import { createEmptyCharacter, type Character } from '../types/character';
import { calculateFamiliarStats, isFamiliarPet } from '../utils/petStats';
import { getFamiliarAbilityLimit } from '../utils/runesmithFamiliar';
import { recalculateCharacter } from '../utils/characterRecalculator';
import { readSheet } from '../utils/__reference__/readSheet';
import { familiarCurrentHp, familiarScent, familiarSenses, familiarSkill, familiarSkilled, statesOtherSkills } from './compagniCarteLib';
import { Findings, LEVELS, master, MASTER_IDS, renderUi, visibleText, withFeats } from './compagniLib';

const PACK = path.resolve(__dirname, '../data/pf2e/familiar-abilities');

export interface FoundryFamiliarAbility { slug: string; name: string; rules: Array<{ key: string; selector?: string; path?: string }> }

/** Le chiavi con un numero sulla scheda del famiglio: `checkAbilityEffects` ne prova l'effetto */
const NUMERIC_RULE_KEYS: ReadonlySet<string> = new Set(['BaseSpeed', 'Sense', 'FlatModifier', 'Resistance', 'Immunity']);

/** Le chiavi che l'app non applica come numero: l'abilita' resta testo (le scelte di ChoiceSet si salvano in `abilityChoices`) */
const TEXT_RULE_KEYS: ReadonlySet<string> = new Set(['ActorTraits', 'GrantItem', 'TokenLight', 'RollOption', 'Note', 'ChoiceSet']);

/** ActiveEffectLike resta testo solo quando segna i tipi scelti per Resistenza */
const isTextRule = (rule: FoundryFamiliarAbility['rules'][number]) =>
    TEXT_RULE_KEYS.has(rule.key) || (rule.key === 'ActiveEffectLike' && !!rule.path?.startsWith('flags.pf2e.resistance.'));

/**
 * Le regole del famiglio di una forma che non sta ne' fra quelle numeriche ne' fra quelle che restano testo. In ruleCoverage.json la categoria e'
 * `dedicated` (K16 non ne guarda la forma): questo controllo e' cio' che vede una forma nuova che nessuno applica.
 */
export function otherShapeRules(abilities: FoundryFamiliarAbility[]): string[] {
    return abilities.flatMap(a => a.rules.filter(r => !NUMERIC_RULE_KEYS.has(r.key) && !isTextRule(r))
        .map(r => `${a.slug}: ${r.key}${r.path ? ` ${r.path}` : ''}`));
}

export function foundryFamiliarAbilities(): FoundryFamiliarAbility[] {
    return fs.readdirSync(PACK, { withFileTypes: true })
        .filter(e => e.isFile() && e.name.endsWith('.json') && e.name !== '_folders.json')
        .map(e => {
            const json = JSON.parse(fs.readFileSync(path.join(PACK, e.name), 'utf8')) as { name: string; system: { rules?: FoundryFamiliarAbility['rules'] } };
            return { slug: e.name.replace(/\.json$/, ''), name: json.name, rules: json.system.rules ?? [] };
        });
}

const normalize = (name: string) => name.toLowerCase().replace(/[^a-z]+/g, '');

/** Voci del catalogo dell'app che non stanno nel pacchetto Foundry per un motivo voluto */
const CATALOGUE_EXCEPTIONS: Record<string, string> = {};

export interface CatalogueResult { missing: string[]; invented: string[]; app: number; foundry: number }

export function compareCatalogue(): CatalogueResult {
    const foundry = foundryFamiliarAbilities();
    const names = new Set(foundry.map(a => normalize(a.name)));
    const catalogue = getFamiliarAbilities();
    const appNames = new Set(catalogue.map(a => normalize(a.name)));
    return {
        missing: foundry.filter(a => !appNames.has(normalize(a.name))).map(a => a.slug).sort(),
        invented: catalogue.filter(a => !names.has(normalize(a.name)) && !CATALOGUE_EXCEPTIONS[a.id]).map(a => a.id).sort(),
        app: catalogue.length,
        foundry: foundry.length,
    };
}

/** PG che lancia incantesimi: modificatore della caratteristica degli incantesimi */
function spellMod(character: Character): number | undefined {
    return readSheet(character).spell ? readSheet(character).mods[readSheet(character).spell!.ability] : undefined;
}

function familiarCard(character: Character, selected: string[], language: 'en' | 'it' = 'en', choices?: Record<string, string[]>): string {
    const pet = createFamiliar('Pip', selected, undefined, choices);
    const sheet = { ...character, pets: [pet] };
    return visibleText(renderUi(createElement(PetsPanel, { character: sheet, onCharacterUpdate: () => undefined }), language));
}

function checkNumbers(findings: Findings): number {
    let cases = 0;
    for (const id of MASTER_IDS) {
        for (const level of LEVELS) {
            cases += 1;
            const owner = master(id, level);
            const sheet = readSheet(owner);
            const pet = createFamiliar('Pip', []);
            if (!isFamiliarPet(pet)) continue;
            const stats = calculateFamiliarStats(pet, owner);
            const mod = spellMod(owner);
            const special = level + Math.max(3, mod ?? 3);
            const expected: Array<[string, number, number]> = [
                ['ca', stats.ac, sheet.ac],
                ['tempra', stats.saves.fortitude, sheet.fortitude],
                ['riflessi', stats.saves.reflex, sheet.reflex],
                ['volonta', stats.saves.will, sheet.will],
                ['percezione', stats.perception, special],
                ['furtivita', stats.stealth, special],
                ['pf', stats.hp, 5 * level],
            ];
            for (const [field, got, want] of expected) {
                if (got !== want) findings.add(`famiglio:numero:${field}`, `${id} ${level}: ${got}, atteso ${want}`);
            }
        }
    }
    return cases;
}

/** Cose che la carta del famiglio deve mostrare oltre a CA, PF, TS e Percezione, ognuna col suo valore (compagniCarteLib.ts) */
function checkCard(findings: Findings): number {
    const owner = master('wizard', 7);
    const text = familiarCard(owner, []);
    // Acrobazia come Percezione e Furtivita': livello + 3, o + caratteristica degli incantesimi se piu' alta
    const special = owner.level + Math.max(3, spellMod(owner) ?? 3);
    if (!familiarSenses(text)) findings.add('famiglio:carta:senza-visione-crepuscolare', text.slice(0, 300));
    if (!familiarSkill(text, 'Acrobatics', special)) findings.add('famiglio:carta:senza-acrobazia', `attesa Acrobatics ${special}: ${text.slice(0, 300)}`);
    if (!statesOtherSkills(text, owner.level)) findings.add('famiglio:carta:senza-modificatore-delle-altre-abilita', text.slice(0, 300));
    const markup = renderUi(createElement(PetsPanel, { character: { ...owner, pets: [createFamiliar('Pip', [])] }, onCharacterUpdate: () => undefined }), 'en');
    const card = markup.slice(markup.indexOf('familiar-view'));
    if (!familiarCurrentHp(card, 5 * owner.level)) findings.add('famiglio:carta:pf-correnti-non-registrabili', 'la vista del famiglio non mostra i PF correnti sul massimo con un comando per cambiarli');
    return 1;
}

/** Il valore che la carta deve mostrare quando l'abilita' e' scelta (Player Core pp. 212-213) */
const EFFECT_SHOWN: Record<string, (text: string, owner: Character) => boolean> = {
    'fam-scent': text => familiarScent(text),
    // Abile: il modificatore di quell'abilita' diventa livello + caratteristica degli incantesimi
    'fam-skilled': (text, owner) => familiarSkilled(text, owner.level + (spellMod(owner) ?? 0)),
    // Velocita': «It gains a fly Speed of 25 feet» e simili; Movimento Rapido porta a 40 piedi la Velocita' scelta
    'fam-amphibious': text => /Speed: 25 ft, swim 25 ft/.test(text),
    'fam-animated': text => /Speed: 25 ft/.test(text),
    'fam-burrower': text => /Speed: 25 ft, burrow 5 ft/.test(text),
    'fam-climber': text => /Speed: 25 ft, climb 25 ft/.test(text),
    'fam-flier': text => /Speed: 25 ft, fly 25 ft/.test(text),
    'fam-fast-movement': text => /Speed: 40 ft/.test(text),
    // Sensi
    'fam-darkvision': text => /Senses: [^.]*darkvision/.test(text),
    'fam-echolocation': text => /Senses: [^.]*echolocation \(precise, 20 ft\)/.test(text),
    'fam-tremorsense': text => /Senses: [^.]*tremorsense \(imprecise, 30 ft\)/.test(text),
    'fam-wavesense': text => /Senses: [^.]*wavesense \(imprecise, 30 ft\)/.test(text),
    'fam-soul-sight': text => /Senses: [^.]*lifesense \(30 ft\)/.test(text),
    // Robusto: +2 PF per livello sui 5 per livello
    'fam-tough': (text, owner) => new RegExp(`HP: ${7 * owner.level}(?!\\d)`).test(text),
    // Resistenze (livello 7 del PG di prova): meta' livello; 3 + meta' con la Resistenza Superiore; il livello con quella Maggiore
    'fam-resistance': (text, owner) => text.includes(`Resistances: fire ${Math.floor(owner.level / 2)}, cold ${Math.floor(owner.level / 2)}`),
    'fam-greater-resistance': (text, owner) => text.includes(`Resistances: fire ${3 + Math.floor(owner.level / 2)}`),
    'fam-major-resistance': (text, owner) => text.includes(`Resistances: fire ${owner.level}`),
    'fam-elemental-familiar-earth': (text, owner) => text.includes(`Resistances: physical ${Math.floor(owner.level / 2)} (except adamantine)`),
    'fam-elemental': text => /Immunities: bleed, paralyzed, poison, sleep, water/.test(text),
};

/** Le scelte che l'abilita' chiede, e le abilita' che servono perche' abbia qualcosa da aumentare */
const EFFECT_SETUP: Record<string, { choices?: Record<string, string[]>; with?: string[] }> = {
    'fam-skilled': { choices: { 'fam-skilled': ['arcana'] } },
    'fam-fast-movement': { choices: { 'fam-fast-movement': ['land'] } },
    'fam-resistance': { choices: { 'fam-resistance': ['fire', 'cold'] } },
    'fam-greater-resistance': { choices: { 'fam-resistance': ['fire', 'cold'] }, with: ['fam-resistance'] },
    'fam-major-resistance': { choices: { 'fam-resistance': ['fire', 'cold'] }, with: ['fam-resistance'] },
    'fam-elemental': { choices: { 'fam-elemental': ['water'] } },
};

/**
 * Abilita' con una regola numerica Foundry (velocita', senso, bonus) presenti nel catalogo dell'app: sceglierle deve far comparire il valore atteso.
 * Un'abilita' nuova senza valore atteso in EFFECT_SHOWN e' un rilievo: va aggiunta qui.
 */
function checkAbilityEffects(findings: Findings): number {
    const foundry = new Map(foundryFamiliarAbilities().map(a => [normalize(a.name), a]));
    const owner = master('wizard', 7);
    let cases = 0;
    for (const ability of getFamiliarAbilities()) {
        const rules = foundry.get(normalize(ability.name))?.rules.filter(r => NUMERIC_RULE_KEYS.has(r.key)) ?? [];
        if (rules.length === 0) continue;
        cases += 1;
        const shown = EFFECT_SHOWN[ability.id];
        if (!shown) findings.add(`famiglio:effetto-senza-valore-atteso:${ability.id}`, 'aggiungi il valore atteso in EFFECT_SHOWN');
        else if (!shown(familiarCard(owner, [...(EFFECT_SETUP[ability.id]?.with ?? []), ability.id], 'en', EFFECT_SETUP[ability.id]?.choices), owner)) findings.add(`famiglio:effetto-non-applicato:${ability.id}`, `regole Foundry: ${rules.map(r => r.key).join(', ')}`);
    }
    return cases;
}

const WITCH_EXTRA = (level: number) => 1 + [6, 12, 18].filter(l => level >= l).length;

function checkLimits(findings: Findings): number {
    let cases = 0;
    const plain = (className: string, level: number, extra: Partial<Character> = {}): Character =>
        recalculateCharacter({ ...createEmptyCharacter(), classId: getClassIdByName(className)!, level, ...extra });
    for (const level of LEVELS) {
        const rows: Array<[string, Character, number]> = [
            ['pet', plain('Fighter', level, {}), 2],
            ['strega', plain('Witch', level), 2 + WITCH_EXTRA(level)],
        ];
        if (level >= 2) rows.push(['famiglio-potenziato', withFeats(plain('Sorcerer', level), [['enhanced-familiar', 2]]), 4]);
        if (level >= 2) rows.push(['famiglio-potenziato-id', withFeats(plain('Sorcerer', level), [['N7dTFxpjXGn4ddq8', 2]]), 4]);
        if (level >= 8) rows.push(['famiglio-incredibile', withFeats(plain('Thaumaturge', level), [['enhanced-familiar', 2], ['incredible-familiar', 8]]), 6]);
        if (level >= 8) rows.push(['strega-incredibile', withFeats(plain('Witch', level), [['enhanced-familiar', 2], ['incredible-familiar', 8]]), 6 + WITCH_EXTRA(level)]);
        for (const [label, character, want] of rows) {
            cases += 1;
            const got = getFamiliarAbilityLimit(character);
            if (got !== want) findings.add(`famiglio:limite:${label.replace(/-id$/, '')}`, `livello ${level}: ${got}, atteso ${want}`);
        }
    }
    return cases;
}

function checkItalian(findings: Findings): number {
    for (const ability of getFamiliarAbilities()) {
        if (!ability.nameIt || !ability.descriptionIt) findings.add(`testo:famiglio-senza-italiano:${ability.id}`, ability.name);
        else if (/\b(feet|ft)\b/i.test(ability.descriptionIt)) findings.add(`testo:famiglio-piedi-in-italiano:${ability.id}`, ability.descriptionIt);
    }
    return getFamiliarAbilities().length;
}

export function auditFamiglio(): { findings: Findings; italian: Findings; catalogue: CatalogueResult; counts: Record<string, number> } {
    const findings = new Findings();
    const italian = new Findings();
    const catalogue = compareCatalogue();
    if (catalogue.missing.length > 0) findings.add('famiglio:catalogo-incompleto', `${catalogue.missing.length} abilita' del pacchetto Foundry non offerte: ${catalogue.missing.join(', ')}`);
    for (const id of catalogue.invented) findings.add(`famiglio:abilita-inventata:${id}`, 'non esiste nel pacchetto Foundry');
    for (const shape of otherShapeRules(foundryFamiliarAbilities())) findings.add('famiglio:regola-di-altra-forma', shape);
    const counts = {
        schede: checkNumbers(findings),
        carte: checkCard(findings),
        effetti: checkAbilityEffects(findings),
        limiti: checkLimits(findings),
        abilitaApp: checkItalian(italian),
        abilitaFoundry: catalogue.foundry,
    };
    return { findings, italian, catalogue, counts };
}
