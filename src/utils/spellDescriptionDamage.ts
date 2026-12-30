import type { Character } from '../types/character';
import type { ProseDamageKind } from '../data/spellProseDamage';
import { extractDamageFromDescription, simplifyFoundryFormula } from './pf2e-math';
import { cleanImpulseFormula } from './impulseRollModifiers';
import { evaluateArithmetic, resolveItemRankInDice } from './itemRankDice';

/** Il sanguinamento è un danno persistente anche quando il tag dice solo `[bleed]` (Player Core, tipi di danno) */
const isPersistentPart = (categories: string[]): boolean => categories.includes('persistent') || categories.includes('bleed');

/** Toglie dalla description i tag `@Damage[...]` con una parte persistente (le parentesi si trovano per profondità: "@Damage[(1[splash])[cold]]") */
export function stripPersistentDamageTags(description: string): string {
    let out = '';
    let i = 0;
    while (i < description.length) {
        const start = description.indexOf('@Damage[', i);
        if (start < 0) { out += description.slice(i); break; }
        let depth = 1;
        let j = start + '@Damage['.length;
        for (; j < description.length && depth > 0; j++) {
            if (description[j] === '[') depth++;
            else if (description[j] === ']') depth--;
        }
        const tag = description.slice(start, j);
        // il testo tra graffe che segue il tag ("{etichetta}") va via con lui
        const label = description.slice(j).match(/^\{[^}]*\}/);
        out += description.slice(i, start);
        if (/\[[^\]]*\b(?:persistent|bleed)\b/.test(tag)) i = j + (label ? label[0].length : 0);
        else { out += tag; i = j; }
    }
    return out;
}

// (in un modulo senza dipendenze: lo usa anche la descrizione ricca, richDescription.ts)
export { resolveItemRankInDice };

/** Un tiro scritto nel testo: la formula coi tipi ("50 fire + 2d6 persistent fire") e se è una cura */
export interface SpellTextRoll {
    damage: string;
    healing?: true;
    /** Chiave i18n del bersaglio o della condizione, anche nel registro condiviso. */
    targetKey?: string;
    kind?: ProseDamageKind;
}

interface DamageTag { content: string; start: number; end: number }

/** I tag `@Damage[...]` con la loro posizione (parentesi per profondità; `end` comprende l'eventuale «{etichetta}») */
function damageTags(text: string): DamageTag[] {
    const tags: DamageTag[] = [];
    const tagStart = /@Damage\[/g;
    for (let m = tagStart.exec(text); m; m = tagStart.exec(text)) {
        let depth = 1;
        let i = m.index + m[0].length;
        const from = i;
        for (; i < text.length && depth > 0 && text[i] !== '<'; i++) {
            if (text[i] === '[') depth++;
            else if (text[i] === ']') depth--;
        }
        // Un «]» mancante non si mangia il resto del testo: il tag finisce al suo primo «]»
        const close = depth === 0 ? i - 1 : text.indexOf(']', from);
        if (close <= from) continue;
        const label = text.slice(close + 1).match(/^\{[^}]*\}/);
        tags.push({ content: text.slice(from, close), start: m.index, end: close + 1 + (label ? label[0].length : 0) });
        tagStart.lastIndex = close + 1;
    }
    return tags;
}

/** Le parti di un tag: separate dalle virgole di primo livello, senza le opzioni dopo «|» */
function tagParts(content: string): string[] {
    const parts = [''];
    let depth = 0;
    for (const ch of content.split('|')[0]) {
        if (ch === '[' || ch === '(') depth++;
        else if (ch === ']' || ch === ')') depth--;
        if (ch === ',' && depth === 0) parts.push('');
        else parts[parts.length - 1] += ch;
    }
    return parts.map(p => p.trim()).filter(Boolean);
}

/** Un tag come un tiro: le sue parti si sommano (stesso colpo), ognuna col suo tipo */
function rollOfTag(content: string, character: Character): SpellTextRoll | undefined {
    let healing = false;
    const parts = tagParts(content).flatMap(part => {
        const raw = extractDamageFromDescription(`@Damage[${part}]`)?.[0];
        if (!raw) return [];
        const categories = (part.match(/\[([^[\]]*)\]\s*$/)?.[1] ?? '').split(',').map(s => s.trim()).filter(Boolean);
        healing ||= categories.includes('healing');
        const type = categories.find(c => !['healing', 'persistent', 'splash', 'precision', 'untyped'].includes(c));
        const formula = cleanImpulseFormula(simplifyFoundryFormula(raw, character));
        // A flat number written as an expression of the rank (Unblinking Flame Aura «3*@item.level») gives its number; «3d4+0» is «3d4»
        const value = String(evaluateArithmetic(formula) ?? formula).replace(/(?<=d\d+)[+-]0$/, '');
        return [[value, isPersistentPart(categories) ? 'persistent' : '', type ?? ''].filter(Boolean).join(' ')];
    });
    return parts.length ? { damage: parts.join(' + '), ...(healing ? { healing: true as const } : {}) } : undefined;
}

/**
 * I tag del testo che valgono al rango del lancio: quelli del testo base; quelli di «Heightened (Nth)» li sostituiscono dal rango N
 * quando sono altrettanti (Chromatic Ray 6th, Fiery Body 9th). Gli incrementi «Heightened (+N)» non sono tiri.
 */
function tagsAtRank(text: string, rank: number | undefined): DamageTag[] {
    const marks = [...text.matchAll(/<strong>\s*Heightened\s*\(([^)]*)\)/g)];
    const all = damageTags(text);
    if (marks.length === 0) return all;
    const base = all.filter(t => t.start < marks[0].index);
    let chosen = base;
    let chosenRank = 0;
    marks.forEach((mark, i) => {
        const at = Number(/^(\d+)(?:st|nd|rd|th)$/.exec(mark[1].trim())?.[1]);
        if (!at || rank === undefined || rank < at || at < chosenRank) return;
        const section = all.filter(t => t.start > mark.index && t.start < (marks[i + 1]?.index ?? text.length));
        // Without base dice these are newly available actions. Punch remains available alongside Crush.
        if (!base.length) chosen = chosen.concat(section);
        else if (section.length === base.length) { chosen = section; chosenRank = at; }
    });
    return chosen;
}

/**
 * I tiri di un incantesimo letti dai `@Damage[...]` della descrizione: **un tiro per tag**, perché tag diversi sono alternative
 * (colori, esiti, stadi, cura o danno) e non si sommano. Si uniscono solo quelli che il testo lega («3d10 cold damage and 3d10
 * bludgeoning damage»); i doppioni identici contano una volta. Stessa pulizia dell'ImpulsePanel (`cleanImpulseFormula`).
 * `opts.withoutPersistent` (incantesimi con solo persistente, B250): i tag `[persistent,...]` sono gli esiti del persistente, non un tiro base;
 * `opts.rank` risolve `@item.rank` e sceglie i valori «Heightened (Nth)».
 */
export function spellDescriptionRolls(description: string, character: Character, opts: { withoutPersistent?: boolean; rank?: number } = {}): SpellTextRoll[] {
    let text = opts.withoutPersistent ? stripPersistentDamageTags(description) : description;
    if (opts.rank !== undefined) text = resolveItemRankInDice(text, opts.rank);
    const rolls: SpellTextRoll[] = [];
    let previousEnd = -1;
    for (const tag of tagsAtRank(text, opts.rank)) {
        const roll = rollOfTag(tag.content, character);
        if (!roll) continue;
        const last = rolls[rolls.length - 1];
        const joined = last && previousEnd >= 0 && !last.healing === !roll.healing
            && /^\s*(?:damage\s+)?(?:and|plus)\s+$/i.test(text.slice(previousEnd, tag.start));
        if (joined) last.damage += ` + ${roll.damage}`;
        else rolls.push(roll);
        previousEnd = tag.end;
    }
    return rolls.filter((roll, i) => rolls.findIndex(r => r.damage === roll.damage && !r.healing === !roll.healing) === i);
}
