// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('firebase/firestore', async () => (await import('../services/firestoreFintoTestUtils')).moduloFirestore);
vi.mock('firebase/auth', async () => (await import('../services/firestoreFintoTestUtils')).moduloAuth);
vi.mock('../services/firebase', async () => (await import('../services/firestoreFintoTestUtils')).moduloFirebase);

import { ancestries, getArmor, getGear, getShields, getWeapons, heritages } from '../data';
import { buildGearEquipmentItem } from '../utils/sheetCharacterActions';
import { importCharacterFromJSON } from '../utils/characterExport';
import { SHEET_MOBILE_MEDIA_QUERY } from '../hooks/useMediaQuery';
import { ELEMENTAL_SCHOOL_ID } from '../utils/wizardArcaneSchool';
import { personaggio } from './personaggioTestUtils';
import { apriScheda, chiudiPagina, conTesto, guerriero, premi, preparaPagina, pulsante, riapri, salvato, scheda, scrivi, tutti, uno } from './schedaVeraTestUtils';

const oggetto = (name: string) => buildGearEquipmentItem(getGear().find(g => g.name === name)!);

afterEach(chiudiPagina);

for (const mobile of [false, true]) describe(mobile ? 'Telefono' : 'Computer', () => {
    beforeEach(() => {
        preparaPagina();
        vi.spyOn(console, 'log').mockImplementation(() => undefined);
        if (mobile) {
            const match = window.matchMedia.bind(window);
            vi.spyOn(window, 'matchMedia').mockImplementation(q => match(q === SHEET_MOBILE_MEDIA_QUERY ? 'screen' : q));
        }
    });

    const riga = (id: string, testo: string) => mobile ? conTesto('button.mobile-build-choice', testo) : uno(`[data-testid="plan-${id}"]`);
    async function apri(sezione: 'gear' | 'build') {
        if (mobile) {
            await premi(pulsante('Altro'));
            await premi(pulsante(sezione === 'build' ? 'Creazione e livelli' : 'Equipaggiamento'));
        } else if (sezione === 'gear') await scheda('gear');
    }

    it('riconfermare Umano conserva Umano Abile e la sua abilità anche alla riapertura', async () => {
        const ancestryId = ancestries.find(a => a.name === 'Human')!.id;
        const heritageId = heritages.find(h => h.name === 'Skilled Human')!.id;
        await apriScheda(guerriero({ ancestryId, heritageId, heritageSkillChoice: 'stealth' }));
        await apri('build');
        const controlla = () => {
            expect(riga('heritage', 'Lignaggio').textContent).toContain('Umano Abile');
            expect(salvato()).toMatchObject({ heritageId, heritageSkillChoice: 'stealth' });
        };
        controlla();
        await premi(riga('ancestry', 'Stirpe'));
        await premi('.ancestry-browser .modal-btn-primary');
        controlla();
        await riapri();
        controlla();
        await premi(riga('ancestry', 'Stirpe'));
        await premi(`[data-testid="ancestry-${ancestries.find(a => a.name === 'Elf')!.id}"]`);
        await premi('.ancestry-browser .modal-btn-primary');
        expect(salvato().heritageId).toBeFalsy();
        expect(salvato().heritageSkillChoice).toBeUndefined();
    });

    it('riconfermare la Scuola Elementale conserva il Fuoco', async () => {
        await apriScheda(personaggio('Wizard', { classSpecializationId: ELEMENTAL_SCHOOL_ID, wizardElement: 'fire' }));
        await apri('build');
        expect(riga('wizard-element', 'Fuoco').textContent).toContain('Fuoco');
        await premi(riga('wizard-school', 'Scuola Elementale'));
        await premi('.plan-choice-modal .modal-btn-primary');
        expect(salvato().wizardElement).toBe('fire');
        await riapri();
        expect(riga('wizard-element', 'Fuoco').textContent).toContain('Fuoco');
    });

    it('compra il Sacco e lo ritrova fra i contenitori con capienza 8', async () => {
        await apriScheda(guerriero({ currency: { gp: 1, sp: 0, cp: 0, pp: 0 } }));
        await apri('gear');
        await premi('.gear-panel .header-btn');
        await scrivi(uno('.search-bar input'), 'Sacco');
        await premi(tutti('.equipment-item-name').find(e => e.textContent === 'Sacco')!);
        await premi('.buy-btn');
        expect(tutti('.container-capacity').map(e => e.textContent)).toEqual(Array(5).fill('0/8'));
        expect(uno('.bulk-value').textContent).toMatch(/^5 L /);
        expect(salvato().currency).toMatchObject({ gp: 0, sp: 9, cp: 9 });
        await riapri();
        if (!mobile) await scheda('gear');
        expect(tutti('.container-name').map(e => e.textContent)).toEqual(['Sacco', 'Sacco · 2', 'Sacco · 3', 'Sacco · 4', 'Sacco · 5']);
    }, 20000);

    it('compra dieci Frecce per 1 ma e ne conserva nove dopo averne tolta una', async () => {
        await apriScheda(guerriero({ currency: { gp: 0, sp: 1, cp: 0, pp: 0 } }));
        await apri('gear');
        await premi('.gear-panel .header-btn');
        await scrivi(uno('.search-bar input'), 'Frecce');
        await premi(tutti('.equipment-item-name').find(e => e.textContent === 'Frecce')!);
        await premi('.buy-btn');
        expect(uno('.quantity-value').textContent).toBe('10');
        expect(salvato().currency.sp).toBe(0);
        expect(uno('.bulk-value').textContent).toMatch(/^L /);
        await premi('.quantity-btn.minus');
        await riapri();
        if (!mobile) await scheda('gear');
        expect(uno('.quantity-value').textContent).toBe('9');
        expect(uno('.bulk-value').textContent).toMatch(/^0 /);
        expect(uno('.gear-bulk').textContent).toBe('-');
    }, 20000);

    it('indica il volume della Scala nello Zaino interno e segnala lo sforamento senza spostare nulla', async () => {
        const outer = { ...oggetto('Backpack'), worn: true };
        const inner = { ...oggetto('Backpack'), containerId: outer.instanceId };
        const ladder = { ...oggetto('Ladder (10-foot)'), containerId: inner.instanceId };
        await apriScheda(guerriero({ equipment: [outer, inner, ladder] }));
        await apri('gear');
        expect(tutti('.container-capacity').map(e => e.textContent)).toEqual(['3; 1 L/4', '3/4']);
        expect(uno('.bulk-value').textContent).toMatch(/^1; 1 L /);
        await premi(tutti('.container-info')[1]);
        await premi('.container-contents .quantity-btn.plus');
        await riapri();
        if (!mobile) await scheda('gear');
        expect(tutti('.over-capacity').map(e => e.textContent)).toEqual(['6; 1 L/4', '6/4']);
        expect(salvato().equipment.map(e => e.containerId)).toEqual([undefined, outer.instanceId, inner.instanceId]);
    });

    it('due Zaini indossati ignorano in tutto 2 di Volume', async () => {
        const equipment = [1, 2].flatMap(() => {
            const pack = { ...oggetto('Backpack'), worn: true };
            return [pack, { ...oggetto('Ladder (10-foot)'), containerId: pack.instanceId }];
        });
        await apriScheda(guerriero({ equipment }));
        await apri('gear');
        expect(uno('.bulk-value').textContent).toMatch(/^4 /);
    });

    it('il contenuto del vecchio Sacco di Gatti torna disponibile e i dardi hanno i tasti quantità', async () => {
        const bag = { ...oggetto('Bag of Cats'), isContainer: true, capacity: 4 };
        const bolts = { ...oggetto('Backpack Ballista Bolts'), quantity: 10, containerId: bag.instanceId };
        await apriScheda(guerriero({ equipment: [bag, bolts] }));
        await apri('gear');
        expect(tutti('.container-info')).toHaveLength(0);
        expect(tutti('[id$="-ready"] .quantity-value').map(e => e.textContent)).toEqual(['1', '10']);
        expect(salvato().equipment[1].containerId).toBeUndefined();
    });

    it('il Kit dell’Avventuriero già salvato a zero pesa 1', async () => {
        await apriScheda(guerriero({ equipment: [{ ...oggetto("Adventurer's Pack"), bulk: 0 }] }));
        await apri('gear');
        expect(uno('.gear-bulk').textContent).toBe('1');
        expect(uno('.bulk-value').textContent).toMatch(/^1 /);
    });

    it('riapre un Sacco vecchio con la Corda, anche importando il JSON', async () => {
        const sacco = { ...oggetto('Sack'), quantity: 1, isContainer: false, capacity: undefined };
        const pg = guerriero({ equipment: [sacco, { ...oggetto('Rope'), containerId: sacco.instanceId }] });
        const c = mobile ? await importCharacterFromJSON(new File([JSON.stringify(pg)], 'pg.json')) : pg;
        await apriScheda(c);
        await apri('gear');
        expect(tutti('.container-capacity').map(e => e.textContent)).toEqual(['L/8']);
        expect(salvato().equipment[1].containerId).toBe(sacco.instanceId);
        expect(salvato().equipment[0]).toMatchObject({ isContainer: true, capacity: 8 });
    });

    it('divide tre Sacchi senza cambiare la data e vende solo la seconda copia', async () => {
        const sack = { ...oggetto('Sack'), quantity: 3, isContainer: false };
        const updatedAt = '2024-01-02T00:00:00.000Z';
        await apriScheda(guerriero({ updatedAt, equipment: [sack, { ...oggetto('Rope'), containerId: sack.id }] }));
        await apri('gear');
        expect(tutti('.container-capacity').map(e => e.textContent)).toEqual(['L/8', '0/8', '0/8']);
        const ids = salvato().equipment.filter(e => e.id === sack.id).map(e => e.instanceId!);
        expect(salvato().updatedAt).toBe(updatedAt);
        await premi('.gear-sell-toggle');
        const select = uno<HTMLSelectElement>('.gear-sell-add select');
        expect(select.querySelector(`option[value="${ids[1]}"]`)?.textContent).toContain('Sacco · 2');
        await scrivi(select, ids[1]);
        await premi('.gear-sell-add button');
        await scrivi(uno<HTMLSelectElement>('.gear-sell-line-controls select'), 'full');
        await premi(pulsante('Vendi', uno('.gear-sell-section')));
        await riapri();
        expect(salvato().equipment.filter(e => e.id === sack.id).map(e => e.instanceId)).toEqual([ids[0], ids[2]]);
        expect(salvato().currency.cp).toBe(0); // 1/5 mr a prezzo pieno, arrotondato per difetto
    });

    it('mostra ×51 e chiede quante copie eliminare prima di liberare il contenuto', async () => {
        const pack = { ...oggetto('Backpack'), quantity: 51 };
        await apriScheda(guerriero({ equipment: [pack, { ...oggetto('Rope'), containerId: pack.instanceId }] }));
        await apri('gear');
        expect(uno('.gear-name').textContent).toContain('×51');
        expect(uno('.container-name').textContent).toContain('×51');
        const confirm = vi.fn(() => false);
        vi.stubGlobal('confirm', confirm);
        await premi('.container-delete-btn');
        expect(confirm).toHaveBeenCalledWith(expect.stringMatching(/51 contenitori.*inventario/));
        expect(salvato().equipment[0].quantity).toBe(51);
        confirm.mockReturnValue(true);
        await premi('.container-delete-btn');
        expect(salvato().equipment.map(e => e.containerId)).toEqual([undefined]);
    });

    it('investire dal Baule sposta la tasca e cambia il Volume anche dopo la riapertura', async () => {
        const chest = oggetto('Chest');
        const pouch = { ...oggetto("Pathfinder's Pouch"), containerId: chest.instanceId };
        await apriScheda(guerriero({ equipment: [chest, pouch] }));
        await apri('gear');
        expect(uno('.container-capacity').textContent).toBe('L/8');
        await premi('.container-info');
        await premi('.container-contents .invest-toggle-btn');
        const verifica = () => {
            expect(uno('.container-capacity').textContent).toBe('0/8');
            expect(uno('[id$="-worn"] .gear-bulk').textContent).toBe('-');
            expect(tutti('.invest-toggle-btn')).toHaveLength(1);
            expect(salvato().equipment[1].containerId).toBeUndefined();
        };
        verifica();
        await riapri();
        if (!mobile) await scheda('gear');
        verifica();
        await premi('.invest-toggle-btn');
        expect(salvato().equipment[1].containerId).toBeUndefined();
        expect(uno('[id$="-ready"] .invest-toggle-btn').getAttribute('aria-pressed')).toBe('false');
    });

    it('anche Investi nelle opzioni incantesimo estrae dal Baule', async () => {
        const chest = oggetto('Chest');
        const item = { ...oggetto('Gate Attenuator'), containerId: chest.instanceId };
        await apriScheda(guerriero({ equipment: [chest, item] }));
        await apri('gear');
        await premi('.container-info');
        await premi('.container-contents .gear-item');
        await premi('.investment-notice button');
        expect(salvato().equipment[1].invested).toBe(true);
        expect(salvato().equipment[1].containerId).toBeUndefined();
        expect(tutti('.container-contents .gear-item')).toHaveLength(0);
    });

    it('equipaggia armatura e scudo e impugna la spada dal Baule', async () => {
        const chest = oggetto('Chest');
        const items = [getArmor().find(a => a.name === 'Leather Armor')!, getShields().find(s => s.name === 'Steel Shield')!,
            getWeapons().find(w => w.name === 'Longsword')!].map(({ id, name, bulk }) => ({ id, name, bulk, instanceId: name, containerId: chest.instanceId }));
        await apriScheda(guerriero({ equipment: [chest, ...items] }));
        await apri('gear');
        await premi('.container-info');
        for (const item of items) {
            await premi('.container-contents .gear-item');
            await premi('.modal-actions-gear .restore-btn');
            expect(salvato().equipment.find(e => e.id === item.id)!.containerId).toBeUndefined();
        }
        expect(uno('.container-capacity').textContent).toBe('0/8');
        expect(salvato()).toMatchObject({ equippedArmor: items[0].id, equippedShield: items[1].id });
        expect(salvato().equipment[3].wielded).toBeTruthy();
        await premi(tutti('[id$="-worn"] .gear-item')[1]);
        await scrivi(uno('.item-carry-position select'), 'container:' + chest.instanceId);
        expect(salvato().equippedShield).toBeUndefined();
        await riapri();
        expect(salvato().equipment[2].containerId).toBe(chest.instanceId);
    });

    it('lo Zaino passa da L a zero indossato e a L riposto nel Baule', async () => {
        const baule = oggetto('Chest');
        await apriScheda(guerriero({ equipment: [oggetto('Backpack'), baule] }));
        await apri('gear');
        const volume = () => uno('.gear-bulk', conTesto('.gear-item', 'Zaino')).textContent;
        expect(volume()).toBe('L');
        await premi(conTesto('.gear-item', 'Zaino'));
        await scrivi(uno('.item-carry-position select'), 'worn');
        expect(volume()).toBe('-');
        await scrivi(uno('.item-carry-position select'), 'container:' + baule.instanceId);
        expect(uno('.item-bulk').textContent).toContain('Volume: L');
        expect(tutti('.container-capacity').map(e => e.textContent)).toContain('L/8');
    });

    for (const lingua of mobile ? ['it'] : ['it', 'en']) for (const n of [0, 1, 2]) it(`elimina il contenitore con ${n} oggetti solo dopo la conferma (${lingua})`, async () => {
        localStorage.setItem('pf2e-language', lingua);
        const zaino = oggetto('Backpack');
        const figli = Array.from({ length: mobile && n ? 1 : n }, () => ({ ...oggetto('Torch'), quantity: mobile ? n : 1, containerId: zaino.instanceId }));
        await apriScheda(guerriero({ equipment: [zaino, ...figli] }));
        await apri('gear');
        const conferma = vi.fn(() => false);
        vi.stubGlobal('confirm', conferma);
        await premi('.container-delete-btn');
        expect(conferma).toHaveBeenCalledWith(lingua === 'en' ? [
            'Delete this container?',
            'Delete this container? The item inside will return to your inventory.',
            'Delete this container? The 2 items inside will return to your inventory.',
        ][n] : [
            'Eliminare questo contenitore?',
            'Eliminare questo contenitore? L’unico oggetto al suo interno tornerà nell’inventario.',
            'Eliminare questo contenitore? I 2 oggetti al suo interno torneranno nell’inventario.',
        ][n]);
        expect(salvato().equipment).toHaveLength(figli.length + 1);
        conferma.mockReturnValue(true);
        await premi('.container-delete-btn');
        expect(salvato().equipment.map(e => e.containerId)).toEqual(Array(figli.length).fill(undefined));
        expect(salvato().equipment.map(e => e.quantity)).toEqual(figli.map(e => e.quantity));
    });
});
