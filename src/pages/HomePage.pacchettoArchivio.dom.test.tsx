// @vitest-environment happy-dom
/**
 * Pacchetto personalizzato, limiti e archivio: nomi vuoti o uguali, numeri fuori misura, Annulla, memoria piena, esportazione e importazione
 * (con sovrascrittura dal file del pacchetto, senza dal file di un personaggio), file rovinato, rimozione.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('firebase/firestore', async () => (await import('../services/firestoreFintoTestUtils')).moduloFirestore);
vi.mock('firebase/auth', async () => (await import('../services/firestoreFintoTestUtils')).moduloAuth);
vi.mock('../services/firebase', async () => (await import('../services/firestoreFintoTestUtils')).moduloFirebase);
vi.mock('../utils/pwaUpdates', () => ({ pwaUpdates: { getSnapshot: () => false, subscribe: () => () => undefined, start: () => undefined, reload: () => Promise.resolve() } }));

import { act } from 'react';
import { altroBrowser, assesta, chiudiPagina, guerriero, premi, pulsante, testoPagina, tutti, uno } from './schedaVeraTestUtils';
import {
    apriPacchetto, chiudi, compila, copia, dimenticaLibrerie, editor, effetto, elimina, esporta, finestra, importa, letti, modifica, nomi, nuovo, preparaPacchetto,
    pulisciPacchetto, ricaricaPacchetto, riga, salva, scaricato, vaiA, type Voci,
} from './pacchettoTestUtils';
import type { Character } from '../types/character';
import { exportCharacterAsJSON } from '../utils/characterExport';
import { upsertCharacter } from '../utils/characterStorage';
import { getCustomPack } from '../utils/customPack';

beforeEach(preparaPacchetto);
afterEach(chiudiPagina);
afterEach(pulisciPacchetto);

const LINGUETTE = ['Talenti', 'Lignaggi', 'Speciali', 'Background', 'Incantesimi', 'Compagni', 'Stirpi', 'Classi', 'Materiali'];
const errore = () => uno('.cpm-editor > .cpm-error').textContent;
const salvaSpento = () => pulsante('Salva', editor()).disabled;
const messaggio = () => uno('.cpm-message').textContent;
async function crea(voci: Voci) {
    await nuovo();
    await compila(voci);
    await salva();
}

describe('Nomi e Annulla', () => {
    it('senza nome, o con soli spazi, nessun modulo si salva', async () => {
        await apriPacchetto();
        for (const linguetta of LINGUETTE) {
            await vaiA(linguetta);
            await nuovo();
            expect([linguetta, errore(), salvaSpento()]).toEqual([linguetta, 'Il nome è obbligatorio', true]);
            await compila({ Nome: '   ' });
            expect([linguetta, errore(), salvaSpento()]).toEqual([linguetta, 'Il nome è obbligatorio', true]);
            await premi(pulsante('Annulla', editor()));
            expect(nomi(), linguetta).toEqual([]);
        }
        for (const tipo of ['Arma', 'Armatura', 'Scudo']) {
            await premi(pulsante(`+ ${tipo} ${tipo === 'Scudo' ? 'personalizzato' : 'personalizzata'}`));
            expect([tipo, errore(), salvaSpento()]).toEqual([tipo, 'Serve un nome', true]);
            await premi(pulsante('Annulla', editor()));
        }
        await ricaricaPacchetto();
        expect(nomi()).toEqual([]);
    });

    it('due talenti con lo stesso nome restano due voci: si cambia e si elimina quella premuta', async () => {
        await apriPacchetto();
        await crea({ Nome: 'Oath', 'Nome italiano': 'Primo', Livello: '2' });
        await crea({ Nome: 'Oath', 'Nome italiano': 'Secondo', Livello: '6' });
        await modifica('Secondo');
        await compila({ Livello: '8' });
        await salva();
        await ricaricaPacchetto();
        expect([riga('Primo'), riga('Secondo')].map(r => uno('small', r).textContent!.trim())).toEqual(['Livello 2', 'Livello 8']);
        await elimina('Primo');
        await ricaricaPacchetto();
        expect(nomi()).toEqual(['Secondo']);
    });

    it('Annulla dopo avere cambiato campi ed effetti lascia la voce com’era; la copia non è legata all’originale', async () => {
        await apriPacchetto();
        await nuovo();
        await compila({ Nome: 'Oath', Livello: '3' });
        await effetto('Resistenza');
        await salva();
        await modifica('Oath');
        const prima = letti();
        await compila({ Livello: '9', 'Resistenza > Valore (numero o formula)': '99' });
        await effetto('Bonus');
        await premi(pulsante('Annulla', editor()));
        await copia('Oath');
        await modifica('Oath (Copia)');
        await compila({ 'Resistenza > Valore (numero o formula)': '1' });
        await salva();
        await ricaricaPacchetto();
        await modifica('Oath');
        expect(letti()).toEqual(prima);
        await premi(pulsante('Annulla', editor()));
        await modifica('Oath (Copia)');
        expect(letti()).toEqual({ ...prima, Nome: 'Oath (Copia)', 'Resistenza > Valore (numero o formula)': '1' });
    });

    it('un effetto col valore vuoto ferma il salvataggio e lo dice nel riquadro', async () => {
        await apriPacchetto();
        await nuovo();
        await compila({ Nome: 'Oath' });
        await effetto('Bonus', { 'Valore (numero o formula)': '' });
        expect([errore(), uno('.cpm-effect .cpm-error').textContent, salvaSpento()]).toEqual(['Il valore è obbligatorio', 'Il valore è obbligatorio', true]);
        await compila({ 'Bonus > Valore (numero o formula)': '2' });
        await effetto('Lingua');
        expect([errore(), salvaSpento()]).toEqual(['Un campo obbligatorio è vuoto', true]);
        await compila({ 'Lingua > Linguaggio': 'Draconic' });
        expect(salvaSpento()).toBe(false);
    });
});

describe('Numeri fuori misura', () => {
    /** Vuoto, sotto e sopra: quello che resta dopo la ricarica, campo per campo. I limiti sono quelli scritti sul campo. */
    async function prova(linguette: string[], apri: () => Promise<unknown>, attesi: Record<string, [string, string, string]>) {
        await apriPacchetto(...linguette);
        await apri();
        await compila({ Nome: 'Oath' });
        await salva();
        for (const [i, scritto] of ['', '-7', '9999'].entries()) {
            await modifica('Oath');
            await compila(Object.fromEntries(Object.keys(attesi).map(nome => [nome, scritto])));
            await salva();
            await ricaricaPacchetto(...linguette);
            await modifica('Oath');
            const rimasti = letti();
            expect(Object.fromEntries(Object.keys(attesi).map(nome => [nome, rimasti[nome]])), `scritto «${scritto}»`)
                .toEqual(Object.fromEntries(Object.entries(attesi).map(([nome, v]) => [nome, v[i]])));
            await premi(pulsante('Annulla', editor()));
        }
    }

    it('talento: livello da 1 a 20, mai meno di zero volte', () => prova([], nuovo, { Livello: ['1', '1', '20'], 'Volte selezionabile': ['0', '0', '9999'] }));
    it('speciale: livello da 1 a 20', () => prova(['Speciali'], nuovo, { Livello: ['1', '1', '20'] }));
    it('classe: PF da 1 a 30 e abilità da 0 a 20', () => prova(['Classi'], nuovo, {
        'Punti Ferita per livello': ['1', '1', '30'], 'Punti abilità (abilità addestrate extra)': ['0', '0', '20'],
    }));
    it('compagno: PF, modificatori e Velocità nei limiti', () => prova(['Compagni'], nuovo, {
        'Punti ferita (base)': ['0', '0', '200'], 'Attributi (modificatori) FOR': ['0', '-5', '12'], Terreno: ['0', '0', '200'], Volo: ['0', '0', '200'],
    }));
    it('materiale: livelli, prezzo e durezza mai negativi', () => prova(['Materiali'], nuovo, {
        Livello: ['0', '0', '30'], 'Riduzione di Volume': ['0', '0', '10'], 'Grado standard: Livello minimo': ['0', '0', '30'], 'Grado standard: Prezzo (mo)': ['0', '0', '9999'],
        'Grado standard: Durezza': ['0', '0', '9999'], 'Grado standard: PF': ['0', '0', '9999'],
    }));
    it('arma: livello, prezzo e numero di dadi nei limiti', () => prova([], () => premi(pulsante('+ Arma personalizzata')), {
        Livello: ['0', '0', '30'], Prezzo: ['0', '0', '9999'], 'Numero di dadi': ['0', '0', '10'],
    }));
    it('scudo: durezza e PF mai negativi', () => prova([], () => premi(pulsante('+ Scudo personalizzato')), { Durezza: ['0', '0', '9999'], PF: ['0', '0', '9999'] }));
    it('il Volume non valido ferma il salvataggio', async () => {
        await apriPacchetto();
        await premi(pulsante('+ Arma personalizzata'));
        await compila({ Nome: 'Oath', Volume: 'tanto' });
        expect([errore(), salvaSpento()]).toEqual(['Volume non valido: usa -, L, un intero o es. 1; 3 L', true]);
        await compila({ Volume: 'L' });
        await salva();
        await ricaricaPacchetto();
        await modifica('Oath');
        expect(letti().Volume).toBe('L');
    });
});

describe('Memoria piena', () => {
    const pieno = () => vi.spyOn(localStorage, 'setItem').mockImplementation(() => { throw new DOMException('piena', 'QuotaExceededError'); });

    it('la voce resta nella sessione, un avviso nomina il pacchetto e «riprova» la scrive quando c’è posto', async () => {
        await apriPacchetto();
        await crea({ Nome: 'Oath' });
        const memoria = pieno();
        await crea({ Nome: 'Vow', Livello: '5' });
        expect(nomi()).toEqual(['Oath', 'Vow']);
        expect(testoPagina()).toContain('Dati non salvati in questo browser: pacchetto personalizzato.');
        memoria.mockRestore();
        await premi(pulsante(/riprova/i));
        expect(testoPagina()).not.toContain('Dati non salvati in questo browser');
        await ricaricaPacchetto();
        expect(nomi()).toEqual(['Oath', 'Vow']);
        expect(uno('small', riga('Vow')).textContent).toContain('Livello 5');
    });

    it('se si ricarica senza riprovare resta l’ultima versione salvata, senza voci a metà', async () => {
        await apriPacchetto('Compagni');
        await crea({ Nome: 'Wolf', 'Punti ferita (base)': '8' });
        const memoria = pieno();
        await modifica('Wolf');
        await compila({ 'Punti ferita (base)': '12' });
        await salva();
        expect(testoPagina()).toContain('Dati non salvati in questo browser: compagni personalizzati.');
        memoria.mockRestore();
        await ricaricaPacchetto('Compagni');
        await modifica('Wolf');
        expect(letti()['Punti ferita (base)']).toBe('8');
    });
});

describe('Esporta e importa', () => {
    /** Una voce per ogni elenco, così il file le deve portare tutte. */
    async function pacchettoPieno() {
        for (const linguetta of LINGUETTE) {
            await vaiA(linguetta);
            await crea({ Nome: `One ${linguetta}` });
        }
        await vaiA('Talenti');
        for (const [bottone, nome] of [['+ Arma personalizzata', 'One Weapon'], ['+ Armatura personalizzata', 'One Armor'], ['+ Scudo personalizzato', 'One Shield']]) {
            await premi(pulsante(bottone));
            await compila({ Nome: nome });
            await salva();
        }
    }
    const ARMERIA = ['One Weapon', 'One Armor', 'One Shield'];
    async function elenchi() {
        const visti: Record<string, string[]> = {};
        for (const linguetta of LINGUETTE) {
            await vaiA(linguetta);
            visti[linguetta] = nomi();
        }
        return visti;
    }

    it('il file porta ogni elenco in un altro browser; importato due volte non raddoppia', async () => {
        await apriPacchetto();
        await pacchettoPieno();
        const file = await esporta();
        const attesi = Object.fromEntries(LINGUETTE.map(l => [l, [...ARMERIA, `One ${l}`]]));
        expect(await elenchi()).toEqual(attesi);

        await altroBrowser();
        dimenticaLibrerie();
        await apriPacchetto();
        expect(nomi()).toEqual([]);
        await importa(file);
        expect(messaggio()).toBe('Importati: 12 nuovi, 0 aggiornati, 0 scartati');
        await ricaricaPacchetto();
        expect(await elenchi()).toEqual(attesi);
        await importa(file);
        expect(messaggio()).toBe('Importati: 0 nuovi, 12 aggiornati, 0 scartati');
        expect(await elenchi()).toEqual(attesi);
    });

    it('la voce del file sostituisce quella uguale cambiata qui; le altre di qui restano', async () => {
        await apriPacchetto();
        await crea({ Nome: 'Oath', Livello: '2', Descrizione: 'dal file' });
        const file = await esporta();
        await modifica('Oath');
        await compila({ Livello: '9', Descrizione: 'cambiata qui' });
        await salva();
        await crea({ Nome: 'Vow', Livello: '4' });
        await importa(file);
        expect(messaggio()).toBe('Importati: 0 nuovi, 1 aggiornati, 0 scartati');
        await ricaricaPacchetto();
        expect(nomi().sort()).toEqual(['Oath', 'Vow']);
        await modifica('Oath');
        expect(letti()).toMatchObject({ Livello: '2', Descrizione: 'dal file' });
        await premi(pulsante('Annulla', editor()));
        await modifica('Vow');
        expect(letti().Livello).toBe('4');
    });

    it('un file rovinato o di altro tipo lo dice e non tocca niente; delle voci guaste si importano solo quelle buone', async () => {
        await apriPacchetto();
        await crea({ Nome: 'Oath', Livello: '2' });
        const file = await esporta();
        for (const guasto of ['', file.slice(0, -20), '[]', 'null', '{"type":"altro","feats":[]}', JSON.stringify(guerriero())]) {
            await importa(guasto);
            expect(messaggio(), guasto.slice(0, 30)).toBe('File di pacchetto personalizzato non valido');
        }
        const misto = { ...JSON.parse(file), feats: [{ id: 'custom:vow', name: 'Vow', level: 3 }, { id: 'custom:senza-nome' }, { id: 'vera', name: 'Non mia' }, null, 'x'], weapons: 'rotto' };
        await importa(JSON.stringify(misto));
        expect(messaggio()).toBe('Importati: 1 nuovi, 0 aggiornati, 4 scartati');
        await ricaricaPacchetto();
        expect(nomi()).toEqual(['Oath', 'Vow']);
        await modifica('Vow');
        expect(letti()).toMatchObject({ Nome: 'Vow', Livello: '3', 'Tipo di azione': 'Passivo', 'Volte selezionabile': '1' });
    });

    it('il personaggio importato porta le sue voci ma non sostituisce quelle cambiate qui', async () => {
        await apriPacchetto();
        await crea({ Nome: 'Oath', Livello: '1', Descrizione: 'quella del file' });
        await crea({ Nome: 'Vow', Livello: '1' });
        const feats = getCustomPack().feats.map(f => ({ featId: f.id, level: 1, source: 'class', slotType: 'class' })) as Character['feats'];
        const pg = await scaricato(async () => exportCharacterAsJSON(guerriero({ id: 'altro', name: 'Seelah', feats })));
        await modifica('Oath');
        await compila({ Descrizione: 'cambiata qui' });
        await salva();
        await elimina('Vow');
        await premi(pulsante(/Chiudi|Close/, finestra()));
        await premi(pulsante('Carica personaggio'));
        const scelta = tutti<HTMLInputElement>('input[type=file]').find(i => i.accept.includes('json'))!;
        Object.defineProperty(scelta, 'files', { configurable: true, value: [new File([pg], 'pg.json', { type: 'application/json' })] });
        await act(async () => { scelta.dispatchEvent(new Event('change', { bubbles: true })); });
        await vi.waitFor(async () => { await assesta(); expect(testoPagina()).toContain('Seelah'); });
        await ricaricaPacchetto();
        expect(nomi().sort()).toEqual(['Oath', 'Vow']);
        await modifica('Oath');
        expect(letti().Descrizione).toBe('cambiata qui');
    });
});

it('la classe cambiata dalla pagina iniziale vale quando si apre il personaggio che la usa', async () => {
    await apriPacchetto('Classi');
    await crea({ Nome: 'Oath', 'Punti Ferita per livello': '10' });
    upsertCharacter(guerriero({ classId: 'custom:oath' }), { immediate: true });
    await modifica('Oath');
    await compila({ 'Punti Ferita per livello': '20' });
    await salva();
    await chiudi();
    await premi(pulsante('Carica personaggio'));
    await premi(tutti('a, button').find(b => b.textContent!.includes('Valeros'))!);
    // Senza stirpe: 20 della classe + 1 di Costituzione
    await vi.waitFor(() => expect(uno('.survival-hp .hp-max').textContent!.replace(/\D/g, '')).toBe('21'));
});

it('«Rimuovi pacchetto» chiede conferma: al no resta tutto, al sì spariscono le voci dell’elenco', async () => {
    await apriPacchetto();
    await crea({ Nome: 'Oath' });
    vi.mocked(window.confirm).mockReturnValueOnce(false);
    await premi(pulsante('Rimuovi pacchetto'));
    expect(vi.mocked(window.confirm).mock.lastCall![0]).toBe('Rimuovere TUTTE le definizioni custom? Non si può annullare.');
    expect(nomi()).toEqual(['Oath']);
    await premi(pulsante('Rimuovi pacchetto'));
    expect(nomi()).toEqual([]);
    await ricaricaPacchetto();
    expect(nomi()).toEqual([]);
});
