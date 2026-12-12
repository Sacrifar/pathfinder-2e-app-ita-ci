/**
 * Aggiustamenti ufficiali «elite» e «weak» di una creatura (fase 6 L9). Funzioni pure, nessun I/O.
 *
 * Regola: Pathfinder Monster Core, «Elite Adjustments» e «Weak Adjustments» (pp. 6-7), un solo passo:
 * - livello: elite +1 (+2 se il livello e' -1 o 0); weak -1 (-2 se il livello e' 1);
 * - CA, bonus di attacco, CD, tiri salvezza, Percezione, abilita': +2 (elite) / -2 (weak);
 * - danno di Colpi e altre capacita' offensive: +2 / -2 (+4 / -4 se l'uso e' limitato: incantesimi, soffio del drago...);
 * - PF per fascia del livello INIZIALE: elite 1 o meno +10, 2-4 +15, 5-19 +20, 20+ +30; weak 1-2 -10, 3-5 -15, 6-20 -20, 21+ -30.
 * Il manuale sconsiglia di applicare l'aggiustamento piu' di una volta: una creatura gia' elite/debole viene rifiutata.
 *
 * Non si modellano (restano alla mano del GM, e lo dicono le `notes`): il danno degli incantesimi, che vive nella
 * descrizione dell'incantesimo e non nello statblock, e le note PF con numeri (rigenerazione, soglie).
 */
import type { GMMonster, MonsterSpellcasting } from '../data/gmMonsters';
import { creatureNameIt } from './creatureNames';

export type MonsterAdjustment = 'elite' | 'weak';
/** Perche' un aggiustamento non si puo' applicare. */
export type AdjustmentRefusal = 'already-adjusted' | 'min-level';

export type AdjustmentChangeKind =
    | 'level' | 'hp' | 'ac' | 'acNote' | 'perception' | 'fortitude' | 'reflex' | 'will' | 'skills'
    | 'attackBonus' | 'attackDamage' | 'actionText' | 'spellDc' | 'spellAttack';

/** Una riga dell'anteprima: valore prima e dopo. `label` e' l'attacco, l'azione o la tradizione interessata. */
export interface AdjustmentChange {
    kind: AdjustmentChangeKind;
    label?: string;
    /** Solo per CD/attacco degli incantesimi: tradizione e tipo della voce di lancio, che l'interfaccia traduce. */
    tradition?: string;
    castingKind?: string;
    from: string | number;
    to: string | number;
}

/** Cose che la regola tocca ma che lo statblock non sa calcolare: da ricontrollare a mano. */
export interface AdjustmentNote {
    key: 'spells' | 'freeSpells' | 'hpNote' | 'attackNoDice' | 'sensesNote';
    detail?: string;
}

export type AdjustmentResult =
    | { ok: true; monster: GMMonster; changes: AdjustmentChange[]; notes: AdjustmentNote[] }
    | { ok: false; reason: AdjustmentRefusal };

const NAME_SUFFIX: Record<MonsterAdjustment, { en: string; it: string }> = {
    elite: { en: 'Elite', it: 'Élite' },
    weak: { en: 'Weak', it: 'Debole' },
};
/**
 * «Elite»/«Weak»/«Élite»/«Debole» come parola intera ovunque nel nome («Elite Cave Bear», «Injured Weak Otyugh», «Goblin (Élite)»).
 * Non conta dopo un articolo: «The Elite Appraiser» e' un nome proprio (nell'archivio e' un PNG di livello 7, non una versione elite).
 */
const ADJUSTED_NAME = /(?<!\b(?:the|an?)\s)(?<![\p{L}\p{N}])(?:elite|élite|weak|debole)(?![\p{L}\p{N}])/iu;

/** Gia' elite/debole: l'indicatore salvato, oppure il nome (le creature dell'archivio gia' aggiustate si chiamano «Elite …» / «Weak …»). */
export function isAdjusted(monster: GMMonster): boolean {
    return monster.adjustment !== undefined || ADJUSTED_NAME.test(monster.name.trim()) || ADJUSTED_NAME.test(monster.nameIt.trim());
}

/**
 * Il `nameIt` che `applyAdjustment` compone da solo quando il mostro non ne aveva uno: dal nome inglese («Goblin (Elite)» → «Goblin (Élite)»)
 * o dal nome tradotto delle tabelle («Orc Hunter (Elite)» → «Cacciatore Orco (Élite)», QA n243b FL2). Torna il nome inglese di partenza
 * e il suffisso italiano. `undefined` se il `nameIt` è un altro (scritto dal GM): in quel caso vince lui.
 * Le copie nuove portano il segno `nameItAuto` (rev. #521 M1): con il segno il nome resta dell'app anche se la traduzione salvata è
 * invecchiata («Vecchio Nome (Élite)»). Le due forme senza segno restano riconosciute per le copie salvate prima.
 */
export function autoAdjustedName(monster: Pick<GMMonster, 'name' | 'nameIt' | 'nameItAuto'>): { base: string; suffixIt: string } | undefined {
    for (const suffix of Object.values(NAME_SUFFIX)) {
        const tail = ` (${suffix.en})`;
        if (!monster.name.endsWith(tail)) continue;
        const base = monster.name.slice(0, -tail.length);
        if (monster.nameItAuto === true || monster.nameIt === `${base} (${suffix.it})` || monster.nameIt === `${creatureNameIt(base)} (${suffix.it})`) {
            return { base, suffixIt: suffix.it };
        }
    }
    return undefined;
}

/** Livello dopo l'aggiustamento (il livello 0 e -1 saltano di 2 verso l'alto, il livello 1 di 2 verso il basso). */
export function adjustedLevel(level: number, kind: MonsterAdjustment): number {
    if (kind === 'elite') return level <= 0 ? level + 2 : level + 1;
    return level === 1 ? -1 : level - 1;
}

/** Variazione dei PF in base al livello iniziale. Weak: i livelli 0 e -1 non sono in tabella, si usa la fascia piu' bassa (-10). */
export function hpAdjustment(level: number, kind: MonsterAdjustment): number {
    if (kind === 'elite') {
        if (level <= 1) return 10;
        if (level <= 4) return 15;
        if (level <= 19) return 20;
        return 30;
    }
    if (level <= 2) return -10;
    if (level <= 5) return -15;
    if (level <= 20) return -20;
    return -30;
}

/** Perche' non si puo' applicare, oppure `null` se si puo'. */
export function adjustmentRefusal(monster: GMMonster, kind: MonsterAdjustment): AdjustmentRefusal | null {
    if (isAdjusted(monster)) return 'already-adjusted';
    if (kind === 'weak' && monster.level <= -1) return 'min-level';
    return null;
}

const signed = (value: number): string => (value >= 0 ? `+${value}` : String(value));

/** «1d8» + segno + cifre + variazione -> «1d8+13» (il +0 sparisce, il negativo resta «1d6-2»). */
function dice(base: string, sign: string | undefined, digits: string | undefined, delta: number): string {
    const flat = (digits ? Number(digits) * (/[-–−]/.test(sign ?? '') ? -1 : 1) : 0) + delta;
    return `${base}${flat > 0 ? `+${flat}` : flat < 0 ? String(flat) : ''}`;
}

/** Danno di un Colpo: la variazione va sul primo pezzo con dadi che non sia danno persistente o splash. Senza dadi: invariato. */
export function adjustAttackDamage(damage: string, delta: number): string {
    const pieces = damage.split(/(\s+plus\s+)/i);
    for (let index = 0; index < pieces.length; index += 2) {
        const piece = pieces[index];
        if (/\b(?:persistent|splash)\b/i.test(piece)) continue;
        const match = /^(\s*)(\d+d\d+)(?:\s*([+\-–−])\s*(\d+))?(.*)$/.exec(piece);
        if (!match) continue;
        pieces[index] = `${match[1]}${dice(match[2], match[3], match[4], delta)}${match[5]}`;
        return pieces.join('');
    }
    return damage;
}

/** Ogni modificatore firmato di un elenco di abilita' («Athletics +14 (+16 to Grapple)»); un valore -2 diventa +0, non sparisce. */
function shiftSkills(skills: string, delta: number): string {
    return skills.replace(/(?<=[\s(])([+-])(\d+)\b/g, (_match, sign: string, digits: string) => signed((sign === '-' ? -1 : 1) * Number(digits) + delta));
}

const LIMITED_USE = /\b(?:frequency|once per|per day|recharge|can't use [^.]{0,80}again)\b/i;

/**
 * CD e danno scritti nel testo di un'azione. Le afflizioni (stadi) tengono il solo cambio di CD; persistente e splash non si toccano.
 * Non si toccano nemmeno le prove semplici («Flat DC 5») e il danno AGGIUNTIVO di un Colpo («additional 1d6 fire», «1d6 precision»):
 * il Colpo ha gia' il suo ±2 su `attack.damage`, e la regola lo applica una volta sola per Colpo.
 */
export function adjustActionText(text: string, delta: number, limitedUse: boolean): { text: string; fragments: Array<{ from: string; to: string }> } {
    const fragments: Array<{ from: string; to: string }> = [];
    const damageDelta = limitedUse ? delta * 2 : delta;
    const isAffliction = /\bStage \d/.test(text);
    let result = text.replace(/(?<!\bflat )\bDC (\d+)\b/gi, (match, value: string) => {
        const replaced = `DC ${Number(value) + delta}`;
        fragments.push({ from: match, to: replaced });
        return replaced;
    });
    if (!isAffliction) {
        result = result.replace(/\b(\d+d\d+)(?:\s*([+\-–−])\s*(\d+))?(\s+(?:persistent\s+|splash\s+)?[a-z]+(?:\s+(?:or|and)\s+[a-z]+)?\s+damage)\b/gi,
            (match, base: string, sign: string | undefined, digits: string | undefined, rest: string, offset: number) => {
                if (/\b(?:persistent|splash|precision)\b/i.test(rest)) return match;
                if (/\b(?:additional|extra|bonus)\s+$/i.test(text.slice(Math.max(0, offset - 12), offset))) return match;
                const replaced = `${dice(base, sign, digits, damageDelta)}${rest}`;
                fragments.push({ from: match, to: replaced });
                return replaced;
            });
    }
    return { text: result, fragments };
}

function adjustSpellcasting(casting: MonsterSpellcasting, delta: number, changes: AdjustmentChange[]): MonsterSpellcasting {
    const label = [casting.tradition, casting.kind].filter(Boolean).join(' ');
    const next = { ...casting };
    const source = { tradition: casting.tradition, castingKind: casting.kind };
    if (casting.dc !== undefined) { next.dc = casting.dc + delta; changes.push({ kind: 'spellDc', label, ...source, from: casting.dc, to: next.dc }); }
    if (casting.attack !== undefined) { next.attack = casting.attack + delta; changes.push({ kind: 'spellAttack', label, ...source, from: signed(casting.attack), to: signed(next.attack) }); }
    return next;
}

/**
 * Applica l'aggiustamento ufficiale elite/weak a una copia della creatura. Non modifica l'originale.
 * `changes` e' l'anteprima (valori prima e dopo), `notes` cio' che resta da controllare a mano.
 */
export function applyAdjustment(monster: GMMonster, kind: MonsterAdjustment): AdjustmentResult {
    const refusal = adjustmentRefusal(monster, kind);
    if (refusal) return { ok: false, reason: refusal };

    const delta = kind === 'elite' ? 2 : -2;
    const changes: AdjustmentChange[] = [];
    const notes: AdjustmentNote[] = [];
    const next: GMMonster = { ...monster, adjustment: kind };

    next.level = adjustedLevel(monster.level, kind);
    changes.push({ kind: 'level', from: monster.level, to: next.level });
    // La tabella dei PF dice «livello iniziale»: quello della creatura prima dell'aggiustamento
    next.hp = Math.max(1, monster.hp + hpAdjustment(monster.level, kind));
    changes.push({ kind: 'hp', from: monster.hp, to: next.hp });

    next.ac = monster.ac + delta;
    changes.push({ kind: 'ac', from: monster.ac, to: next.ac });
    if (monster.acNote) {
        const note = monster.acNote.replace(/\d+/g, value => String(Number(value) + delta));
        if (note !== monster.acNote) { next.acNote = note; changes.push({ kind: 'acNote', from: monster.acNote, to: note }); }
    }
    for (const key of ['perception', 'fortitude', 'reflex', 'will'] as const) {
        next[key] = monster[key] + delta;
        changes.push({ kind: key, from: signed(monster[key]), to: signed(next[key]) });
    }
    if (monster.skills) {
        next.skills = shiftSkills(monster.skills, delta);
        if (next.skills !== monster.skills) changes.push({ kind: 'skills', from: monster.skills, to: next.skills });
    }

    next.attacks = monster.attacks.map(attack => {
        const bonus = attack.bonus + delta;
        const damage = adjustAttackDamage(attack.damage, delta);
        changes.push({ kind: 'attackBonus', label: attack.name, from: signed(attack.bonus), to: signed(bonus) });
        if (damage !== attack.damage) changes.push({ kind: 'attackDamage', label: attack.name, from: attack.damage, to: damage });
        else if (!/\b\d+d\d+\b/.test(attack.damage)) notes.push({ key: 'attackNoDice', detail: attack.name });
        return { ...attack, bonus, damage };
    });

    next.actions = monster.actions.map(action => {
        const adjusted = adjustActionText(action.text, delta, LIMITED_USE.test(action.text) || /\bbreath\b/i.test(action.name));
        for (const fragment of adjusted.fragments) changes.push({ kind: 'actionText', label: action.name, from: fragment.from, to: fragment.to });
        return adjusted.fragments.length > 0 ? { ...action, text: adjusted.text } : action;
    });

    if (monster.spellcasting && monster.spellcasting.length > 0) {
        next.spellcasting = monster.spellcasting.map(casting => adjustSpellcasting(casting, delta, changes));
        notes.push({ key: 'spells' });
    }
    if (monster.spells.trim()) notes.push({ key: 'freeSpells' });
    if (monster.hpNote && /\d/.test(monster.hpNote)) notes.push({ key: 'hpNote', detail: monster.hpNote });
    // Bonus assoluti scritti nei sensi («mind reading 30 feet; +20 to detect lies»): sono modificatori di Percezione, non si riscrivono dal testo
    if (/(?<![\w])[+-]\d+/.test(monster.senses)) notes.push({ key: 'sensesNote', detail: monster.senses });

    // Nome: inglese e italiano, una sola volta. Senza un nome italiano scritto, una copia dell'archivio (ha la fonte) parte dal nome
    // tradotto delle tabelle (QA n243b FL2: «Cacciatore Orco (Élite)», non «Orc Hunter (Élite)» nel campo dell'editor); se la traduzione
    // non c'e', dal nome inglese («Goblin (Élite)», che la resa traduce da sola appena arriva). Entrambi restano «composti dall'app»
    // (`autoAdjustedName`, segno `nameItAuto`: la traduzione salvata può invecchiare, rev. #521 M1): il registro di sessione riceve il nome
    // inglese. Un mostro creato a mano (senza fonte) non si traduce mai; un nome italiano scritto dal GM resta suo, senza segno.
    next.name = `${monster.name} (${NAME_SUFFIX[kind].en})`;
    const baseIt = monster.nameIt || (monster.source?.trim() ? creatureNameIt(monster.name) : monster.name);
    next.nameIt = `${baseIt} (${NAME_SUFFIX[kind].it})`;
    if (monster.nameIt) delete next.nameItAuto;
    else next.nameItAuto = true;
    return { ok: true, monster: next, changes, notes };
}
