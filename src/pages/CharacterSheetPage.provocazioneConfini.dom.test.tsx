// @vitest-environment happy-dom
/**
 * Guardiano, dalla scheda vera: quello che un'azione NON deve toccare. Protetto e posizione si scelgono PRIMA di provocare.
 * Battlecry!: Provocazione, Guardia del Corpo e posizioni sono effetti separati, e nessuno dei tre fa finire gli altri.
 */
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

vi.mock('firebase/firestore', async () => (await import('../services/firestoreFintoTestUtils')).moduloFirestore);
vi.mock('firebase/auth', async () => (await import('../services/firestoreFintoTestUtils')).moduloAuth);
vi.mock('../services/firebase', async () => (await import('../services/firestoreFintoTestUtils')).moduloFirebase);

import { personaggio, talento } from './personaggioTestUtils';
import { apriScheda, chiudiPagina, conTesto, premi, preparaPagina, pulsante, riapri, scrivi, tutti, uno } from './schedaVeraTestUtils';

beforeEach(() => {
    preparaPagina();
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    vi.spyOn(console, 'log').mockImplementation(() => undefined);
});
afterEach(chiudiPagina);

const vai = (tab: 'Provocazione' | 'Egida') => premi(conTesto('.guardian-tab', tab));
const campo = (segnaposto: string) => uno<HTMLInputElement>(`.taunt-input[placeholder="${segnaposto}"]`);
async function provoca(id: string, nome: string) {
    await scrivi(campo('Nome bersaglio...'), nome);
    await scrivi(campo('ID bersaglio...'), id);
    await premi(pulsante('Provoca Bersaglio'));
}

/** Protetto, posizione attiva e provocati, come li legge il giocatore. Finisce sulla sottoscheda Provocazione. */
async function stato() {
    await vai('Egida');
    const posizione = document.querySelector('.stance-card.active .stance-name')?.textContent?.trim() ?? null;
    await vai('Provocazione');
    return {
        protetto: document.querySelector('.bodyguard-name')?.textContent?.trim() ?? null,
        posizione,
        provocati: tutti('.taunt-item .taunt-name').map(n => n.textContent!.trim()),
    };
}
async function ricarica() {
    await riapri();
    await premi('[data-testid="open-class"]');
}

const POSIZIONE = 'Posizione Intralciante';
/** Guardiano di 8° con Kyra protetta e Posizione Intralciante attiva, senza ancora nessun provocato. */
async function apriGuardiano() {
    await apriScheda(personaggio('Guardian', { level: 8, feats: [
        talento('Bodyguard', 1), talento('Covering Stance', 2), talento('Hampering Stance', 4), talento('Group Taunt', 8),
    ] }));
    await premi('[data-testid="open-class"]');
    await vai('Provocazione');
    await scrivi(campo("Nome dell'alleato..."), 'Kyra');
    await premi(pulsante('Seleziona Protetto'));
    await vai('Egida');
    await premi(pulsante('Attiva', conTesto('.stance-card', POSIZIONE)));
    expect(await stato()).toEqual({ protetto: 'Kyra', posizione: POSIZIONE, provocati: [] });
}

it('provocare un nemico, o un altro, non toglie il protetto e non fa uscire dalla posizione', async () => {
    await apriGuardiano();
    await provoca('orco-1', 'Orco');
    expect(await stato()).toEqual({ protetto: 'Kyra', posizione: POSIZIONE, provocati: ['Orco'] });
    await provoca('goblin-1', 'Goblin');
    await ricarica();
    expect(await stato(), 'dopo la ricarica').toEqual({ protetto: 'Kyra', posizione: POSIZIONE, provocati: ['Orco', 'Goblin'] });
});

it('«Rimuovi» e «Cancella tutte» tolgono solo i provocati', async () => {
    await apriGuardiano();
    for (const [id, nome] of [['orco-1', 'Orco'], ['goblin-1', 'Goblin'], ['troll-1', 'Troll']]) await provoca(id, nome);
    await premi(pulsante('Rimuovi', conTesto('.taunt-item', 'Goblin')));
    expect(await stato()).toEqual({ protetto: 'Kyra', posizione: POSIZIONE, provocati: ['Orco', 'Troll'] });
    await premi(pulsante('Cancella Tutte le Provocazioni'));
    expect(await stato()).toEqual({ protetto: 'Kyra', posizione: POSIZIONE, provocati: [] });
    await ricarica();
    expect(await stato(), 'dopo la ricarica').toEqual({ protetto: 'Kyra', posizione: POSIZIONE, provocati: [] });
});

it('«Disattiva» fa finire solo la posizione', async () => {
    await apriGuardiano();
    await provoca('orco-1', 'Orco');
    await provoca('goblin-1', 'Goblin');
    await vai('Egida');
    await premi(pulsante('Disattiva'));
    expect(await stato()).toEqual({ protetto: 'Kyra', posizione: null, provocati: ['Orco', 'Goblin'] });
    await ricarica();
    expect(await stato(), 'dopo la ricarica').toEqual({ protetto: 'Kyra', posizione: null, provocati: ['Orco', 'Goblin'] });
});
