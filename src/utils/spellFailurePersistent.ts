/**
 * Danno persistente che un incantesimo infligge solo con un certo esito (fallimento, fallimento critico, colpo critico, colpo a segno,
 * successo) o a una condizione, e che i dati di gioco scrivono solo nel testo (data/spellPersistentFromText.ts). Non fa parte della
 * formula del danno base: si mostra con l'esito e si tira a parte. L'intensificazione segue l'intervallo di ogni voce.
 */
import type { Character } from '../types/character';
import { applySpellDamageRestrictions } from './spellRollModifiers';
import type { LoadedSpell } from '../data/pf2e-loader';
import type { PersistentTrigger } from '../data/spellPersistentFromText';
import { heightenDamageString } from './spellHeightening';
import { localizeSpellDamage } from './spellText';
import { stripHealingUntyped } from './spellHealingLabel';

/** Both legacy attacks explicitly double only the initial damage. Also applies when imbued in a Strike. */
export function persistentCriticalNote(name: string | undefined) {
    if (name !== 'Acid Arrow' && name !== 'Shocking Grasp') return undefined;
    return {
        en: 'Persistent damage does not double on a critical hit.',
        it: 'Il danno persistente non raddoppia con un colpo critico.',
    };
}

/** Una riga di danno persistente a un dato rango */
export interface SpellPersistentRoll {
    on: PersistentTrigger;
    /** "2d6 persistent fire" */
    damage: string;
    note?: { en: string; it: string };
}

/** Chiave i18n dell'etichetta dell'esito («solo su colpo critico»); `null` se non ha esito (nessun suffisso) */
export function persistentTriggerLabelKey(on: PersistentTrigger): string | null {
    switch (on) {
        case 'failure': return 'spell.persistentOnFailure';
        case 'criticalFailure': return 'spell.persistentOnCriticalFailure';
        case 'criticalHit': return 'spell.persistentOnCriticalHit';
        case 'hit': return 'spell.persistentOnHit';
        case 'success': return 'spell.persistentOnSuccess';
        default: return null;
    }
}

/** I persistenti condizionati al rango del lancio (vuoto se l'incantesimo non ne ha o, a ranghi fissi, se a quel rango non c'è). */
export function getSpellPersistentRolls(spell: LoadedSpell, rank: number, character?: Character): SpellPersistentRoll[] {
    const out: SpellPersistentRoll[] = [];
    // I trucchetti sono salvati a rango 0, ma i loro dati di intensificazione partono dal rango 1
    // La copia «intensificata» di una riga di slot ha `rank` = rango dello slot e `baseRank` = rango originale dell'incantesimo:
    // il punto di partenza dell'intensificazione e' il rango originale, non quello dello slot.
    const originalRank = spell.baseRank ?? spell.rank;
    const baseRank = originalRank === 0 || (spell.traits || []).includes('cantrip') ? 1 : originalRank;
    for (const p of spell.conditionalPersistent ?? []) {
        let formula = p.formula;
        let steps = 0;
        if (p.byRank) {
            // Ranghi fissi: vale la voce con il rango più alto non oltre quello del lancio; sotto la prima non c'è persistente
            const ranks = Object.keys(p.byRank).map(Number).filter(r => r <= rank).sort((a, b) => b - a);
            if (ranks.length === 0) continue;
            formula = p.byRank[ranks[0]];
        } else if (p.increment) {
            steps = Math.max(0, Math.floor((rank - baseRank) / Math.max(1, p.interval)));
        }
        const raw = heightenDamageString(`${formula} persistent ${p.type}`, p.increment && !p.byRank ? { '0': p.increment } : {}, steps) ?? `${formula} persistent ${p.type}`;
        const damage = character ? applySpellDamageRestrictions(character, raw) : raw;
        if (damage) out.push({ on: p.on, damage, ...(p.note ? { note: p.note } : {}) });
    }
    return out;
}

/** La riga del dettaglio: «2d6 fuoco persistente (solo su colpo critico) — nota sul bersaglio» */
export function persistentRollText(spell: LoadedSpell, roll: SpellPersistentRoll, language: string, t: (key: string) => string): string {
    const key = persistentTriggerLabelKey(roll.on);
    const text = failurePersistentText(spell, roll.damage, language, key ? t(key) : '');
    const note = roll.note ? (language === 'it' ? roll.note.it : roll.note.en) : '';
    return note ? `${text} — ${note}` : text;
}

/** Il testo mostrato: «2d6 fuoco persistente» / «2d6 persistent fire» + «(solo su fallimento)» (senza etichetta: solo il danno). */
export function failurePersistentText(spell: LoadedSpell, damage: string, language: string, onFailureLabel: string): string {
    const text = stripHealingUntyped(spell, localizeSpellDamage(damage, language));
    return onFailureLabel ? `${text} (${onFailureLabel})` : text;
}
