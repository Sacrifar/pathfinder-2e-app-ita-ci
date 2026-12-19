import { renderToStaticMarkup } from 'react-dom/server';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { createGMMonster, type GMMonster } from '../../data/gmMonsters';
import { en } from '../../i18n/en';
import type { Cooldowns } from '../../services/gmCombatantStats';
import * as languageModule from '../../hooks/useLanguage';
import * as diceRollerModule from '../../hooks/useDiceRoller';
import * as gmSessionModule from '../../services/gmSession';
import { GMMonsterStatBlock } from './GMMonsterStatBlock';

// F6 L17-6b: «Usa», «In ricarica», «Pronta», n/N e «Azzera usi» nello statblock (solo con un combattente legato e un GM).
// Spie sugli export invece di vi.mock + vi.resetModules(): con isolate:false il reset ricarica un'altra copia di tutto il dataset
// nel worker (M4). Le spie valgono solo per questo file (ripristinate in afterAll) e agiscono anche se il componente e' gia' in cache.
beforeAll(() => {
    vi.spyOn(languageModule, 'useLanguage').mockImplementation((() => ({ t: (key: string) => (en as Record<string, string>)[key] ?? key, language: 'en' })) as never);
    vi.spyOn(languageModule, 'useLocalizedName').mockImplementation((() => (entity: { name: string }) => entity.name) as never);
    vi.spyOn(languageModule, 'useLocalizedRawDescription').mockImplementation((() => (entity: { description: string }) => entity.description) as never);
    vi.spyOn(diceRollerModule, 'useDiceRoller').mockImplementation((() => ({ rolls: [] })) as never);
    vi.spyOn(gmSessionModule, 'rollSessionMonster').mockImplementation(vi.fn() as never);
});
afterAll(() => { vi.restoreAllMocks(); });

const dragon = (): GMMonster => ({
    ...createGMMonster(), name: 'Dragon',
    actions: [
        { name: 'Breath Weapon', cost: 'two', text: "The dragon breathes fire. It can't use Breath Weapon again for 1d4 rounds." },
        { name: 'Spit', cost: 'one', text: 'Frequency three times per day. Effect The dragon spits.' },
        { name: 'Claw Sweep', cost: 'one', text: 'The dragon sweeps.' },
    ],
});
const html = (cooldowns: Cooldowns | undefined, extra: { combatantId?: string; noLink?: boolean } = {}) => renderToStaticMarkup(
    <GMMonsterStatBlock monster={dragon()} combatantId={extra.combatantId ?? 'row-1'}
        recharge={extra.noLink ? undefined : { cooldowns, round: 2, onOp: vi.fn().mockResolvedValue(undefined) }} />,
);

describe('statblock: riga di ricarica', () => {
    beforeEach(() => { vi.clearAllMocks(); });

    it('senza combattente legato o senza GM (nessuna prop) nessun pulsante Usa', () => {
        expect(html(undefined, { noLink: true })).not.toContain('gm-recharge-row');
        expect(renderToStaticMarkup(<GMMonsterStatBlock monster={dragon()} recharge={{ round: 1, onOp: vi.fn() }} />)).not.toContain('gm-recharge-row');
    });

    it('azione libera: «Use (1d4)» attivo, contatore n/N della frequenza, nessuna riga sulle azioni senza ricarica', () => {
        const markup = html(undefined);
        expect(markup.match(/gm-recharge-row/g)).toHaveLength(2);
        expect(markup).toContain('Use (1d4)');
        expect(markup).toContain('Uses: 0/3');
        expect(markup).not.toMatch(/<button[^>]*disabled=""[^>]*>Use/);
        expect(markup).not.toContain('Reset uses');
    });

    it('in ricarica: «Recharging: 2 rounds», − / +, «Recharge now» e nessun Use per quell\'azione', () => {
        const markup = html({ 'Breath Weapon': { left: 2, tickedRound: 1, used: 1 } });
        expect(markup).toContain('Recharging: 2 rounds');
        expect(markup).toContain('One round less');
        expect(markup).toContain('Recharge now');
        expect(markup).not.toContain('Use (1d4)');
    });

    it('una sola round: forma singolare; pronta: chip «Ready» e Use attivo', () => {
        expect(html({ 'Breath Weapon': { left: 1 } })).toContain('Recharging: 1 round<');
        const ready = html({ 'Breath Weapon': { left: 0, ready: true, used: 1 } });
        expect(ready).toContain('gm-recharge-ready');
        expect(ready).toContain('Use (1d4)');
    });

    it('3/giorno con tre usi: 3/3, Use disattivo, «Reset uses» presente', () => {
        const markup = html({ Spit: { left: 0, used: 3 } });
        expect(markup).toContain('Uses: 3/3');
        expect(markup).toMatch(/<button[^>]*disabled=""[^>]*aria-label="Use: Spit"|<button[^>]*aria-label="Use: Spit"[^>]*disabled=""/);
        expect(markup).toContain('Reset uses');
    });
});
