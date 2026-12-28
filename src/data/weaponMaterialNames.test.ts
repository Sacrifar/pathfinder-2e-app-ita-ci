import { describe, expect, it } from 'vitest';
import { ALL_MATERIALS } from './weaponMaterials';
import { it as itDictionary } from '../i18n/it';
import equipmentIt from './i18n/equipment.it.json';

/* QA E1-7: «Cold Iron» nelle Opzioni di armatura e scudo diventava «Freddo» (il tipo di danno), mentre il resto della scheda
 * scrive «Ferro freddo». I nomi dei materiali sono scritti a mano in weaponMaterials.ts: qui si confrontano con le altre fonti. */

const dictionary = itDictionary as Record<string, string>;
const itemNames = (equipmentIt as { names: Record<string, string> }).names;
const materials = Object.values(ALL_MATERIALS).filter(m => m.id !== 'none');

describe('nomi italiani dei materiali', () => {
    it('nessun materiale si chiama come un tipo di danno che non è lui', () => {
        const damage = Object.entries(dictionary).filter(([key]) => key.startsWith('damage.'));
        expect(damage.length).toBeGreaterThan(20);
        const clashes = materials.flatMap(m => damage
            .filter(([key, label]) => key !== `damage.${m.id}` && label.toLowerCase() === (m.nameIt ?? '').toLowerCase())
            .map(([key]) => `${m.id}: «${m.nameIt}» è ${key}`));
        expect(clashes).toEqual([]);
    });

    it('ogni materiale ha un nome italiano', () => {
        expect(materials.filter(m => !m.nameIt).map(m => m.id)).toEqual([]);
    });

    it('il nome sta nei nomi italiani dei suoi oggetti (pezzo, lingotto, ramo, scheggia)', () => {
        const checked: string[] = [];
        const wrong: string[] = [];
        for (const m of materials) {
            for (const form of ['Chunk', 'Ingot', 'Branch', 'Shard']) {
                const translated = itemNames[`${m.name} ${form}`];
                if (!translated) continue;
                checked.push(m.id);
                if (!translated.toLowerCase().includes((m.nameIt ?? '').toLowerCase())) {
                    wrong.push(`${m.id}: «${m.nameIt}» ma l'oggetto è «${translated}»`);
                }
            }
        }
        expect(new Set(checked).size).toBeGreaterThanOrEqual(10);
        expect(checked).toContain('coldIron');
        expect(wrong).toEqual([]);
    });

    it('il nome è quello del dizionario della scheda («materials.*» e «damage.*» dello stesso materiale)', () => {
        const wrong = materials.flatMap(m => [`materials.${m.id}`, `damage.${m.id}`]
            .filter(key => dictionary[key] && dictionary[key].toLowerCase() !== (m.nameIt ?? '').toLowerCase())
            .map(key => `${m.id}: «${m.nameIt}» ma ${key} = «${dictionary[key]}»`));
        expect(wrong).toEqual([]);
    });

    it('Ferro Freddo', () => {
        expect(ALL_MATERIALS.coldIron.nameIt).toBe('Ferro Freddo');
    });

    // decisione dell'utente 2026-11-27
    it('Abisio e Mitral, nel materiale, nel dizionario e negli oggetti', () => {
        expect(ALL_MATERIALS.abysium.nameIt).toBe('Abisio');
        expect(['Chunk', 'Ingot', 'Powder'].map(form => itemNames[`Abysium ${form}`]))
            .toEqual(['Frammento di Abisio', 'Lingotto di Abisio', 'Polvere di Abisio']);
        expect(ALL_MATERIALS.mithral.nameIt).toBe('Mitral');
        expect(dictionary['materials.mithral']).toBe('Mitral');
        expect(['Waffle Iron (Mithral)', 'Waffle Iron (High-grade Mithral)'].filter(key => !itemNames[key].includes('Mitral'))).toEqual([]);
    });
});
