import { describe, expect, it } from 'vitest';
import { printPageScaleFor } from './printPageScale';

describe('printPageScaleFor', () => {
    it('375 px: la pagina A4 (794 px) si riduce per stare intera con 8 px per lato', () => {
        const scale = printPageScaleFor(375);
        expect(scale).toBeCloseTo((375 - 16) / 794, 5);
        expect(794 * scale + 16).toBeLessThanOrEqual(375.001);
    });

    it('schermo largo o uguale alla pagina: scala 1, mai oltre', () => {
        expect(printPageScaleFor(1440)).toBe(1);
        expect(printPageScaleFor(810)).toBe(1);
    });

    it('larghezza non valida: scala 1; molto stretta: minimo 0,2', () => {
        expect(printPageScaleFor(0)).toBe(1);
        expect(printPageScaleFor(NaN)).toBe(1);
        expect(printPageScaleFor(100)).toBe(0.2);
    });
});
