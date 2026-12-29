import { initialGMMonsters, monsterNumberFields, monsterTextFields, monsterSizes, monsterRarities, monsterActionCosts, monsterSpellcastingKinds } from '../data/gmMonsters';
import type { GMMonster, MonsterSpellcasting } from '../data/gmMonsters';
import { getPendingCustomValue, safeSetItem, setItemNoRetry } from './safeStorage';
import { archiveIsCurrent, invalidateGMReceipt } from './archiveSession';
import { beginGMWrite } from './syncBases';
import { mergeGMFields } from './gmArchiveEditor';
export type { GMMonster };

export const GM_MONSTERS_KEY = 'pf2e-gm-monsters';
const STORAGE_KEY = GM_MONSTERS_KEY;
function isRecord(value: unknown): value is Record<string, unknown> { return typeof value === 'object' && value !== null; }
/** Una voce di lancio ben formata (archivio creature, L8b): lo statblock la legge senza controlli, quindi un valore rovinato va scartato qui. */
export function isMonsterSpellcasting(value: unknown): value is MonsterSpellcasting {
    if (!isRecord(value)) return false;
    return typeof value.tradition === 'string' && monsterSpellcastingKinds.some(kind => kind === value.kind)
        && (value.dc === undefined || (typeof value.dc === 'number' && Number.isFinite(value.dc)))
        && (value.attack === undefined || (typeof value.attack === 'number' && Number.isFinite(value.attack)))
        && (value.focusPoints === undefined || (typeof value.focusPoints === 'number' && Number.isFinite(value.focusPoints)))
        && Array.isArray(value.groups) && value.groups.every(group => isRecord(group)
            && ['rank', 'cantrip', 'constant', 'atWill'].includes(String(group.kind))
            && typeof group.rank === 'number' && Number.isFinite(group.rank)
            && (group.slots === undefined || (typeof group.slots === 'number' && Number.isFinite(group.slots)))
            && Array.isArray(group.spells) && group.spells.every(spell => isRecord(spell) && typeof spell.name === 'string'
                && (spell.note === undefined || typeof spell.note === 'string')
                && (spell.times === undefined || (typeof spell.times === 'number' && Number.isFinite(spell.times)))));
}

export function isGMMonster(value: unknown): value is GMMonster {
    if (!isRecord(value)) return false;
    return typeof value.id === 'string' && value.id.length > 0
        && monsterTextFields.every(key => typeof value[key] === 'string')
        && monsterNumberFields.every(key => typeof value[key] === 'number' && Number.isFinite(value[key]))
        && monsterSizes.some(size => size === value.size) && monsterRarities.some(rarity => rarity === value.rarity)
        && Array.isArray(value.attacks) && value.attacks.every(a => isRecord(a) && typeof a.name === 'string' && typeof a.bonus === 'number' && Number.isFinite(a.bonus) && typeof a.damage === 'string' && typeof a.traits === 'string')
        && Array.isArray(value.actions) && value.actions.every(a => isRecord(a) && typeof a.name === 'string' && typeof a.text === 'string' && monsterActionCosts.some(cost => cost === a.cost));
}

/** Un `spellcasting` rovinato si scarta (il mostro resta, senza incantesimi) invece di far fallire il caricamento di tutto il bestiario. */
export function normalizeGMMonster(monster: GMMonster): GMMonster {
    const spellcasting: unknown = monster.spellcasting;
    if (spellcasting === undefined || (Array.isArray(spellcasting) && spellcasting.every(isMonsterSpellcasting))) return monster;
    const { spellcasting: _discarded, ...rest } = monster;
    return rest;
}

function finiteOnly(value: unknown): number | undefined {
    return typeof value === 'number' && Number.isFinite(value) ? value : undefined;
}

/**
 * Ricostruisce una creatura tenendo SOLO i campi noti di `GMMonster` (F6 L11, correzioni): un file importato puo' portare chiavi in piu'
 * (oggetti arbitrari, anche enormi) che altrimenti finirebbero nel cloud. Va chiamata su una creatura gia' valida per `isGMMonster`;
 * i valori gia' controllati si copiano, quelli facoltativi rovinati si scartano.
 */
export function cleanGMMonster(monster: GMMonster): GMMonster {
    const source = normalizeGMMonster(monster);
    const out: Record<string, unknown> = { id: source.id, size: source.size, rarity: source.rarity };
    for (const key of monsterTextFields) out[key] = source[key];
    for (const key of monsterNumberFields) out[key] = source[key];
    out.attacks = source.attacks.map(a => ({ name: a.name, bonus: a.bonus, damage: a.damage, traits: a.traits }));
    out.actions = source.actions.map(a => ({ name: a.name, cost: a.cost, text: a.text }));
    const updatedAt = finiteOnly(source.updatedAt);
    if (updatedAt !== undefined) out.updatedAt = updatedAt;
    for (const key of ['source', 'acNote', 'hpNote', 'saveNote'] as const) {
        if (typeof source[key] === 'string') out[key] = source[key];
    }
    if (source.adjustment === 'elite' || source.adjustment === 'weak') out.adjustment = source.adjustment;
    if (source.nameItAuto === true) out.nameItAuto = true;
    if (source.nameItCleared === true) out.nameItCleared = true;
    if (source.isNpc === true) out.isNpc = true;
    if (source.spellcasting) {
        out.spellcasting = source.spellcasting.map(entry => ({
            tradition: entry.tradition, kind: entry.kind,
            ...(entry.dc !== undefined ? { dc: entry.dc } : {}),
            ...(entry.attack !== undefined ? { attack: entry.attack } : {}),
            ...(entry.focusPoints !== undefined ? { focusPoints: entry.focusPoints } : {}),
            ...(entry.coven === true ? { coven: true } : {}),
            groups: entry.groups.map(group => ({
                kind: group.kind, rank: group.rank,
                ...(group.slots !== undefined ? { slots: group.slots } : {}),
                spells: group.spells.map(spell => ({
                    name: spell.name,
                    ...(spell.note !== undefined ? { note: spell.note } : {}),
                    ...(spell.times !== undefined ? { times: spell.times } : {}),
                })),
            })),
        }));
    }
    return out as GMMonster;
}

/** Oltre questa dimensione (byte del JSON) un documento Firestore rischia il tetto di 1 MiB: la creatura non si importa. */
export const MAX_MONSTER_BYTES = 500_000;

export function monsterByteSize(monster: GMMonster): number {
    return new TextEncoder().encode(JSON.stringify(monster)).length;
}

/**
 * B607 (correttivo 3): con lo storage pieno l'ultima modifica del bestiario sta solo nel valore in attesa della riprova, e lo storage
 * tiene l'elenco vecchio. Come le lapidi, la lettura preferisce il valore in attesa: sync e import partono dall'elenco PIU' NUOVO,
 * quindi la loro scrittura riuscita (che toglie il valore in attesa) non perde la modifica e un elemento cancellato non risorge.
 */
export function loadGMMonsters(): { monsters: GMMonster[]; ok: boolean } {
    try {
        // Even a pending edit must not mask corrupt bytes on disk during a retry or import.
        const raw = localStorage.getItem(STORAGE_KEY);
        const data: unknown = raw === null ? [...initialGMMonsters] : JSON.parse(raw);
        if (!Array.isArray(data) || !data.every(isGMMonster) || new Set(data.map(m => m.id)).size !== data.length) throw new Error('Invalid monster data');
        const pending = getPendingCustomValue(STORAGE_KEY);
        const latest: GMMonster[] = pending === null ? data : JSON.parse(pending);
        return { monsters: latest.map(normalizeGMMonster), ok: true };
    } catch { return { monsters: [], ok: false }; }
}

/**
 * Local write only: the cloud copy is kept in sync by services/gmMonstersCloud (notifyGMMonstersChanged / sync).
 * Goes through `safeSetItem` (B607): on a full or unavailable storage the key joins the common save-error notice, whose retry
 * writes the last value again; the boolean is kept for callers that show a local error too. `retry: false` is for callers that do
 * NOT adopt the value when the write fails (import rolled back, sync merge): plain write, no notice, nothing to retry.
 */
const canSave = () => archiveIsCurrent() && loadGMMonsters().ok;

// A quota retry may run after another tab has edited the same monster.
// Only reapply this tab's changes since the last durable snapshot. Keep
// additions on either side, but never recreate a deleted row.
function pendingBestiary(before: GMMonster[], edited: GMMonster[], disk: GMMonster[]): GMMonster[] {
    const original = new Map(before.map(m => [m.id, m]));
    const local = new Map(edited.map(m => [m.id, m]));
    const result: GMMonster[] = [];
    for (const latest of disk) {
        const old = original.get(latest.id);
        const change = local.get(latest.id);
        if (!old) result.push(change ?? latest);
        else if (change) result.push(mergeGMFields(old, change, latest));
        local.delete(latest.id);
    }
    for (const added of local.values()) if (!original.has(added.id)) result.push(added);
    return result;
}

export function saveGMMonsters(monsters: GMMonster[], retry = true): boolean {
    if (!canSave()) return false;
    beginGMWrite(GM_MONSTERS_KEY, monsters);
    invalidateGMReceipt(GM_MONSTERS_KEY);
    const json = JSON.stringify(monsters);
    if (!retry) return setItemNoRetry(STORAGE_KEY, json);
    try {
        const before = localStorage.getItem(STORAGE_KEY);
        return safeSetItem(STORAGE_KEY, json, () => {
            const raw = localStorage.getItem(STORAGE_KEY);
            if (raw === before) return json;
            return JSON.stringify(pendingBestiary(JSON.parse(before ?? '[]'), monsters, JSON.parse(raw ?? '[]')));
        }, canSave);
    } catch { return false; }
}

