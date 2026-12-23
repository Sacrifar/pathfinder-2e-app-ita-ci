import { afterAll, beforeEach, describe, expect, it, vi } from 'vitest';
import type { ReactElement, ReactNode } from 'react';
import { SessionRemovedNotice, SESSION_REMOVED_NOTICE_MS } from './SessionRemovedNotice';
import { en } from '../../i18n/en';
import { it as italian } from '../../i18n/it';

const h = vi.hoisted(() => ({
    // the notice to show: false, or which one ('removed' is the GM's removal)
    removed: false as boolean | string,
    effects: [] as Array<() => void | (() => void)>,
    listeners: new Map<string, () => void>(),
}));

vi.mock('react', async () => {
    const actual = await vi.importActual<typeof import('react')>('react');
    return {
        ...actual,
        default: actual,
        useState: () => [h.removed, (v: boolean | string) => { h.removed = v; }],
        useEffect: (fn: () => void | (() => void)) => { h.effects.push(fn); },
    };
});
vi.mock('../../hooks/useLanguage', () => ({ useLanguage: () => ({ t: (k: string) => en[k] ?? k }) }));
vi.mock('./Icon', () => ({ Icon: () => null }));

type El = ReactElement<{ children?: ReactNode; style?: Record<string, unknown>; onClick?: () => void; role?: string }>;
const render = () => { h.effects.length = 0; return SessionRemovedNotice() as El | null; };

// vitest.config.ts (unstubGlobals) toglie gli stub prima di ogni test: vanno rifatti in beforeEach.
const stubWindow = () => vi.stubGlobal('window', {
    addEventListener: (type: string, fn: () => void) => { h.listeners.set(type, fn); },
    removeEventListener: (type: string) => { h.listeners.delete(type); },
    setTimeout: (fn: () => void, ms: number) => setTimeout(fn, ms),
});
afterAll(() => { vi.unstubAllGlobals(); });
beforeEach(() => { stubWindow(); h.removed = false; h.listeners.clear(); });

describe('SessionRemovedNotice', () => {
    it('shows nothing until the GM removes the player', () => {
        expect(render()).toBeNull();
    });
    it('listens to pf2e-session-removed and stops listening on unmount', () => {
        render();
        const cleanup = h.effects[0]();
        expect(h.listeners.has('pf2e-session-removed')).toBe(true);
        (cleanup as () => void)();
        expect(h.listeners.has('pf2e-session-removed')).toBe(false);
    });
    it('shows a short non-blocking status message (not a dialog) with a close target of at least 40px', () => {
        h.removed = 'removed';
        const el = render()!;
        expect(el.props.role).toBe('status');
        const [message, button] = el.props.children as El[];
        expect(JSON.stringify(message.props.children)).toContain('The GM removed you from the session.');
        expect(button.props.style).toMatchObject({ minWidth: 40, minHeight: 40 });
        button.props.onClick!();
        expect(h.removed).toBe(false);
    });
    it('closes by itself', () => {
        vi.useFakeTimers();
        h.removed = 'removed';
        render();
        h.effects[1]();
        vi.advanceTimersByTime(SESSION_REMOVED_NOTICE_MS);
        expect(h.removed).toBe(false);
        vi.useRealTimers();
    });
    it('has the message in both languages', () => {
        expect(en['gm.removedBySession']).toBeTruthy();
        expect(italian['gm.removedBySession']).toBe('Il GM ti ha rimosso dalla sessione.');
    });
});
