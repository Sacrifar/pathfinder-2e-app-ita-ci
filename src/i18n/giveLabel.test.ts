import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { en } from './en';
import { it as itDict } from './it';

describe('Etichetta «Aggiungi gratis» (SF2 UX-L6 S05, decisione D8)', () => {
    it('actions.give dice che aggiunge senza spendere oro, in IT e EN', () => {
        expect(itDict['actions.give']).toBe('Aggiungi gratis');
        expect(en['actions.give']).toBe('Add for free');
        expect(itDict['actions.giveHint']).toBeTruthy();
        expect(en['actions.giveHint']).toBeTruthy();
    });

    it('i modali opzioni (oggetto già posseduto) usano «Salva senza pagare»; «Aggiungi gratis» resta a EquipmentBrowser e al selettore armi', () => {
        expect(itDict['actions.saveFree']).toBe('Salva senza pagare');
        expect(en['actions.saveFree']).toBe('Save without paying');
        expect(itDict['actions.saveFreeHint']).toBe('Salva le modifiche senza spendere oro');
        expect(en['actions.saveFreeHint']).toBe('Save the changes without spending gold');
        for (const f of ['WeaponOptionsModal', 'ArmorOptionsModal', 'ShieldOptionsModal']) {
            const src = readFileSync(new URL(`../components/desktop/${f}.tsx`, import.meta.url), 'utf8');
            expect(src, f).toContain("t('actions.saveFree')");
            expect(src, f).not.toContain("t('actions.give");
        }
        for (const f of ['EquipmentBrowser', 'WeaponsPanel']) {
            const src = readFileSync(new URL(`../components/desktop/${f}.tsx`, import.meta.url), 'utf8');
            expect(src, f).toContain("t('actions.give')");
        }
    });

    it('nessun componente ripiega ancora sul vecchio «Give»/«Regala»', () => {
        const files = ['WeaponsPanel', 'WeaponOptionsModal', 'ArmorOptionsModal', 'ShieldOptionsModal', 'EquipmentBrowser'];
        for (const f of files) {
            const src = readFileSync(new URL(`../components/desktop/${f}.tsx`, import.meta.url), 'utf8');
            expect(src, f).not.toMatch(/\|\| 'Give/);
            expect(src, f).not.toContain('Regala');
        }
    });
});
