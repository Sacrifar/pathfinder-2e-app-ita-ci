export interface HPState {
    current: number;
    max: number;
    temporary: number;
}

/** Apply a signed HP change: negative values are damage (temporary HP absorbs first), positive heal up to max. */
export function applyHPDelta({ current, max, temporary }: HPState, delta: number): { current: number; temporary: number } {
    if (delta >= 0) return { current: Math.min(max, current + delta), temporary };
    let damage = Math.abs(delta);
    let newTemp = temporary;
    if (newTemp > 0) {
        if (damage <= newTemp) {
            newTemp -= damage;
            damage = 0;
        } else {
            damage -= newTemp;
            newTemp = 0;
        }
    }
    return { current: Math.max(0, current - damage), temporary: newTemp };
}
