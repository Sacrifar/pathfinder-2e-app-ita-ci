/**
 * Modificatori ai tiri di impulso (Esplosione Elementale e impulsi con attacco o danno), secondo le regole di cumulo:
 * - attacco: competenza + Cos + bonus/penalità (buff `attack` e `impulse-attack`, stesso pool) + condizioni (Spaventato,
 *   Infermo, Risucchiato: Cos; Maldestro no) ;
 * - danno: i buff `damage` entrano in un unico pool con la Cos dell'Esplosione a 2 azioni (stato), Consume Power (stato),
 *   forceful (circostanza) e Indebolito (stato, solo sulla parte di Forza): per tipo vale il bonus più alto e la peggiore
 *   penalità, quelli senza tipo si sommano.
 */
import type { Buff } from '../types/character';
import type { ImpulseRollData } from '../types/dice';
import { applyArmedToFormula, type ExistingBonuses } from './optionalRollStore';
import { planMultipliedRoll, type MultipliedRollPlan } from './diceFormula';
import {
    aggregateTypedModifiers,
    calculateConditionPenalties,
    combineItemBonus,
    getAttackPenaltyParts,
    getEffectiveConditions,
    getDamagePenalty,
} from './conditionModifiers';
import { calculateProficiencyBonusWithVariant, getAbilityModifier, type ProficiencyRank } from './pf2e-math';
import { proficiencyLevel } from './proficiencyBonus';

type CharacterConditionsLike = Parameters<typeof getEffectiveConditions>[0];

interface ImpulseCharacterLike extends CharacterConditionsLike {
    buffs?: Buff[];
}

type TypedEntry = { type: string; value: number };

/** Buff `damage` sempre attivi (quelli condizionali sono modificatori opzionali, quelli per tratti d'arma valgono solo sui Colpi). */
function damageBuffEntries(buffs: Buff[] | undefined): TypedEntry[] {
    return (buffs || [])
        .filter(b => b.selector === 'damage' && !b.condition && !b.weaponTraits?.length)
        .map(b => ({ type: b.type, value: b.bonus }));
}

/** Bonus/penalità al tiro per colpire d'impulso: condizioni (basate su Cos) più buff `attack`/`impulse-attack`. */
export function getImpulseAttackModifier(character: ImpulseCharacterLike): number {
    const penalties = calculateConditionPenalties(getEffectiveConditions(character));
    // The condition penalty and the buffs' penalties share the typed pools: a status penalty from each never adds up
    return combineItemBonus(0, character.buffs, ['attack', 'impulse-attack'], undefined, getAttackPenaltyParts(penalties, 'con'));
}

/**
 * Bonus e penalità tipizzati già dentro il bonus d'attacco d'impulso (buff sempre attivi e penalità delle condizioni, gli stessi di
 * `getImpulseAttackModifier`), per il tiro: una spunta dello stesso tipo non si somma, vale il più alto (la penalità peggiore).
 * Gemello di `getSpellAttackExistingBonuses` (spellRollModifiers.ts).
 */
export function getImpulseAttackExistingBonuses(character: ImpulseCharacterLike): ExistingBonuses {
    const existing: ExistingBonuses = (character.buffs ?? [])
        .filter(b => !b.condition && !b.weaponTraits?.length && (b.selector === 'attack' || b.selector === 'impulse-attack'))
        .map(b => ({ type: b.type, bonus: b.bonus, selector: 'impulse-attack' as const }));
    const parts = getAttackPenaltyParts(calculateConditionPenalties(getEffectiveConditions(character)), 'con');
    if (parts.status < 0) existing.push({ type: 'status', bonus: parts.status, selector: 'impulse-attack' });
    if (parts.other < 0) existing.push({ type: 'circumstance', bonus: parts.other, selector: 'impulse-attack' });
    return existing;
}

export interface ImpulseAttackBreakdown {
    con: number;
    /** Solo il grado di competenza (2/4/6/8; col variante "senza livello" il valore del grado) */
    prof: number;
    /** Livello del PG (0 se la competenza non lo comprende) */
    level: number;
    /** Bonus/penalità di buff e condizioni sull'attacco d'impulso */
    item: number;
    total: number;
}

/**
 * Addendi del bonus d'attacco d'impulso (Cos + competenza + livello + bonus): la riga "Attacco impulso" della scheda li
 * mostra uno per uno e la loro somma è il bonus delle card (`total`).
 */
export function getImpulseAttackBreakdown(character: ImpulseCharacterLike & { level?: number; abilityScores: { con: number }; variantRules?: { proficiencyWithoutLevel?: boolean } }, rank: ProficiencyRank): ImpulseAttackBreakdown {
    const level = character.level || 1;
    const con = getAbilityModifier(character.abilityScores.con);
    const profBonus = calculateProficiencyBonusWithVariant(level, rank, character.variantRules?.proficiencyWithoutLevel);
    const levelPart = profBonus ? proficiencyLevel(level, character.variantRules?.proficiencyWithoutLevel) : 0;
    const item = getImpulseAttackModifier(character);
    return { con, prof: profBonus - levelPart, level: levelPart, item, total: con + profBonus + item };
}

/**
 * Buff `damage` sul danno di un impulso con danno (non Esplosione): un solo pool tipizzato.
 * `consumePower`: bonus di stato di Consume Power (metà livello) quando l'impulso è di metallo; entra nello stesso pool di
 * stato dei buff (vale il più alto: Inno di Coraggio +1 e Consume Power non si sommano).
 */
export function getImpulseDamageBuffs(character: Pick<ImpulseCharacterLike, 'buffs'>, consumePower = 0): number {
    const entries = damageBuffEntries(character.buffs);
    if (consumePower) entries.push({ type: 'status', value: consumePower });
    return aggregateTypedModifiers(entries);
}

export interface ImpulseDamagePart {
    /** Formula senza il tipo di danno (es. "2d6", "(floor((@actor.level -6)/4)+2)d6") */
    formula: string;
    /** Danno persistente: i modificatori ai danni non vi si applicano */
    persistent: boolean;
    /** Cura (tipo `healing`): non è danno, i bonus/penalità ai danni non vi si applicano (presente solo se vero) */
    healing?: true;
    /**
     * Danno che non è quello del lancio, ma un tiro a parte (non entra nel tiro iniziale, resta visibile sulla card):
     * - `terrain`: terreno pericoloso / per ogni quadretto in cui ci si muove (Pioggia di Rasoi, Colonna Rovente);
     * - `sustain`: danno di "la prima volta che mantieni l'impulso ogni round" (Inferno di 1.000.000 Aghi, Mille Frustate);
     * - `alternative`: variante che sostituisce la parte precedente ("instead", Pizzico d'Erbe per le ferite).
     * Se un impulso ha SOLO danno `terrain`/`sustain` (Rovo di Spine, Argini Frastagliati) quello è il danno principale e il
     * flag non c'è.
     */
    secondary?: ImpulseSecondaryKind;
    /**
     * Tipo di danno del tag, senza "persistent"/"healing" (es. "fire", "vitality"): solo dalle parti di
     * `extractTypedImpulseDamageParts`, per il titolo dei bottoni della finestra dadi (il tiro non lo usa).
     */
    damageType?: string;
}

export type ImpulseSecondaryKind = 'terrain' | 'sustain' | 'alternative';

/** Il danno "vero" dell'impulso: né cura, né persistente, né un tiro a parte. Chi ne ha uno riceve i modificatori ai danni. */
export function isImpulseInitialDamagePart(part: ImpulseDamagePart): boolean {
    return !part.persistent && !part.healing && !part.secondary;
}

// Riconoscimento per FRASE (mai oltre il punto o il paragrafo): un "moves through" generico non basta, "Each creature you
// move through takes…" (Scarica Lampo) è il danno iniziale
const TERRAIN_SENTENCE = /\b(?:each time (?:it|they|a creature|the creature) moves? into|for (?:every|each) square|this hazardous terrain|that ends? its turn in the area)\b/i;
const SUSTAIN_SENTENCE = /\bthe first time you Sustain\b/i;
const ALTERNATIVE_SENTENCE = /\binstead\b/i;
// Danno aggiuntivo che l'impulso dà ad ALTRI tiri (i Colpi degli alleati di Accendere il Sole, le Esplosioni d'aria della
// Corona della Furia della Tempesta, le Esplosioni a distanza dal falò del Falò Vivente): non è il danno dell'impulso, né
// sulla card né nel tiro (per le Esplosioni c'è la spunta in ImpulsePanel)
const EXTRA_FOR_OTHER_ROLLS_SENTENCE = /\b(?:with all Strikes|Elemental Blasts? deals? an additional|This blast deals? an additional)\b/i;

function classifySecondary(sentence: string, previous: string): ImpulseSecondaryKind | undefined {
    if (TERRAIN_SENTENCE.test(sentence)) return 'terrain';
    // "The first time you Sustain it each round, lightning crisscrosses the needles. Each creature takes @Damage[…]"
    if (SUSTAIN_SENTENCE.test(sentence) || SUSTAIN_SENTENCE.test(previous)) return 'sustain';
    if (ALTERNATIVE_SENTENCE.test(sentence)) return 'alternative';
    return undefined;
}

/** Paragrafi (HTML `</p>`, `<br>`, `<li>`, titoli) e, dentro, frasi (dopo . ! ?), senza tag HTML. */
function splitSentences(description: string): string[][] {
    return description
        .split(/<\/p>|<br\s*\/?>|<\/li>|<\/h\d>/i)
        .map(paragraph => paragraph.replace(/<[^>]+>/g, '').split(/(?<=[.!?])\s+/).filter(s => s.trim()));
}

/** La descrizione ha un `@Damage` in una frase scartata perché è l'extra di altri tiri (vale la stessa regola di `extractImpulseDamageParts`). */
export function hasDiscardedExtraDamage(description: string): boolean {
    return splitSentences(description).some(sentences => sentences.some(s => EXTRA_FOR_OTHER_ROLLS_SENTENCE.test(s) && s.includes('@Damage')));
}

/**
 * Parti di danno dei tag `@Damage[...]` di una descrizione, nell'ordine del testo, col flag "persistente".
 * Come `extractDamageFromDescription`: le opzioni dopo `|` e i tipi tra parentesi quadre sono scartati; i tipi multipli
 * (virgola di primo livello) sono parti separate.
 */
export function extractImpulseDamageParts(description: string): ImpulseDamagePart[] {
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    return extractTypedImpulseDamageParts(description).map(({ damageType, ...part }) => part);
}

/** Come `extractImpulseDamageParts`, ma ogni parte porta anche il suo tipo di danno (`damageType`), se il tag lo dice. */
export function extractTypedImpulseDamageParts(description: string): ImpulseDamagePart[] {
    const parts: ImpulseDamagePart[] = [];
    for (const sentences of splitSentences(description)) {
        sentences.forEach((sentence, i) => {
            if (EXTRA_FOR_OTHER_ROLLS_SENTENCE.test(sentence)) return;
            const secondary = classifySecondary(sentence, sentences[i - 1] ?? '');
            collectSentenceParts(sentence, secondary, parts);
        });
    }
    // Solo danno di terreno/mantenimento (Rovo di Spine, Argini Frastagliati, Conduttore Sferico): è il danno principale
    const damaging = parts.filter(p => !p.healing && p.secondary !== 'alternative');
    if (damaging.length > 0 && damaging.every(p => p.secondary)) damaging.forEach(p => { delete p.secondary; });
    return parts;
}

function collectSentenceParts(sentence: string, secondary: ImpulseSecondaryKind | undefined, parts: ImpulseDamagePart[]): void {
    // Contenuto del tag con un livello di parentesi quadre annidate (i tipi): "1d4[persistent,fire]"
    for (const match of sentence.matchAll(/@Damage\[((?:[^[\]]|\[[^\]]*\])+)\]/g)) {
        const content = match[1].split('|')[0];
        const pieces: string[] = [];
        let current = '';
        let depth = 0;
        for (const ch of content) {
            // Virgole dentro [] (tipi) o () (ternary(gte(@actor.level,20),17,13), max(12,@actor.level)) non separano le parti
            if (ch === '[' || ch === '(') depth++;
            if (ch === ']' || ch === ')') depth--;
            if (ch === ',' && depth === 0) {
                if (current.trim()) pieces.push(current.trim());
                current = '';
            } else {
                current += ch;
            }
        }
        if (current.trim()) pieces.push(current.trim());
        for (const piece of pieces) {
            const bracket = piece.indexOf('[');
            const formula = (bracket === -1 ? piece : piece.slice(0, bracket)).trim();
            const persistent = bracket !== -1 && /\bpersistent\b/i.test(piece.slice(bracket));
            const healing = bracket !== -1 && /\bhealing\b/i.test(piece.slice(bracket));
            const damageType = bracket === -1 ? '' : piece.slice(bracket).replace(/[[\]]/g, '').split(',')
                .map(s => s.trim().toLowerCase()).filter(s => s && s !== 'persistent' && s !== 'healing').join(' ');
            // Duplicato = stessa formula, stesso tipo (danno / cura), persistente e ruolo: una cura da 2d8 non scarta un danno da 2d8
            if (formula && !parts.some(p => p.formula === formula && p.persistent === persistent && !!p.healing === healing && p.secondary === secondary)) {
                parts.push({ formula, persistent, ...(healing ? { healing: true as const } : {}), ...(secondary ? { secondary } : {}), ...(damageType ? { damageType } : {}) });
            }
        }
    }
}

/** Formula valutata pronta da mostrare/tirare: senza spazi, senza "+0" finale e senza parentesi attorno a un numero solo ("(6)" → "6"). */
export function cleanImpulseFormula(formula: string): string {
    let f = formula.replace(/\s/g, '').replace(/\+0$/, '');
    // Parentesi esterne che racchiudono tutta la formula ("(3d8+4)" → "3d8+4"): "(2d6)+3" non le ha
    while (f.startsWith('(') && f.endsWith(')') && wrapsWholeFormula(f)) f = f.slice(1, -1);
    return f;
}

function wrapsWholeFormula(f: string): boolean {
    let depth = 0;
    for (let i = 0; i < f.length; i++) {
        if (f[i] === '(') depth++;
        else if (f[i] === ')' && --depth === 0 && i < f.length - 1) return false;
    }
    return depth === 0;
}

export interface ImpulseSecondaryDamage {
    /** `healing`: la cura di un impulso che ha anche danno (danno e cura vanno a bersagli diversi: tiri separati) */
    kind: ImpulseSecondaryKind | 'healing';
    /** Formula del tiro a parte, già con il modificatore ai danni se è danno (Consume Power vale solo sul danno iniziale) */
    formula: string;
    healing: boolean;
    /** Tipo di danno per il titolo del bottone ("fire", "persistent fire"), solo da parti tipizzate e mai per una cura */
    damageType?: string;
}

/**
 * Tipo di danno di una parte come si legge nel titolo dei dadi: "fire", "persistent fire"; '' per una cura (il bottone
 * dice già "Guarigione") o una parte senza tipo.
 */
export function impulseDamageTypeLabel(part: ImpulseDamagePart): string {
    if (part.healing || !part.damageType) return '';
    return part.persistent ? `persistent ${part.damageType}` : part.damageType;
}

/** Un impulso con danno (non solo cura) tira il danno da solo: la cura diventa un tiro a parte. */
function hasRolledDamage(parts: ImpulseDamagePart[]): boolean {
    return parts.some(p => !p.secondary && !p.healing);
}

/** Parti del tiro principale: terreno, mantenimento e alternative sono a parte; la cura lo è se l'impulso ha anche danno. */
function mainRolledParts(parts: ImpulseDamagePart[]): ImpulseDamagePart[] {
    const withDamage = hasRolledDamage(parts);
    return parts.filter(p => !p.secondary && !(withDamage && p.healing));
}

/** Il tiro principale è solo una cura (c'è almeno una parte, tutte di cura): impulso che cura soltanto. */
export function isHealingOnlyRoll(parts: ImpulseDamagePart[]): boolean {
    const rolled = mainRolledParts(parts);
    return rolled.length > 0 && rolled.every(p => p.healing);
}

/**
 * I tiri a parte dell'impulso, nell'ordine del testo: terreno, mantenimento, alternative e la cura di un impulso che ha
 * anche danno. `flat` è il modificatore ai danni sempre attivo (buff, penalità: `getImpulseDamageBuffs` SENZA Consume
 * Power, che vale solo per l'impulso usato): vale per ogni tiro per i danni, non per cure né danno persistente.
 */
export function getImpulseSecondaryDamage(parts: ImpulseDamagePart[], flat = 0): ImpulseSecondaryDamage[] {
    const withDamage = hasRolledDamage(parts);
    return parts
        .filter(p => p.secondary || (withDamage && p.healing))
        .map(p => {
            const damageType = impulseDamageTypeLabel(p);
            return {
                kind: p.secondary ?? ('healing' as const),
                formula: p.healing || p.persistent ? p.formula : appendImpulseDamageFlat(p.formula, flat),
                healing: !!p.healing,
                ...(damageType ? { damageType } : {}),
            };
        });
}

/**
 * Formula di danno di un impulso con più parti: il modificatore piatto ai danni (buff, penalità, Consume Power) si applica
 * alla prima parte di danno iniziale (non persistente, non cura); il danno persistente resta invariato. Senza un danno
 * iniziale nessun modificatore. Terreno, mantenimento e alternative sono tiri a parte, esclusi dal tiro iniziale; la cura
 * ne è fuori se l'impulso ha anche danno (non si somma: altro bersaglio), è il tiro principale se l'impulso cura soltanto.
 */
export function buildImpulseDamageFormula(parts: ImpulseDamagePart[], flat: number): string {
    const rolled = mainRolledParts(parts);
    const target = rolled.findIndex(isImpulseInitialDamagePart);
    return rolled
        .map((p, i) => (i === target ? appendImpulseDamageFlat(p.formula, flat) : p.formula))
        .join(' + ');
}

/**
 * Formula di danno di un impulso (come `buildImpulseDamageFormula`) più, quando ha altri termini oltre al danno iniziale
 * (persistente, cura: il tiro è `iniziale + altri`), il termine iniziale separato dagli altri: i modificatori armati sul
 * tiro vanno solo a quello (vedi `armImpulseDamage`). I tiri a parte (terreno, mantenimento, alternative) non sono nel tiro.
 * Con un solo termine restituisce la sola `damage`; senza danno iniziale `initialDamage` è '' (niente da armare).
 * Con parti tipizzate (`extractTypedImpulseDamageParts`) aggiunge i tipi per il titolo dei bottoni: `damageType` del termine
 * iniziale (o dell'unico) e `otherDamageTypes` dei termini di `otherDamage`, nello stesso ordine.
 */
export function splitImpulseDamage(parts: ImpulseDamagePart[], flat: number): Pick<ImpulseRollData, 'damage' | 'initialDamage' | 'otherDamage' | 'healing' | 'damageType' | 'otherDamageTypes'> {
    const damage = buildImpulseDamageFormula(parts, flat);
    const rolled = mainRolledParts(parts);
    const target = rolled.findIndex(isImpulseInitialDamagePart);
    const typeOf = (p: ImpulseDamagePart | undefined) => {
        const label = p ? impulseDamageTypeLabel(p) : '';
        return label ? { damageType: label } : {};
    };
    const othersTyped = (others: ImpulseDamagePart[]) => {
        const labels = others.map(impulseDamageTypeLabel);
        return labels.some(Boolean) ? { otherDamageTypes: labels } : {};
    };
    if (target === -1) {
        if (rolled.length === 0) return { damage };
        // Impulso che cura soltanto: il tiro principale è una cura (un bottone "Guarigione", niente critico)
        return { damage, initialDamage: '', otherDamage: damage, ...(isHealingOnlyRoll(parts) ? { healing: true } : {}), ...othersTyped(rolled) };
    }
    if (rolled.length === 1) return { damage, ...typeOf(rolled[0]) };
    const others = rolled.filter((_, i) => i !== target);
    return {
        damage,
        initialDamage: appendImpulseDamageFlat(rolled[target].formula, flat),
        otherDamage: others.map(p => p.formula).join(' + '),
        ...typeOf(rolled[target]),
        ...othersTyped(others),
    };
}

/**
 * Campi di formula di un tiro di cura (a parte o unico): "nessun danno iniziale", quindi `armImpulseDamage` non vi applica né
 * consuma i modificatori ai danni armati (una cura non è danno), nemmeno quelli senza scope.
 */
export function healingRollFormula(formula: string): Pick<ImpulseRollData, 'damage' | 'initialDamage' | 'otherDamage' | 'healing'> {
    return { damage: formula, initialDamage: '', otherDamage: formula, healing: true };
}

export type ImpulseDamageButton = 'damage' | 'critical' | 'healing';

/**
 * Bottoni del tiro dei danni di un impulso nella finestra dadi: una cura non ha il critico, quindi un solo bottone "Guarigione";
 * il danno ha "Danno" e "Critico".
 */
export function getImpulseDamageButtons(impulse: Pick<ImpulseRollData, 'healing'>): ImpulseDamageButton[] {
    return impulse.healing ? ['healing'] : ['damage', 'critical'];
}

/**
 * Formula del tiro dei danni di un impulso con le spunte armate (`impulse-damage`: Inno di Coraggio, Consume Power...).
 * Le spunte sono bonus ai danni: vanno solo al danno iniziale (non al persistente né alle cure); un impulso senza danno
 * iniziale non le consuma. Il critico raddoppia tutto, come prima.
 */
export function armImpulseDamage(
    impulse: Pick<ImpulseRollData, 'damage' | 'initialDamage' | 'otherDamage' | 'scopeKey'>,
    critical: boolean,
    factor: 2 | 3 = 2,
): { formula: string; labelSuffix: string; multiply?: MultipliedRollPlan } {
    // Critical hit / «triplo»: the damage is rolled ONCE as it is (every part: initial, persistent...) and the total is multiplied; the
    // critical-only extras come last, outside the multiplication (`multiply` tells the roller; the formula is what is thrown)
    const done = (body: string, extra: string, labelSuffix: string) => {
        if (!critical) return { formula: body + extra, labelSuffix };
        const plan = planMultipliedRoll(body, factor, extra);
        return { formula: plan.formula, labelSuffix, multiply: plan };
    };
    if (impulse.initialDamage === undefined) {
        const armed = applyArmedToFormula('impulse-damage', impulse.damage, [], impulse.scopeKey, critical);
        return done(armed.formula, armed.criticalExtra, armed.labelSuffix);
    }
    if (!impulse.initialDamage) return done(impulse.otherDamage ?? impulse.damage, '', '');
    const armed = applyArmedToFormula('impulse-damage', impulse.initialDamage, [], impulse.scopeKey, critical);
    const other = impulse.otherDamage ? ` + ${impulse.otherDamage}` : '';
    return done(`${armed.formula}${other}`, armed.criticalExtra, armed.labelSuffix);
}

export interface BlastDamageModifierInput {
    isTwoActions: boolean;
    conMod: number;
    /** Consume Power attivo: metà livello (bonus di stato), altrimenti 0 */
    consumePower: number;
    /** Forza di danno già risolta (mischia/thrown/propulsive), contributo senza tipo */
    strDamage: number;
    /** Bonus di circostanza forceful (Weapon Infusion) */
    forcefulDamage: number;
    /** La parte di Forza si applica (mischia, thrown, propulsive): Indebolito vi si somma */
    usesStrength: boolean;
}

/**
 * Modificatore piatto al danno dell'Esplosione. La Cos a 2 azioni, Consume Power e i buff di stato ai danni sono tutti
 * bonus di stato: vale il più alto. Forceful e buff di circostanza competono fra loro; i buff senza tipo si sommano.
 */
export function getBlastDamageModifier(character: ImpulseCharacterLike, input: BlastDamageModifierInput): number {
    const penalties = calculateConditionPenalties(getEffectiveConditions(character));
    const entries: TypedEntry[] = [
        ...damageBuffEntries(character.buffs),
        { type: 'status', value: input.consumePower },
        { type: 'circumstance', value: input.forcefulDamage },
    ];
    if (input.isTwoActions) entries.push({ type: 'status', value: input.conMod });
    if (input.usesStrength) entries.push({ type: 'status', value: getDamagePenalty(penalties, true) });
    return input.strDamage + aggregateTypedModifiers(entries);
}

/** Aggiunge un modificatore piatto alla formula di danno: lo fonde col modificatore finale se c'è. */
export function appendImpulseDamageFlat(formula: string, flat: number): string {
    if (!formula || !flat) return formula;
    // Numero piatto (danno del terreno: "6"): si somma, non "6+1"
    if (/^\d+$/.test(formula)) return String(Math.max(0, Number(formula) + flat));
    const m = formula.match(/^(.*?)\s*([+-])\s*(\d+)$/);
    if (m) {
        const total = (m[2] === '-' ? -1 : 1) * Number(m[3]) + flat;
        if (total === 0) return m[1];
        return `${m[1]}${total > 0 ? '+' : '-'}${Math.abs(total)}`;
    }
    return `${formula}${flat > 0 ? '+' : '-'}${Math.abs(flat)}`;
}
