/**
 * Nomi dei mostri nel combattimento (tracciato dell'iniziativa, «aggiungi creatura», registro dei tiri). FOGLIA, come `creatureNames.ts`.
 *
 * Regola: in sessione il nome resta quello che il GM ha scritto o che l'archivio ha dato (inglese); l'italiano si calcola SOLO per
 * disegnare, sul nome salvato, e chi scrive (rinomina, iniziativa, copie) usa sempre il nome salvato.
 *  - Si traduce solo una riga che viene dal bestiario del GM (`monsterId`): le righe veloci scritte a mano restano come scritte.
 *  - Sul dispositivo del GM un mostro del bestiario senza fonte (creato a mano) non si traduce. Sugli altri dispositivi non c'è modo di saperlo:
 *    un mostro creato a mano con lo stesso nome di una creatura dell'archivio si legge tradotto.
 */
import type { RollLabelPart } from './rollLabel';
import { autoAdjustedName } from './monsterAdjustments';
import { creatureNameIt, strikeTableNameIt } from './creatureNames';

/** Come `splitNumberedName` della sessione: «Lupo 2», «Lupo #3» (copie numerate) e «Lupo A» (omonimo con lettera). */
const NUMBERED = /^(.*\S)(\s+#?\d+|\s+[A-Z])$/;
const ADJUSTED_TAIL = /^(.*\S)\s+\((Elite|Weak|Élite|Debole)\)$/;
const ADJUSTED_IT: Readonly<Record<string, string>> = { Elite: 'Élite', Weak: 'Debole', 'Élite': 'Élite', Debole: 'Debole' };

/**
 * Nome italiano di un mostro così come sta in sessione: la creatura (con i qualificatori), con la copia numerata («Lupo 2») e con il
 * suffisso Élite/Debole che i dati portano in inglese. Un nome che la tabella non conosce resta com'è.
 */
export function sessionNameIt(stored: string): string {
    // `creatureNameIt` restituisce il nome invariato se la tabella non lo conosce (qualificatori come «(Adult)» compresi)
    const whole = creatureNameIt(stored);
    if (whole !== stored && !ADJUSTED_TAIL.test(stored)) return whole;
    const numbered = NUMBERED.exec(stored);
    const base = numbered ? numbered[1] : stored;
    const suffix = numbered ? numbered[2] : '';
    const adjusted = ADJUSTED_TAIL.exec(base);
    const core = adjusted ? adjusted[1] : base;
    const known = creatureNameIt(core);
    if (known === core) return stored;
    return `${known}${adjusted ? ` (${ADJUSTED_IT[adjusted[2]]})` : ''}${suffix}`;
}

export interface SessionNameRow { name: string; isMonster?: boolean; monsterId?: string }

/** Nome di una riga del tracciato da mostrare nella lingua di chi legge. `handMadeIds`: mostri del bestiario di questo dispositivo creati a mano. */
export function shownEntryName(row: SessionNameRow, language: string, handMadeIds?: ReadonlySet<string>): string {
    if (language !== 'it' || !row.isMonster || !row.monsterId || handMadeIds?.has(row.monsterId)) return row.name;
    return sessionNameIt(row.name);
}

/**
 * Il nome che un mostro del bestiario porta in sessione quando il GM lo aggiunge o tira la sua iniziativa. Come prima di questo lotto
 * (il nome italiano scritto dal GM, in italiano; altrimenti l'inglese), salvo il «X (Élite)» che l'app compone da sola: quello è una
 * traduzione dell'app e in sessione resta il nome inglese.
 */
export function writtenMonsterName(monster: { name: string; nameIt: string; nameItAuto?: boolean }, language: string): string {
    if (language === 'it' && monster.nameIt && !autoAdjustedName(monster)) return monster.nameIt;
    return monster.name || monster.nameIt;
}

interface MonsterRollLike { label: string; labelParts?: unknown; monsterId?: string; monsterName?: string }

/**
 * Un tiro di un mostro (`monsterId` + `monsterName`) con il nome della creatura e i nomi dei Colpi della tabella resi nella lingua di
 * chi legge. Il resto dell'etichetta (parole dell'app, nomi di capacità, tratti) resta com'è: nei tiri salvati non ci sono altro che il
 * nome inglese e le parti già bilingui.
 */
export function localizeMonsterRoll<T extends MonsterRollLike>(roll: T, language: string, handMadeIds?: ReadonlySet<string>): T {
    if (language !== 'it' || !roll.monsterId || !roll.monsterName || handMadeIds?.has(roll.monsterId)) return roll;
    const stored = roll.monsterName;
    const shown = sessionNameIt(stored);
    const parts = roll.labelParts as RollLabelPart[] | undefined;
    const label = roll.label.startsWith(stored) ? shown + roll.label.slice(stored.length) : roll.label;
    if (!Array.isArray(parts)) return shown === stored ? roll : { ...roll, label };
    const labelParts = parts.map((part, index) => {
        if (!('s' in part)) return part;
        if (index === 0 && part.s.startsWith(stored)) return { s: shown + part.s.slice(stored.length) };
        const strike = strikeTableNameIt(part.s);
        return strike ? { s: strike } : part;
    });
    return { ...roll, label, labelParts };
}
