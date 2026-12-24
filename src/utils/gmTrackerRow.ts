/**
 * F6 L16-5. Logica pura della riga compatta del combattente nel tracker GM: il campo PF con i pulsanti «−» e «+»,
 * e la barra dei PF (percentuale e fascia di salute). Niente DOM: si prova con test normali.
 */
import { healthBand, hpFieldOperation, type CombatantHp, type CombatantStats, type HealthBand, type StatsOp } from '../services/gmCombatantStats';

export type HpSign = '-' | '+';

/**
 * Il testo del campo con il segno del pulsante premuto: «7» + «−» = «-7» (danno), «7» + «+» = «+7» (cura).
 * Solo un numero intero semplice: se il GM ha gia' scritto un segno, «=12» o un'espressione, i pulsanti non indovinano
 * (null) e vale «Applica», che legge il testo cosi' com'e'.
 */
export function signedHpText(text: string, sign: HpSign): string | null {
    const amount = text.trim();
    return /^\d+$/.test(amount) ? `${sign}${amount}` : null;
}

/** Il campo e' vuoto: «−» e «+» fanno un passo singolo (1 PF), come i contatori. */
export function isHpStep(text: string): boolean {
    return text.trim() === '';
}

/**
 * L'operazione dei pulsanti «−» / «+»: a campo vuoto 1 PF (passo singolo), con un numero quel numero come danno/cura.
 * null se il testo non e' un numero, o se non cambierebbe nulla (danno a chi non ha PF).
 */
export function hpQuickOperation(stats: CombatantStats, text: string, sign: HpSign): StatsOp | null {
    const signed = isHpStep(text) ? `${sign}1` : signedHpText(text, sign);
    return signed ? hpFieldOperation(stats, signed) : null;
}

/** Riempimento della barra, da 0 a 100 (PF temporanei esclusi). 0 senza PF utilizzabili. */
export function hpBarPercent(hp: CombatantHp | undefined | null): number {
    if (!hp || !Number.isFinite(hp.max) || !Number.isFinite(hp.value) || hp.max <= 0 || hp.value <= 0) return 0;
    return Math.min(100, Math.round((hp.value / hp.max) * 100));
}

/** La fascia che dà il colore alla barra (la stessa regola della salute mostrata ai giocatori); undefined senza PF. */
export function hpBarBand(hp: CombatantHp | undefined | null): HealthBand | undefined {
    return healthBand(hp);
}
