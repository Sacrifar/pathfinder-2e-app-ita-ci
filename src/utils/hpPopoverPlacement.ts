/* QA #308: on the phone the HP box floats over the rows below its bar (CSS, gm-session.css), so opening and closing it moves no row.
 * CSS cannot know about the fixed bars: here the box goes above its bar when below it would end behind the bottom bar. */

export const isPhoneWidth = (): boolean => typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia('(max-width: 767.98px)').matches;

const GAP = 4;
const SIDE = 8;

/** Places an open HP box; call it before paint. On wider screens it only drops what an earlier phone placement left. */
export function placeHpPopover(box: HTMLElement): void {
    // First of all, whatever the width: a phone turned on its side keeps the same element, and these styles would win over the desktop CSS
    if (box.style) box.style.top = box.style.bottom = box.style.left = '';
    if (!isPhoneWidth()) return;
    const first = box.getBoundingClientRect();
    const overflowRight = first.right - (window.innerWidth - SIDE);
    if (overflowRight > 0) box.style.left = `${-overflowRight}px`;

    // Fixed bars at the bottom (the GM views, or the global navigation on /gm); the sticky turn bar at the top
    const bottoms = ['.gm-mobile-bar', '.mobile-nav']
        .map(selector => document.querySelector(selector)?.getBoundingClientRect())
        .filter((bar): bar is DOMRect => !!bar && bar.height > 0)
        .map(bar => bar.top);
    const lowest = Math.min(window.innerHeight, ...bottoms);
    const below = box.getBoundingClientRect();
    const hidden = below.bottom + GAP - lowest;
    if (hidden <= 0) return;

    const highest = Math.max(0, document.querySelector('.gm-tracker-bar')?.getBoundingClientRect().bottom ?? 0);
    const cell = box.parentElement?.getBoundingClientRect();
    if (cell && cell.top - GAP - below.height >= highest) {
        box.style.top = 'auto';
        box.style.bottom = `calc(100% + ${GAP}px)`;
        return;
    }
    // No room on either side (a very short window): the smallest scroll that shows it, at once (`html` scrolls smoothly)
    window.scrollBy({ top: hidden, behavior: 'instant' });
}
