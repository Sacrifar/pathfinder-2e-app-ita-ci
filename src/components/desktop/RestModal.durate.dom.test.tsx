// @vitest-environment happy-dom
/** Riposo lungo e durate: ciò che ha un contatore o dura fino alle preparazioni giornaliere finisce, anche se messo in pausa dal telefono. */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { LanguageProvider } from '../../hooks/useLanguage';
import { createEmptyCharacter, type Buff, type Character } from '../../types/character';
import { RestModal } from './RestModal';
import { ancestries, classes } from '../../data';
import { getEffectByName } from '../../data/effectLibrary';
import { acceptAllyOffer } from '../../utils/allyEffects';
import type { ReceivedOffer } from '../../utils/allyOffers';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import { activateLibraryEffect } from '../../utils/compositionDuration';
import { createActiveEffect, defaultEffectChoices, defaultEffectRank } from '../../utils/effectInstances';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
vi.mock('../../hooks/useBackToClose', () => ({ useBackToClose: () => {} }));

let container: HTMLDivElement;
let root: Root;
const onUpdate = vi.fn<(c: Character) => void>();

beforeEach(() => {
    localStorage.clear();
    localStorage.setItem('pf2e-language', 'en');
    onUpdate.mockClear();
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
});
afterEach(() => {
    act(() => root.unmount());
    container.remove();
    localStorage.clear();
});

const longRest = async (c: Character) => {
    await act(async () => { root.render(<LanguageProvider><RestModal character={c} onClose={() => {}} onCharacterUpdate={onUpdate} initialTab="long" /></LanguageProvider>); });
    const btn = Array.from(container.querySelectorAll('button')).find(b => /Take Long Rest/i.test(b.textContent ?? '')) as HTMLButtonElement;
    await act(async () => { btn.click(); });
    return onUpdate.mock.calls[0][0];
};

const buff = (id: string, extra: Partial<Buff> = {}): Buff => ({ id, name: id, bonus: 1, type: 'status', selector: 'ac', ...extra });

describe('RestModal: bonus messi in pausa dal telefono (pausedBuffs)', () => {
    it('quelli a tempo o fino alle preparazioni giornaliere scadono come gli accesi; i permanenti restano', async () => {
        const after = await longRest({
            ...createEmptyCharacter(), id: 'pg-pausa',
            pausedBuffs: [buff('a-round', { duration: 10 }), buff('giornaliero', { expiry: 'daily' }), buff('permanente')],
        });
        expect(after.pausedBuffs?.map(b => b.id)).toEqual(['permanente']);
    });

    it('senza bonus in pausa il campo non compare', async () => {
        const after = await longRest({ ...createEmptyCharacter(), id: 'pg-senza-pausa' });
        expect(after.pausedBuffs ?? []).toEqual([]);
    });
});

describe('RestModal: effetti a tempo e offerte', () => {
    it('quelli che il riposo supera finiscono, con o senza contatore, e le offerte a round; quelli ricevuti restano', async () => {
        const bless = 'Gqy7K6FnbLtwGpud';
        const after = await longRest({
            ...createEmptyCharacter(), id: 'pg-effetti',
            activeEffects: [
                { id: 'minuti', effectId: bless, roundsRemaining: 10 },
                { id: 'fine-turno', effectId: bless, roundsRemaining: 1, expiry: 'turn-end' },
                { id: 'scritto', effectId: bless },
                { id: 'ricevuto', effectId: bless, roundsRemaining: 3, fromAlly: { uid: 'u', name: 'M', key: 'spell:bless' } },
                { id: 'giorni', effectId: getEffectByName('Temper Armament')!.id },
                { id: 'permanente', effectId: getEffectByName('Throne Card')!.id },
            ],
            manualAllyOffers: [{ key: 'spell:bless', rounds: 10 }],
        });
        expect(after.activeEffects?.map(e => e.id)).toEqual(['ricevuto', 'giorni', 'permanente']);
        expect(after.manualAllyOffers ?? []).toEqual([]);
    });
});

/** Ciò che la scheda salva dopo il riposo, senza altri ricalcoli */
describe('RestModal: i PF temporanei finiscono con gli effetti che il riposo supera', () => {
    const hero = () => recalculateCharacter({
        ...createEmptyCharacter(), id: 'pg-pf', level: 8,
        classId: classes.find(c => c.name === 'Fighter')!.id, ancestryId: ancestries.find(a => a.name === 'Human')!.id,
    } as Character);
    const on = (name: string) => {
        const def = getEffectByName(name)!;
        return recalculateCharacter(activateLibraryEffect(hero(), createActiveEffect(def, 'card', { rank: defaultEffectRank(def), choices: defaultEffectChoices(def) })));
    };

    it.each(['Cat Nap', 'False Vitality', 'Heroes\' Call', 'Stalwart\'s Ring', 'Immortal Bastion'])('%s', async name => {
        const before = on(name);
        expect(before.hitPoints.temporary).toBeGreaterThan(0);
        const after = await longRest(before);
        expect(after.activeEffects ?? []).toEqual([]);
        expect(after.hitPoints.temporary).toBe(0);
    });

    it('si spengono anche le spunte che durano fino al turno successivo (Intensificare la Vulnerabilità)', async () => {
        const after = await longRest({ ...hero(), activeToggles: ['implement-held', 'self:effect:intensify-weapon'] });
        expect(after.activeToggles).toEqual(['implement-held']);
    });

    it('i PF temporanei scritti a mano restano', async () => {
        const after = await longRest({ ...hero(), hitPoints: { ...hero().hitPoints, temporary: 7 } });
        expect(after.hitPoints.temporary).toBe(7);
    });

    it('quelli dell\'aura del Legno se ne vanno anche se l\'aura resta accesa', async () => {
        const offer = { key: 'aura:kineticist:wood-aura-junction', kind: 'aura', rank: 3, fromUid: 'u-kin', fromName: 'Kin' } as ReceivedOffer;
        const before = recalculateCharacter(acceptAllyOffer(hero(), offer));
        expect(before.hitPoints.temporary).toBe(3);
        const after = await longRest(before);
        expect(after.activeEffects).toHaveLength(1);
        expect(after.hitPoints.temporary).toBe(0);
    });
});
