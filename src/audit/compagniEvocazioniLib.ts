/**
 * Strato 6 dell'audit «compagni»: evocazioni.
 * Oracoli (indipendenti da utils/summonRules):
 *  - Player Core, tratto «summon»: livello massimo della creatura per rango 1-10 = -1, 1, 2, 3, 5, 7, 9, 11, 13, 15 (trascritto);
 *  - testo e livello di ogni incantesimo col tratto summon nei dati Foundry: rango base, livello al rango base, tratto richiesto;
 *  - JSON grezzo del bestiario per un campione di creature evocate (due per rango di Evoca Animale): CA, PF, TS e Percezione della scheda evocata.
 */
import { createElement } from 'react';
import fs from 'node:fs';
import path from 'node:path';
import { SummonCard } from '../components/desktop/SummonCard';
import { getCreatureIndex, loadCreature } from '../data/creatureIndex';
import { foundryCreatureToGMMonster } from '../utils/foundryCreatureToGMMonster';
import { filterSummonCandidates, maxSummonLevel, SUMMON_SPELL_RULES } from '../utils/summonRules';
import { createSummonedPet } from '../utils/summonedCreatures';
import { cardStat } from './compagniCarteLib';
import { Findings, renderUi, visibleText } from './compagniLib';

const PLAYER_CORE_MAX_LEVEL: Record<number, number> = { 1: -1, 2: 1, 3: 2, 4: 3, 5: 5, 6: 7, 7: 9, 8: 11, 9: 13, 10: 15 };

/** Incantesimi col tratto summon che non scelgono una creatura del bestiario */
const NOT_FROM_BESTIARY: Record<string, string> = {
    'phantasmal-minion': 'crea il servitore descritto dall\'incantesimo, non una creatura del bestiario',
};

interface SpellJson { system: { level: { value: number }; traits: { value: string[] }; description: { value: string } } }

function summonSpells(): Array<{ slug: string; level: number; text: string }> {
    const out: Array<{ slug: string; level: number; text: string }> = [];
    const walk = (dir: string) => {
        for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
            const p = path.join(dir, e.name);
            if (e.isDirectory()) walk(p);
            else if (e.name.endsWith('.json') && e.name !== '_folders.json') {
                const json = JSON.parse(fs.readFileSync(p, 'utf8')) as SpellJson;
                if (!json.system?.traits?.value?.includes('summon')) continue;
                const text = json.system.description.value.replace(/@UUID\[[^\]]*\]\{([^}]*)\}/g, '$1').replace(/<[^>]+>/g, ' ').replace(/[–−]/g, '-').replace(/\s+/g, ' ');
                out.push({ slug: e.name.replace(/\.json$/, ''), level: json.system.level.value, text });
            }
        }
    };
    walk(path.resolve(__dirname, '../data/pf2e/spells'));
    return out;
}

function checkRules(findings: Findings): number {
    for (const [rank, level] of Object.entries(PLAYER_CORE_MAX_LEVEL)) {
        if (maxSummonLevel(Number(rank)) !== level) findings.add(`evocazione:livello-per-rango:${rank}`, `${maxSummonLevel(Number(rank))}, manuale ${level}`);
    }
    const spells = summonSpells();
    for (const spell of spells) {
        const rule = SUMMON_SPELL_RULES[spell.slug];
        if (!rule) {
            if (!NOT_FROM_BESTIARY[spell.slug]) findings.add(`evocazione:incantesimo-senza-regola:${spell.slug}`, `rango ${spell.level}`);
            continue;
        }
        if (rule.minRank !== spell.level) findings.add(`evocazione:rango-minimo:${spell.slug}`, `${rule.minRank}, dati ${spell.level}`);
        const written = /(?:level (?:is )?(-?\d+) or lower|level is (-?\d+)|of level (-?\d+))/i.exec(spell.text);
        if (written) {
            const level = Number(written[1] ?? written[2] ?? written[3]);
            if (maxSummonLevel(spell.level) !== level) findings.add(`evocazione:livello-al-rango-base:${spell.slug}`, `${maxSummonLevel(spell.level)}, testo ${level}`);
        }
        const wanted = /creature that has the ([a-z]+)(?: or ([a-z]+))? trait/i.exec(spell.text);
        if (wanted) {
            const traits = [wanted[1], wanted[2]].filter(Boolean).map(t => t!.toLowerCase()).sort();
            if (JSON.stringify([...rule.anyTraits].sort()) !== JSON.stringify(traits)) findings.add(`evocazione:tratto:${spell.slug}`, `${rule.anyTraits}, testo ${traits}`);
        }
    }
    return spells.length;
}

async function checkCreatures(findings: Findings, italian: Findings): Promise<number> {
    const index = await getCreatureIndex();
    let cases = 0;
    for (let rank = 1; rank <= 10; rank++) {
        const candidates = filterSummonCandidates(index, 'summon-animal', rank);
        const tooHigh = candidates.filter(c => c.level > PLAYER_CORE_MAX_LEVEL[rank] || !c.traits.includes('animal') || c.rarity !== 'common');
        if (tooHigh.length) findings.add('evocazione:candidato-non-ammesso', `rango ${rank}: ${tooHigh.slice(0, 3).map(c => `${c.name} ${c.level}`).join(', ')}`);
        for (const entry of candidates.filter((c, i) => i % Math.max(1, Math.floor(candidates.length / 3)) === 0).slice(0, 3)) {
            const creature = await loadCreature(entry.id);
            if (!creature) { findings.add('evocazione:creatura-non-caricata', entry.id); continue; }
            cases += 1;
            const monster = foundryCreatureToGMMonster(creature, { id: `db:${entry.id}` });
            const pet = createSummonedPet(monster, { creatureId: entry.id, sourceKind: 'spell', sourceId: 'summon-animal', sourceName: 'Summon Animal', castRank: rank, now: 1, id: 'audit' });
            const system = creature.system as unknown as { saves: Record<'fortitude' | 'reflex' | 'will', { value: number }>; perception: { mod: number }; attributes: { ac: { value: number }; hp: { max: number } } };
            const data = pet.data.statblock;
            const pairs: Array<[string, number, number]> = [
                ['ca', data.ac, system.attributes.ac.value], ['pf', pet.data.hp.max, system.attributes.hp.max],
                ['tempra', data.fortitude, system.saves.fortitude.value], ['riflessi', data.reflex, system.saves.reflex.value],
                ['volonta', data.will, system.saves.will.value], ['percezione', data.perception, system.perception.mod],
            ];
            for (const [field, got, want] of pairs) if (got !== want) findings.add(`evocazione:scheda:${field}`, `${entry.name}: ${got}, bestiario ${want}`);
            const strikes = creature.items.filter(i => i.type === 'melee') as unknown as Array<{ name: string; system: { bonus: { value: number }; damageRolls: Record<string, { damage: string }> } }>;
            for (const strike of strikes) {
                if (!data.attacks.some(a => a.bonus === strike.system.bonus.value && a.name.startsWith(strike.name.split(' (')[0]))) {
                    findings.add('evocazione:scheda:colpi', `${entry.name} ${strike.name} +${strike.system.bonus.value}: ${data.attacks.map(a => `${a.name} +${a.bonus}`).join(', ')}`);
                }
            }
            const card = createElement(SummonCard, { pet, onChange: () => undefined, onDismiss: () => undefined });
            const english = visibleText(renderUi(card, 'en'));
            for (const [label, value] of [['AC', system.attributes.ac.value], ['HP', system.attributes.hp.max]] as const) {
                if (!cardStat(english, label, value)) findings.add('evocazione:carta:numero-assente', `${entry.name}: ${label} ${value}: ${english.slice(0, 300)}`);
            }
            if (/undefined|NaN|\[object|PF2E\./.test(english)) findings.add('evocazione:carta:testo-rotto', entry.name);
            const italianText = visibleText(renderUi(card, 'it'));
            const feet = /\b\d+\s*(?:feet|foot|ft)\b|\bpiedi\b/i.exec(italianText);
            if (feet) italian.add('testo:evocazione-piedi-in-italiano', `${entry.name}: …${italianText.slice(Math.max(0, feet.index - 60), feet.index + 20)}…`);
        }
    }
    return cases;
}

export async function auditEvocazioni() {
    const findings = new Findings();
    const italian = new Findings();
    const incantesimi = checkRules(findings);
    const creature = await checkCreatures(findings, italian);
    return { findings, italian, counts: { incantesimi, creatureCampione: creature, regole: Object.keys(SUMMON_SPELL_RULES).length } };
}
