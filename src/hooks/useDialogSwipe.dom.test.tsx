// @vitest-environment happy-dom
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { useDialogSwipe } from './useDialogSwipe';

function Dialogs() {
    useDialogSwipe();
    return <>
        <button id="outside" />
        <div className="modal-overlay">
            <div className="champion-modal-content"><div id="strip"><button id="tab" /></div></div>
            <input id="range" type="range" />
        </div>
        <div role="dialog" className="gm-cheat-fulltext-panel"><p id="gm" /></div>
        <div role="group" className="gm-tools-panel"><button id="tools" /></div>
    </>;
}

const host = document.createElement('div');
let root: ReturnType<typeof createRoot>;
beforeEach(() => {
    vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
    vi.stubGlobal('matchMedia', () => ({ matches: true }));
    document.body.append(host);
    root = createRoot(host);
    act(() => root.render(<Dialogs />));
});
afterEach(() => {
    act(() => root.unmount());
    host.remove();
    vi.unstubAllGlobals();
});

function prevented(id: string, dx: number, dy = 0, fingers = 1) {
    const target = host.querySelector('#' + id)!;
    function send(type: string, clientX: number, clientY: number) {
        const event = new Event(type, { bubbles: true, cancelable: true });
        Object.assign(event, { touches: Array(fingers).fill({ clientX, clientY }) });
        target.dispatchEvent(event);
        return event.defaultPrevented;
    }
    send('touchstart', 0, 0);
    const first = send('touchmove', dx, dy);
    expect(send('touchmove', dx * 2, dy * 2)).toBe(first);
    return first;
}

it('blocks Back at the start of a strip and in a GM dialog, preserving other gestures', () => {
    const strip = host.querySelector<HTMLElement>('#strip')!;
    strip.style.overflowX = 'auto';
    expect(prevented('tab', 50, 3)).toBe(true);
    expect(prevented('gm', 40)).toBe(true);
    expect(prevented('tools', 40)).toBe(true);
    for (const id of ['range', 'outside']) expect(prevented(id, 50)).toBe(false);
    expect(prevented('tab', 5, 40)).toBe(false);
    expect(prevented('tab', -40)).toBe(false);
    expect(prevented('tab', 40, 0, 2)).toBe(false);
    strip.scrollLeft = 100;
    expect(prevented('tab', 50)).toBe(false);
});

it('keeps a tablet dialog open on touch without intercepting a mouse drag', () => {
    vi.stubGlobal('matchMedia', () => ({ matches: false }));
    const tab = host.querySelector('#tab')!;
    for (const type of ['mousedown', 'mousemove', 'mouseup']) {
        const event = new MouseEvent(type, { bubbles: true, cancelable: true, clientX: type === 'mousedown' ? 0 : 80 });
        expect(tab.dispatchEvent(event)).toBe(true);
    }
    expect(prevented('tab', 80)).toBe(true);
    expect(prevented('tab', 0, 80)).toBe(false);
    expect(prevented('outside', 80)).toBe(false);
});
