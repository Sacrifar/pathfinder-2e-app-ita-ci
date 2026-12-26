/**
 * Gesti di chi entra ed esce dall'account nell'app intera (`apriApp`), e quello che resta nel browser e nel cloud di ciascuno. Solo per i
 * test: chi li usa sostituisce Firebase con `services/firestoreFintoTestUtils.ts`.
 */
import { act } from 'react';
import { vi } from 'vitest';
import { createGMMonster } from '../data/gmMonsters';
import { assesta, guerriero, premi, pulsante, tutti, uno } from '../pages/schedaVeraTestUtils';
import { AUTH_HINT_KEY, writeAuthHint } from '../services/authHint';
import { rete } from '../services/firestoreFintoTestUtils';
import type { Character, EquippedItem } from '../types/character';
import { CHARACTERS_STORAGE_KEY, loadCharacters } from '../utils/characterStorage';
import { GM_ENCOUNTER_LIBRARY_KEY, saveGMEncounters } from '../utils/gmEncounterLibrary';
import { GM_ITEM_LIBRARY_KEY, saveGMItemLibrary } from '../utils/gmItemLibrary';
import { GM_MONSTERS_KEY, saveGMMonsters } from '../utils/gmMonsterStorage';
import { safeSetItem } from '../utils/safeStorage';

/** Le raccolte del GM: la voce nel browser e la raccolta nel cloud. */
export const LIBRERIE = { [GM_MONSTERS_KEY]: 'gmMonsters', [GM_ITEM_LIBRARY_KEY]: 'gmItemLibrary', [GM_ENCOUNTER_LIBRARY_KEY]: 'gmEncounters' };
export const IERI = '2026-12-20T10:00:00.000Z';
export const DOPO = '2027-01-10T10:00:00.000Z';
export const pg = (id: string, name: string, extra: Partial<Character> = {}) => guerriero({ id, name, updatedAt: IERI, ...extra });

const vivi = (uid: string) => rete.raccolta(`users/${uid}/characters`).map(d => d.dati).filter(d => d.deleted !== true);
/** I nomi dei personaggi vivi nel cloud di un account. */
export const nelCloud = (uid: string) => vivi(uid).map(d => d.name);
export const puntiNelCloud = (uid: string) => vivi(uid).map(d => d.heroPoints);
export const nelBrowser = () => loadCharacters().map(c => c.name);
/** I nomi sulle carte della pagina dei personaggi. */
export const inElenco = () => tutti('h3.card-title').map(n => n.textContent);
export const libreriaNelCloud = (uid: string) => Object.values(LIBRERIE).map(r => rete.raccolta(`users/${uid}/${r}`).length);
export const libreriaNelBrowser = () => Object.keys(LIBRERIE).map(k => localStorage.getItem(k));
export const metteNelCloud = (uid: string, c: Character) => rete.scrivi(`users/${uid}/characters/${c.id}`, JSON.parse(JSON.stringify(c)) as Record<string, unknown>);

/** Questo browser ha gia' fatto l'accesso con `uid`. */
export function collegato(uid: string) {
    rete.entra(uid);
    writeAuthHint(true, uid);
}
export async function accedi(uid: string) {
    rete.sceltaGoogle = uid;
    await premi(pulsante('Accedi con Google'));
}
export const chiediUscita = () => premi(pulsante('Esci'));
export const confermaUscita = () => premi(pulsante('Esci', uno('[role=dialog]')));
export const avvisoUscita = () => uno('[role=dialog] [role=alert]').textContent;

/** La rete cade o torna: lo dice anche il browser. */
export async function reteCade() {
    rete.stacca();
    vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);
    await act(async () => { window.dispatchEvent(new Event('offline')); });
}
export async function reteTorna() {
    vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(true);
    await act(async () => { rete.riattacca(); window.dispatchEvent(new Event('online')); });
    await assesta();
}

/** Un'altra scheda dello stesso browser scrive (o toglie, con null) una voce dell'archivio comune. */
export function altraSchedaScrive(chiave: string, valore: string | null) {
    if (valore === null) localStorage.removeItem(chiave); else safeSetItem(chiave, valore);
    window.dispatchEvent(new StorageEvent('storage', { key: chiave, newValue: valore }));
}
/** Un'altra scheda esce dall'account: svuota l'archivio comune, e Firebase lo dice anche qui. */
export async function altraSchedaEsce() {
    await act(async () => {
        rete.esce();
        for (const chiave of [CHARACTERS_STORAGE_KEY, ...Object.keys(LIBRERIE)]) altraSchedaScrive(chiave, null);
        altraSchedaScrive(AUTH_HINT_KEY, '0');
    });
    await assesta();
}
export async function altraSchedaAccede(uid: string) {
    await act(async () => { rete.accede(uid); altraSchedaScrive(AUTH_HINT_KEY, '1'); });
    await assesta();
}

/** Un mostro, un oggetto e un incontro preparati dal GM. */
export function riempieLibrerie() {
    saveGMMonsters([{ ...createGMMonster(), id: 'mostro-1', name: 'Orco di Anna', updatedAt: 5 }]);
    const custom = { description: '', level: 1, priceGp: 1, category: 'equipment', rarity: 'common', traits: [] };
    saveGMItemLibrary([{ id: 'voce-1', createdAt: 5, updatedAt: 5, item: { id: 'custom-item-spada', name: 'Spada di Anna', bulk: 1, quantity: 1, custom } as unknown as EquippedItem }]);
    saveGMEncounters([{ id: 'incontro-1', name: 'Agguato di Anna', creatures: [], hazards: [], createdAt: 5, updatedAt: 5 }]);
}
