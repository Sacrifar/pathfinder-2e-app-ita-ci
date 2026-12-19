import { renderRollLabel, type RollLabelPart, type TranslateKey } from './rollLabel';

/**
 * Etichetta del tiro di guarigione di un incantesimo nel registro dei tiri: «Healing: nome» / «Guarigione: nome».
 * Heal in italiano si chiama proprio «Guarigione»: la parola non si ripete, anche quando dopo il nome ci sono il rango o le
 * altre parentesi del lancio («Guarigione (Rango 8)»). «Guarigione Animale» è un altro nome e tiene il prefisso.
 */
export function spellHealingRollParts(name: readonly RollLabelPart[], suffix: string, t: TranslateKey): RollLabelPart[] {
    const doubled = /^Guarigione(?: \(|$)/.test(renderRollLabel(name, t, 'it'));
    return [{ en: 'Healing: ', it: doubled ? '' : 'Guarigione: ' }, ...name, { s: suffix }];
}

/**
 * Incantesimo che tira soltanto una cura (`healingOnly`, deciso dal loader): ogni parziale del dato è cura (Soothe, Cornucopia),
 * oppure il dato non ha danni e la formula viene dal testo, tutta di cura (Vital Beacon, Divinity Leech; `spellTextHealing.ts`).
 * La finestra dei dadi, il registro e le etichette dicono «Guarigione» e nessun bonus ai danni vi entra. Guarigione (Heal) e
 * simili hanno anche un ramo di danno vero: non sono «solo cura».
 */
export function isHealingOnlySpell(spell: { healingOnly?: boolean }): boolean {
    return !!spell.healingOnly;
}

/**
 * Il riquadro «Danni» del dettaglio di un incantesimo di cura deve dire «Guarigione».
 * Criterio dal dato (verificato sui 77 incantesimi con tratto o tipo «healing» di pf2e 8.7):
 * - tutti i parziali sono solo cura (`healingOnly`, es. Cornucopia, Soothe): cura;
 * - tratto `healing` e danno di tipo vitalità (Heal, Soothing Mist, Cloak of Light: curano i vivi, ferendo i non morti): cura;
 * - il resto resta «Danni» (Harm: niente tratto healing; Rejuvenating Flames / Trade Death for Life: il danno è di fuoco / vuoto).
 *
 * Harm resta «Danni» per scelta (descrizione JSON letta, 2026-11-18): è un danno di vuoto ai vivi con tiro salvezza base su Tempra; cura
 * (stessa quantità) solo i non morti volontari. Il riquadro mostra la formula che si tira contro il bersaglio tipico, il danno; il lato
 * cura sta nel testo della descrizione, che si legge subito sotto. «Guarigione» farebbe credere che il tiro curi chi lo lancia di solito.
 */
export function isHealingSpell(spell: { traits?: string[]; damage?: string | null; healingOnly?: boolean }): boolean {
    if (isHealingOnlySpell(spell)) return true;
    if (!spell.traits?.includes('healing')) return false;
    return /vitality/i.test(spell.damage || '');
}

/**
 * Intestazione della cella danno sulla carta dell'incantesimo sul telefono (`data-label`): la stessa parola del suggerimento
 * (`spellDamageCellTitle`), che lì non si vede: «Guarigione» per un incantesimo di cura (`isHealingSpell`: Lenire, Guarigione),
 * «Danni» per gli altri. Una cella che comincia già con «Guarigione: …» (Imposizione delle Mani) porta le sue etichette:
 * resta l'intestazione della colonna, senza ripetere la parola.
 */
export function spellDamageCellLabel(spell: Parameters<typeof isHealingSpell>[0], text: string, labels: { damage: string; healing: string }): string {
    if (text.startsWith(`${labels.healing}:`)) return labels.damage;
    return isHealingSpell(spell) ? labels.healing : labels.damage;
}

/**
 * Tooltip (`title`) della cella danno nell'elenco incantesimi, come quello dei pulsanti Danno della finestra dei dadi («Danni: 1d10+4 fuoco»):
 * - nessun tooltip se la cella e' vuota o «—» (niente da dire);
 * - un incantesimo di cura usa «Guarigione», gli altri «Danni» (stesso criterio del riquadro del dettaglio);
 * - un valore che porta gia' le sue etichette («Guarigione: 3d8 vuoto · Danni: 3d8 spirituale») resta com'e': niente doppio prefisso.
 */
export function spellDamageCellTitle(spell: Parameters<typeof isHealingSpell>[0], text: string | null | undefined, labels: { damage: string; healing: string }): string | undefined {
    const value = (text ?? '').trim();
    if (!value || value === '—') return undefined;
    if (value.includes(':')) return value;
    return `${isHealingSpell(spell) ? labels.healing : labels.damage}: ${value}`;
}

/**
 * Una cura non ha un tipo di danno: «Guarigione: 9d10+36 senza tipo» (o «9d10+36 untyped») diventa «9d10+36». Vale solo per gli incantesimi
 * di cura (`isHealingSpell`); il danno di tipo «untyped» di un incantesimo di danno resta com'è.
 */
export function stripHealingUntyped(spell: Parameters<typeof isHealingSpell>[0], text: string): string {
    if (!isHealingSpell(spell)) return text;
    return text.replace(/\s+(?:untyped|senza tipo)(?![\p{L}])/giu, '');
}
