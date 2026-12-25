/**
 * Titolo dei bottoni di danno degli impulsi nella finestra dadi: la stessa formula del tiro (`armImpulseDamage`), con le
 * spunte armate di quella finestra (Inno di Coraggio…) ma SENZA consumarle, e ogni termine seguito dal suo tipo di danno
 * ("2d6+1 fuoco + 1d4 fuoco persistente"), come il titolo dei bottoni di danno delle armi.
 */
import type { ImpulseRollData } from '../types/dice';
import { previewArmedToFormula } from './optionalRollStore';
import { formatMultipliedTitle } from './weaponCriticalDamage';
import { sumFlatTerms } from './diceFormula';
import { localizeSpellDamage } from './spellText';
import { renderRollLabel } from './rollLabel';

/**
 * Titolo della finestra dadi di un impulso nella lingua dell'interfaccia: il nome localizzato (`nameParts`: name/nameIt,
 * chiavi i18n per l'Esplosione), non `impulseName`, che resta il nome inglese degli impulsi.
 */
export function impulseWindowTitle(
    impulse: Pick<ImpulseRollData, 'nameParts' | 'impulseName'>,
    t: Parameters<typeof renderRollLabel>[1],
    language: string,
): string {
    return renderRollLabel(impulse.nameParts && impulse.nameParts.length > 0 ? impulse.nameParts : [{ s: impulse.impulseName }], t, language);
}

const IMPULSE_DAMAGE = 'impulse-damage';

/**
 * Anteprima di `applyArmedToFormula('impulse-damage', …)`: lo stesso suffisso (dadi + bonus cumulato per tipo) e lo stesso
 * extra del critico, letti dalle spunte armate dello scope senza consumarle (il titolo si ridisegna, il tiro le spende).
 * Con formula base vuota la `formula` dell'anteprima è il solo suffisso ("+1d6+2").
 */
function previewArmedDamage(scope: string | undefined, critical: boolean): { suffix: string; criticalExtra: string } {
    const preview = previewArmedToFormula(IMPULSE_DAMAGE, '', [], scope, critical);
    return { suffix: preview.formula, criticalExtra: preview.criticalExtra };
}

/** "fire" → "fuoco"; "persistent fire" → "fuoco persistente" (in inglese invariato). */
function localizeImpulseDamageType(label: string, language: string): string {
    if (!label || language !== 'it') return label;
    const persistent = /^persistent\b/i.test(label);
    const base = label.replace(/^persistent\s*/i, '');
    const it = localizeSpellDamage(base, language);
    return persistent ? (it ? `${it} persistente` : 'persistente') : it;
}

const typed = (formula: string, type: string | undefined, language: string): string => {
    const label = localizeImpulseDamageType(type ?? '', language);
    return label ? `${formula} ${label}` : formula;
};

/**
 * Formula del titolo del bottone di danno (o cura) di un impulso, senza prefisso ("Tiro del danno: "): con `critical`
 * "(<formula>)×2 + <extra del critico>", lo stesso formato del titolo delle armi.
 */
export function formatImpulseDamageTitle(
    impulse: Pick<ImpulseRollData, 'damage' | 'initialDamage' | 'otherDamage' | 'scopeKey' | 'damageType' | 'otherDamageTypes'>,
    critical: boolean,
    language: string,
    factor: 2 | 3 = 2,
): string {
    const others = (impulse.otherDamage ?? '').split(' + ').filter(Boolean)
        .map((f, i) => typed(f, impulse.otherDamageTypes?.[i], language));
    let terms: string[];
    let criticalExtra = '';
    if (impulse.initialDamage === undefined) {
        const armed = previewArmedDamage(impulse.scopeKey, critical);
        terms = [typed(sumFlatTerms(`${impulse.damage}${armed.suffix}`), impulse.damageType, language)];
        criticalExtra = armed.criticalExtra;
    } else if (!impulse.initialDamage) {
        // Nessun danno iniziale (solo persistente o cura): niente spunte, come nel tiro
        terms = others.length > 0 ? others : [impulse.damage];
    } else {
        const armed = previewArmedDamage(impulse.scopeKey, critical);
        terms = [typed(sumFlatTerms(`${impulse.initialDamage}${armed.suffix}`), impulse.damageType, language), ...others];
        criticalExtra = armed.criticalExtra;
    }
    const body = terms.join(' + ');
    return critical ? formatMultipliedTitle(factor, body, criticalExtra) : body;
}
