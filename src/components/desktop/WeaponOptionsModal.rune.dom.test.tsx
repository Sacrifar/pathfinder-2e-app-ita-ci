// @vitest-environment happy-dom
/**
 * Rune e campi manuali delle armi, premendo i pulsanti della scheda vera e rileggendo la carta dell'arma dopo una ricarica.
 *
 * Gli attesi vengono dalle regole: Spada d'Arme 1 mo, 1d8 taglienti, 1 Volume (Player Core); runa di potenziamento +1 35 mo e +2 935 mo, runa
 * poderosa 65 mo (2 dadi) e superiore 1065 mo (3 dadi), potenziare una runa costa la differenza (GM Core); infuocata e gelida 500 mo, +1d6 a colpo
 * (description del JSON). Il guerriero di 1° livello con Forza +4 e' esperto: attacco 4 + (4 + 1) = +9, danni 1d8+4.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('firebase/firestore', async () => (await import('../../services/firestoreFintoTestUtils')).moduloFirestore);
vi.mock('firebase/auth', async () => (await import('../../services/firestoreFintoTestUtils')).moduloAuth);
vi.mock('../../services/firebase', async () => (await import('../../services/firestoreFintoTestUtils')).moduloFirebase);

import { getClassIdByName } from '../../data/classMetadata';
import { getWeapons } from '../../data/pf2e-loader';
import {
    apriScheda, chiudiPagina, conTesto, guerriero, monete, premi, preparaPagina, pulsante, riapri, salvato, scheda, scrivi, tutti, uno,
} from '../../pages/schedaVeraTestUtils';
import type { EquippedItem } from '../../types/character';

beforeEach(preparaPagina);
afterEach(chiudiPagina);

const MO = 100;

function arma(nome: string, extra: Partial<EquippedItem> = {}): EquippedItem {
    const dato = getWeapons().find(w => w.name === nome)!;
    return { id: dato.id, name: dato.name, bulk: dato.bulk, quantity: 1, wielded: { hands: 1 }, instanceId: `copia-${nome}`, ...extra } as EquippedItem;
}

/** Il guerriero impugna una Spada d'Arme e ha `rame` monete di rame in tutto, date in mo, ma e mr. */
async function conSpada(rame = 0, spada: Partial<EquippedItem> = {}) {
    await apriScheda(guerriero({
        currency: { pp: 0, gp: Math.floor(rame / 100), sp: Math.floor((rame % 100) / 10), cp: rame % 10 },
        equipment: [arma('Longsword', spada)],
    }));
    await scheda('weapons');
}

/** Il testo di un pezzo di scheda, con la parola del tipo di danno al posto della sua icona. */
function leggi(nodo: HTMLElement): string {
    const copia = nodo.cloneNode(true) as HTMLElement;
    copia.querySelectorAll('.damage-type-icon').forEach(icona => { icona.textContent = icona.getAttribute('title'); });
    return copia.textContent!.replace(/\s+/g, ' ').trim();
}

/** Le armi impugnate (il pugno non si ripone). */
const carte = () => tutti('.weapon-card').filter(c => c.querySelector('.stow-weapon-btn'));

/** Quello che il giocatore legge sulla carta di un'arma. */
function carta(c = carte()[0]) {
    return {
        nome: leggi(uno('.weapon-name', c)),
        attacco: leggi(uno('.attack-bonus-value', c)),
        danni: leggi(uno('.damage-row', c)).replace(/^Danni:\s*/, ''),
        tratti: tutti('.weapon-trait', c).map(leggi),
        rune: tutti('.elemental-rune-toggle', c).map(leggi),
        critica: tutti('.crit-spec-row', c).map(leggi).join(' '),
    };
}
type Carta = ReturnType<typeof carta>;
const BASE: Carta = { nome: "Spada d'Arme", attacco: '+9/+4/-1', danni: '1d8+4 tagliente', tratti: ['Versatile P'], rune: [], critica: '' };

const apriOpzioni = (c = carte()[0]) => premi('.weapon-options-btn', c);
const riga = (etichetta: string) => {
    const trovata = tutti('.option-row').find(r => r.textContent!.trim().startsWith(etichetta));
    if (!trovata) throw new Error(`Nessun campo «${etichetta}»`);
    return trovata;
};
const campo = (etichetta: string) => uno<HTMLInputElement>('input, select', riga(etichetta));
const runa = (nome: string) => {
    const trovata = tutti('.property-rune-card').find(c => new RegExp(`${nome}(?! \\(?(Superiore|Maggiore))`).test(leggi(c)));
    if (!trovata) throw new Error(`Nessuna runa «${nome}»`);
    return uno<HTMLInputElement>('input', trovata);
};
const compra = () => pulsante(/Compra/, uno('.modal-actions'));
const salva = () => premi(pulsante('Salva senza pagare', uno('.modal-actions')));

/** Le monete del giocatore, lette nella scheda Equipaggiamento; poi torna alle armi. */
async function borsa() {
    await scheda('gear');
    const totale = monete();
    await scheda('weapons');
    return totale;
}

async function ricarica() {
    await riapri();
    await scheda('weapons');
}

/** Ripone l'arma e apre il suo dettaglio nella scheda Equipaggiamento: livello e Volume scritti li'. */
async function dettaglioNelloZaino() {
    await premi('.stow-weapon-btn');
    await scheda('gear');
    await premi(conTesto('.gear-item .gear-name', 'Spada'));
    return { livello: uno('.detail-modal .modal-subtitle').textContent!.match(/Livello (\d+)/)?.[1], volume: uno('.item-bulk').textContent!.match(/[\d.,]+|L/)?.[0] };
}

describe('Comprare le rune', () => {
    it('potenziamento +1, poderosa e infuocata: 600 mo, +1 a colpire, due dadi, 1d6 da fuoco, e tutto resta dopo la ricarica', async () => {
        await conSpada(1000 * MO);
        expect(carta()).toEqual(BASE);
        await apriOpzioni();
        await scrivi(campo('Runa di potenziamento'), '1');
        await scrivi(campo('Runa poderosa'), 'striking');
        await premi(runa('Infuocata'));
        expect(compra().textContent).toContain('600 mo');
        await premi(compra());

        const comprata = { ...BASE, nome: "Spada d'Arme +1 (Poderosa, Infuocata)", attacco: '+10/+5/+0', danni: '2d8+4 tagliente', rune: ['1d6 fuoco'] };
        expect(carta()).toEqual(comprata);
        expect(await borsa()).toBe(400 * MO);
        await ricarica();
        expect(carta()).toEqual(comprata);
        expect(await borsa()).toBe(400 * MO);
        expect(salvato().equipment).toHaveLength(1);
    });

    it('potenziare una runa costa la differenza: +1 → +2 (900), poderosa → superiore (1000), piu\' la seconda runa di proprieta\' (500)', async () => {
        await conSpada(2500 * MO, { runes: { potencyRune: 1, strikingRune: 'striking', propertyRunes: ['flaming'] } } as Partial<EquippedItem>);
        await apriOpzioni();
        // Con un +1 c'e' posto per una sola runa di proprieta'
        expect(runa('Gelida').disabled).toBe(true);
        await scrivi(campo('Runa di potenziamento'), '2');
        expect(compra().textContent).toContain('900 mo');
        await scrivi(campo('Runa poderosa'), 'greaterStriking');
        await premi(runa('Gelida'));
        expect(compra().textContent).toMatch(/2[.\s]?400 mo/);
        await premi(compra());
        expect(carta()).toMatchObject({ attacco: '+11/+6/+1', danni: '3d8+4 tagliente', rune: ['1d6 fuoco', '1d6 freddo'] });
        expect(await borsa()).toBe(100 * MO);
        await ricarica();
        expect(carta()).toMatchObject({ attacco: '+11/+6/+1', danni: '3d8+4 tagliente', rune: ['1d6 fuoco', '1d6 freddo'] });
    });

    it('manca un solo mr: «Compra» e\' spento, si legge «Fondi insufficienti» e non cambia nulla', async () => {
        await conSpada(100 * MO - 1);
        await apriOpzioni();
        await scrivi(campo('Runa di potenziamento'), '1');
        expect(compra().disabled).toBe(false);
        expect(tutti('.insufficient-funds')).toHaveLength(0);
        await scrivi(campo('Runa poderosa'), 'striking');
        expect(compra().disabled).toBe(true);
        expect(uno('.insufficient-funds').textContent).toContain('Fondi insufficienti');
        await premi(pulsante('Annulla', uno('.modal-actions')));
        expect(carta()).toEqual(BASE);
        expect(await borsa()).toBe(100 * MO - 1);
    });

    it('le monete contate, in tagli diversi: si compra e la borsa resta vuota', async () => {
        await apriScheda(guerriero({ currency: { pp: 5, gp: 40, sp: 90, cp: 100 }, equipment: [arma('Longsword')] }));
        await scheda('weapons');
        await apriOpzioni();
        await scrivi(campo('Runa di potenziamento'), '1');
        await scrivi(campo('Runa poderosa'), 'striking');
        await premi(compra());
        expect(carta()).toMatchObject({ attacco: '+10/+5/+0', danni: '2d8+4 tagliente' });
        expect(await borsa()).toBe(0);
    });

    it('«Annulla» non cambia nulla; «Salva senza pagare» mette la runa e lascia le monete', async () => {
        await conSpada(50 * MO);
        await apriOpzioni();
        await scrivi(campo('Runa di potenziamento'), '1');
        await premi(pulsante('Annulla', uno('.modal-actions')));
        expect(tutti('.option-row')).toHaveLength(0);
        expect(carta()).toEqual(BASE);
        await apriOpzioni();
        await scrivi(campo('Runa di potenziamento'), '1');
        await salva();
        await ricarica();
        expect(carta()).toMatchObject({ nome: "Spada d'Arme +1", attacco: '+10/+5/+0' });
        expect(await borsa()).toBe(50 * MO);
    });

    it('la runa va solo sulla copia scelta: l\'altra spada uguale resta com\'era', async () => {
        await apriScheda(guerriero({ currency: { pp: 0, gp: 35, sp: 0, cp: 0 }, equipment: [arma('Longsword'), arma('Longsword', { instanceId: 'seconda' })] }));
        await scheda('weapons');
        await apriOpzioni(carte()[1]);
        await scrivi(campo('Runa di potenziamento'), '1');
        await premi(compra());
        await ricarica();
        expect(carte().map(c => carta(c).attacco)).toEqual(['+9/+4/-1', '+10/+5/+0']);
    });

    it('due rune di proprieta\' comprate insieme si pagano tutte e due: 935 + 500 + 500 = 1935 mo', async () => {
        await conSpada(2000 * MO);
        await apriOpzioni();
        await scrivi(campo('Runa di potenziamento'), '2');
        await premi(runa('Infuocata'));
        await premi(runa('Gelida'));
        await premi(compra());
        expect(carta().rune).toEqual(['1d6 fuoco', '1d6 freddo']);
        expect(await borsa()).toBe(65 * MO);
    });

    it('gli spiccioli restano: 100 mo, 5 ma e 7 mr meno 35 mo', async () => {
        await conSpada(10057);
        await apriOpzioni();
        await scrivi(campo('Runa di potenziamento'), '1');
        await premi(compra());
        expect(await borsa()).toBe(6557);
    });

    it('un\'arma gia\' Grande non si ripaga: la +1 costa 35 mo', async () => {
        await conSpada(100 * MO, { customization: { isLarge: true } } as Partial<EquippedItem>);
        await apriOpzioni();
        await scrivi(campo('Runa di potenziamento'), '1');
        expect(compra().textContent).toContain('(35 mo)');
        await premi(compra());
        expect(await borsa()).toBe(65 * MO);
    });
});

describe('Togliere', () => {
    it('le rune tolte spariscono dalla carta e non rendono monete; «Compra» resta spento', async () => {
        await conSpada(10 * MO, { runes: { potencyRune: 1, strikingRune: 'striking', propertyRunes: ['flaming'] } } as Partial<EquippedItem>);
        expect(carta()).toMatchObject({ attacco: '+10/+5/+0', danni: '2d8+4 tagliente', rune: ['1d6 fuoco'] });
        await apriOpzioni();
        await premi(runa('Infuocata'));
        expect(compra().disabled).toBe(true);
        await salva();
        await ricarica();
        expect(carta()).toMatchObject({ attacco: '+10/+5/+0', danni: '2d8+4 tagliente', rune: [] });
        await apriOpzioni();
        await scrivi(campo('Runa di potenziamento'), '0');
        await scrivi(campo('Runa poderosa'), 'none');
        expect(compra().disabled).toBe(true);
        await salva();
        await ricarica();
        expect(carta()).toEqual(BASE);
        expect(await borsa()).toBe(10 * MO);
    });

    it('un\'arma eliminata sparisce anche dallo zaino, senza monete; l\'altra copia tiene le sue rune', async () => {
        await apriScheda(guerriero({
            currency: { pp: 0, gp: 5, sp: 0, cp: 0 },
            equipment: [arma('Longsword'), arma('Longsword', { instanceId: 'seconda', runes: { potencyRune: 1 } } as Partial<EquippedItem>), arma('Dagger')],
        }));
        await scheda('weapons');
        expect(carte()).toHaveLength(3);
        await premi('.remove-weapon-btn', carte()[0]);
        const restano = () => carte().map(c => carta(c).attacco.split('/')[0]);
        // La spada +1 e il pugnale (Forza +4, esperto)
        expect(restano()).toEqual(['+10', '+9']);
        await ricarica();
        expect(restano()).toEqual(['+10', '+9']);
        expect(salvato().equipment!.map(e => e.instanceId)).toEqual(['seconda', 'copia-Dagger']);
        expect(await borsa()).toBe(5 * MO);
    });
});

describe('I campi manuali: salvati, riaperti e svuotati', () => {
    /** Scrive il campo, salva, ricarica: la carta mostra `atteso` e il campo si riapre com'era; svuotato, la carta torna quella di partenza. */
    async function prova(etichetta: string, valore: string, vuoto: string, atteso: Partial<Carta>) {
        await conSpada();
        await apriOpzioni();
        await scrivi(campo(etichetta), valore);
        await salva();
        expect(carta()).toEqual({ ...BASE, ...atteso });
        await ricarica();
        expect(carta()).toEqual({ ...BASE, ...atteso });
        await apriOpzioni();
        expect(campo(etichetta).value).toBe(valore);
        await scrivi(campo(etichetta), vuoto);
        await salva();
        await ricarica();
        expect(carta()).toEqual(BASE);
    }

    it('Bonus attacco +2: da +9 a +11', () => prova('Bonus attacco', '2', '', { attacco: '+11/+6/+1' }));
    it('Bonus attacco -1: da +9 a +8', () => prova('Bonus attacco', '-1', '', { attacco: '+8/+3/-2' }));
    it('Bonus danno +3: da 1d8+4 a 1d8+7', () => prova('Bonus danno', '3', '', { danni: '1d8+7 tagliente' }));
    it('Competenza forzata a leggendaria: 4 + (8 + 1) = +13', () => prova('Competenza forzata', 'legendary', 'auto', { attacco: '+13/+8/+3' }));
    it('Competenza forzata ad addestrata, sotto quella vera: 4 + (2 + 1) = +7', () => prova('Competenza forzata', 'trained', 'auto', { attacco: '+7/+2/-3' }));
    it('Attributo attacco Destrezza (+1): 1 + (4 + 1) = +6, ai danni resta la Forza', () => prova('Attributo attacco', 'dex', 'auto', { attacco: '+6/+1/-4' }));
    it('Nome personalizzato', () => prova('Nome personalizzato', 'Spada di Iomedae', '', { nome: 'Spada di Iomedae' }));
    it('Tipo di danno personalizzato', () => prova('Tipo danno personalizzato', 'fuoco', '', { danni: '1d8+4 fuoco' }));
    it('Aumenta dado di un passo: da d8 a d10', () => prova('Aumenta dado', '1', '0', { danni: '1d10+4 tagliente' }));

    it('Specializzazione critica: la spunta scrive l\'effetto delle spade (bersaglio impreparato), tolta lo toglie', async () => {
        await conSpada();
        await apriOpzioni();
        await premi(campo('Specializzazione critica'));
        await salva();
        await ricarica();
        expect(carta().critica).toMatch(/Impreparato.*Abilitato/);
        expect({ ...carta(), critica: '' }).toEqual(BASE);
        await apriOpzioni();
        expect(campo('Specializzazione critica').checked).toBe(true);
        await premi(campo('Specializzazione critica'));
        await salva();
        await ricarica();
        expect(carta()).toEqual(BASE);
    });

    it('Arma improvvisata: nel Maelstrom Resurgente del magus la frusta passa da d4 a d6 e prende il tratto Acqua', async () => {
        await apriScheda(guerriero({ classId: getClassIdByName('Magus')!, classSpecializationId: 'resurgent-maelstrom', equipment: [arma('Whip')] }));
        await scheda('weapons');
        expect(carta().danni).toMatch(/^1d4/);
        expect(carta().tratti).not.toContain('Acqua');
        await apriOpzioni();
        await premi(campo('Arma improvvisata'));
        await salva();
        await ricarica();
        expect(carta().danni).toMatch(/^1d6/);
        expect(carta().tratti).toContain('Acqua');
        await apriOpzioni();
        expect(campo('Arma improvvisata').checked).toBe(true);
        await premi(campo('Arma improvvisata'));
        await salva();
        await ricarica();
        expect(carta().danni).toMatch(/^1d4/);
        expect(carta().tratti).not.toContain('Acqua');
    });

    it('Arma Grande: si paga la differenza (1 mo), pesa il doppio e rende maldestri (CA -1), senza altri vantaggi', async () => {
        await conSpada(5 * MO);
        const ca = () => Number(uno('.survival-ac').textContent!.match(/\d+/)![0]);
        const prima = ca();
        await apriOpzioni();
        await premi(campo('Arma Grande'));
        expect(compra().textContent).toContain('1 mo');
        await premi(compra());
        expect(ca()).toBe(prima - 1);
        await ricarica();
        expect(carta()).toMatchObject({ nome: "Spada d'Arme Grande", attacco: BASE.attacco, danni: BASE.danni });
        expect(ca()).toBe(prima - 1);
        await apriOpzioni();
        expect(campo('Arma Grande').checked).toBe(true);
        await premi(pulsante('Annulla', uno('.modal-actions')));
        expect(await borsa()).toBe(4 * MO);
        expect((await dettaglioNelloZaino()).volume).toBe('2');
    });

    it('Danno extra: 2d6 da fuoco si aggiunge, resta dopo la ricarica e si toglie con la X', async () => {
        await conSpada();
        await apriOpzioni();
        const extra = () => riga('Danno extra');
        await scrivi(uno<HTMLInputElement>('input', extra()), '2');
        const [dado, tipo] = tutti<HTMLSelectElement>('select', extra());
        await scrivi(dado, 'd6');
        await scrivi(tipo, 'fire');
        await premi(pulsante('Aggiungi', extra()));
        await salva();
        await ricarica();
        expect(carta().danni).toMatch(/^1d8\+4 tagliente.*2d6 fuoco$/);
        await apriOpzioni();
        await premi(uno('.remove-tag-btn', extra()));
        await salva();
        await ricarica();
        expect(carta()).toEqual(BASE);
    });

    it('Tratti aggiuntivi: con Agile gli attacchi dopo il primo prendono -4 e -8; tolto il tratto tornano -5 e -10', async () => {
        await conSpada();
        await apriOpzioni();
        await scrivi(uno<HTMLInputElement>('input', riga('Tratti aggiuntivi')), 'Agile');
        await premi(pulsante('Aggiungi', riga('Tratti aggiuntivi')));
        await salva();
        await ricarica();
        expect(carta().attacco).toBe('+9/+5/+1');
        expect([...carta().tratti].sort()).toEqual(['Agile', 'Versatile P']);
        await apriOpzioni();
        await premi(uno('.remove-tag-btn', riga('Tratti aggiuntivi')));
        await salva();
        await ricarica();
        expect(carta()).toEqual(BASE);
    });

    it("Livello dell'oggetto e Volume: si leggono nel dettaglio dello zaino; svuotati tornano quelli della spada (0 e 1)", async () => {
        await conSpada();
        await apriOpzioni();
        await scrivi(campo("Livello dell'oggetto"), '7');
        await scrivi(campo('Sovrascrivi Volume'), '3');
        await salva();
        await ricarica();
        await apriOpzioni();
        expect([campo("Livello dell'oggetto").value, campo('Sovrascrivi Volume').value]).toEqual(['7', '3']);
        await salva();
        expect(await dettaglioNelloZaino()).toEqual({ livello: '7', volume: '3' });

        // Rimpugnata dal dettaglio, i due campi si svuotano
        await premi(pulsante(/^Impugna/));
        await scheda('weapons');
        await apriOpzioni();
        await scrivi(campo("Livello dell'oggetto"), '');
        await scrivi(campo('Sovrascrivi Volume'), '');
        await salva();
        await ricarica();
        expect(await dettaglioNelloZaino()).toEqual({ livello: '0', volume: '1' });
    });

    it('piu\' campi insieme si sommano alle rune, e le rune comprate dopo non li cancellano', async () => {
        await conSpada(100 * MO);
        await apriOpzioni();
        await scrivi(campo('Bonus attacco'), '1');
        await scrivi(campo('Bonus danno'), '2');
        await scrivi(campo('Competenza forzata'), 'master');
        await salva();
        await apriOpzioni();
        await scrivi(campo('Runa di potenziamento'), '1');
        await scrivi(campo('Runa poderosa'), 'striking');
        await premi(compra());
        await ricarica();
        // 4 Forza + (6 + 1) maestro + 1 runa + 1 a mano; danni 4 Forza + 2 a mano
        expect(carta()).toMatchObject({ attacco: '+13/+8/+3', danni: '2d8+6 tagliente' });
        expect(await borsa()).toBe(0);
    });
});

describe('La carta dell\'arma', () => {
    it('la spunta della runa infuocata resta com\'e\' stata lasciata, anche dopo la ricarica', async () => {
        await conSpada(0, { runes: { potencyRune: 1, propertyRunes: ['flaming'] } } as Partial<EquippedItem>);
        const spunta = () => uno<HTMLInputElement>('.elemental-rune-toggle input');
        const iniziale = spunta().checked;
        await premi(spunta());
        await ricarica();
        expect(spunta().checked).toBe(!iniziale);
        await premi(spunta());
        await ricarica();
        expect(spunta().checked).toBe(iniziale);
    });

    it('riposta e reimpugnata, l\'arma tiene rune e campi manuali', async () => {
        await conSpada(0, { runes: { potencyRune: 1, strikingRune: 'striking' }, customization: { bonusAttack: 2 } } as Partial<EquippedItem>);
        const prima = carta();
        expect(prima).toMatchObject({ attacco: '+12/+7/+2', danni: '2d8+4 tagliente' });
        await premi('.stow-weapon-btn');
        expect(carte()).toHaveLength(0);
        await scheda('gear');
        await premi(conTesto('.gear-item .gear-name', 'Spada'));
        await premi(pulsante(/^Impugna/));
        await scheda('weapons');
        expect(carta()).toEqual(prima);
    });
});
