import { act } from 'react';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { createGMMonster, type GMMonster } from '../../data/gmMonsters';
import { en } from '../../i18n/en';
import * as languageModule from '../../hooks/useLanguage';
import * as diceRollerModule from '../../hooks/useDiceRoller';
import * as gmSessionModule from '../../services/gmSession';
import { GMMonsterStatBlock } from './GMMonsterStatBlock';
import { mountFake, type FakeNode, type FakeRoot } from '../../hooks/fakeReactRoot';
import type { DiceRoll } from '../../types/dice';
import type { StatsOp } from '../../services/gmCombatantStats';

/* F6 L17-6b (revisione). Il dado di ricarica rotola mentre lo statblock cambia combattente: la ricarica va comunque scritta sul combattente
 * che ha premuto «Usa» (con la sua azione, il suo round e la sua callback), mai sull'altro e mai in silenzio. */
const registry: DiceRoll[] = [];
// Spie sugli export invece di vi.mock + vi.resetModules(): con isolate:false il reset ricarica un'altra copia di tutto il dataset
// nel worker (M5, memoria). Le spie valgono solo per questo file (ripristinate in afterAll) e agiscono anche se il componente e' gia' in cache.
beforeAll(() => {
    vi.spyOn(languageModule, 'useLanguage').mockImplementation((() => ({ t: (key: string) => (en as Record<string, string>)[key] ?? key, language: 'en' })) as never);
    vi.spyOn(languageModule, 'useLocalizedName').mockImplementation((() => (entity: { name: string }) => entity.name) as never);
    vi.spyOn(languageModule, 'useLocalizedRawDescription').mockImplementation((() => (entity: { description: string }) => entity.description) as never);
    vi.spyOn(diceRollerModule, 'useDiceRoller').mockImplementation((() => ({ rolls: registry })) as never);
    // Like the real service: the roll goes into the registry at once, with a provisional total, and lands later
    vi.spyOn(gmSessionModule, 'rollSessionMonster').mockImplementation(vi.fn((_dice: unknown, _monster: unknown, _name: string, formula: string) => {
        const pending = { id: 'roll-1', formula, total: 3, rolls: [] } as unknown as DiceRoll;
        registry.push(pending);
        return pending;
    }) as never);
});
afterAll(() => { vi.restoreAllMocks(); });

const dragon = (): GMMonster => ({
    ...createGMMonster(), id: 'dragon', name: 'Dragon',
    actions: [{ name: 'Breath Weapon', cost: 'two', text: "The dragon breathes fire. It can't use Breath Weapon again for 1d4 rounds." }],
});
const flush = () => act(async () => { await Promise.resolve(); });
let root: FakeRoot | null = null;
beforeEach(() => { registry.length = 0; });
afterEach(() => { root?.unmount(); root = null; });
const element = (combatantId: string, onOp: (op: StatsOp) => Promise<unknown>, round: number) => (
    <GMMonsterStatBlock monster={dragon()} combatantId={combatantId} recharge={{ round, onOp }} />
);
const useButton = (r: FakeRoot): FakeNode => r.find('button').find(n => r.props(n)['aria-label'] === 'Use: Breath Weapon')!;
const land = (total: number) => { registry[0] = { ...registry[0], total, landed: true }; };

describe('«Usa» con il dado ancora in volo', () => {
    it('cambio di combattente prima che il dado si fermi: l\'operazione va su A (round e callback di A), non su B', async () => {
        const writeA = vi.fn().mockResolvedValue(undefined), writeB = vi.fn().mockResolvedValue(undefined);
        const r = mountFake();
        root = r;
        r.render(element('row-A', writeA, 3));
        act(() => { (r.props(useButton(r)).onClick as () => void)(); });
        expect(registry).toHaveLength(1);
        r.render(element('row-B', writeB, 7)); // l'altro combattente, un altro round
        expect(writeA).not.toHaveBeenCalled();
        land(2);
        r.render(element('row-B', writeB, 7));
        await flush();
        expect(writeA).toHaveBeenCalledTimes(1);
        expect(writeA).toHaveBeenCalledWith({ kind: 'cooldown-use', action: 'Breath Weapon', rounds: 2, round: 3 });
        expect(writeB).not.toHaveBeenCalled();
    });

    it('nessun cambio: scrive a dado fermo e non prima', async () => {
        const write = vi.fn().mockResolvedValue(undefined);
        const r = mountFake();
        root = r;
        r.render(element('row-A', write, 1));
        act(() => { (r.props(useButton(r)).onClick as () => void)(); });
        r.render(element('row-A', write, 1));
        await flush();
        expect(write).not.toHaveBeenCalled();
        land(4);
        r.render(element('row-A', write, 1));
        await flush();
        expect(write).toHaveBeenCalledWith({ kind: 'cooldown-use', action: 'Breath Weapon', rounds: 4, round: 1 });
    });

    it('scrittura rifiutata (offline): avviso visibile, mai silenzio', async () => {
        const write = vi.fn().mockRejectedValue(new Error('offline'));
        const r = mountFake();
        root = r;
        r.render(element('row-A', write, 1));
        act(() => { (r.props(useButton(r)).onClick as () => void)(); });
        land(2);
        r.render(element('row-A', write, 1));
        await flush();
        expect(r.text()).toContain(en['gm.recharge.saveFailed' as keyof typeof en]);
    });
});
