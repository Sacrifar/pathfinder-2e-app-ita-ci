// @vitest-environment happy-dom
/**
 * Le voci del pacchetto personalizzato sulla scheda vera: create dal menu, scelte dal piano o dai selettori, cambiate, eliminate e rimesse.
 *
 * Gli attesi sono calcolati a mano dal guerriero umano di 1° livello di `numeriSchedaTestUtils` (For +4, Des, Cos +1, Sag +0): competenza
 * 2/4/6/8 + livello da addestrato a leggendario, CA 10 + Des (fino al limite) + competenza + armatura, PF 8 della stirpe + quelli della classe + Cos.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('firebase/firestore', async () => (await import('../services/firestoreFintoTestUtils')).moduloFirestore);
vi.mock('firebase/auth', async () => (await import('../services/firestoreFintoTestUtils')).moduloAuth);
vi.mock('../services/firebase', async () => (await import('../services/firestoreFintoTestUtils')).moduloFirebase);

import { talento } from './personaggioTestUtils';
import { apriScheda, chiudiPagina, conTesto, guerriero, premi, pulsante, scheda, scrivi, tutti, uno } from './schedaVeraTestUtils';
import { apriNumeri, BASE, pulito } from './numeriSchedaTestUtils';
import {
    apriDallaScheda, chiudi, compila, editor, effetto, elimina, esporta, importa, leggiScheda, LUNGHE, modifica, nelPiano, nomi, nuovo, preparaPacchetto,
    pulisciPacchetto, ricarica, salva, scegliNelPiano, vaiA, type Voci,
} from './pacchettoTestUtils';

beforeEach(preparaPacchetto);
afterEach(chiudiPagina);
afterEach(pulisciPacchetto);

const VALORE = 'Valore (numero o formula)';
const PARTENZA = { ...BASE, difese: [] as string[] };
type Attesi = typeof PARTENZA;

/** I numeri ora e dopo una ricarica della pagina. */
async function restano(attesi: Attesi, quando: string) {
    expect(await leggiScheda(), quando).toEqual(attesi);
    await ricarica();
    expect(await leggiScheda(), `${quando}, dopo la ricarica`).toEqual(attesi);
}
/** Dalla scheda: apre la voce, cambia i campi e salva. */
async function cambia(linguetta: string, nome: string, voci: Voci) {
    await apriDallaScheda(linguetta);
    await modifica(nome);
    await compila(voci);
    await salva();
    await chiudi();
}
async function eliminaDalPacchetto(linguetta: string, nome: string) {
    await apriDallaScheda(linguetta);
    await elimina(nome);
    await chiudi();
}

describe('Talenti e origini', LUNGHE, () => {
    it('talento: gli effetti arrivano ai numeri, seguono la modifica, spariscono con l’eliminazione e tornano con l’importazione', async () => {
        await apriNumeri();
        await apriDallaScheda();
        await nuovo();
        await compila({ Nome: 'Star Oath', 'Nome italiano': 'Giuramento Stellare', 'Tratti (separati da virgola)': 'fighter' });
        await effetto('Bonus', { Bersaglio: 'CA', [VALORE]: '1' });
        await effetto('Bonus', { Bersaglio: 'Attacco con arma', 'Tipo di bonus': 'Circostanza', [VALORE]: '1' });
        await effetto('Bonus', { Bersaglio: 'Danno con arma', 'Tipo di bonus': 'Senza tipo', [VALORE]: '2' });
        await effetto('Modificatore di attributo', { Attributo: 'COS',Valore: '1' });
        await effetto('Resistenza', { 'Tipo di danno': 'Fuoco', [VALORE]: '5' });
        await salva();
        await chiudi();
        expect(await leggiScheda(), 'creato e non scelto').toEqual(PARTENZA);
        await scegliNelPiano('classFeat1-1', 'Giuramento Stellare');
        const scelto: Attesi = { ...PARTENZA, ca: '15', attacco: '+10/+5/+0', danni: '1d8+6', tempra: '+7', pf: '20/20', difese: ['Fuoco 5'] };
        await restano(scelto, 'scelto');

        await cambia('Talenti', 'Giuramento Stellare', { [`Bonus > ${VALORE}`]: '2', [`Resistenza > ${VALORE}`]: '3' });
        const cambiato = { ...scelto, ca: '16', difese: ['Fuoco 3'] };
        await restano(cambiato, 'modificato');

        await apriDallaScheda();
        const file = await esporta();
        await elimina('Giuramento Stellare');
        await chiudi();
        await restano(PARTENZA, 'eliminato');
        await apriDallaScheda();
        await importa(file);
        await chiudi();
        await restano(cambiato, 'importato di nuovo');
        expect(nelPiano('classFeat1-1')).toContain('Giuramento Stellare');
    });

    it('lignaggio e background sommano gli effetti; eliminato uno restano gli altri', async () => {
        await apriNumeri();
        await apriDallaScheda('Lignaggi');
        await nuovo();
        await compila({ Nome: 'Ashborn' });
        await effetto('Bonus', { Bersaglio: 'PF massimi', 'Tipo di bonus': 'Senza tipo', [VALORE]: '3' });
        await effetto('Resistenza', { 'Tipo di danno': 'Freddo', [VALORE]: '2' });
        await salva();
        await vaiA('Background');
        await nuovo();
        await compila({ Nome: 'Star Watcher', 'Nome italiano': 'Guardiano delle Stelle', 'Abilità addestrate (separate da virgola)': 'Acrobatics' });
        await effetto('Imposta competenza', { Categoria: 'Percezione', Grado: 'Maestro' });
        await salva();
        await chiudi();
        await scegliNelPiano('heritage', 'Ashborn');
        await scegliNelPiano('background', 'Guardiano delle Stelle');
        // Acrobazia addestrata: Des 1 + 3; Percezione da maestro: Sag 0 + 1 + 6
        const tutti2: Attesi = { ...PARTENZA, acrobazia: '+4', percezione: '+7', pf: '22/22', difese: ['Freddo 2'] };
        await restano(tutti2, 'scelti');
        await cambia('Lignaggi', 'Ashborn', { [`Resistenza > ${VALORE}`]: '4' });
        await restano({ ...tutti2, difese: ['Freddo 4'] }, 'lignaggio modificato');
        await eliminaDalPacchetto('Lignaggi', 'Ashborn');
        await restano({ ...tutti2, pf: '19/19', difese: [] }, 'lignaggio eliminato');
        await cambia('Background', 'Guardiano delle Stelle', { 'Imposta competenza > Grado': 'Esperto' });
        await restano({ ...tutti2, pf: '19/19', percezione: '+5', difese: [] }, 'background modificato');
        await eliminaDalPacchetto('Background', 'Guardiano delle Stelle');
        await restano(PARTENZA, 'eliminati tutti');
    });

    it('classe: PF, tiri salvezza, CA, attacchi e CD vengono dai suoi campi e li seguono; eliminata e rimessa, il personaggio torna com’era', async () => {
        await apriNumeri();
        await apriDallaScheda('Classi');
        await nuovo();
        await compila({
            Nome: 'Star Knight', 'Nome italiano': 'Cavaliere Stellare', 'Punti Ferita per livello': '12', Percezione: 'Esperto', Tempra: 'Addestrato', Riflessi: 'Senza addestramento',
            Volontà: 'Maestro', 'Armi marziali': 'Maestro', 'Difesa senza armatura': 'Esperto', 'Ha una CD di classe': true,
        });
        await premi(pulsante('+ Aggiungi privilegio di classe', editor()));
        const privilegio = tutti('.cpm-effect:not([data-kind])').at(-1)!;
        await compila({ 'Nome 1': 'Star Skin', 'Livello 1': '1' }, privilegio);
        await effetto('Resistenza', { 'Tipo di danno': 'Fuoco', [VALORE]: '2' }, privilegio);
        await salva();
        await chiudi();
        await scegliNelPiano('class', 'Cavaliere Stellare');
        const conClasse: Attesi = {
            ...PARTENZA, percezione: '+5', tempra: '+4', riflessi: '+1', volonta: '+7', attacco: '+11/+6/+1', ca: '16', pf: '21/21', cd: '17', difese: ['Fuoco 2'],
        };
        await restano(conClasse, 'scelta');
        await cambia('Classi', 'Cavaliere Stellare', { 'Punti Ferita per livello': '6', Volontà: 'Esperto' });
        const cambiata = { ...conClasse, pf: '15/15', volonta: '+5' };
        await restano(cambiata, 'modificata');

        await apriDallaScheda('Classi');
        const file = await esporta();
        await elimina('Cavaliere Stellare');
        await chiudi();
        await ricarica();
        const senza = await leggiScheda();
        expect([senza.volonta, senza.difese], 'eliminata: la scheda si apre senza i suoi gradi e privilegi').toEqual(['+0', []]);
        await apriDallaScheda('Classi');
        expect(nomi()).toEqual([]);
        await importa(file);
        await chiudi();
        await restano(cambiata, 'importata di nuovo');
    });
});

describe('Armi, armature, scudi e materiali', LUNGHE, () => {
    const carta = (nome: string) => conTesto('.weapon-card', nome);

    it('arma: dadi, attacco ed effetti da impugnata; modificata la seguono, riposta l’effetto cessa, eliminata la scheda si apre', async () => {
        await apriNumeri();
        await premi(pulsante('+ Aggiungi arma'));
        await premi(pulsante('+ Arma personalizzata'));
        await compila({ Nome: 'Star Blade', 'Nome italiano': 'Lama Stellare', 'Categoria di competenza': 'Marziale', 'Numero di dadi': '2', 'Dado di danno': 'd6' });
        await effetto('Bonus', { Bersaglio: 'CA', [VALORE]: '1' });
        await salva();
        await scrivi(uno<HTMLInputElement>('.weapon-browser-modal .search-input'), 'Lama Stellare');
        await premi(conTesto('.weapon-list-item', 'Lama Stellare'));
        await premi(pulsante('Aggiungi gratis'));
        const letta = async () => { await scheda('weapons'); return [pulito(uno('.attack-bonus-value', carta('Lama Stellare'))), pulito(uno('.damage-row', carta('Lama Stellare'))), pulito(uno('.survival-ac .ac-value'))]; };
        expect(await letta()).toEqual(['+9/+4/-1', 'Danni:2d6+4', '15']);
        await apriDallaScheda();
        await modifica('Lama Stellare');
        await compila({ 'Dado di danno': 'd10', [`Bonus > ${VALORE}`]: '2' });
        await salva();
        await chiudi();
        expect(await letta()).toEqual(['+9/+4/-1', 'Danni:2d10+4', '16']);
        await ricarica();
        expect(await letta()).toEqual(['+9/+4/-1', 'Danni:2d10+4', '16']);
        await premi('.stow-weapon-btn', carta('Lama Stellare'));
        expect(await leggiScheda(), 'riposta').toEqual(PARTENZA);
        await apriDallaScheda();
        await elimina('Lama Stellare');
        await chiudi();
        await restano(PARTENZA, 'eliminata');
        await scheda('gear');
        // Resta nello zaino col nome salvato e si puo' buttare
        await premi('.quantity-btn.minus', conTesto('.gear-item', 'Lama Stellare'));
        expect(uno('.gear-panel').textContent).not.toContain('Lama Stellare');
    });

    it('armatura: CA, limite di Destrezza, penalità e Velocità; modificata i numeri la seguono, tolta ed eliminata tornano quelli senza', async () => {
        await apriNumeri();
        await apriDallaScheda();
        await premi(pulsante('+ Armatura personalizzata'));
        await compila({ Nome: 'Star Mail', 'Nome italiano': 'Maglia Stellare', 'Categoria di competenza': 'Media', 'Bonus CA': '4', 'Limite DES': '0', 'Pen. prova': '-2', 'Pen. Velocità': '-3', Forza: '5' });
        await effetto('Resistenza', { 'Tipo di danno': 'Fuoco', [VALORE]: '3' });
        await salva();
        await chiudi();
        await scheda('defense');
        await premi(pulsante('Equipaggia armatura'));
        await premi(conTesto('.equipment-list-item, .armor-list-item', 'Maglia Stellare'));
        await premi(pulsante('Aggiungi gratis'));
        // CA 10 + 0 (limite di Des) + 4 + 3; Forza +4 sotto la +5 richiesta (modificatore, come nel Remaster): penalità intere, −2 e 7,5 − 3 m
        const vestito: Attesi = { ...PARTENZA, ca: '17', acrobazia: '-1', atletica: '+2', velocita: '4,5 m', difese: ['Fuoco 3'] };
        await restano(vestito, 'indossata');
        await apriDallaScheda();
        await modifica('Maglia Stellare');
        await compila({ 'Bonus CA': '3', 'Limite DES': '1', Forza: '4' });
        await salva();
        await chiudi();
        // Forza raggiunta: niente penalità alle prove e penalità di Velocità ridotta di 1,5 m
        await restano({ ...vestito, ca: '17', acrobazia: '+1', atletica: '+4', velocita: '6 m' }, 'modificata');
        await scheda('defense');
        await premi('.unequip-btn');
        expect(await leggiScheda(), 'tolta').toEqual(PARTENZA);
        await apriDallaScheda();
        await elimina('Maglia Stellare');
        await chiudi();
        await restano(PARTENZA, 'eliminata');
    });

    it('scudo: alzato dà il suo bonus alla CA, durezza e PF sono i suoi; modificato li cambia', async () => {
        await apriNumeri();
        await apriDallaScheda();
        await premi(pulsante('+ Scudo personalizzato'));
        await compila({ Nome: 'Star Ward', 'Nome italiano': 'Scudo Stellare', 'Bonus CA': '2', Durezza: '7', PF: '30' });
        await salva();
        await chiudi();
        await scheda('defense');
        await premi(pulsante('Equipaggia scudo'));
        await premi(conTesto('.equipment-list-item', 'Scudo Stellare'));
        await premi(pulsante('Aggiungi gratis'));
        const letto = async () => { await scheda('defense'); return [pulito(uno('.survival-ac .ac-value')), pulito(uno('.defense-panel')).match(/\d+ ?\/ ?30|\d+ ?\/ ?50/)?.[0].replace(/ /g, ''), pulito(tutti('.slot-stats').at(-1)!)]; };
        expect(await letto()).toEqual(['14', '30/30', expect.stringMatching(/^7/)]);
        await premi(pulsante(/Alza/, uno('.defense-panel')));
        expect(await letto()).toEqual(['16', '30/30', expect.stringMatching(/^7/)]);
        await apriDallaScheda();
        await modifica('Scudo Stellare');
        await compila({ 'Bonus CA': '3', Durezza: '9', PF: '50' });
        await salva();
        await chiudi();
        for (const ricaricata of [false, true]) {
            if (ricaricata) await ricarica();
            const [ca, , durezza] = await letto();
            expect([ca, durezza], `ricaricata: ${ricaricata}`).toEqual(['17', expect.stringMatching(/^9/)]);
        }
    });

    it('materiale su un’arma ufficiale: l’effetto vale da impugnata, segue la modifica e sparisce con l’eliminazione', async () => {
        await apriNumeri();
        await apriDallaScheda('Materiali');
        await nuovo();
        await compila({ Nome: 'Star Iron', 'Nome italiano': 'Ferro Stellare' });
        const armi = tutti('.cmat-kind').find(k => uno('legend', k).textContent === 'Grado standard · Armi')!;
        await effetto('Resistenza', { 'Tipo di danno': 'Freddo', [VALORE]: '4' }, armi);
        await salva();
        await chiudi();
        await premi('.weapon-options-btn', carta("Spada d'Arme"));
        const scelta = tutti<HTMLSelectElement>('select').find(s => [...s.options].some(o => o.textContent!.includes('Ferro Stellare')))!;
        await scrivi(scelta, [...scelta.options].find(o => o.textContent!.includes('Ferro Stellare'))!.value);
        await premi(pulsante('Salva senza pagare'));
        await restano({ ...PARTENZA, difese: ['Freddo 4'] }, 'applicato');
        await cambia('Materiali', 'Ferro Stellare', { [`Grado standard · Armi: Resistenza > ${VALORE}`]: '6' });
        await restano({ ...PARTENZA, difese: ['Freddo 6'] }, 'modificato');
        await apriDallaScheda('Materiali');
        const file = await esporta();
        await elimina('Ferro Stellare');
        await chiudi();
        await restano(PARTENZA, 'eliminato');
        await apriDallaScheda('Materiali');
        await importa(file);
        await chiudi();
        await restano({ ...PARTENZA, difese: ['Freddo 6'] }, 'importato di nuovo');
        await scheda('weapons');
        await premi('.stow-weapon-btn', carta("Spada d'Arme"));
        await scheda('defense');
        expect(uno('.defense-panel').textContent, 'riposta').not.toContain('Freddo');
    });
});

describe('Compagni', LUNGHE, () => {
    const carta = () => pulito(uno('.pet-card'));
    const tipo = (nome: string) => premi(tutti('button').find(b => pulito(b).startsWith(nome) && b.querySelector('div'))!);

    it('compagno animale: i numeri vengono dai campi e li seguono; eliminato lo dice, importato torna', async () => {
        await apriScheda(guerriero({ level: 3, feats: [talento('Pet', 1, 'general')] }));
        await apriDallaScheda('Compagni');
        await nuovo();
        await compila({
            Nome: 'Ash Wolf', 'Nome italiano': 'Lupo di Cenere', 'Punti ferita (base)': '10', 'Attributi (modificatori) FOR': '4', 'Attributi (modificatori) DES': '2',
            'Attributi (modificatori) COS': '3', Terreno: '50',
        });
        await premi(pulsante('+ Aggiungi attacco', editor()));
        await compila({ 'Attacco 1 Nome': 'Jaws', 'Attacco 1 Nome italiano': 'Fauci', 'Attacco 1 Dado': 'd8' });
        await salva();
        await chiudi();
        await scheda('pets');
        await premi('[data-testid="add-pet"]');
        await tipo('Compagno animale');
        await scrivi(uno<HTMLInputElement>('[data-testid="pet-name"]'), 'Tizzone');
        await premi(tutti('[data-testid^="companion-"]').find(c => c.textContent!.includes('Lupo di Cenere'))!);
        await premi('[data-testid="save-pet"]');
        // 3° livello, addestrato (+5): PF 10 + (6 + 3) x 3; CA 10 + Des 2 + 5; Tempra Cos 3 + 5; attacco For 4 + 5; 50 piedi = 15 m
        for (const testo of ['PF37 / 37', 'CA17', 'Tempra: +8', 'Fauci', '+9 • 1d8+4', 'Velocità: 15 m']) expect(carta()).toContain(testo);
        await apriDallaScheda('Compagni');
        await modifica('Lupo di Cenere');
        await compila({ 'Attributi (modificatori) DES': '3', 'Attacco 1 Dado': 'd10' });
        await salva();
        const file = await esporta();
        await chiudi();
        for (const testo of ['CA18', 'Tempra: +8', '+9 • 1d10+4']) expect(carta()).toContain(testo);
        await apriDallaScheda('Compagni');
        await elimina('Lupo di Cenere');
        await chiudi();
        await ricarica();
        await scheda('pets');
        expect(carta()).toContain('Tizzone');
        expect(carta()).toContain('Definizione del compagno non trovata');
        await apriDallaScheda('Compagni');
        await importa(file);
        await chiudi();
        for (const testo of ['Tizzone', 'CA18', '+9 • 1d10+4']) expect(carta()).toContain(testo);
    });
});
