// @vitest-environment happy-dom
/**
 * Il libro del Cultore dell'Esoterismo (Bardo) dai pulsanti della scheda vera: aggiungere, togliere, preparare.
 * Il libro parte da tutto il repertorio (decisione 25/12). Ai preparativi si sceglie un incantesimo del libro, che per quel giorno
 * e' un distintivo in piu' se e' gia' nel repertorio, e altrimenti vale come se ci fosse.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('firebase/firestore', async () => (await import('../services/firestoreFintoTestUtils')).moduloFirestore);
vi.mock('firebase/auth', async () => (await import('../services/firestoreFintoTestUtils')).moduloAuth);
vi.mock('../services/firebase', async () => (await import('../services/firestoreFintoTestUtils')).moduloFirebase);

import { classe, incantesimo, personaggio, talento } from './personaggioTestUtils';
import { getFeats } from '../data';
import * as tiri from '../components/desktop/spells/buildSpellRollData';
import { getSpellPrintData } from '../utils/printSpells';
import { applyFeatSelection } from '../utils/featSelection';
import { parseGrantedItems } from '../utils/featChoiceParsing';
import { apriScheda, chiudiPagina, conTesto, premi, preparaPagina, pulsante, riapri, salvato, scheda, scrivi, tutti, uno } from './schedaVeraTestUtils';

beforeEach(() => {
    preparaPagina();
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    vi.spyOn(console, 'log').mockImplementation(() => undefined);
});
afterEach(chiudiPagina);

/** Bardo di 5° (slot fino al 3° grado) con la musa poliedrica: nel repertorio Frastornare, Lenire, Paura e Invisibilita'. */
async function apriBardo(livelloTalento = 2, noti = ['Daze', 'Soothe', 'Fear', 'Invisibility']) {
    await apriScheda(personaggio('Bard', { level: 5, classSpecializationId: 'muse_polymath', feats: [talento('Esoteric Polymath', livelloTalento)] },
        c => ({ ...c, spellcasting: { ...c.spellcasting!, knownSpells: noti.map(incantesimo) } })));
    await scheda('spells');
}

const apriLibro = () => premi('.esoteric-polymath-btn');
const chiudiLibro = () => premi('.modal-actions .btn-primary');
const vai = (tab: 'Libro' | 'Preparazione') => premi(conTesto('.esoteric-tab', tab));
/** I nomi nel libro, senza le etichette accanto. */
const libro = () => tutti('.esoteric-spell-item .spell-name').map(n => n.firstChild!.textContent!.trim());
const voce = (nome: string) => conTesto('.esoteric-spell-item', nome);
const riga = (n: number, nome: string) => conTesto(`#spell-rank-rows-${n} .spell-row`, nome);

async function impara(n: number, nome: string) {
    await premi(`#spell-rank-rows-${n} .spell-row.placeholder`);
    await scrivi(uno<HTMLInputElement>('.spell-browser-modal .search-input'), nome);
    await premi(conTesto('.spell-list-item', nome));
    await premi('.add-spell-btn');
}

async function prepara(nome: string) {
    await vai('Preparazione');
    await premi(voce(nome));
    await chiudiLibro();
}

/** Cerca un incantesimo nella finestra «Aggiungi»; restituisce i nomi trovati. */
async function cerca(testo: string) {
    await premi('.spellbook-header .btn-secondary');
    await scrivi(uno<HTMLInputElement>('.spell-browser-panel .search-input'), testo);
    return tutti('.browser-spell-item .spell-name').map(n => n.textContent!.trim());
}
/** Aggiunge al libro un incantesimo trovato su una pergamena: sta nel libro e non nel repertorio. */
async function aggiungiDaPergamena(inglese: string, nome: string) {
    await cerca(inglese);
    await premi('.manual-spell-checkbox input');
    await premi(tutti('.browser-spell-item').find(e => uno('.spell-name', e).textContent!.trim() === nome)!);
}

/** Gli incantesimi scritti sotto un grado della scheda; l'asterisco e' la stella dei distintivi. */
const grado = (n: number) => tutti(`#spell-rank-rows-${n} .spell-row`)
    .map(r => uno('.spell-row-name', r).textContent!.trim() + (r.querySelector('.signature-icon') ? '*' : ''))
    .filter(nome => nome !== 'Non selezionato');
const gradi = () => [1, 2, 3].map(grado);
/** Servitore Fantasma viene dalla musa. */
const REPERTORIO = [['Lenire', 'Paura', 'Servitore Fantasma'], ['Invisibilità'], []];

describe('Impossible Polymath', () => {
    const talenti = () => [talento('Esoteric Polymath', 2), talento('Eclectic Polymath', 12), talento('Impossible Polymath', 18)];
    const palla = 'Palla di Fuoco';
    const apriTerzo = async () => {
        await scheda('spells');
        if (!tutti('#spell-rank-rows-3').length) await premi('[data-testid="rank-3"]');
    };

    it.each([
        ['Arcana', 'Disintegrazione'],
        ['Nature', 'Forma di Animale'],
        ['Religion', 'Ferire'],
        ['nessuna', ''],
        ['senza talento', ''],
    ])('Aggiungi filtra le tradizioni con addestramento «%s»', async (abilita, atteso) => {
        const senza = abilita === 'senza talento';
        await apriScheda(personaggio('Bard', { level: 18, feats: senza ? talenti().slice(0, 2) : talenti(),
            manualSkillTraining: senza ? ['Arcana', 'Nature', 'Religion'] : atteso ? [abilita] : [] }));
        await scheda('spells');
        await apriLibro();
        for (const nome of ['Disintegrazione', 'Forma di Animale', 'Ferire', 'Lentezza']) {
            expect.soft((await cerca(nome)).includes(nome), nome).toBe(nome === atteso || nome === 'Lentezza');
            await premi('.close-browser-btn');
        }
    });

    it('fireball entra come occulto per un giorno, si tira, si lancia e si stampa fino al riposo', async () => {
        await apriScheda(personaggio('Bard', { level: 18, feats: talenti(), skillIncreases: { 3: 'Arcana', 5: 'Arcana' } }));
        await apriTerzo();
        const bardo = getSpellPrintData(salvato()).entries[0].stats;
        await apriLibro();
        expect(await cerca('fireball')).toContain(palla);
        await premi(conTesto('.browser-spell-item', palla));
        await prepara(palla);
        await riapri();
        await apriTerzo();
        expect(grado(3)).toEqual([palla]);
        const stampa = getSpellPrintData(salvato()).entries[0];
        expect(stampa.tradition).toBe('occult');
        expect(stampa.stats).toEqual(bardo);
        expect(stampa.ranks.flatMap(r => r.spells.map(s => [s.spell.name, s.rank]))).toEqual([['Fireball', 3]]);
        const r = riga(3, palla);
        expect(uno('.spell-row-name', r).title).not.toContain('Non presente nella lista');
        const tiro = vi.spyOn(tiri, 'buildSpellRollData');
        await premi('.spell-row-actions', r);
        expect(tiro.mock.results[0].value.spellData).toMatchObject({
            spellAttack: bardo.spellAttack, spellDC: bardo.spellDC, damage: expect.stringContaining('6d6'),
        });
        await premi('.spell-cast-btn', riga(3, palla));
        expect(salvato().spellcasting!.spellSlots[3].used).toBe(1);
        await premi('.survival-actions .survival-action-btn');
        await premi(tutti('.rest-modal-container .modal-tab')[1]);
        await premi('.rest-action-btn.success');
        expect(salvato().spellbook?.esotericPolymath?.dailyPreparation).toBeNull();
        expect(salvato().spellcasting!.knownSpells).not.toContain(incantesimo('Fireball'));
        expect(grado(3)).toEqual([]);
        await apriLibro();
        await vai('Libro');
        expect(libro()).toEqual([palla]);
    });

    it('il prestito si sospende al 17° o senza Arcano e torna anche dopo la ricarica', async () => {
        const id = incantesimo('Fireball');
        await apriScheda(personaggio('Bard', { level: 18, feats: talenti(), manualSkillTraining: ['Arcana'],
            spellbook: { esotericPolymath: { additionsOnly: true, occultSpells: [id], dailyPreparation: id } } }));
        await apriTerzo();
        expect(grado(3)).toEqual([palla]);
        const sospeso = async () => {
            expect.soft(grado(3)).toEqual([]);
            expect.soft(uno('.esoteric-polymath-btn').textContent).not.toContain(palla);
            await apriLibro();
            await vai('Preparazione');
            expect.soft(libro()).not.toContain(palla);
            await chiudiLibro();
            expect(salvato().spellbook?.esotericPolymath?.occultSpells).toEqual([id]);
        };
        await premi('.level-controls .level-btn');
        await sospeso();
        await premi('[data-testid="level-up"]');
        expect(grado(3)).toEqual([palla]);
        const cambiaArcano = async () => {
            await premi('[data-testid="plan-skillTraining"]');
            await premi('[data-testid="train-arcana"]');
            await premi('.skill-training-modal .modal-btn-primary');
        };
        await cambiaArcano();
        await riapri();
        await apriTerzo();
        await sospeso();
        await cambiaArcano();
        expect(grado(3)).toEqual([palla]);
    });
});

describe('il libro e le altre voci della scheda', () => {
    it('N1 la vecchia copia non occulta del Mago non resta preparata nella Dedizione alla riapertura', async () => {
        const copia = ['Breathe Fire', 'Fireball'].map(incantesimo);
        const pg = personaggio('Wizard', { level: 8, feats: [
            talento('Bard Dedication', 2), talento('Basic Bard Spellcasting', 4), talento('Esoteric Polymath', 6),
        ] }, c => ({ ...c, spellcasting: { ...c.spellcasting!, knownSpells: copia,
            archetypeEntry: { ...c.spellcasting!.archetypeEntry!, knownSpells: [incantesimo('Soothe')] } } }));
        await apriScheda({ ...pg, spellbook: { esotericPolymath: { occultSpells: copia, dailyPreparation: copia[0] } } });
        for (const reload of [false, true]) {
            if (reload) await riapri();
            await scheda('spells');
            expect.soft(tutti('.archetype-spellcasting-section .spell-row')).toHaveLength(1);
            await apriLibro();
            expect.soft(libro()).toEqual(['Lenire']);
            await vai('Preparazione');
            expect.soft(tutti('.current-prep-card')).toHaveLength(0);
            await chiudiLibro();
        }
    });

    it('N2 il Mago riceve le due forme distintive e protette nella sola voce del Bardo', async () => {
        const pg = personaggio('Wizard', { level: 16, feats: [
            { ...talento('Bard Dedication', 2), choices: ['polymath'] }, talento('Basic Bard Spellcasting', 4),
            talento('Esoteric Polymath', 6), { ...talento('Multifarious Muse', 8), choices: ['trickster'] },
        ] });
        const feat = getFeats().find(f => f.name === "Advanced Muse's Whispers")!;
        await apriScheda(applyFeatSelection(pg, { feat, source: 'class', slotType: 'class', level: 16,
            choices: { advancedMusesWhispers: 'faceless-trickster' }, grantedItems: parseGrantedItems(feat) }, 0)!);
        for (const reload of [false, true]) {
            if (reload) await riapri();
            expect.soft(tutti('[data-testid="tab-form"]')).toHaveLength(1);
            await scheda('spells');
            await apriLibro();
            expect.soft(libro().sort()).toEqual(['Forma Minuscola', 'Forma di Animale']);
            expect.soft(tutti('.esoteric-spell-item .remove-spell-btn')).toHaveLength(0);
            await chiudiLibro();
            for (const n of [1, 2, 3]) {
                const rows = `[id="spell-rank-rows-a:bard:${n}"]`;
                if (!tutti(rows).length) await premi(`[data-testid="rank-a:bard:${n}"]`);
                expect.soft(tutti(`${rows} .signature-icon`)).toHaveLength(n === 1 ? 1 : 2);
                expect.soft(tutti(`${rows} :is(.spell-remove-btn, .spell-rank-select, .locked-icon)`)).toHaveLength(0);
            }
        }
        await premi('.level-controls .level-btn');
        expect(tutti('[data-testid="tab-form"]')).toHaveLength(0);
        await premi('[data-testid="level-up"]');
        expect(tutti('[data-testid="tab-form"]')).toHaveLength(1);
    });

    it('R1 Forma di Melma apre Forma solo durante il prestito', async () => {
        await apriScheda(personaggio('Bard', { level: 9, feats: [talento('Esoteric Polymath', 2)] }));
        await scheda('spells');
        await apriLibro();
        await aggiungiDaPergamena('ooze form', 'Forma di Melma');
        const forma = '[data-testid="tab-form"]';
        expect(tutti(forma)).toHaveLength(0);
        await prepara('Forma di Melma');
        expect(grado(3)).toContain('Forma di Melma');
        expect(tutti(forma)).toHaveLength(1);
        await apriLibro();
        await vai('Libro');
        await premi('.remove-spell-btn', voce('Forma di Melma'));
        await chiudiLibro();
        expect(tutti(forma)).toHaveLength(0);
    });

    it('R1 Faceless Trickster apre Forma anche senza libro', async () => {
        await apriScheda(personaggio('Bard', { level: 8, feats: [talento('Faceless Trickster', 8)] }));
        expect(tutti('[data-testid="tab-form"]')).toHaveLength(1);
    });

    it('D1 Supremo Eclettismo rende distintivo anche il prestito finché è attivo', async () => {
        await apriScheda(personaggio('Bard', { level: 20, feats: [talento('Esoteric Polymath', 2), talento('Ultimate Polymath', 20)] }));
        await scheda('spells');
        await apriLibro();
        await aggiungiDaPergamena('invisibility', 'Invisibilità');
        await prepara('Invisibilità');
        for (const n of [2, 3]) if (!tutti(`#spell-rank-rows-${n}`).length) await premi(`[data-testid="rank-${n}"]`);
        expect(grado(3)).toContain('Invisibilità*');
        await premi('.level-controls .level-btn');
        expect(grado(2)).toContain('Invisibilità');
        expect(grado(3)).not.toContain('Invisibilità*');
        await premi('[data-testid="level-up"]');
        expect(grado(3)).toContain('Invisibilità*');
        await apriLibro();
        await vai('Libro');
        expect(voce('Invisibilità').querySelector('.repertoire-badge')).toBeTruthy();
    });

    it('R5 il Mago prepara solo nella Dedizione da Bardo, senza alterare la scelta', async () => {
        await apriScheda(personaggio('Wizard', { level: 8, feats: [
            talento('Bard Dedication', 2), talento('Basic Bard Spellcasting', 4), talento('Esoteric Polymath', 6),
        ] }, c => ({ ...c, spellcasting: { ...c.spellcasting!, knownSpells: [incantesimo('Force Barrage')],
            archetypeEntry: { ...c.spellcasting!.archetypeEntry!, knownSpells: [incantesimo('Soothe')] } } })));
        await scheda('spells');
        await apriLibro();
        expect(libro()).toEqual(['Lenire']);
        await prepara('Lenire');
        const righe = (n: number) => `[id="spell-rank-rows-a:bard:${n}"] .spell-row`;
        expect(conTesto(righe(3), 'Lenire').querySelector('.signature-icon')).toBeTruthy();
        await apriLibro();
        await vai('Libro');
        await aggiungiDaPergamena('invisibility', 'Invisibilità');
        await prepara('Invisibilità');
        expect(tutti(righe(3))).toHaveLength(0);
        expect(conTesto(righe(2), 'Invisibilità').querySelector('.spell-remove-btn, .spell-rank-select')).toBeNull();
        expect(salvato().spellcasting?.archetypeEntry?.knownSpells).toEqual([incantesimo('Soothe')]);
    });
});

describe('grado scelto nella Dedizione e libro insieme', () => {
    const animale = incantesimo('Summon Animal');
    /** Guerriero di 8° con la Dedizione da Bardo (uno slot di 1°, 2° e 3°): Evoca Animale, di 1°, imparato al 2°. */
    async function apriGuerriero() {
        await apriScheda(personaggio('Fighter', { level: 8, feats: [
            talento('Bard Dedication', 2), talento('Basic Bard Spellcasting', 4), talento('Esoteric Polymath', 6),
        ] }, c => ({ ...c, spellcasting: { ...c.spellcasting!, knownSpells: [animale], spellRanks: { [animale]: 2 } } })));
        await scheda('spells');
    }
    async function cambiaClasse(nome: string) {
        await premi('[data-testid="plan-class"]');
        await premi(`[data-testid="class-${classe(nome)}"]`);
        await premi('.class-browser .modal-btn-primary');
        await riapri();
        await scheda('spells');
    }
    const vuote = () => [1, 2, 3].map(n => tutti(`#spell-rank-rows-${n} .spell-row.placeholder`).length);
    /** Le righe della voce separata, come le vede il Mago. */
    const gradiDelMago = () => [1, 2, 3].map(n => tutti(`[id="spell-rank-rows-a:bard:${n}"] .spell-row`)
        .map(r => uno('.spell-row-name', r).textContent!.trim() + (r.querySelector('.signature-icon') ? '*' : '')));

    it('preparato si lancia dal 1° in su e occupa solo il suo posto; cancellata la scelta torna al 2°', async () => {
        await apriGuerriero();
        expect(gradi()).toEqual([[], ['Evoca Animale'], []]);
        expect(vuote()).toEqual([1, 0, 1]);
        await apriLibro();
        await prepara('Evoca Animale');
        expect(gradi()).toEqual([['Evoca Animale*'], ['Evoca Animale*'], ['Evoca Animale*']]);
        expect(vuote()).toEqual([1, 0, 1]);
        await apriLibro();
        await vai('Preparazione');
        await premi(pulsante('Cancella selezione'));
        await chiudiLibro();
        expect(gradi()).toEqual([[], ['Evoca Animale'], []]);
        expect(salvato().spellcasting?.spellRanks).toEqual({ [animale]: 2 });
    });

    it('un prestito sta al suo grado base e non sposta quello imparato', async () => {
        await apriGuerriero();
        await apriLibro();
        await aggiungiDaPergamena('invisibility', 'Invisibilità');
        await prepara('Invisibilità');
        expect(gradi()).toEqual([[], ['Evoca Animale', 'Invisibilità'], []]);
        expect(vuote()).toEqual([1, 0, 1]);
    });

    it('da guerriero a mago e ritorno restano preparazione, grado scelto e slot speso', async () => {
        await apriGuerriero();
        await apriLibro();
        await prepara('Evoca Animale');
        await premi('.spell-cast-btn', riga(1, 'Evoca Animale'));
        const spesi = () => tutti('.spells-panel [data-testid="slot-count"]').map(n => n.textContent!.trim()).sort();
        expect(spesi()).toEqual(['0/1', '1/1', '1/1']);

        await cambiaClasse('Wizard');
        expect(uno('.esoteric-polymath-btn').textContent).toContain('Evoca Animale');
        expect(gradiDelMago()).toEqual([['Evoca Animale*'], ['Evoca Animale*'], ['Evoca Animale*']]);
        expect(salvato().spellcasting?.archetypeEntry?.spellRanks).toEqual({ [animale]: 2 });

        await cambiaClasse('Fighter');
        expect(gradi()).toEqual([['Evoca Animale*'], ['Evoca Animale*'], ['Evoca Animale*']]);
        expect(vuote()).toEqual([1, 0, 1]);
        expect(spesi()).toEqual(['0/1', '1/1', '1/1']);
        await apriLibro();
        await vai('Preparazione');
        await premi(pulsante('Cancella selezione'));
        await chiudiLibro();
        expect(gradi()).toEqual([[], ['Evoca Animale'], []]);
    });
});

describe('aggiungere e togliere', () => {
    it('B1 protegge Lenire dalla rimozione dal libro', async () => {
        await apriBardo();
        await apriLibro();
        expect(voce('Lenire').querySelector('.remove-spell-btn')).toBeNull();
        await chiudiLibro();
        expect(gradi()).toEqual(REPERTORIO);
    });

    it('B4 anche senza la spunta da pergamena si aggiunge solo al libro', async () => {
        await apriBardo();
        await apriLibro();
        await cerca('slow');
        await premi(conTesto('.browser-spell-item', 'Lentezza'));
        expect(libro()).toContain('Lentezza');
        await chiudiLibro();
        expect(gradi()).toEqual(REPERTORIO);
        await apriLibro();
        await premi('.remove-spell-btn', voce('Lentezza'));
        expect(libro()).not.toContain('Lentezza');
    });

    it('B5 dopo la prima apertura imparare e dimenticare aggiorna il libro', async () => {
        await apriBardo();
        await apriLibro();
        await chiudiLibro();
        await impara(3, 'Lentezza');
        expect(grado(3)).toEqual(['Lentezza']);
        await apriLibro();
        expect(libro()).toContain('Lentezza');
        await chiudiLibro();
        await premi('.spell-remove-btn', riga(3, 'Lentezza'));
        await apriLibro();
        expect(libro()).not.toContain('Lentezza');
    });

    it('B6 cerca in entrambe le lingue', async () => {
        await apriBardo();
        await apriLibro();
        expect(await cerca('lentezza')).toContain('Lentezza');
        await premi('.close-browser-btn');
        expect(await cerca('slow')).toContain('Lentezza');
    });

    it('B7 Servitore Fantasma della musa è già nel libro, protetto e distintivo se preparato', async () => {
        await apriBardo();
        await apriLibro();
        expect(libro().filter(n => n === 'Servitore Fantasma')).toHaveLength(1);
        expect(voce('Servitore Fantasma').querySelector('.remove-spell-btn')).toBeNull();
        expect(await cerca('phantasmal minion')).not.toContain('Servitore Fantasma');
        await premi('.close-browser-btn');
        await prepara('Servitore Fantasma');
        for (const n of [1, 2, 3]) expect(grado(n)).toContain('Servitore Fantasma*');
        await riapri();
        await scheda('spells');
        await apriLibro();
        expect(tutti('.repertoire-badge')).toHaveLength(1);
        expect(uno('.repertoire-badge', voce('Servitore Fantasma')).textContent).toContain('Incantesimo distintivo');
    });

    it('B5 sotto il livello del grado sparisce la scelta, risalendo torna preparata', async () => {
        await apriBardo();
        await impara(3, 'Lentezza');
        await apriLibro();
        await prepara('Lentezza');
        await premi('.level-controls .level-btn');
        await apriLibro();
        expect(libro()).not.toContain('Lentezza');
        await chiudiLibro();
        await premi('[data-testid="level-up"]');
        expect(grado(3)).toEqual(['Lentezza*']);
    });

    it('una pergamena poi imparata resta una sola voce protetta, anche dopo la riapertura', async () => {
        await apriBardo();
        await apriLibro();
        await aggiungiDaPergamena('slow', 'Lentezza');
        await chiudiLibro();
        await impara(3, 'Lentezza');
        await riapri();
        await scheda('spells');
        await apriLibro();
        expect(libro().filter(n => n === 'Lentezza')).toHaveLength(1);
        expect(voce('Lentezza').querySelector('.remove-spell-btn')).toBeNull();
        await prepara('Lentezza');
        expect(grado(3)).toEqual(['Lentezza*']);
        await premi('.spell-remove-btn', riga(3, 'Lentezza'));
        expect(grado(3)).toEqual(['Lentezza']);
        await apriLibro();
        await vai('Libro');
        await premi('.remove-spell-btn', voce('Lentezza'));
        await chiudiLibro();
        expect(grado(3)).toEqual([]);
    });

    it('alla prima apertura il libro contiene le scelte, una volta sola, e il repertorio non cambia', async () => {
        await apriBardo();
        expect(gradi()).toEqual(REPERTORIO);
        await apriLibro();
        expect(libro()).toEqual(expect.arrayContaining(['Frastornare', 'Lenire', 'Paura', 'Invisibilità']));
        expect(new Set(libro()).size).toBe(libro().length);
        const prima = libro();
        await chiudiLibro();
        await apriLibro();
        expect(libro()).toEqual(prima);
        await chiudiLibro();
        expect(gradi()).toEqual(REPERTORIO);
    });

    it('un incantesimo gia\' conosciuto non si puo\' aggiungere una seconda volta', async () => {
        await apriBardo();
        await apriLibro();
        const trovati = await cerca('invisibility');
        expect(trovati).toContain('Invisibilità Condivisa');
        expect(trovati).not.toContain('Invisibilità');
    });

    it('un incantesimo da pergamena entra nel libro e non nel repertorio; toglierlo lo toglie solo dal libro', async () => {
        await apriBardo();
        await apriLibro();
        await aggiungiDaPergamena('slow', 'Lentezza');
        expect(libro().filter(n => n === 'Lentezza')).toHaveLength(1);
        expect(voce('Lentezza').querySelector('.manual-badge')).not.toBeNull();
        expect(await cerca('slow')).not.toContain('Lentezza');
        await premi('.close-browser-btn');
        await chiudiLibro();
        expect(gradi()).toEqual(REPERTORIO);

        await riapri();
        await scheda('spells');
        await apriLibro();
        const altri = libro().filter(n => n !== 'Lentezza');
        expect(libro()).toHaveLength(altri.length + 1);
        await premi('.remove-spell-btn', voce('Lentezza'));
        expect(libro()).toEqual(altri);
        expect(await cerca('slow')).toContain('Lentezza');
        await premi('.close-browser-btn');
        await chiudiLibro();
        expect(gradi()).toEqual(REPERTORIO);
    });
});

describe('preparare', () => {
    it('etichetta di distintivo solo sul preparato già in repertorio', async () => {
        await apriBardo();
        await apriLibro();
        expect(tutti('.repertoire-badge')).toHaveLength(0);
        await vai('Preparazione');
        await premi(voce('Lenire'));
        await vai('Libro');
        expect(tutti('.repertoire-badge')).toHaveLength(1);
        expect(uno('.repertoire-badge', voce('Lenire')).textContent).toContain('Incantesimo distintivo');
    });

    it('B2 Invisibilità solo dal libro non concede il terzo grado', async () => {
        await apriBardo(2, ['Soothe']);
        await apriLibro();
        await aggiungiDaPergamena('invisibility', 'Invisibilità');
        await prepara('Invisibilità');
        expect(grado(2)).toEqual(['Invisibilità']);
        expect(grado(3)).toEqual([]);
        expect(riga(2, 'Invisibilità').querySelector('.spell-row-signature, .heightened-add-select, .spell-remove-btn')).toBeNull();
    });

    it('Invisibilità già conosciuta e preparata si lancia anche al terzo senza salvare gradi', async () => {
        await apriBardo();
        await apriLibro();
        await prepara('Invisibilità');
        expect(grado(3)).toEqual(['Invisibilità*']);
        expect(salvato().spellcasting?.heightenedSpells ?? []).toEqual([]);
    });

    it('B3 una vecchia scheda con Lenire reimparato ignora i gradi rimasti e tiene quelli pagati', async () => {
        const spellId = incantesimo('Soothe');
        await apriScheda(personaggio('Bard', { level: 5, feats: [talento('Esoteric Polymath', 2)] },
            c => ({ ...c, spellcasting: { ...c.spellcasting!, knownSpells: [spellId], heightenedSpells: [
                { spellId, heightenedLevel: 2, _esotericPolymath: true },
                { spellId, heightenedLevel: 3, _esotericPolymath: true },
                { spellId, heightenedLevel: 3 },
            ] } })));
        await scheda('spells');
        expect(gradi()).toEqual([['Lenire'], [], ['Lenire']]);
    });

    it('B8 il talento al quarto si sospende al terzo e torna al quinto', async () => {
        await apriBardo(4);
        await apriLibro();
        await prepara('Lenire');
        expect(grado(3)).toContain('Lenire*');
        await premi('.level-controls .level-btn');
        await premi('.level-controls .level-btn');
        expect(salvato().level).toBe(3);
        expect(grado(2)).toEqual(['Invisibilità']);
        await premi('[data-testid="level-up"]');
        await premi('[data-testid="level-up"]');
        expect(grado(3)).toContain('Lenire*');
        expect(salvato().spellcasting?.heightenedSpells ?? []).toEqual([]);
    });

    it('dimenticare Lenire preparato lo toglie anche dal libro e non torna distintivo', async () => {
        await apriBardo();
        await apriLibro();
        await prepara('Lenire');
        await premi('.spell-remove-btn', riga(1, 'Lenire'));
        expect(grado(1)).toEqual(['Paura', 'Servitore Fantasma']);
        await apriLibro();
        await vai('Libro');
        expect(libro()).not.toContain('Lenire');
        await chiudiLibro();
        await impara(1, 'Lenire');
        expect(grado(1)).toContain('Lenire');
        expect(grado(2)).toEqual(['Invisibilità']);
    });

    it('il riposo lungo cancella la scelta e permette una nuova preparazione', async () => {
        await apriBardo();
        await apriLibro();
        await prepara('Lenire');
        await premi('.survival-actions .survival-action-btn');
        await premi(tutti('.rest-modal-container .modal-tab')[1]);
        await premi('.rest-action-btn.success');
        expect(gradi()).toEqual(REPERTORIO);
        await apriLibro();
        await prepara('Paura');
        expect(grado(3)).toEqual(['Paura*']);
    });

    it('un incantesimo del repertorio diventa distintivo; cambiando scelta passa all\'altro, cancellandola torna tutto come prima', async () => {
        await apriBardo();
        await apriLibro();
        await vai('Preparazione');
        await premi(voce('Lenire'));
        expect(uno('.current-prep-spell strong').textContent).toBe('Lenire');
        expect(tutti('.esoteric-spell-item.selected')).toHaveLength(1);
        await chiudiLibro();
        expect(uno('.esoteric-polymath-btn').textContent).toContain('Lenire');
        expect(gradi()).toEqual([['Lenire*', 'Paura', 'Servitore Fantasma'], ['Invisibilità', 'Lenire*'], ['Lenire*']]);

        await riapri();
        await scheda('spells');
        await apriLibro();
        await vai('Preparazione');
        await premi(voce('Paura'));
        expect(tutti('.esoteric-spell-item.selected')).toHaveLength(1);
        await chiudiLibro();
        expect(gradi()).toEqual([['Lenire', 'Paura*', 'Servitore Fantasma'], ['Invisibilità', 'Paura*'], ['Paura*']]);

        await apriLibro();
        await vai('Preparazione');
        await premi(pulsante('Cancella selezione'));
        expect(document.querySelector('.current-prep-card')).toBeNull();
        await chiudiLibro();
        expect(gradi()).toEqual(REPERTORIO);
    });

    it('un incantesimo solo nel libro si lancia al suo grado finche\' resta preparato', async () => {
        await apriBardo();
        await apriLibro();
        await aggiungiDaPergamena('slow', 'Lentezza');
        await vai('Preparazione');
        await premi(voce('Lentezza'));
        await chiudiLibro();
        // Lentezza e' di 3° grado, il piu' alto di questo bardo
        expect(gradi()).toEqual([REPERTORIO[0], REPERTORIO[1], ['Lentezza']]);
        await apriLibro();
        await vai('Preparazione');
        await premi(pulsante('Cancella selezione'));
        await chiudiLibro();
        expect(gradi()).toEqual(REPERTORIO);
        await apriLibro();
        expect(libro()).toContain('Lentezza');
    });
});

it('distintivi ordinari senza preparazione dal libro: al 6° dopo la ricarica e il cambio di livello', async () => {
    const noti = ['Sleep', 'Invisibility', 'Heroism', 'Fly'].map(incantesimo);
    await apriScheda(personaggio('Bard', { level: 11 },
        c => ({ ...c, spellcasting: { ...c.spellcasting!, knownSpells: noti } })));
    await scheda('spells');
    for (const [i, id] of noti.entries()) {
        const n = i + 1;
        if (!tutti(`#spell-rank-rows-${n}`).length) await premi(`[data-testid="rank-${n}"]`);
        await premi(`[data-testid="signature-${id}"]`, riga(n, ['Sonno', 'Invisibilità', 'Eroismo', 'Volare'][i]));
    }
    const attesi = ['Eroismo*', 'Invisibilità*', 'Sonno*', 'Volare*'];
    expect(grado(6).sort()).toEqual(attesi);
    await premi('.spell-cast-btn', riga(6, 'Eroismo'));
    await riapri();
    await premi('.level-controls .level-btn');
    await scheda('spells');
    expect(grado(6)).toEqual([]);
    await premi('[data-testid="level-up"]');
    expect(grado(6).sort()).toEqual(attesi);
    expect(salvato().spellcasting?.spellSlots[6]?.used).toBe(1);
    expect(salvato().spellcasting?.heightenedSpells ?? []).toEqual([]);
});
