/**
 * Strato 3 dell'audit «compagni»: eidolon dell'Evocatore.
 * Oracoli (indipendenti da data/eidolonTemplates e da classAbilityProgressions):
 *  - descrizioni dei privilegi Foundry class-features/summoner/<tipo>-eidolon.json: taglia, Velocita', sensi, attributi fissi (o i due blocchi
 *    di Elementale e Sciame), abilita', nomi delle capacita' iniziale / simbiosi (7°) / trascendenza (17°);
 *  - Impossible Magic, «Summoner», trascritto a mano: gradi dell'eidolon (Percezione E al 3°; Tempra E, M all'11°; Riflessi E al 9°; Volonta' E,
 *    M al 15°; attacchi senz'armi A, E al 5°, M al 13°; difesa senza armatura A, E all'11°, M al 19°), specializzazione (7°: 2/3/4, 15°: 4/6/8),
 *    caratteristica chiave +4 e l'altra +2, CA 10 + Des (tetto 3 o 4) + bonus d'oggetto 2 o 1 + competenza, attacco primario 1d8 e secondario 1d6,
 *    aumenti al 5°, 10°, 15°, 20° (+1; da +4 in su servono due aumenti), PF condivisi, abilita' condivise con l'evocatore;
 *  - testo Foundry dei talenti di evoluzione che cambiano un numero o un tratto.
 */
import { createElement } from 'react';
import fs from 'node:fs';
import path from 'node:path';
import { PetsPanel } from '../components/desktop/PetsPanel';
import { computeEidolonCombat, createEidolon, eidolonTemplates, getEidolonAttributes, getEidolonById, type EidolonAbilityBoosts } from '../data/pets';
import type { Character, EidolonAttribute, Proficiency } from '../types/character';
import { getEidolonFeatEffects } from '../utils/eidolonFeats';
import { calculateEidolonStats, isEidolonPet } from '../utils/petStats';
import { readSheet } from '../utils/__reference__/readSheet';
import { eidolonArmorClass, eidolonSkill } from './compagniCarteLib';
import { Findings, LEVELS, master, renderUi, visibleText, withFeats } from './compagniLib';

const DATA = path.resolve(__dirname, '../data/pf2e');
const ATTRIBUTES: EidolonAttribute[] = ['str', 'dex', 'con', 'int', 'wis', 'cha'];

export function plainText(html: string): string {
    return html
        .replace(/@UUID\[[^\]]*\]\{([^}]*)\}/g, '$1')
        .replace(/@UUID\[[^\]]*\.([^.\]]*)\]/g, '$1')
        .replace(/@\w+\[[^\]]*\](?:\{([^}]*)\})?/g, '$1')
        .replace(/<[^>]+>/g, ' ')
        .replace(/[–−]/g, '-')
        .replace(/\s+/g, ' ')
        .trim();
}

export function readDescription(relative: string): string {
    const json = JSON.parse(fs.readFileSync(path.join(DATA, relative), 'utf8')) as { system: { description: { value: string } } };
    return plainText(json.system.description.value);
}

const BLOCK = /Str \+?(-?\d+), Dex \+?(-?\d+), Con \+?(-?\d+), Int \+?(-?\d+), Wis \+?(-?\d+), Cha \+?(-?\d+); \+(\d) AC \(\+(\d) Dex cap\)/g;

export interface EidolonOracle {
    sizes: string[];
    speed: number;
    senses: string;
    fixed?: Record<'con' | 'int' | 'wis' | 'cha', number>;
    blocks: Array<{ attributes: Record<EidolonAttribute, number>; acBonus: number; dexCap: number }>;
    text: string;
}

export function eidolonOracle(id: string): EidolonOracle {
    const text = readDescription(`class-features/summoner/${id}-eidolon.json`);
    const sizes = /\bSize ((?:Medium|Small|Large)(?: or (?:Medium|Small|Large))?|Medium \(condensed\))/.exec(text)?.[1]?.toLowerCase().replace(' (condensed)', '').split(' or ') ?? [];
    const speed = Number(/\bSpeed (\d+) feet/.exec(text)?.[1] ?? NaN);
    const senses = /\bSenses (.+?) (?:Languages?|Speed)\b/.exec(text)?.[1] ?? '';
    const f = /Eidolon Attributes Con \+?(-?\d+), Int \+?(-?\d+), Wis \+?(-?\d+), Cha \+?(-?\d+)/.exec(text);
    const blocks = [...text.matchAll(BLOCK)].map(m => ({
        attributes: { str: +m[1], dex: +m[2], con: +m[3], int: +m[4], wis: +m[5], cha: +m[6] }, acBonus: +m[7], dexCap: +m[8],
    }));
    return { sizes, speed, senses, ...(f ? { fixed: { con: +f[1], int: +f[2], wis: +f[3], cha: +f[4] } } : {}), blocks, text };
}

// --- gradi trascritti da Impossible Magic ---
type Steps = Array<[number, Proficiency]>;
const RANKS: Record<'perception' | 'fortitude' | 'reflex' | 'will' | 'unarmed' | 'defense', Steps> = {
    perception: [[1, 'trained'], [3, 'expert']],
    fortitude: [[1, 'expert'], [11, 'master']],
    reflex: [[1, 'trained'], [9, 'expert']],
    will: [[1, 'expert'], [15, 'master']],
    unarmed: [[1, 'trained'], [5, 'expert'], [13, 'master']],
    defense: [[1, 'trained'], [11, 'expert'], [19, 'master']],
};
const RANK_VALUE: Record<Proficiency, number> = { untrained: 0, trained: 2, expert: 4, master: 6, legendary: 8 };
const rankAt = (steps: Steps, level: number): Proficiency => [...steps].reverse().find(([from]) => level >= from)![1];
const prof = (steps: Steps, level: number) => RANK_VALUE[rankAt(steps, level)] + level;
function specialization(level: number): number {
    if (level < 7) return 0;
    const base = ({ expert: 2, master: 3, legendary: 4 } as Record<string, number>)[rankAt(RANKS.unarmed, level)] ?? 0;
    return level >= 15 ? base * 2 : base;
}

/** Aumenti di prova: Forza, Destrezza, Costituzione e Saggezza a ogni soglia */
const BOOSTS: EidolonAbilityBoosts = Object.fromEntries([5, 10, 15, 20].map(l => [l, ['str', 'dex', 'con', 'wis']])) as EidolonAbilityBoosts;

function boosted(base: Record<EidolonAttribute, number>, level: number): Record<EidolonAttribute, number> {
    const out = { ...base };
    const half: Partial<Record<EidolonAttribute, boolean>> = {};
    for (const boostLevel of [5, 10, 15, 20]) {
        if (level < boostLevel) break;
        for (const a of ['str', 'dex', 'con', 'wis'] as EidolonAttribute[]) {
            if (out[a] < 4) out[a] += 1;
            else if (half[a]) { out[a] += 1; half[a] = false; } else half[a] = true;
        }
    }
    return out;
}

const SENSE_NAMES: Array<[RegExp, RegExp]> = [[/darkvision/i, /darkvision/i], [/low-light/i, /low-light/i], [/motion sense/i, /motion sense/i]];

/** La carta dell'eidolon di quel tipo, come markup (EN) */
function eidolonCardMarkup(typeId: string, level: number): string {
    const owner = master('summoner', level);
    return renderUi(createElement(PetsPanel, { character: { ...owner, pets: [createEidolon('Auriel', typeId, level)] }, onCharacterUpdate: () => undefined }), 'en');
}

/** Un menu a tendina della carta offre la taglia Piccola */
const offersSmallSize = (typeId: string): boolean => /<option[^>]*value="small"|<option[^>]*>Small</i.test(eidolonCardMarkup(typeId, 7));

function checkTemplates(findings: Findings): number {
    let cases = 0;
    for (const template of eidolonTemplates) {
        const id = template.id;
        const oracle = eidolonOracle(id);
        if (oracle.sizes.length === 0 || Number.isNaN(oracle.speed) || (!oracle.fixed && oracle.blocks.length !== 2)) {
            findings.add(`eidolon:oracolo-illeggibile:${id}`, JSON.stringify({ sizes: oracle.sizes, speed: oracle.speed, blocks: oracle.blocks.length }));
            continue;
        }
        if (!oracle.sizes.includes(template.size)) findings.add(`eidolon:taglia:${id}`, `${template.size}, ammesse ${oracle.sizes.join('/')}`);
        // Tipi che possono essere Piccoli o Medi: la scheda deve offrire la scelta (un menu con la taglia Piccola)
        if (oracle.sizes.includes('small') && oracle.sizes.length > 1 && !offersSmallSize(id)) findings.add('eidolon:taglia-piccola-non-selezionabile', id);
        if (template.speed.land !== oracle.speed) findings.add(`eidolon:velocita:${id}`, `${template.speed.land}, atteso ${oracle.speed}`);
        for (const [inOracle, inApp] of SENSE_NAMES) {
            if (inOracle.test(oracle.senses) && !template.senses.some(s => inApp.test(s))) findings.add(`eidolon:senso-mancante:${id}`, `testo «${oracle.senses}», app ${JSON.stringify(template.senses)}`);
        }
        if (template.senses.some(s => /darkvision/i.test(s)) && !/darkvision/i.test(oracle.senses)) findings.add(`eidolon:senso-in-piu:${id}`, `testo «${oracle.senses}», app ${JSON.stringify(template.senses)}`);
        // Nomi delle capacita'
        const lower = oracle.text.toLowerCase().replace(/[’']/g, '\'');
        for (const ability of template.abilities) {
            // «Dragon Breath (Eidolon)» e' il nome dell'azione Foundry (actions/class/summoner): il privilegio la chiama «Dragon Breath»
            const name = ability.name.toLowerCase().replace(/[’']/g, '\'').replace(/ \(eidolon\)$/, '');
            if (!lower.includes(name)) findings.add(`eidolon:capacita-non-nel-testo:${id}:${ability.id}`, ability.name);
            if (!ability.nameIt || !ability.descriptionIt) findings.add(`testo:eidolon-senza-italiano:${ability.id}`, ability.name);
            else if (/\b(feet|foot|ft)\b/i.test(ability.descriptionIt)) findings.add(`testo:eidolon-piedi-in-italiano:${ability.id}`, ability.descriptionIt);
        }
        for (const kind of ['initial', 'symbiosis', 'transcendence']) {
            if (!template.abilities.some(a => a.kind === kind)) findings.add(`eidolon:capacita-mancante:${id}:${kind}`, kind);
        }

        for (const key of ['str', 'dex'] as const) {
            const block = oracle.fixed
                ? { attributes: { str: key === 'str' ? 4 : 2, dex: key === 'dex' ? 4 : 2, ...oracle.fixed }, acBonus: key === 'str' ? 2 : 1, dexCap: key === 'str' ? 3 : 4 }
                : oracle.blocks.find(b => (key === 'str' ? b.dexCap === 3 : b.dexCap === 4))!;
            for (const level of LEVELS) {
                cases += 1;
                const want = boosted(block.attributes, level);
                const got = getEidolonAttributes(template, level, BOOSTS, { keyAttribute: key });
                for (const a of ATTRIBUTES) if (got[a] !== want[a]) findings.add(`eidolon:attributo:${id}:${key}:${a}`, `liv ${level}: ${got[a]}, atteso ${want[a]}`);
                const combat = computeEidolonCombat(template, level, BOOSTS, { keyAttribute: key });
                const checks: Array<[string, number, number]> = [
                    ['ca', combat.armorClass, 10 + Math.min(want.dex, block.dexCap) + block.acBonus + prof(RANKS.defense, level)],
                    ['percezione', combat.perception.modifier, want.wis + prof(RANKS.perception, level)],
                    ['tempra', combat.saves.fortitude.modifier, want.con + prof(RANKS.fortitude, level)],
                    ['riflessi', combat.saves.reflex.modifier, want.dex + prof(RANKS.reflex, level)],
                    ['volonta', combat.saves.will.modifier, want.wis + prof(RANKS.will, level)],
                    ['attacco-primario', combat.attacks[0]?.attackBonus, want.str + prof(RANKS.unarmed, level)],
                    ['attacco-secondario', combat.attacks[1]?.attackBonus, Math.max(want.str, want.dex) + prof(RANKS.unarmed, level)],
                ];
                for (const [field, value, expected] of checks) {
                    // I dati di Ooze e Sciame possono avere regole proprie: la chiave porta il tipo solo se serve a distinguere
                    if (value !== expected) findings.add(`eidolon:numero:${field}`, `${id} ${key} liv ${level}: ${value}, atteso ${expected}`);
                }
                const damage = want.str + specialization(level);
                const formula = (die: string) => (damage === 0 ? `1${die}` : `1${die}${damage > 0 ? '+' : ''}${damage}`);
                if (combat.attacks[0]?.damage !== formula('d8')) findings.add('eidolon:numero:danno-primario', `${id} ${key} liv ${level}: ${combat.attacks[0]?.damage}, atteso ${formula('d8')}`);
                if (combat.attacks[1]?.damage !== formula('d6')) findings.add('eidolon:numero:danno-secondario', `${id} ${key} liv ${level}: ${combat.attacks[1]?.damage}, atteso ${formula('d6')}`);
                const secondary = combat.attacks[1]?.traits ?? [];
                if (!secondary.includes('agile') || !secondary.includes('finesse')) findings.add(`eidolon:tratti-secondario:${id}`, secondary.join(','));
            }
        }
        for (const attack of template.attacks) if (!attack.nameIt || attack.nameIt === attack.name) findings.add(`testo:eidolon-attacco-non-tradotto:${id}:${attack.name}`, attack.nameIt ?? '');
    }
    return cases;
}

/** Cosa deve cambiare nelle statistiche per ogni talento di evoluzione che, nel testo, cambia un numero o un tratto */
type Evolution =
    | { kind: 'numbers'; check: (after: ReturnType<typeof computeEidolonCombat>, before: ReturnType<typeof computeEidolonCombat>, level: number) => string | undefined }
    | { kind: 'no-numbers'; reason: string };

const expect = (ok: boolean, what: string) => (ok ? undefined : what);
const action = (reason: string): Evolution => ({ kind: 'no-numbers', reason });
const numbers = (check: Extract<Evolution, { kind: 'numbers' }>['check']): Evolution => ({ kind: 'numbers', check });

export const EVOLUTION_FEATS: Record<string, Evolution> = {
    'alacritous-action': numbers((a, b) => expect(a.speed.land === b.speed.land + 10, `Velocita' ${a.speed.land}`)),
    'burrowing-form': numbers(a => expect(a.speed.burrow === 15, `scavo ${a.speed.burrow}`)),
    'airborne-form': numbers(a => expect(a.speed.fly === a.speed.land, `volo ${a.speed.fly}`)),
    'amphibious-form': numbers(a => expect(a.speed.swim === Math.min(a.speed.land, 25), `nuoto ${a.speed.swim}`)),
    'hulking-size': numbers(a => expect(a.size === 'large' && a.reach === 10, `${a.size} portata ${a.reach}`)),
    'towering-size': numbers(a => expect(a.size === 'huge' && a.reach === 15, `${a.size} portata ${a.reach}`)),
    'expanded-senses': numbers(a => expect(['low-light', 'darkvision', 'scent'].every(s => a.senses?.some(x => x.includes(s))), JSON.stringify(a.senses))),
    'vibration-sense': numbers(a => expect(!!a.senses?.some(x => x.includes('tremorsense')), JSON.stringify(a.senses))),
    'ever-vigilant-senses': numbers((a, b) => expect(a.perception.modifier === b.perception.modifier + 2, `Percezione ${a.perception.modifier}`)),
    'resilient-shell': numbers((a, _b, level) => expect(!!a.resistances?.includes(`physical ${level >= 17 ? 6 : 5}`), JSON.stringify(a.resistances))),
    'energy-heart': numbers((a, _b, level) => expect(!!a.resistances?.includes(`fire ${Math.max(1, Math.floor(level / 2))}`) && a.attacks.some(x => x.damageType === 'fire'), JSON.stringify(a.resistances))),
    'dual-energy-heart': numbers(a => expect(a.attacks.some(x => x.traits?.some(t => t.startsWith('versatile-'))) && (a.resistances?.length ?? 0) >= 2, JSON.stringify(a.resistances))),
    'energy-resistance': numbers((a, _b, level) => expect(!!a.resistances?.includes(`fire ${level}`), JSON.stringify(a.resistances))),
    'ranged-combatant': numbers((a, b) => expect(a.attacks.length === b.attacks.length + 1 && a.attacks[a.attacks.length - 1].damage.startsWith('1d4'), a.attacks.map(x => x.damage).join(' '))),
    // Cambiano un tratto di un Colpo: la scelta del Colpo e del tratto deve poter arrivare sulla scheda
    'advanced-weaponry': numbers((a, b) => expect(JSON.stringify(a.attacks) !== JSON.stringify(b.attacks), 'il Colpo non cambia')),
    'weighty-impact': numbers((a, b) => expect(JSON.stringify(a.attacks) !== JSON.stringify(b.attacks), 'il Colpo scelto non prende l\'altro tratto')),
    // Stati che si attivano al tavolo: serve un interruttore che cambi i numeri (decisione utente: mai solo testo)
    'phase-out': numbers((a, b) => expect(JSON.stringify(a.resistances) !== JSON.stringify(b.resistances), 'nessun modo di attivare la resistenza a tutti i danni')),
    'shrink-down': numbers((a, b) => expect(a.size !== b.size, 'nessun modo di ridurre la taglia')),
    'spell-repelling-form': numbers((a, b) => expect(a.saves.will.modifier === b.saves.will.modifier + 1, `Volonta' ${a.saves.will.modifier}`)),
    'nimble-form': action('cambia la penalita\' di attacco multiplo: la scheda dell\'eidolon non ha una riga MAP, c\'e\' la nota'),
    'bloodletting-claws': action('danno persistente al critico: nota sulla scheda'),
    'hobbling-criticals': action('effetto sul bersaglio al critico: nota'),
    'magical-understudy': action('incantesimi innati: nota'),
    'magical-adept': action('incantesimi innati: nota'),
    'magical-master': action('incantesimi innati: nota'),
    'glider-form': action('planata: nessun numero della scheda'),
    'merciless-rend': action('azione'),
    'protective-bond': action('reazione'),
    'pushing-attack': action('azione Spingere aggiunta al Colpo'),
    'grasping-limbs': action('azione Afferrare aggiunta al Colpo'),
    'guiding-retort': action('reazione'),
    'piercing-jab': action('azione'),
    'eidolons-trample': action('azione'),
    'miniaturize': action('estende Shrink Down (Minuscolo)'),
    'steed-form': action('azioni in sella'),
    'defend-summoner': action('azione'),
    'blood-frenzy': action('azione'),
    'eidolons-retort': action('reazione'),
    'eidolons-wrath': action('incantesimo di collegamento'),
    'constricting-hold': action('azione'),
    'surprising-leap': action('azione'),
};

/** Talenti Foundry del Evocatore col tratto «evolution» */
export function foundryEvolutionFeats(): Array<{ slug: string; level: number }> {
    const root = path.join(DATA, 'feats/class/summoner');
    const out: Array<{ slug: string; level: number }> = [];
    for (const dir of fs.readdirSync(root, { withFileTypes: true }).filter(d => d.isDirectory())) {
        for (const file of fs.readdirSync(path.join(root, dir.name))) {
            if (!file.endsWith('.json') || file === '_folders.json') continue;
            const json = JSON.parse(fs.readFileSync(path.join(root, dir.name, file), 'utf8')) as { system: { level: { value: number }; traits: { value: string[] } } };
            if (json.system.traits.value.includes('evolution')) out.push({ slug: file.replace(/\.json$/, ''), level: json.system.level.value });
        }
    }
    return out.sort((a, b) => a.slug.localeCompare(b.slug));
}

const PREREQUISITES: Record<string, string[]> = { 'dual-energy-heart': ['energy-heart'], 'energy-resistance': ['energy-heart'], 'towering-size': ['hulking-size'] };

function checkEvolutions(findings: Findings): number {
    let cases = 0;
    const template = getEidolonById('beast')!;
    for (const feat of foundryEvolutionFeats()) {
        const entry = EVOLUTION_FEATS[feat.slug];
        if (!entry) { findings.add(`eidolon:evoluzione-non-classificata:${feat.slug}`, `liv ${feat.level}`); continue; }
        if (entry.kind !== 'numbers') continue;
        for (const level of [...new Set([feat.level, 14, 20])].filter(l => l >= feat.level)) {
            cases += 1;
            const owner = master('summoner', level);
            const prerequisites = (PREREQUISITES[feat.slug] ?? []).map(s => [s, feat.level] as [string, number]);
            // Gli stati che si attivano al tavolo (Spell-Repelling Form, Shrink Down, Phase Out) sono accesi: valgono solo col loro talento
            const data = { type: 'beast', saveVsMagic: true, shrunkTo: 'small', phaseOut: true, evolution: { energyTypes: ['fire', 'cold'], advancedTrait: 'disarm', advancedAttack: 0 } };
            const options = (character: typeof owner) => ({ effects: getEidolonFeatEffects(character, data as never, 'beast') });
            const before = computeEidolonCombat(template, level, {}, options(withFeats(owner, prerequisites)));
            const after = computeEidolonCombat(template, level, {}, options(withFeats(owner, [...prerequisites, [feat.slug, feat.level]])));
            const problem = entry.check(after, before, level);
            if (problem) findings.add(`eidolon:evoluzione-non-applicata:${feat.slug}`, `liv ${level}: ${problem}`);
        }
    }
    return cases;
}

/**
 * Il modificatore di un'abilita' condivisa che la carta dell'eidolon deve dare: la sola COMPETENZA dell'evocatore (grado letto dalla scheda: grado +
 * livello, 0 se non addestrato) piu' il modificatore di caratteristica dell'eidolon. I bonus d'oggetto e di stato del PG non passano all'eidolon.
 */
export function expectedEidolonSkill(owner: Character, skill: string, eidolonAttribute: number): number {
    const own = owner.skills.find(s => s.name.toLowerCase() === skill.toLowerCase());
    if (!own) throw new Error(`Abilita' "${skill}" non trovata sulla scheda`);
    const proficiency = own.proficiency === 'untrained' ? 0 : RANK_VALUE[own.proficiency] + owner.level;
    return proficiency + eidolonAttribute;
}

function checkCard(findings: Findings): number {
    let cases = 0;
    for (const level of LEVELS) {
        cases += 1;
        const owner = master('summoner', level);
        const pet = createEidolon('Auriel', 'angel', level);
        if (!isEidolonPet(pet)) continue;
        const stats = calculateEidolonStats(pet, { ...owner, pets: [pet] })!;
        if (stats.hitPoints.max !== owner.hitPoints.max) findings.add('eidolon:pf-non-condivisi', `liv ${level}: ${stats.hitPoints.max} / ${owner.hitPoints.max}`);
        const markup = renderUi(createElement(PetsPanel, { character: { ...owner, pets: [pet] }, onCharacterUpdate: () => undefined }), 'en');
        const text = visibleText(markup);
        // Intestazione, tradizione e riquadro delle statistiche: tutto cio' che precede il primo titolo di sezione (le capacita', piu' sotto, possono
        // contenere il nome del tipo per caso: «Angelic Mercy»)
        const header = visibleText(markup.split('<h4')[0]);
        // «Gli eidolon condividono le competenze nelle abilita' dell'evocatore»: la carta deve dare il modificatore da tirare, cioe' la competenza
        // dell'evocatore col modificatore di caratteristica dell'eidolon (Angelo: Carisma dal privilegio Foundry)
        const diplomacy = expectedEidolonSkill(owner, 'Diplomacy', eidolonOracle('angel').fixed!.cha);
        if (!eidolonSkill(text, 'Diplomacy', diplomacy)) findings.add('eidolon:carta:senza-modificatori-di-abilita', `liv ${level}: attesa Diplomacy +${diplomacy}`);
        // CA attesa senza aumenti, chiave Forza: 10 + Des 2 + 2 d'oggetto + difesa senza armatura
        const armorClass = 10 + 2 + 2 + prof(RANKS.defense, level);
        if (!eidolonArmorClass(text, armorClass)) findings.add('eidolon:carta:senza-ca', `liv ${level}: attesa AC ${armorClass}`);
        if (!/\bAngel\b/i.test(header)) findings.add('eidolon:carta:senza-tipo', `liv ${level}: ${header.slice(0, 120)}`);
    }
    return cases;
}

export function auditEidolon(): { findings: Findings; italian: Findings; counts: Record<string, number> } {
    const all = new Findings();
    const counts = { tipi: eidolonTemplates.length, schede: checkTemplates(all), evoluzioni: checkEvolutions(all), carte: checkCard(all), talentiEvoluzione: foundryEvolutionFeats().length };
    // I rilievi di testo vanno nello strato «testo»
    const findings = new Findings().merge(all, key => !key.startsWith('testo:'));
    const italian = new Findings().merge(all, key => key.startsWith('testo:'));
    return { findings, italian, counts };
}
