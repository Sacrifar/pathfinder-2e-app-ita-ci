/**
 * Il tavolo di una sessione nell'app intera (`apriApp('/join')`): il GM e i giocatori, ognuno dal suo browser, sulla stessa rete finta. Solo per
 * i test: chi li usa sostituisce Firebase con `services/firestoreFintoTestUtils.ts`.
 */
import { act } from 'react';
import { createGMMonster, type GMMonster } from '../data/gmMonsters';
import { writeAuthHint } from '../services/authHint';
import { moduloFirestore as fs, rete } from '../services/firestoreFintoTestUtils';
import { activateSession } from '../services/gmSession';
import type { Character } from '../types/character';
import { upsertCharacter } from '../utils/characterStorage';
import { saveGMMonsters } from '../utils/gmMonsterStorage';
import { sessionMemberSlot } from '../utils/sessionMemberStorage';
import { altroBrowser, apriApp, assesta, guerriero, premi, pulsante, scrivi, tutti, uno } from './schedaVeraTestUtils';

/** Un codice che la pagina accetta. */
export const CODICE = 'ABCD1234';
export const TAVOLO = `gmSessions/${CODICE}`;
export const ORCO: GMMonster = { ...createGMMonster(), id: 'orco', name: 'Orco', perception: 6, dex: 1, skills: 'Stealth +9', hp: 30, ac: 18, updatedAt: 5 };

export function preparaTavolo(campi: Record<string, unknown> = {}) {
    rete.scrivi(TAVOLO, { gmUid: 'gm', showRolls: true, hiddenPlayers: [], currentTurn: '', round: 1, monsters: [], secretRollIds: [], ...campi });
}
export const membro = (uid: string, nome: string) => ({ uid, rollerName: uid, characterId: `pg-${uid}`, characterName: nome, perception: 5, dex: 1, connected: true });
export const siede = (uid: string, nome: string) => rete.scrivi(`${TAVOLO}/members/${uid}`, membro(uid, nome));

/** Il GM apre il suo pannello, con l'Orco nel bestiario, oppure un suo personaggio (`/sheet/pg-gm`) mentre conduce. */
export async function apreIlGm(indirizzo = '/join') {
    await altroBrowser();
    rete.entra('gm');
    writeAuthHint(true, 'gm');
    saveGMMonsters([ORCO]);
    if (indirizzo !== '/join') upsertCharacter(guerriero({ id: 'pg-gm', name: 'Prova del GM' }), { immediate: true });
    activateSession({ code: CODICE, uid: 'gm', gm: true });
    await apriApp(indirizzo);
}
/** Un giocatore gia' seduto apre la pagina della sessione (o la sua scheda, `/sheet/pg-<uid>`). */
export async function apreIlGiocatore(uid: string, nome: string, indirizzo = '/join', extra: Partial<Character> = {}) {
    await altroBrowser();
    rete.entra(uid);
    writeAuthHint(true, uid);
    upsertCharacter(guerriero({ id: `pg-${uid}`, name: nome, ...extra }), { immediate: true });
    sessionMemberSlot().write(JSON.stringify(membro(uid, nome)));
    activateSession({ code: CODICE, uid, gm: false });
    await apriApp(indirizzo);
}

const testo = (nodo: Element | null) => (nodo?.textContent ?? '').replace(/\s+/g, ' ').trim();
/** La tabella dell'iniziativa come si legge: nome e totale, dall'alto. */
export const tabella = () => tutti('.gm-combatant-row').map(r => `${testo(r.querySelector('.gm-combatant-name-line'))} ${testo(r.querySelector('.gm-initiative-score-pill'))}`);
export function riga(nome: string): HTMLElement {
    const trovata = tutti('.gm-combatant-row').find(r => testo(r.querySelector('.gm-combatant-name-line')) === nome);
    if (!trovata) throw new Error(`${nome} non e' in tabella`);
    return trovata;
}
/** Il registro dei tiri come si legge: chi e quanto. */
export const registro = () => tutti('.gm-roll-card').map(r => `${testo(r.querySelector('.gm-roll-who'))} ${testo(r.querySelector('.gm-roll-total'))}`);

/** Tutto quello che un giocatore puo' leggere del tavolo, chiesto al server come lo chiederebbe un client modificato. */
export async function leggeUnGiocatore(uid: string): Promise<string> {
    const chiera = rete.auth.currentUser;
    rete.entra(uid);
    const letto: unknown[] = [((await fs.getDoc(fs.doc({}, TAVOLO))) as { data(): unknown }).data()];
    for (const raccolta of ['members', 'rolls', 'gmRolls', 'rollSecrets', 'gmState', 'order', 'decks']) {
        await fs.getDocs(fs.collection({}, TAVOLO, raccolta)).then(s => { letto.push(...(s as { docs: { data(): unknown }[] }).docs.map(d => d.data())); }, () => undefined);
    }
    rete.auth.currentUser = chiera;
    return JSON.stringify(letto);
}

export const apreCreature = () => premi(pulsante('Aggiungi una creatura al combattimento'));
/** Il GM corregge a mano l'iniziativa di una riga. */
export async function iniziativaAMano(nome: string, totale: number) {
    await premi(uno<HTMLButtonElement>('button.gm-initiative-score-pill', riga(nome)));
    await scrivi(uno<HTMLInputElement>('.gm-score-input', riga(nome)), String(totale));
    await premi(uno<HTMLButtonElement>('.gm-score-save', riga(nome)));
}
/** «Iniziativa» (dalla pagina della sessione o dalla scheda), fino a quando i dadi si fermano e il tiro parte. */
export async function tiraIniziativa(comando: () => HTMLElement = () => pulsante('Iniziativa')) {
    const spediti = () => rete.tentativi.filter(t => t.percorsi.some(p => p.startsWith(`${TAVOLO}/rolls/`))).length;
    const prima = spediti();
    await premi(comando());
    for (let i = 0; i < 40 && spediti() === prima; i++) await act(async () => { await new Promise(r => setTimeout(r, 50)); });
    if (spediti() === prima) throw new Error('Il tiro non e\' partito');
    await assesta();
}
export async function invio(campo: HTMLElement) {
    await act(async () => { campo.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })); });
    await assesta();
}
