import { describe, expect, it } from 'vitest';
import { damageTitleWithArmedType } from './armedDamageTitle';

// QA giro F, riga 5: Colpo Stordente armato, il tiro era contundente ma il `title` del danno sulla carta restava «tagliente»
describe('title del danno con un tipo armato (Dazing Blow)', () => {
    it('sostituisce il tipo base con quello armato, in italiano e in inglese', () => {
        expect(damageTitleWithArmedType('1d8 + 7 tagliente', 'slashing', 'bludgeoning', 'it')).toBe('1d8 + 7 contundente');
        expect(damageTitleWithArmedType('1d8 + 7 slashing', 'slashing', 'bludgeoning', 'en')).toBe('1d8 + 7 bludgeoning');
    });
    it('niente di armato o stesso tipo: il testo resta', () => {
        expect(damageTitleWithArmedType('1d8 + 7 tagliente', 'slashing', undefined, 'it')).toBe('1d8 + 7 tagliente');
        expect(damageTitleWithArmedType('1d8 + 7 contundente', 'bludgeoning', 'bludgeoning', 'it')).toBe('1d8 + 7 contundente');
    });
});
