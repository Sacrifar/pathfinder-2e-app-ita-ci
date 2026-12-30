/**
 * I tiri di un incantesimo senza danno nel dato, con quello che ci mette il personaggio: un solo posto per i pulsanti della
 * finestra dei dadi e per la cella «Danni» delle righe (classe, innati, oggetti, bastoni), così dicono sempre le stesse cose.
 */
import type { LoadedSpell } from '../../../data/pf2e-loader';
import { isSecondaryDamage } from '../../../data/spellProseDamage';
import type { Character } from '../../../types/character';
import { addPersistentBonusToDamageText, withPersistentBonuses } from '../../../utils/persistentDamageBonus';
import type { SpellTextRoll } from '../../../utils/spellDescriptionDamage';
import { getSpellPersistentRolls } from '../../../utils/spellFailurePersistent';
import { applySpellDamageRestrictions, resolveSpellDamage } from '../../../utils/spellRollModifiers';
import { applySpellshapeDamageType } from '../../../utils/spellshapeEffects';
import { getSpellHealingSteps } from '../../../utils/spellTextHealing';
import { getSpellTextRolls } from '../../../utils/spellTextRolls';

type ShapeOptions = Parameters<typeof applySpellshapeDamageType>[3];

/** Anche i Colpi successivi ricevono i buff ai danni. Il plasmaggio può cambiare il tipo di tutti i danni. */
export function getSpellTextRollFormulas(character: Character, spell: LoadedSpell, castRank: number, shape?: ShapeOptions): SpellTextRoll[] {
    const rolls = getSpellTextRolls(character, spell, castRank).map(roll => {
        if (roll.healing) return roll;
        const typed = shape ? applySpellshapeDamageType(character, spell, roll.damage, shape) : roll.damage;
        const damage = roll.kind === 'secondary' ? applySpellDamageRestrictions(character, typed)
            : withPersistentBonuses(character, resolveSpellDamage(character, spell, typed, castRank, 0, shape?.origin, !isSecondaryDamage(roll.kind)).damage);
        return { ...roll, damage };
    }).filter(roll => !!roll.damage);
    // Spiritual Secret può rendere identici i tre tipi fisici. Conserva invece le scelte con effetti diversi.
    return rolls.filter((roll, i) => !roll.targetKey || rolls.findIndex(other =>
        other.damage === roll.damage && other.targetKey === roll.targetKey && other.healing === roll.healing) === i);
}

/** Alternative di un lancio: separate da «/», mai sommate; il tipo comune si scrive una volta («4d10 / 4d8 vitalità») */
function alternativesText(list: string[]): string {
    const unique = [...new Set(list)];
    const suffix = /^\S+( [^\d]+)$/.exec(unique[0])?.[1];
    if (unique.length > 1 && suffix && unique.every(s => s.endsWith(suffix) && !s.slice(0, -suffix.length).includes(' '))) {
        return `${unique.map(s => s.slice(0, -suffix.length)).join(' / ')}${suffix}`;
    }
    return unique.join(' / ');
}

/**
 * La cella «Danni» di un incantesimo senza danno nel dato, per intero: i tiri del testo (cura e danni in due rami, nell'ordine dei
 * pulsanti), le cure alternative di Vital Beacon o, se c'è solo quello, il persistente dei vari esiti. `undefined`: nessun tiro.
 */
export function getSpellTextCell(
    character: Character, spell: LoadedSpell, castRank: number,
    opts: { show: (formula: string) => string; labels: { damage: string; healing: string }; shape?: ShapeOptions },
): string | undefined {
    if (spell.damage) return undefined;
    const steps = getSpellHealingSteps(spell.name, castRank);
    if (steps) return alternativesText(steps.map(opts.show));
    let rolls = getSpellTextRollFormulas(character, spell, castRank, opts.shape);
    if (!rolls.length) {
        rolls = getSpellPersistentRolls(spell, castRank, character).map(p => ({ damage: addPersistentBonusToDamageText(character, p.damage) }));
    }
    if (!rolls.length) return undefined;
    const heals = rolls.filter(r => r.healing).map(r => opts.show(r.damage));
    const damages = rolls.filter(r => !r.healing).map(r => opts.show(r.damage));
    if (heals.length && damages.length) {
        return `${opts.labels.healing}: ${alternativesText(heals)} · ${opts.labels.damage}: ${alternativesText(damages)}`;
    }
    return alternativesText(heals.length ? heals : damages);
}

/** Oltre quattro alternative la riga non le regge: nella cella resta il numero dei tiri, l'elenco intero sta nel suggerimento */
const LISTED_ALTERNATIVES = 4;

export function summarizeDamageCell(text: string, t: (key: string) => string): string {
    return text.split(' · ').map(branch => {
        const label = /^[^:\d]+: /.exec(branch)?.[0] ?? '';
        const count = branch.slice(label.length).split(' / ').length;
        return count > LISTED_ALTERNATIVES ? `${label}${t('spell.damageCellMany').replace('{n}', String(count))}` : branch;
    }).join(' · ');
}
