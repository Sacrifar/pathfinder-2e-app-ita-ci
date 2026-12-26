// @vitest-environment happy-dom
/**
 * «Pacchetto personalizzato» dalla pagina iniziale: talenti, lignaggi, speciali e background. Ogni campo si compila, si salva, si ricarica
 * l'app e si rilegge dal modulo riaperto; poi se ne cambia uno solo e gli altri devono restare.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('firebase/firestore', async () => (await import('../services/firestoreFintoTestUtils')).moduloFirestore);
vi.mock('firebase/auth', async () => (await import('../services/firestoreFintoTestUtils')).moduloAuth);
vi.mock('../services/firebase', async () => (await import('../services/firestoreFintoTestUtils')).moduloFirebase);
vi.mock('../utils/pwaUpdates', () => ({ pwaUpdates: { getSnapshot: () => false, subscribe: () => () => undefined, start: () => undefined, reload: () => Promise.resolve() } }));

import { chiudiPagina, premi, pulsante, scrivi, uno } from './schedaVeraTestUtils';
import {
    apriPacchetto, compila, digita, editor, effetto, letti, modifica, nuovo, preparaPacchetto, pulisciPacchetto, ricaricaPacchetto, riga, salva, scegliIncantesimo,
    ultimoEffetto, type Voci,
} from './pacchettoTestUtils';

beforeEach(preparaPacchetto);
afterEach(chiudiPagina);
afterEach(pulisciPacchetto);

/** Ricarica, riapre la voce e confronta tutti i campi; poi ne cambia uno solo, risalva e riconfronta. */
async function resta(linguette: string[], nome: string, attesi: Voci, cambio: Voci) {
    await ricaricaPacchetto(...linguette);
    await modifica(nome);
    expect(letti()).toEqual(attesi);
    await compila(cambio);
    await salva();
    await ricaricaPacchetto(...linguette);
    await modifica(nome);
    expect(letti()).toEqual({ ...attesi, ...cambio });
}
async function requisito(tipo: string, voci: Voci) {
    const scelta = uno<HTMLSelectElement>('.cpm-requirements .cpm-add-effect select');
    await scrivi(scelta, [...scelta.options].find(o => o.textContent === tipo)!.value);
    await compila(voci);
}

const TESTI: Voci = {
    Nome: 'Iron Oath', 'Nome italiano': 'Giuramento di Ferro', 'Tratti (separati da virgola)': 'fighter, stance',
    Descrizione: 'You swear.\nTwice.', 'Descrizione italiana': 'Tu giuri.\nDue volte.',
};

describe('Talento', () => {
    const TALENTO: Voci = {
        ...TESTI, 'Tipo di azione': 'Azione', Azioni: '2', Livello: '4', 'Volte selezionabile': '3', 'Tipo di talento': 'Classe',
    };

    it('ogni campo e ogni requisito tornano dopo la ricarica, e cambiarne uno lascia gli altri', async () => {
        await apriPacchetto();
        await nuovo();
        await compila(TALENTO);
        await requisito('Talento', { 'Talento > Nome del talento': 'Power Attack' });
        await requisito('Competenza', { 'Competenza > Abilità': 'Religione', 'Competenza > Grado': 'Maestro' });
        await requisito('Attributo', { 'Attributo > Attributo': 'COS', 'Attributo > Punteggio minimo': '16' });
        await requisito('Speciale', { 'Speciale > Testo': 'servire un tempio' });
        await salva();
        expect(uno('small', riga('Giuramento di Ferro')).textContent).toContain('Livello 4');
        await resta([], 'Giuramento di Ferro', {
            ...TALENTO, 'Talento > Nome del talento': 'Power Attack', 'Competenza > Abilità': 'Religione', 'Competenza > Grado': 'Maestro',
            'Attributo > Attributo': 'COS', 'Attributo > Punteggio minimo': '16', 'Speciale > Testo': 'servire un tempio',
        }, { 'Volte selezionabile': '0' });
    });

    it('scritto un tasto alla volta resta quello che si digita, anche con virgole, spazi e numeri di due cifre', async () => {
        await apriPacchetto();
        await nuovo();
        await digita('Nome', 'Iron Oath');
        await digita('Tratti (separati da virgola)', 'fighter, stance');
        await digita('Livello', '14');
        await digita('Descrizione', 'You swear, twice.');
        await effetto('Bonus');
        await digita('Bonus > Valore (numero o formula)', '-2');
        await digita('Bonus > Condizione (modificatore opzionale sul tiro)', 'contro i draghi, di notte');
        await effetto('Resistenza');
        await digita('Resistenza > Valore (numero o formula)', 'half-level');
        await effetto('Senso');
        await digita('Senso > Senso', 'dragon sense');
        await digita('Senso > Raggio (m)', '13,5');
        await salva();
        await ricaricaPacchetto();
        await modifica('Iron Oath');
        expect(letti()).toMatchObject({
            Nome: 'Iron Oath', 'Tratti (separati da virgola)': 'fighter, stance', Livello: '14', Descrizione: 'You swear, twice.',
            'Bonus > Valore (numero o formula)': '-2', 'Bonus > Condizione (modificatore opzionale sul tiro)': 'contro i draghi, di notte',
            'Resistenza > Valore (numero o formula)': 'half-level', 'Senso > Senso': 'dragon sense', 'Senso > Raggio (m)': '13,5',
        });
    });
});

describe('Effetti', () => {
    /** Ogni tipo di effetto con tutti i campi diversi da quelli proposti. */
    const EFFETTI: [string, Voci][] = [
        ['Bonus', { Bersaglio: 'Abilità', 'Tipo di bonus': 'Circostanza', 'Valore (numero o formula)': '2', Abilità: 'Furtività', 'Dal livello': '3', 'Condizione (modificatore opzionale sul tiro)': 'al buio' }],
        ['Bonus', { Bersaglio: 'Attributo', 'Tipo di bonus': 'Oggetto', 'Valore (numero o formula)': '1', Attributo: 'SAG', 'Dal livello': '', 'Condizione (modificatore opzionale sul tiro)': '' }],
        ['Bonus', { Bersaglio: 'Tiro salvezza', 'Tipo di bonus': 'Senza tipo', 'Valore (numero o formula)': '-1', 'Tiro salvezza': 'Volontà', 'Dal livello': '', 'Condizione (modificatore opzionale sul tiro)': '' }],
        ['Bonus', { Bersaglio: 'Danno con arma', 'Tipo di bonus': 'Status', 'Valore (numero o formula)': 'half-level', "Tratti dell'arma": 'agile, finesse', 'Dal livello': '', 'Condizione (modificatore opzionale sul tiro)': '' }],
        ['PF temporanei', { 'Valore (numero o formula)': 'level', 'Dal livello': '2' }],
        ['Imposta competenza', { Categoria: 'Armatura', 'Nome (abilità, tiro salvezza, categoria arma o armatura)': 'Pesante', Grado: 'Maestro', 'Dal livello': '5' }],
        ['Imposta competenza', { Categoria: 'CD degli incantesimi', Tradizione: 'Occulto', Grado: 'Esperto', 'Dal livello': '' }],
        ['Resistenza', { 'Tipo di danno': 'Freddo', 'Valore (numero o formula)': '7', 'Dal livello': '6', 'Condizione (modificatore opzionale sul tiro)': 'in armatura' }],
        ['Debolezza', { 'Tipo di danno': 'Elettricità', 'Valore (numero o formula)': '3', 'Dal livello': '', 'Condizione (modificatore opzionale sul tiro)': 'sott’acqua' }],
        ['Cambio di taglia', { Taglia: 'Enorme', 'Dal livello': '9' }],
        ['Modificatore di attributo', { Attributo: 'DES', Valore: '-1', 'Dal livello': '4' }],
        ['Limite Des armatura', { Valore: '2', 'Dal livello': '7' }],
        ['Punto Focalizzazione', { Valore: '3', 'Dal livello': '8' }],
        ['Senso', { Senso: 'tremorsense', Acutezza: 'Impreciso', 'Raggio (m)': '9', 'Dal livello': '11', 'Condizione (modificatore opzionale sul tiro)': 'a terra' }],
        ['Lingua', { Linguaggio: 'Draconic', 'Dal livello': '12' }],
        ['Abilità addestrata', { Abilità: 'Medicina', 'Dal livello': '13' }],
        ['Immunità', { 'Tipo di immunità': 'sleep', 'Dal livello': '14', 'Condizione (modificatore opzionale sul tiro)': 'di giorno' }],
        ['Velocità di movimento', { 'Tipo di movimento': 'Scalata', 'Velocità (m o land)': '6', 'Dal livello': '15', 'Condizione (modificatore opzionale sul tiro)': 'sugli alberi' }],
        ['Danni extra', { 'Numero di dadi': '2', Dado: 'd8', 'Tipo di danno': 'Sonoro', "Tratti dell'arma": 'fatal, reach', 'Dal livello': '16', 'Condizione (modificatore opzionale sul tiro)': 'in carica' }],
    ];
    const conRiquadro = (voci: [string, Voci][]): Voci => {
        const visti: Record<string, number> = {};
        return Object.fromEntries(voci.flatMap(([tipo, campi]) => {
            visti[tipo] = (visti[tipo] ?? 0) + 1;
            const riquadro = visti[tipo] > 1 ? `${tipo} ${visti[tipo]}` : tipo;
            return Object.entries(campi).map(([nome, v]) => [`${riquadro} > ${nome}`, v] as const);
        }));
    };
    const soloEffetti = (v: Voci) => Object.fromEntries(Object.entries(v).filter(([nome]) => nome.includes(' > ')));

    it('tutti i tipi tornano dopo la ricarica con ogni campo; tolto uno in mezzo, gli altri non si spostano', async () => {
        await apriPacchetto();
        await nuovo();
        await compila({ Nome: 'Tutto' });
        for (const [tipo, voci] of EFFETTI) await effetto(tipo, voci);
        await salva();
        await ricaricaPacchetto();
        await modifica('Tutto');
        expect(soloEffetti(letti())).toEqual(conRiquadro(EFFETTI));
        await premi(pulsante('Rimuovi effetto 6'));
        await compila({ 'Debolezza > Valore (numero o formula)': '4' });
        await salva();
        await ricaricaPacchetto();
        await modifica('Tutto');
        const rimasti = EFFETTI.filter((_, i) => i !== 5);
        expect(soloEffetti(letti())).toEqual({ ...conRiquadro(rimasti), 'Debolezza > Valore (numero o formula)': '4' });
    });

    it('incantesimo di focalizzazione e innato: la scelta e i suoi campi tornano; senza incantesimo non si salva', async () => {
        await apriPacchetto();
        await nuovo();
        await compila({ Nome: 'Magia' });
        await effetto('Incantesimo di focalizzazione', { 'Dal livello': '2' });
        expect(uno('.cpm-editor > .cpm-error').textContent).toBe('Scegli un incantesimo');
        expect(pulsante('Salva', editor()).disabled).toBe(true);
        await scegliIncantesimo('Lay on Hands', ultimoEffetto());
        await effetto('Incantesimo innato', { Tradizione: 'Primevo', 'Usi al giorno': '3', 'Attributo chiave': 'SAG', 'Dal livello': '5' });
        await scegliIncantesimo('Fireball', ultimoEffetto());
        await compila({ 'Incantesimo innato > Grado potenziato': '5' });
        await salva();
        await ricaricaPacchetto();
        await modifica('Magia');
        expect([...document.querySelectorAll('.cpm-spell-picker strong')].map(s => s.textContent)).toEqual(['Lay on Hands', 'Fireball']);
        expect(soloEffetti(letti())).toEqual({
            'Incantesimo di focalizzazione > Dal livello': '2', 'Incantesimo innato > Tradizione': 'Primevo', 'Incantesimo innato > Usi al giorno': '3',
            'Incantesimo innato > Grado potenziato': '5', 'Incantesimo innato > Attributo chiave': 'SAG', 'Incantesimo innato > Dal livello': '5',
        });
    });
});

describe('Lignaggio, speciale e background', () => {
    const effettoCa: Voci = { Bersaglio: 'CA', 'Tipo di bonus': 'Status', 'Valore (numero o formula)': '1', 'Dal livello': '', 'Condizione (modificatore opzionale sul tiro)': '' };
    const conCa = Object.fromEntries(Object.entries(effettoCa).map(([k, v]) => [`Bonus > ${k}`, v]));

    it('lignaggio: ogni campo torna, e la stirpe si legge nella riga', async () => {
        await apriPacchetto('Lignaggi');
        await nuovo();
        await compila({ ...TESTI, Stirpe: 'Dwarf' });
        await effetto('Bonus');
        await salva();
        expect(riga('Giuramento di Ferro').textContent).toContain('· Dwarf');
        await resta(['Lignaggi'], 'Giuramento di Ferro', { ...TESTI, Stirpe: 'Dwarf', ...conCa }, { Stirpe: '' });
        expect(editor().querySelector('input[list=cpm-ancestries]')!.getAttribute('placeholder')).toBe('Versatile (qualsiasi stirpe)');
    });

    it('speciale: ogni campo torna, e il tipo si legge nella riga', async () => {
        const SPECIALE: Voci = { ...TESTI, 'Tipo di azione': 'Azione', Azioni: '3', Livello: '6', 'Tipo di special': 'Istinto del Barbaro' };
        await apriPacchetto('Speciali');
        await nuovo();
        await compila(SPECIALE);
        await effetto('Bonus');
        await salva();
        expect(riga('Giuramento di Ferro').textContent).toContain('Livello 6 · Istinto del Barbaro');
        await resta(['Speciali'], 'Giuramento di Ferro', { ...SPECIALE, ...conCa }, { Descrizione: 'Once.' });
    });

    it('background: ogni campo torna, due aumenti al massimo, storia e fonte comprese', async () => {
        const BACKGROUND: Voci = {
            ...TESTI, 'Abilità addestrate (separate da virgola)': 'Athletics, Medicine', 'Sapienza (Lore)': 'Temple Lore',
            'Talento del background (nome o id)': 'Battle Medicine', 'Fonte': 'Tavolo di casa',
        };
        await apriPacchetto('Background');
        await nuovo();
        const [extra, storia] = Object.keys(letti()).filter(nome => /talento/i.test(nome) || /storia/i.test(nome)).filter(nome => !(nome in BACKGROUND));
        const TUTTO: Voci = { ...BACKGROUND, [extra]: 'solo sui feriti', [storia]: 'Nato in un tempio.', FOR: false, DES: false, COS: true, INT: false, SAG: true, CAR: false };
        await compila(TUTTO);
        expect([...editor().querySelectorAll<HTMLInputElement>('.cpm-boosts input')].map(c => c.disabled), 'gli altri quattro si spengono')
            .toEqual([true, true, false, true, false, true]);
        await effetto('Bonus');
        await salva();
        await resta(['Background'], 'Giuramento di Ferro', { ...TUTTO, ...conCa }, { 'Sapienza (Lore)': 'Farming Lore' });
    });
});
