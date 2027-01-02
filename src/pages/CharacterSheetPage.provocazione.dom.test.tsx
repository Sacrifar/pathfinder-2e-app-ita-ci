// @vitest-environment happy-dom
/**
 * Provocazione, protetto e posizioni del Guardiano dai pulsanti della scheda vera.
 * Battlecry!: una sola Provocazione alla volta, e una nuova fa finire la precedente; con Provocazione di Gruppo i nemici provocati sono fino a tre.
 * La penalita' e' -1 (-2 contro il protetto, che e' un alleato).
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('firebase/firestore', async () => (await import('../services/firestoreFintoTestUtils')).moduloFirestore);
vi.mock('firebase/auth', async () => (await import('../services/firestoreFintoTestUtils')).moduloAuth);
vi.mock('../services/firebase', async () => (await import('../services/firestoreFintoTestUtils')).moduloFirebase);

import type { CharacterFeat } from '../types/character';
import { safeSetItem } from '../utils/safeStorage';
import { personaggio, talento } from './personaggioTestUtils';
import { apriScheda, chiudiPagina, conTesto, premi, preparaPagina, pulsante, riapri, salvato, scrivi, tutti, uno } from './schedaVeraTestUtils';

beforeEach(() => {
    preparaPagina();
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    vi.spyOn(console, 'log').mockImplementation(() => undefined);
});
afterEach(chiudiPagina);

const vai = (tab: 'Panoramica' | 'Provocazione' | 'Egida') => premi(conTesto('.guardian-tab', tab));
async function apriGuardiano(feats: CharacterFeat[] = []) {
    await apriScheda(personaggio('Guardian', { level: 8, feats }));
    await premi('[data-testid="open-class"]');
    await vai('Provocazione');
}
async function ricarica() {
    await riapri();
    await premi('[data-testid="open-class"]');
    await vai('Provocazione');
}

const campo = (segnaposto: string) => uno<HTMLInputElement>(`.taunt-input[placeholder="${segnaposto}"]`);
async function scriviBersaglio(id: string, nome = '') {
    await scrivi(campo('Nome bersaglio...'), nome);
    await scrivi(campo('ID bersaglio...'), id);
}
async function provoca(id: string, nome = '') {
    await scriviBersaglio(id, nome);
    await premi(pulsante('Provoca Bersaglio'));
}
const provocati = () => tutti('.taunt-item .taunt-name').map(n => n.textContent!.trim());
const avviso = () => document.querySelector('.add-taunt-section [role="status"]')?.textContent ?? null;
/** Il valore di una riga delle statistiche nella Panoramica. */
async function statistica(etichetta: string) {
    await vai('Panoramica');
    const valore = uno('.stat-value', conTesto('.stats-grid .stat-item', etichetta)).textContent!.trim();
    await vai('Provocazione');
    return valore;
}

describe('un bersaglio', () => {
    it('serve un bersaglio; il nuovo prende il posto del vecchio', async () => {
        await apriGuardiano();
        expect(pulsante('Provoca Bersaglio').disabled).toBe(true);
        await scriviBersaglio('   ', 'Orco');
        expect(pulsante('Provoca Bersaglio').disabled).toBe(true);
        await provoca('orco-1', 'Orco');
        expect(provocati()).toEqual(['Orco']);
        expect(uno('.taunt-item .taunt-penalty').textContent).toMatch(/-1$/);
        expect(campo('ID bersaglio...').value).toBe('');
        expect(await statistica('Provocazioni Attive')).toBe('1/1');
        await provoca('goblin-1', 'Goblin');
        expect(provocati()).toEqual(['Goblin']);
        await ricarica();
        expect(provocati()).toEqual(['Goblin']);
        expect(await statistica('Provocazioni Attive')).toBe('1/1');
    });

    it('lo stesso bersaglio due volte resta uno solo', async () => {
        await apriGuardiano();
        await provoca('orco-1', 'Orco');
        await provoca(' orco-1 ', 'Orco');
        expect(provocati()).toEqual(['Orco']);
        expect(await statistica('Provocazioni Attive')).toBe('1/1');
    });

    it('senza nome si legge l\'ID, e «Rimuovi» lo toglie', async () => {
        await apriGuardiano();
        await provoca('orco-1');
        expect(provocati()).toEqual(['orco-1']);
        await premi(pulsante('Rimuovi', uno('.taunt-item')));
        expect(provocati()).toEqual([]);
        expect(await statistica('Provocazioni Attive')).toBe('0/1');
    });
});

describe('tre bersagli con Provocazione di Gruppo', () => {
    const tre = async () => {
        await apriGuardiano([talento('Group Taunt', 8)]);
        for (const [id, nome] of [['a', 'Orco'], ['b', 'Goblin'], ['c', 'Troll']]) await provoca(id, nome);
    };

    it('restano tutti e tre; il quarto fa uscire il primo, e l\'avviso lo dice prima', async () => {
        await tre();
        expect(provocati()).toEqual(['Orco', 'Goblin', 'Troll']);
        expect(await statistica('Provocazioni Attive')).toBe('3/3');
        await scriviBersaglio('d', 'Drago');
        expect(avviso()).toContain('Orco');
        await premi(pulsante('Provoca Bersaglio'));
        expect(provocati()).toEqual(['Goblin', 'Troll', 'Drago']);
        await ricarica();
        expect(provocati()).toEqual(['Goblin', 'Troll', 'Drago']);
    });

    it('riprovocare uno dei tre non fa uscire nessuno e non lo raddoppia', async () => {
        await tre();
        await scriviBersaglio('b', 'Goblin');
        expect(avviso()).toBeNull();
        await premi(pulsante('Provoca Bersaglio'));
        expect([...provocati()].sort()).toEqual(['Goblin', 'Orco', 'Troll']);
        expect(await statistica('Provocazioni Attive')).toBe('3/3');
    });

    it('«Rimuovi» toglie solo quello scelto, «Cancella tutte» gli altri', async () => {
        await tre();
        await premi(pulsante('Rimuovi', conTesto('.taunt-item', 'Goblin')));
        expect(provocati()).toEqual(['Orco', 'Troll']);
        await premi(pulsante('Cancella Tutte le Provocazioni'));
        expect(provocati()).toEqual([]);
        expect(document.body.textContent).toContain('Nessuna provocazione attiva');
    });
});

describe('protetto', () => {
    it('si sceglie e si toglie senza toccare le provocazioni', async () => {
        await apriGuardiano([talento('Bodyguard', 1)]);
        await provoca('orco-1', 'Orco');
        expect(await statistica('Protetto')).toBe('Nessuno');
        expect(pulsante('Seleziona Protetto').disabled).toBe(true);
        await scrivi(campo("Nome dell'alleato..."), 'Kyra');
        await premi(pulsante('Seleziona Protetto'));
        expect(uno('.bodyguard-name').textContent!.trim()).toBe('Kyra');
        expect(await statistica('Protetto')).toBe('Kyra');
        // Il protetto e' un alleato: non entra fra i nemici provocati
        expect(provocati()).toEqual(['Orco']);
        await ricarica();
        expect(uno('.bodyguard-name').textContent!.trim()).toBe('Kyra');
        await premi(pulsante('Cambia Protetto'));
        expect(document.querySelector('.bodyguard-name')).toBeNull();
        expect(await statistica('Protetto')).toBe('Nessuno');
        expect(provocati()).toEqual(['Orco']);
    });

    it('senza il talento Guardia del Corpo la sezione non c\'e\'', async () => {
        await apriGuardiano();
        expect(document.querySelector('.bodyguard-section')).toBeNull();
    });
});

describe('posizione', () => {
    const nomi = () => tutti('.stance-card .stance-name').map(n => n.textContent!.trim());

    it('Posizione Intralciante compare fra i talenti e si può attivare appena scelta', async () => {
        await apriScheda(personaggio('Guardian', { level: 2 }));
        await premi('[data-testid^="plan-classFeat2-"]');
        await premi('[data-testid="feat-hampering-stance"]');
        await premi('.feat-browser-modal .modal-btn-primary');
        // feats-grezzo: prima della riapertura verifichiamo il formato salvato dal selettore.
        expect(salvato().feats.map(f => f.featId)).toContain('UKXaMhb9qlPYw1HD');
        for (const ricaricata of [false, true]) {
            if (ricaricata) await riapri();
            await premi('[data-testid="open-class"]');
            const tab = conTesto('.guardian-tab', 'Talenti');
            expect.soft(tab.textContent).toContain('(1)');
            await premi(tab);
            expect.soft(tutti('.feats-tab .feat-name').map(n => n.textContent)).toEqual(['Posizione Intralciante']);
            await vai('Egida');
            expect(nomi()).toEqual(['Posizione Intralciante']);
            expect(document.body.textContent).not.toContain('Nessuna posizione disponibile');
            await premi(pulsante('Attiva', uno('.stance-card')));
            expect(uno('.stance-card.active .stance-name').textContent).toContain('Posizione Intralciante');
            await premi(pulsante('Disattiva'));
            if (!ricaricata) {
                await premi('.class-modal-close');
                await premi('.level-controls .level-btn');
                await premi('[data-testid="open-class"]');
                await vai('Egida');
                expect(nomi()).toEqual([]);
                await premi('.class-modal-close');
                await premi('[data-testid="level-up"]');
            }
        }
    });

    it('si attiva una posizione alla volta fra quelle dei propri talenti, e si disattiva', async () => {
        await apriGuardiano([talento('Covering Stance', 2), talento('Hampering Stance', 4)]);
        await provoca('orco-1', 'Orco');
        await vai('Egida');
        const due = nomi();
        expect(due).toHaveLength(2);
        await premi(pulsante('Attiva', tutti('.stance-card')[1]));
        expect(nomi()).toEqual([due[1]]);
        expect(uno('.stance-card').className).toContain('active');
        await ricarica();
        expect(provocati()).toEqual(['Orco']);
        await vai('Egida');
        expect(nomi()).toEqual([due[1]]);
        await premi(pulsante('Disattiva'));
        expect(nomi()).toEqual(due);
        await premi(pulsante('Attiva', tutti('.stance-card')[0]));
        expect(nomi()).toEqual([due[0]]);
    });

    it('senza talenti di posizione non c\'e\' niente da attivare', async () => {
        await apriGuardiano();
        await vai('Egida');
        expect(tutti('.stance-card')).toEqual([]);
        expect(document.body.textContent).toContain('Nessuna posizione disponibile');
    });
});

it('Talenti riconosce anche gli slug del catalogo con il punto esclamativo', async () => {
    await apriScheda(personaggio('Guardian', { level: 18, feats: [
        talento('Not So Fast!', 4), talento('Get Behind Me!', 10), talento('Clang!', 16), talento('Never!', 18),
    ] }));
    await premi('[data-testid="open-class"]');
    await premi(conTesto('.guardian-tab', 'Talenti'));
    expect(tutti('.feats-tab .feat-name').map(n => n.textContent))
        .toEqual(['Non Così In Fretta!', 'Dietro di Me!', 'Clang!', 'Mai!']);
});

for (const [nome, conteggio] of [['Keep up the Good Fight', 0], ['Keep Up the Good Fight', 1]] as const) {
    it(`Talenti distingue i due omonimi con lo stesso slug · ${nome} (${conteggio})`, async () => {
        await apriScheda(personaggio('Guardian', { level: 14, feats: [
            talento('Knight Vigilant Dedication', 2), talento(nome, 14),
        ] }));
        await premi('[data-testid="open-class"]');
        expect(conTesto('.guardian-tab', 'Talenti').textContent).toContain(`(${conteggio})`);
    });
}

describe('scadenza della Provocazione', () => {
    for (const azione of ['Inizio turno', 'Fine incontro', 'Riposo lungo']) {
        it(`${azione} termina tutte le provocazioni e conserva protetto e posizione`, async () => {
            await apriGuardiano([talento('Bodyguard', 1), talento('Covering Stance', 2), talento('Group Taunt', 8)]);
            await scrivi(campo("Nome dell'alleato..."), 'Kyra');
            await premi(pulsante('Seleziona Protetto'));
            for (const id of ['a', 'b', 'c']) await provoca(id);
            await vai('Egida');
            await premi(pulsante('Attiva', uno('.stance-card')));
            await premi('.class-modal-close');
            await premi(pulsante('Fine turno'));
            const prima = salvato().guardianTaunt!;
            expect(prima.activeTaunts).toHaveLength(3);
            expect(prima.activeStance).toBeTruthy();
            if (azione === 'Riposo lungo') {
                await premi('.survival-actions .survival-action-btn');
                await premi(tutti('.rest-modal-container .modal-tab')[1]);
                await premi('.rest-action-btn.success');
            } else {
                await premi(pulsante(azione));
                if (azione === 'Fine incontro') await premi('.turn-controls-confirm');
            }
            await ricarica();
            expect(provocati()).toEqual([]);
            expect(await statistica('Provocazioni Attive')).toBe('0/3');
            expect(await statistica('Protetto')).toBe('Kyra');
            expect(salvato().guardianTaunt?.activeStance).toBe(azione === 'Inizio turno' ? prima.activeStance : undefined);
        });
    }
});

it('la penalità contro il protetto segue il nome e sparisce quando lo si toglie', async () => {
    await apriGuardiano([talento('Bodyguard', 1)]);
    await provoca('1', 'Orco');
    const testo = () => uno('.taunt-item').textContent!;
    expect(testo()).not.toContain('-2');
    for (const nome of ['Kyra', 'Seelah']) {
        await scrivi(campo("Nome dell'alleato..."), nome);
        await premi(pulsante('Seleziona Protetto'));
        await ricarica();
        expect(testo()).toContain('Penalità: -1');
        expect(testo()).toContain(`-2 contro ${nome}`);
        await premi(pulsante('Cambia Protetto'));
        expect(testo()).not.toContain('-2');
    }
});

it('stesso ID con un nuovo nome: resta solo Goblin anche dopo un rinnovo senza nome', async () => {
    await apriGuardiano();
    await provoca('1', 'Orco');
    await provoca(' 1 ', ' Goblin ');
    expect(provocati()).toEqual(['Goblin']);
    await provoca('1');
    await ricarica();
    expect(provocati()).toEqual(['Goblin']);
});

it('in inglese indica il protetto accanto alla penalità specifica', async () => {
    await apriGuardiano([talento('Bodyguard', 1)]);
    await provoca('1', 'Orc');
    await scrivi(campo("Nome dell'alleato..."), 'Kyra');
    await premi(pulsante('Seleziona Protetto'));
    safeSetItem('pf2e-language', 'en');
    await riapri();
    await premi('[data-testid="open-class"]');
    await premi(conTesto('.guardian-tab', 'Taunt'));
    expect(uno('.taunt-item').textContent).toContain('-2 against Kyra');
});
