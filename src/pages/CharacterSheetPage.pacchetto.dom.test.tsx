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
    pulisciPacchetto, ricarica, salva, scegliIncantesimo, scegliNelPiano, ultimoEffetto, vaiA, type Voci,
} from './pacchettoTestUtils';

beforeEach(preparaPacchetto);
afterEach(async () => { await chiudiPagina(); pulisciPacchetto(); });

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

    it('le regole degli effetti: conta il bonus di status più alto, un grado non scende, condizione e tratti dell’arma si rispettano', async () => {
        await apriNumeri();
        await apriDallaScheda();
        await nuovo();
        await compila({ Nome: 'Star Oath', 'Nome italiano': 'Giuramento Stellare', 'Tratti (separati da virgola)': 'fighter' });
        await effetto('Bonus', { Bersaglio: 'CA', 'Tipo di bonus': 'Status', [VALORE]: '1' });
        await effetto('Bonus', { Bersaglio: 'CA', 'Tipo di bonus': 'Status', [VALORE]: '2' });
        await effetto('Bonus', { Bersaglio: 'CA', 'Tipo di bonus': 'Senza tipo', [VALORE]: '4', Condizione:'contro i draghi' });
        // Il guerriero è già Esperto in Percezione
        await effetto('Imposta competenza', { Categoria: 'Percezione', Grado: 'Addestrato' });
        // La Spada d'Arme è versatile, non agile
        await effetto('Bonus', { Bersaglio: 'Danno con arma', 'Tipo di bonus': 'Senza tipo', [VALORE]: '1', "Tratti dell'arma": 'versatile-p' });
        await effetto('Bonus', { Bersaglio: 'Danno con arma', 'Tipo di bonus': 'Senza tipo', [VALORE]: '5', "Tratti dell'arma": 'agile' });
        await salva();
        await chiudi();
        await scegliNelPiano('classFeat1-1', 'Giuramento Stellare');
        await restano({ ...PARTENZA, ca: '16', danni: '1d8+5' }, 'scelto');
    });

    it('con una condizione, difese, sensi e Velocità si leggono con la condizione accanto e non contano; tolta, contano', async () => {
        const QUANDO = { Condizione: 'solo di notte' };
        await apriNumeri();
        await apriDallaScheda();
        await nuovo();
        await compila({ Nome: 'Star Oath', 'Nome italiano': 'Giuramento Stellare', 'Tratti (separati da virgola)': 'fighter' });
        await effetto('Resistenza', { 'Tipo di danno': 'Fuoco', [VALORE]: '2' });
        await effetto('Resistenza', { 'Tipo di danno': 'Fuoco', [VALORE]: '5', ...QUANDO });
        await effetto('Debolezza', { 'Tipo di danno': 'Freddo', [VALORE]: '3', ...QUANDO });
        await effetto('Immunità', { 'Tipo di immunità': 'poison', ...QUANDO });
        await effetto('Senso', { Senso: 'scent', ...QUANDO });
        await effetto('Velocità di movimento', { 'Tipo di movimento': 'Nuoto', 'Velocità (m o land)': '6', ...QUANDO });
        // La condizione scritta per la CA resta quando il bersaglio diventa «PF massimi»: l'effetto è fermo finché non si toglie
        await effetto('Bonus', { Bersaglio: 'CA', 'Tipo di bonus': 'Senza tipo', [VALORE]: '4', ...QUANDO });
        await compila({ 'Bonus > Bersaglio': 'PF massimi' });
        await salva();
        await chiudi();
        await scegliNelPiano('classFeat1-1', 'Giuramento Stellare');
        const barra = (nome: string) => conTesto('.physical-stat', nome);
        const voci = () => tutti('.resistance-item, .immunity-item').map(v => pulito(v).replace(/(Giuramento Stellare|Star Oath).*/, '').trim());
        const leggi = async () => { const { pf, velocita } = await leggiScheda(); return { pf, velocita, voci: voci() }; };
        for (const quando of ['scelto', 'dopo la ricarica']) {
            if (quando !== 'scelto') await ricarica();
            expect(await leggi(), quando).toEqual({
                pf: '19/19', velocita: '7,5 m',
                voci: ['Fuoco2', 'Fuoco5situazionale · solo di notte', 'Immune: Velenosituazionale · solo di notte', 'Debolezza Freddo3situazionale · solo di notte'],
            });
            expect(pulito(barra('Velocità'))).toMatch(/^Velocità7,5 m · Situazionale: nuoto 6 m \(.*solo di notte.*\)$/i);
            expect(pulito(barra('Sensi'))).toContain('Situazionale: Fiuto (preciso) (solo di notte)');
            expect(barra('Sensi').querySelector('span.physical-value')?.textContent ?? '', 'non fra i sensi che valgono').not.toContain('Fiuto');
            expect(barra('Sensi').title).toMatch(/Fiuto.*solo di notte/);
        }

        await apriDallaScheda();
        await modifica('Giuramento Stellare');
        await premi(pulsante('Rimuovi condizione'));
        await compila({ 'Resistenza 2 > Condizione': '', 'Debolezza > Condizione': '', 'Immunità > Condizione': '', 'Senso > Condizione': '', 'Velocità di movimento > Condizione': '' });
        await salva();
        await chiudi();
        const senza = await leggi();
        expect(senza.pf, 'il bonus fermo riparte').toBe('23/23');
        expect(senza.voci).toEqual(expect.arrayContaining(['Fuoco5', 'Immune: Veleno', 'Debolezza Freddo3']));
        expect(senza.voci.join()).not.toContain('situazionale');
        expect(pulito(barra('Velocità'))).toMatch(/^Velocità7,5 m, nuoto 6 m$/i);
        expect(pulito(barra('Sensi'))).toContain('Fiuto');
    });

    it('danni extra: senza condizione si sommano al Colpo, con la condizione aspettano la spunta', async () => {
        await apriNumeri();
        await apriDallaScheda();
        await nuovo();
        await compila({ Nome: 'Star Oath', 'Nome italiano': 'Giuramento Stellare', 'Tratti (separati da virgola)': 'fighter' });
        await effetto('Danni extra', { 'Numero di dadi': '2', Dado: 'd4', 'Tipo di danno': 'Sonoro' });
        await effetto('Danni extra', { 'Numero di dadi': '1', Dado: 'd6', 'Tipo di danno': 'Fuoco', Condizione: 'contro i draghi' });
        await salva();
        await chiudi();
        await scegliNelPiano('classFeat1-1', 'Giuramento Stellare');
        for (const quando of ['scelto', 'dopo la ricarica']) {
            if (quando !== 'scelto') await ricarica();
            expect((await leggiScheda()).danni, quando).toBe('1d8+4 +2d4');
            await scheda('weapons');
            const spada = conTesto('.weapon-card', "Spada d'Arme");
            expect(tutti('.damage-row .damage-type-icon', spada).map(i => i.title), 'il tipo si legge sull’icona').toEqual(['tagliente', 'sonoro']);
            const spunte = tutti('.optional-tick', spada);
            expect(spunte.map(pulito), quando).toEqual([expect.stringMatching(/^\+1d6 Fuoco Giuramento Stellare \(solo se: contro i draghi\)$/i)]);
            expect(uno<HTMLInputElement>('input', spunte[0]).checked).toBe(false);
        }
    });

    it('lingua, abilità addestrata, taglia, Punto Focalizzazione e i due tipi di incantesimo arrivano alla scheda e se ne vanno con la voce', async () => {
        await apriNumeri();
        await apriDallaScheda();
        await nuovo();
        await compila({ Nome: 'Star Oath', 'Nome italiano': 'Giuramento Stellare', 'Tratti (separati da virgola)': 'fighter' });
        await effetto('Lingua', { Linguaggio: 'Draconic' });
        await effetto('Abilità addestrata', { Abilità: 'Medicina' });
        await effetto('Cambio di taglia', { Taglia: 'Grande' });
        await effetto('Punto Focalizzazione', { Valore: '1' });
        await effetto('Incantesimo di focalizzazione');
        await scegliIncantesimo('Lay on Hands', 'Imposizione delle Mani', ultimoEffetto());
        await effetto('Incantesimo innato', { Tradizione: 'Primevo', 'Usi al giorno': '3', 'Attributo chiave': 'SAG' });
        await scegliIncantesimo('Fireball', 'Palla di Fuoco', ultimoEffetto());
        await salva();
        await chiudi();
        const leggi = async () => {
            await scheda('weapons');
            const barra = (nome: string) => tutti('.physical-stat').map(pulito).find(v => v.startsWith(nome))?.slice(nome.length) ?? '';
            const visti = { draconico: barra('Lingue').includes('Draconico'), taglia: barra('Taglia'), medicina: pulito(uno('.skill-modifier', conTesto('.skill-item', 'Medicina'))) };
            // Chi non ha incantesimi non ha la scheda
            if (!document.querySelector('[data-testid="tab-spells"]')) return { ...visti, innati: [], focalizzazione: [], punti: 0 };
            await scheda('spells');
            const righe = async (sotto: string) => { await premi(conTesto('.subtab-btn', sotto)); return tutti('.spells-panel .spell-row').map(r => `${pulito(uno('.spell-row-name', r))} ${r.querySelector('.spell-row-uses')?.textContent ?? ''}`.trim()); };
            const innati = await righe('Incantesimi innati');
            const focalizzazione = await righe('Incantesimi di focalizzazione');
            return { ...visti, innati, focalizzazione, punti: tutti('.focus-icon').length };
        };
        const SENZA = { draconico: false, taglia: expect.stringMatching(/^Medi[oa]$/), medicina: '+0', innati: [] as string[], focalizzazione: [] as string[], punti: 0 };
        expect(await leggi(), 'creato e non scelto').toEqual(SENZA);
        await scegliNelPiano('classFeat1-1', 'Giuramento Stellare');
        for (const quando of ['scelto', 'dopo la ricarica']) {
            if (quando !== 'scelto') await ricarica();
            // Medicina: Sag 0 + competenza 2 + livello 1. Un incantesimo di focalizzazione, un punto: lo dà l'effetto «Punto Focalizzazione»
            expect(await leggi(), quando).toEqual({
                draconico: true, taglia: 'Grande', medicina: '+3', innati: [expect.stringMatching(/^Palla di Fuoco.* 3\/3$/)], focalizzazione: [expect.stringContaining('Imposizione delle Mani')], punti: 1,
            });
        }
        await eliminaDalPacchetto('Talenti', 'Giuramento Stellare');
        expect(await leggi(), 'eliminato').toEqual(SENZA);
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
        await compila({
            Nome: 'Star Watcher', 'Nome italiano': 'Guardiano delle Stelle', 'Abilità addestrate (separate da virgola)': 'Acrobatics',
            'Talento del background (nome o id)': 'Cat Fall',
        });
        await effetto('Imposta competenza', { Categoria: 'Percezione', Grado: 'Maestro' });
        await salva();
        await chiudi();
        await scegliNelPiano('heritage', 'Ashborn');
        await scegliNelPiano('background', 'Guardiano delle Stelle');
        // Acrobazia addestrata: Des 1 + 3; Percezione da maestro: Sag 0 + 1 + 6
        const tutti2: Attesi = { ...PARTENZA, acrobazia: '+4', percezione: '+7', pf: '22/22', difese: ['Freddo 2'] };
        await restano(tutti2, 'scelti');
        expect(pulito(uno('.choice-value', uno('[data-choice-id^="backgroundFeat-"]'))), 'il talento del background').toBe('Caduta Felina');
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
            FOR: false, DES: true, 'Punti abilità (abilità addestrate extra)': '5', 'Abilità addestrate fisse (separate da virgola)': 'Athletics',
        });
        await effetto('Resistenza', { 'Tipo di danno': 'Freddo', [VALORE]: '1' }, tutti('.cpm-effects').at(-1)!);
        await premi(pulsante('+ Aggiungi privilegio di classe', editor()));
        const privilegio = tutti('.cpm-effect:not([data-kind])').at(-1)!;
        await compila({ 'Nome 1': 'Star Skin', 'Livello 1': '1' }, privilegio);
        await effetto('Resistenza', { 'Tipo di danno': 'Fuoco', [VALORE]: '2' }, privilegio);
        await salva();
        await chiudi();
        await scegliNelPiano('class', 'Cavaliere Stellare');
        // L'attributo chiave riceve l'aumento della classe: Destrezza +2; CD 10 + 2 + 3; Atletica addestrata: 4 + 3; 5 abilità da scegliere, Int +0
        const conClasse: Attesi = {
            ...PARTENZA, percezione: '+5', tempra: '+4', riflessi: '+2', volonta: '+7', attacco: '+11/+6/+1', ca: '17', pf: '21/21', cd: '15', acrobazia: '+2', atletica: '+7',
            difese: ['Freddo 1', 'Fuoco 2'],
        };
        await restano(conClasse, 'scelta');
        expect(uno('[data-choice-id="skillTraining"] .icon-overlay').textContent, 'abilità da scegliere').toBe('5');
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

    it('arma: dadi, tipo di danno, attacco ed effetti da impugnata; modificata la seguono, riposta l’effetto cessa, eliminata la scheda si apre', async () => {
        await apriNumeri();
        await premi(pulsante('+ Aggiungi arma'));
        await premi(pulsante('+ Arma personalizzata'));
        await compila({ Nome: 'Star Blade', 'Nome italiano': 'Lama Stellare', 'Categoria di competenza': 'Marziale', 'Numero di dadi': '2', 'Dado di danno': 'd6', 'Tipo di danno': 'Tagliente' });
        await effetto('Bonus', { Bersaglio: 'CA', [VALORE]: '1' });
        await salva();
        await scrivi(uno<HTMLInputElement>('.weapon-browser-modal .search-input'), 'Lama Stellare');
        await premi(conTesto('.weapon-list-item', 'Lama Stellare'));
        await premi(pulsante('Aggiungi gratis'));
        const letta = async () => { await scheda('weapons'); return [pulito(uno('.attack-bonus-value', carta('Lama Stellare'))), pulito(uno('.damage-row', carta('Lama Stellare'))), pulito(uno('.survival-ac .ac-value'))]; };
        const tipo = () => uno('.damage-row', carta('Lama Stellare')).innerHTML;
        expect(await letta()).toEqual(['+9/+4/-1', 'Danni:2d6+4', '15']);
        expect(tipo()).toMatch(/tagliente/i);
        await apriDallaScheda();
        await modifica('Lama Stellare');
        await compila({ 'Dado di danno': 'd10', 'Tipo di danno': 'Fuoco', [`Bonus > ${VALORE}`]: '2' });
        await salva();
        await chiudi();
        expect(await letta()).toEqual(['+9/+4/-1', 'Danni:2d10+4', '16']);
        expect(tipo()).toMatch(/fuoco/i);
        await ricarica();
        expect(await letta()).toEqual(['+9/+4/-1', 'Danni:2d10+4', '16']);
        // A distanza si tira con la Destrezza (+1) e la Forza non va ai danni
        await cambia('Talenti', 'Lama Stellare', { 'Tipo di attacco': 'Distanza', 'Portata (m)': '18' });
        expect(await letta()).toEqual(['+6/+1/-4', 'Danni:2d10', '16']);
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
        await compila({ Nome: 'Star Mail', 'Nome italiano': 'Maglia Stellare', 'Categoria di competenza': 'Media', 'Bonus CA': '4', 'Limite DES': '0', 'Pen. prova': '-2', 'Pen. Velocità': '-3', 'Modificatore di Forza': '5' });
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
        await compila({ 'Bonus CA': '3', 'Limite DES': '1', 'Modificatore di Forza': '4' });
        await salva();
        await chiudi();
        // Forza raggiunta: niente penalità alle prove e penalità di Velocità ridotta di 1,5 m
        await restano({ ...vestito, ca: '17', acrobazia: '+1', atletica: '+4', velocita: '6 m' }, 'modificata');
        // L'effetto si somma al limite dell'armatura: 1 − 1 = 0, la Destrezza non conta più
        await apriDallaScheda();
        await modifica('Maglia Stellare');
        await effetto('Limite Des armatura', { Valore: '-1' });
        await salva();
        await chiudi();
        expect((await leggiScheda()).ca, 'col limite di Destrezza abbassato').toBe('16');
        await scheda('defense');
        await premi('.unequip-btn');
        expect(await leggiScheda(), 'tolta').toEqual(PARTENZA);
        await apriDallaScheda();
        await elimina('Maglia Stellare');
        await chiudi();
        await restano(PARTENZA, 'eliminata');
    });

    it('scudo: alzato dà il suo bonus alla CA, durezza, PF e penalità di Velocità sono i suoi; modificato li cambia', async () => {
        await apriNumeri();
        await apriDallaScheda();
        await premi(pulsante('+ Scudo personalizzato'));
        await compila({ Nome: 'Star Ward', 'Nome italiano': 'Scudo Stellare', 'Bonus CA': '2', Durezza: '7', PF: '30', 'Pen. Velocità': '-1,5' });
        await salva();
        await chiudi();
        await scheda('defense');
        await premi(pulsante('Equipaggia scudo'));
        await premi(conTesto('.equipment-list-item', 'Scudo Stellare'));
        await premi(pulsante('Aggiungi gratis'));
        const letto = async () => { await scheda('defense'); return [pulito(uno('.survival-ac .ac-value')), pulito(uno('.defense-panel')).match(/\d+ ?\/ ?30|\d+ ?\/ ?50/)?.[0].replace(/ /g, ''), pulito(tutti('.slot-stats').at(-1)!)]; };
        expect(await letto()).toEqual(['14', '30/30', expect.stringMatching(/^7/)]);
        expect((await leggiScheda()).velocita, '7,5 m meno 1,5').toBe('6 m');
        await premi(pulsante(/Alza/, uno('.defense-panel')));
        expect(await letto()).toEqual(['16', '30/30', expect.stringMatching(/^7/)]);
        await apriDallaScheda();
        await modifica('Scudo Stellare');
        await compila({ 'Bonus CA': '3', Durezza: '9', PF: '50' });
        await salva();
        await chiudi();
        for (const ricaricata of [false, true]) {
            if (ricaricata) await ricarica();
            // Il massimo sale, i PF che lo scudo ha restano 30 finché non si ripara
            expect(await letto(), `ricaricata: ${ricaricata}`).toEqual(['17', '30/50', expect.stringMatching(/^9/)]);
        }
    });

    it('materiale su un’arma ufficiale: l’effetto vale da impugnata, segue la modifica e sparisce con l’eliminazione', async () => {
        await apriNumeri();
        await apriDallaScheda('Materiali');
        await nuovo();
        await compila({ Nome: 'Star Iron', 'Nome italiano': 'Ferro Stellare' });
        const armi = tutti('.cmat-kind').find(k => uno('legend', k).textContent === 'Qualità standard · Armi')!;
        await effetto('Resistenza', { 'Tipo di danno': 'Freddo', [VALORE]: '4' }, armi);
        await salva();
        await chiudi();
        await premi('.weapon-options-btn', carta("Spada d'Arme"));
        const scelta = tutti<HTMLSelectElement>('select').find(s => [...s.options].some(o => o.textContent!.includes('Ferro Stellare')))!;
        await scrivi(scelta, [...scelta.options].find(o => o.textContent!.includes('Ferro Stellare'))!.value);
        await premi(pulsante('Salva senza pagare'));
        await restano({ ...PARTENZA, difese: ['Freddo 4'] }, 'applicato');
        await cambia('Materiali', 'Ferro Stellare', { [`Qualità standard · Armi: Resistenza > ${VALORE}`]: '6' });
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
            'Attributi (modificatori) COS': '3', Terreno: '15', Volo: '18', Nuoto: '3', Scalata: '6', Scavo: '7,5',
        });
        await compila({ 'Attacco 1 Nome': 'Jaws', 'Attacco 1 Nome italiano': 'Fauci', 'Attacco 1 Dado': 'd8' });
        await premi(pulsante('+ Aggiungi attacco', editor()));
        await compila({ 'Attacco 2 Nome': 'Tail', 'Attacco 2 Nome italiano': 'Coda', 'Attacco 2 Dado': 'd4' });
        await premi(pulsante('+ Capacità di supporto', editor()));
        await compila({ 'Capacità di supporto Nome': 'Cinders', 'Capacità di supporto Nome italiano': 'Braci', 'Capacità di supporto Descrizione italiana': 'Scalda.' });
        await salva();
        await chiudi();
        await scheda('pets');
        await premi('[data-testid="add-pet"]');
        await tipo('Compagno animale');
        await scrivi(uno<HTMLInputElement>('[data-testid="pet-name"]'), 'Tizzone');
        await premi(tutti('[data-testid^="companion-"]').find(c => c.textContent!.includes('Lupo di Cenere'))!);
        await premi('[data-testid="save-pet"]');
        // 3° livello, addestrato (+5): PF 10 + (6 + 3) x 3; CA 10 + Des 2 + 5; Tempra Cos 3 + 5; attacco For 4 + 5
        for (const testo of ['PF37 / 37', 'CA17', 'Tempra: +8', 'Fauci', '+9 • 1d8+4', 'Coda', '+9 • 1d4+4', 'Braci', 'Scalda.', 'Velocità: 15 m, volo 18 m, nuoto 3 m, scalata 6 m, scavo 7,5 m']) {
            expect(carta()).toContain(testo);
        }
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
