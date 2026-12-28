// @vitest-environment happy-dom
/**
 * Salire e scendere di livello con classe, speciale, talento ed effetti del pacchetto personalizzato: a ogni livello i numeri sono quelli delle
 * regole, all'andata, al ritorno e di nuovo in salita, e nessuna scelta si perde.
 *
 * Gli attesi di `attesi(n)` sono calcolati a mano: umano (8 PF) con For +4, Des e Cos +1, Sag +0; competenza 2 da addestrato, 4 da esperto, più il livello.
 */
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

vi.mock('firebase/firestore', async () => (await import('../services/firestoreFintoTestUtils')).moduloFirestore);
vi.mock('firebase/auth', async () => (await import('../services/firestoreFintoTestUtils')).moduloAuth);
vi.mock('../services/firebase', async () => (await import('../services/firestoreFintoTestUtils')).moduloFirebase);

import { chiudiPagina, premi, pulsante, scheda, scrivi, tutti, uno } from './schedaVeraTestUtils';
import { apriNumeri, BASE } from './numeriSchedaTestUtils';
import {
    alLivello, apriDallaScheda, chiudi, compila, editor, effetto, leggiScheda, LUNGHE, nelPiano, nuovo, preparaPacchetto, pulisciPacchetto, ricarica, salva, scegliNelPiano, vaiA,
} from './pacchettoTestUtils';

beforeEach(preparaPacchetto);
afterEach(async () => { await chiudiPagina(); pulisciPacchetto(); });

const VALORE = 'Valore (numero o formula)';
const segno = (n: number) => (n >= 0 ? `+${n}` : String(n));

it('classe, privilegi, speciale assegnato, CD, slot e talento con effetti «dal livello» vanno e tornano', LUNGHE, async () => {
    await apriNumeri();
    await apriDallaScheda('Speciali');
    await nuovo();
    await compila({ Nome: 'Star Mark', 'Nome italiano': 'Marchio Stellare', 'Tipo di special': 'Non assegnato' });
    await effetto('Bonus', { Bersaglio: 'CA', [VALORE]: '1' });
    await salva();

    await vaiA('Classi');
    await nuovo();
    await compila({
        Nome: 'Star Knight', 'Nome italiano': 'Cavaliere Stellare', 'Punti Ferita per livello': '10', Percezione: 'Esperto', Tempra: 'Esperto', Riflessi: 'Addestrato',
        Volontà: 'Addestrato', 'Armi marziali': 'Addestrato', 'Difesa senza armatura': 'Addestrato', 'Ha una CD di classe': true, 'È un incantatore': true, 'Talenti di classe': '2, 4', 'Talenti di abilità': '3, 5',
        'Talenti generici': '2, 5', 'Talenti di stirpe': '1, 4', 'Incrementi di abilità': '4, 6',
    });
    await premi(pulsante('+ Aggiungi passo di grado', editor()));
    await compila({ Livello: '5', Grado: 'Esperto' }, uno('[aria-label="Progressione CD di classe"] .cpm-grid'));
    const SLOT: Record<number, number[]> = { 1: [2], 2: [3], 3: [3, 2], 4: [3, 3], 5: [3, 3, 2] };
    for (const [livello, riga] of Object.entries(SLOT)) {
        for (const [i, n] of riga.entries()) await scrivi(uno<HTMLInputElement>(`[aria-label="Livello ${livello} / Grado ${i + 1}"]`), String(n));
    }
    await premi(pulsante('+ Aggiungi privilegio di classe', editor()));
    const privilegio = tutti('.cpm-effect:not([data-kind])').at(-1)!;
    await compila({ 'Nome 1': 'Star Skin', 'Livello 1': '3' }, privilegio);
    await effetto('Resistenza', { 'Tipo di danno': 'Fuoco', [VALORE]: '@actor.level' }, privilegio);
    const assegna = uno<HTMLSelectElement>('[aria-label="Scegli uno Speciale"]');
    await scrivi(assegna, [...assegna.options].find(o => o.textContent === 'Marchio Stellare')!.value);
    await scrivi(uno<HTMLInputElement>('input', assegna.parentElement!), '4');
    await premi(pulsante('Assegna'));
    await salva();

    await vaiA('Talenti');
    await nuovo();
    await compila({ Nome: 'Star Oath', 'Nome italiano': 'Giuramento Stellare', Livello: '2', 'Tratti (separati da virgola)': 'star knight' });
    await effetto('Bonus', { Bersaglio: 'Tiro salvezza', 'Tiro salvezza': 'Volontà', [VALORE]: '1' });
    await effetto('Resistenza', { 'Tipo di danno': 'Freddo', [VALORE]: '5', 'Dal livello': '5' });
    await salva();
    await chiudi();
    await scegliNelPiano('class', 'Cavaliere Stellare');
    // Senza il numero dopo il trattino, che conta le altre caselle dello stesso livello
    const caselle = (id: RegExp) => tutti('[data-choice-id]').map(c => c.dataset.choiceId!).filter(c => id.test(c)).map(c => c.split('-')[0]);
    expect(caselle(/^classFeat\d/), 'le caselle dei talenti di classe').toEqual(['classFeat2', 'classFeat4']);
    expect(caselle(/^(skill|general|ancestry)Feat\d/).sort(), 'le caselle dei talenti di abilità, generici e di stirpe').toEqual([
        'ancestryFeat1', 'ancestryFeat4', 'generalFeat2', 'generalFeat5', 'skillFeat3', 'skillFeat5',
    ]);
    expect(caselle(/^skillIncrease\d/), 'gli incrementi di abilità').toEqual(['skillIncrease4', 'skillIncrease6']);
    await alLivello(2);
    await scegliNelPiano('classFeat2-0', 'Giuramento Stellare');

    const attesi = (n: number) => {
        const attacco = 4 + 2 + n;
        return {
            ...BASE, ca: String(10 + 1 + 2 + n + (n >= 4 ? 1 : 0)), percezione: segno(4 + n), tempra: segno(1 + 4 + n), riflessi: segno(1 + 2 + n), volonta: segno(2 + n + (n >= 2 ? 1 : 0)),
            attacco: [0, 5, 10].map(meno => segno(attacco - meno)).join('/'), cd: String(10 + 4 + n + (n >= 5 ? 4 : 2)), pf: `${8 + 11 * n}/${8 + 11 * n}`,
            difese: [...(n >= 3 ? [`Fuoco ${n}`] : []), ...(n >= 5 ? ['Freddo 5'] : [])].sort(),
        };
    };
    const slot = async () => { await scheda('spells'); return tutti('[data-testid="slot-count"]', uno('.spells-panel')).map(s => s.textContent!.trim()); };
    const controlla = async (n: number, giro: string) => {
        const letti = await leggiScheda();
        expect({ ...letti, difese: letti.difese.sort() }, `${giro}, livello ${n}`).toEqual(attesi(n));
        expect(await slot(), `slot, ${giro}, livello ${n}`).toEqual(SLOT[n].map(s => `${s}/${s}`));
    };
    for (const [giro, livelli] of [['in salita', [2, 3, 4, 5]], ['in discesa', [4, 3, 2, 1]], ['di nuovo in salita', [2, 3, 4, 5]]] as const) {
        for (const n of livelli) {
            await alLivello(n);
            await controlla(n, giro);
        }
        await ricarica();
        await controlla(livelli.at(-1)!, `${giro} e ricaricata`);
        expect(nelPiano('classFeat2-0'), giro).toContain('Giuramento Stellare');
        expect(nelPiano('class'), giro).toContain('Cavaliere Stellare');
    }
});
