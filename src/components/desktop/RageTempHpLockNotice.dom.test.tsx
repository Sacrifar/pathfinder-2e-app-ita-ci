// @vitest-environment happy-dom
/**
 * Avviso accanto al tasto Furia dopo una Furia: quanto manca ai PF temporanei, «è passato», Furia con Secondo Respiro.
 * Pragma valido solo per questo file (vitest.config.ts: node).
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, useState } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { it as italian } from '../../i18n/it';
import { createEmptyCharacter, type Character } from '../../types/character';
import { getClassIdByName } from '../../data/classSpecializations';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import { startRaging, stopRaging } from '../../utils/barbarianRage';
import { RageToggle } from './RageToggle';
import { ArchetypeRageNotice } from './RageTempHpLockNotice';
import { SituationalEffectsPanel } from './SituationalEffectsPanel';

vi.mock('../../hooks/useLanguage', () => ({
    useLanguage: () => ({ t: (k: string) => italian[k] ?? k, language: 'it' }),
    useLocalizedName: () => (x: { name: string }) => x.name,
}));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;
let sheet: Character;

function Sheet({ start }: { start: Character }) {
    const [character, setCharacter] = useState(start);
    sheet = character;
    return <RageToggle character={character} onCharacterUpdate={next => setCharacter(recalculateCharacter(next))} />;
}

const after = (level: number, feats: Character['feats'] = []) => recalculateCharacter(stopRaging(startRaging(recalculateCharacter({
    ...createEmptyCharacter(), level, classId: getClassIdByName('Barbarian')!, classSpecializationId: 'instinct_fury', feats,
}))));
const button = (label: string) => Array.from(container.querySelectorAll('button')).find(b => b.textContent === label);
const press = (label: string) => act(async () => { button(label)!.click(); });
const open = (start: Character) => act(async () => { root.render(<Sheet start={start} />); });
const notice = () => container.querySelector('.rage-hp-lock')?.textContent ?? '';

describe('avviso dei PF temporanei dopo la Furia', () => {
    beforeEach(() => {
        container = document.createElement('div');
        document.body.appendChild(container);
        root = createRoot(container);
    });
    afterEach(async () => {
        await act(async () => { root.unmount(); });
        container.remove();
        vi.restoreAllMocks();
    });

    for (const [temporary, replace] of [[17, false], [14, true], [12, true]] as const) {
        it('Superstizione con ' + temporary + ' PF temporanei e scelta ' + replace, async () => {
            const confirm = vi.spyOn(window, 'confirm').mockReturnValue(replace);
            const c = after(11);
            await open({ ...c, rageTempHpLock: undefined, classSpecializationId: 'instinct_superstition',
                abilityScores: { ...c.abilityScores, con: 16 }, hitPoints: { ...c.hitPoints, current: 5, temporary } });
            await press('Entra in Furia');
            expect(confirm).toHaveBeenCalledTimes(temporary >= 14 ? 1 : 0);
            if (temporary >= 14) expect(confirm.mock.calls[0][0]).toContain('14 PF temporanei');
            expect(sheet.hitPoints).toMatchObject({ current: replace ? 19 : 5, temporary: replace ? 14 : 17 });
            expect(sheet.rageHealingRounds).toBe(replace ? 100 : undefined);
        });
    }

    it('dice quanti round mancano; «È passato 1 minuto» lo toglie', async () => {
        await open(after(8));
        expect(notice()).toContain('Niente PF temporanei dalla Furia: deve passare 1 minuto dall\'ultima (round rimasti: 10).');
        expect(button('Furia con Secondo Respiro')).toBeUndefined();
        await press('È passato 1 minuto');
        expect(notice()).toBe('');
    });

    it('un minuto ripristina i PF temporanei ma non la cura di Superstizione', async () => {
        await open({ ...after(11), classSpecializationId: 'instinct_superstition', rageHealingRounds: 100 });
        await press('È passato 1 minuto');
        expect(sheet.rageTempHpLock).toBeUndefined();
        expect(sheet.rageHealingRounds).toBe(100);
        await press('Sono passati 10 minuti dalla cura della Furia');
        expect(sheet.rageHealingRounds).toBeUndefined();
    });

    it('al 17° parla di un turno intero', async () => {
        await open(after(17));
        expect(notice()).toContain('serve un turno intero senza Furia');
        expect(button('È passato un turno intero')).toBeDefined();
    });

    it('Furia entrata durante l\'attesa: dice perché non dà PF temporanei', async () => {
        await open(after(8));
        await press('Entra in Furia');
        expect(sheet.hitPoints.temporary ?? 0).toBe(0);
        expect(notice()).toBe(italian['barbarian.rageNoTempHp']);
    });

    it('da Privi di Sensi: tasto spento, con il motivo', async () => {
        await open(recalculateCharacter({ ...after(8), conditions: [{ id: 'unconscious' }] }));
        expect(button('Entra in Furia')!.disabled).toBe(true);
        expect(notice()).toBe(italian['barbarian.rageKnockedOut']);
    });

    it('da Affaticato: tasto spento col motivo, e niente Secondo Respiro', async () => {
        const tired = after(8, [{ featId: 'second-wind', level: 2, source: 'class' }]);
        await open(recalculateCharacter({ ...tired, conditions: [{ id: 'fatigued' }] }));
        expect(button('Entra in Furia')!.disabled).toBe(true);
        expect(button('Furia con Secondo Respiro')).toBeUndefined();
        expect(notice()).toBe('Sei Affaticato: non puoi entrare in Furia.');
    });

    // Con la Dedizione il tasto è la spunta «Furia» del pannello situazionale
    it('pannello situazionale: da Affaticato la spunta «Furia» è spenta, col motivo', async () => {
        const dedicated = recalculateCharacter({
            ...createEmptyCharacter(), level: 8, classId: getClassIdByName('Fighter')!,
            feats: [{ featId: 'barbarian-dedication', level: 2, source: 'class' as const }],
        });
        const rageRow = () => Array.from(container.querySelectorAll('.situational-group'))
            .find(g => g.querySelector('strong')?.textContent === italian['situational.situation.self:effect:rage'])!;
        await act(async () => { root.render(<SituationalEffectsPanel character={dedicated} onCharacterUpdate={() => {}} />); });
        expect(rageRow().querySelector('input')!.disabled).toBe(false);
        await act(async () => { root.render(<SituationalEffectsPanel character={recalculateCharacter({ ...dedicated, conditions: [{ id: 'fatigued' }] })} onCharacterUpdate={() => {}} />); });
        expect(rageRow().querySelector('input')!.disabled).toBe(true);
        expect(rageRow().textContent).toContain('Sei Affaticato: non puoi entrare in Furia.');
    });

    // La Furia della Dedizione si accende nel pannello situazionale: nelle Azioni solo l'avviso, senza un secondo tasto
    it('Dedizione del Barbaro: avviso e «È passato 1 minuto», nessun tasto Furia; senza Furia né attesa, niente', async () => {
        const dedicated = recalculateCharacter({
            ...createEmptyCharacter(), level: 8, classId: getClassIdByName('Fighter')!,
            feats: [{ featId: 'barbarian-dedication', level: 2, source: 'class' as const }],
        });
        function Actions({ start }: { start: Character }) {
            const [character, setCharacter] = useState(start);
            return <ArchetypeRageNotice character={character} onCharacterUpdate={next => setCharacter(recalculateCharacter(next))} />;
        }
        await act(async () => { root.render(<Actions start={recalculateCharacter(stopRaging(startRaging(dedicated)))} />); });
        expect(notice()).toContain('deve passare 1 minuto');
        expect(button('Entra in Furia')).toBeUndefined();
        await press('È passato 1 minuto');
        expect(container.innerHTML).toBe('');
    });

    it('con Secondo Respiro: la Furia ridà i PF e ricorda che si finisce Affaticati', async () => {
        await open(after(8, [{ featId: 'second-wind', level: 2, source: 'class' }]));
        await press('Furia con Secondo Respiro');
        expect(sheet.hitPoints.temporary).toBeGreaterThan(0);
        expect(notice()).toBe(italian['barbarian.secondWindActive']);
    });
});
