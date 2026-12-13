import { describe, it, expect } from 'vitest';
import { getShields } from '../data/pf2e-loader';
import { hasThrowingShieldFitted, THROWING_SHIELD_ID } from './throwingShield';
import type { EquippedItem } from '../types';

// D01: l'adattamento Scudo da Lancio conta solo se indossato (o investito) su uno scudo in mano che lo accetta; dalla UI si porta
// in «Indossato» col selettore di posizione del dettaglio (prima solo col trascinamento).
describe('hasThrowingShieldFitted', () => {
    const buckler = getShields().find(s => s.name === 'Buckler')!;
    const tower = getShields().find(s => /tower shield/i.test(s.name))!;
    const entry = (extra: Partial<EquippedItem> = {}): EquippedItem => ({ id: THROWING_SHIELD_ID, instanceId: 'ts1', name: 'Throwing Shield', bulk: 0, ...extra } as EquippedItem);

    it('pronto (non indossato): non conta', () => {
        expect(hasThrowingShieldFitted({ equipment: [entry({ worn: false })], equippedShield: buckler.id })).toBe(false);
    });
    it('indossato su un Buckler: conta; su uno scudo torre no; senza scudo no', () => {
        expect(hasThrowingShieldFitted({ equipment: [entry({ worn: true })], equippedShield: buckler.id })).toBe(true);
        expect(hasThrowingShieldFitted({ equipment: [entry({ worn: true })], equippedShield: tower.id })).toBe(false);
        expect(hasThrowingShieldFitted({ equipment: [entry({ worn: true })], equippedShield: undefined })).toBe(false);
    });
});
