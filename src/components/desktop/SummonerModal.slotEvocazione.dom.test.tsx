// @vitest-environment happy-dom
/** Il menu dello slot sacrificato di Master Summoner non dipende dall'eidolon: compare anche prima di averlo scelto. */
import { afterEach, describe, expect, it } from 'vitest';
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { LanguageProvider } from '../../hooks/useLanguage';
import type { Character } from '../../types/character';
import { buildQaFixture, type QaSpec } from '../../utils/__fixtures__/qaFixtureBuilder';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import { getSpecializationsForClass } from '../../data/classSpecializations';
import { getClassIdByName } from '../../data/classMetadata';
import { updateSpellSlotsForLevel } from '../../utils/spellcastingInitializer';
import { getEidolonType } from '../../utils/summonerEidolon';
import { SummonerModal } from './SummonerModal';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
afterEach(() => { document.body.innerHTML = ''; localStorage.clear(); });

const summoner = (extra: Partial<QaSpec> = {}): Character => buildQaFixture({
    file: 'test-evocatore-menu', no: 998, name: 'Evocatore menu', cls: 'Summoner', level: 7, classKey: 'cha',
    spells: { known: ['Summon Animal'] }, feats: [{ feat: 'Master Summoner', level: 6 }], ...extra,
});

const withEidolon = (c: Character): Character => {
    const dragon = getSpecializationsForClass(c.classId).flatMap(type => type.options).find(o => o.name === 'Dragon Eidolon')!;
    return recalculateCharacter({ ...c, classSpecializationId: dragon.id });
};

/** Menu della Panoramica con la voce «Nessuno» (lo slot sacrificato) */
async function rankSelects(character: Character, onUpdate: (c: Character) => void = () => {}): Promise<HTMLSelectElement[]> {
    localStorage.setItem('pf2e-language', 'it');
    document.body.innerHTML = '';
    const root = createRoot(document.body.appendChild(document.createElement('div')));
    await act(async () => { root.render(<LanguageProvider><SummonerModal isOpen onClose={() => {}} character={character} onCharacterUpdate={onUpdate} /></LanguageProvider>); });
    return [...document.querySelectorAll<HTMLSelectElement>('select')]
        .filter(s => s.closest('label')?.textContent?.startsWith('Convocatore Maestro: rango dello slot sacrificato'));
}

describe('finestra dell\'Evocatore: slot sacrificato di Evocatore Maestro', () => {
    it('senza eidolon il menu c\'è, e la scelta crea davvero gli slot d\'evocazione', async () => {
        const c = summoner();
        expect(getEidolonType(c)).toBeUndefined();
        const updates: Character[] = [];
        const selects = await rankSelects(c, next => updates.push(next));
        expect(selects).toHaveLength(1);
        await act(async () => {
            selects[0].value = '4';
            selects[0].dispatchEvent(new Event('change', { bubbles: true }));
        });
        expect(updates[0].spellcasting!.restrictedSlots).toMatchObject([{ source: 'master-summoner', rank: 4, max: 2 }]);
        expect(updates[0].spellcasting!.spellSlots[4].max).toBe(0);
    });

    it('con l\'eidolon il menu resta uno solo, dentro il riquadro dell\'eidolon', async () => {
        const c = withEidolon(summoner());
        expect(getEidolonType(c)).toBeDefined();
        const selects = await rankSelects(c);
        expect(selects).toHaveLength(1);
        expect(selects[0].closest('.eidolon-display')!.querySelector('.subsection-title')).not.toBeNull();
    });

    const options = (select: HTMLSelectElement) => [...select.options].map(o => o.value);
    /** Come il cambio di livello della scheda: slot ricostruiti e ricalcolo */
    const atLevel = (c: Character, level: number) => recalculateCharacter(updateSpellSlotsForLevel({ ...c, level }));

    it('offre solo i ranghi con slot a questo livello, compreso quello sacrificato', async () => {
        const c = summoner({ patch: { masterSummonerRank: 4 } });
        expect(c.spellcasting!.spellSlots[4].max).toBe(0);
        const [select] = await rankSelects(c);
        expect(options(select)).toEqual(['0', '1', '2', '3', '4']);
        expect(select.value).toBe('4');
    });

    it('sceso di livello, il rango salvato resta (non disponibile) e non produce slot; risalendo torna', async () => {
        const high = atLevel(summoner({ level: 20, patch: { masterSummonerRank: 9 } }), 20);
        const low = atLevel(high, 14);
        expect(low.masterSummonerRank).toBe(9);
        expect(low.spellcasting!.restrictedSlots).toBeUndefined();
        const [select] = await rankSelects(low);
        expect(options(select)).toEqual(['0', '1', '2', '3', '4', '5', '6', '7', '9']);
        expect(select.value).toBe('9');
        expect(select.selectedOptions[0].disabled).toBe(true);
        expect(select.selectedOptions[0].textContent).toBe('9 (nessuno slot a questo livello)');
        expect(atLevel(low, 20).spellcasting!.restrictedSlots).toMatchObject([{ source: 'master-summoner', rank: 9, max: 2 }]);
    });

    it('Evocatore come seconda classe: i ranghi sono quelli dell\'Evocatore, non della prima classe', async () => {
        const c = summoner({
            cls: 'Fighter', spells: undefined,
            patch: { secondaryClassId: getClassIdByName('Summoner')!, variantRules: { dualClass: true } as Character['variantRules'] },
        });
        const [select] = await rankSelects(c);
        expect(options(select)).toEqual(['0', '1', '2', '3', '4']);
    });

    it('senza il talento non c\'è né il menu né il riquadro vuoto', async () => {
        expect(await rankSelects(summoner({ feats: [] }))).toHaveLength(0);
        expect(document.querySelector('.eidolon-display')).toBeNull();
    });
});
