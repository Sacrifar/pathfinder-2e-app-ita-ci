import { describe, expect, it } from 'vitest';
import { getAllStances, getStanceById, localizeStanceDamageType } from './monkStances';

describe('Mountain Stance summary', () => {
    it('describes AC, Dexterity cap, forced-movement defenses and all Speeds in both languages', () => {
        const stance = getStanceById('mountain-stance')!;
        expect(stance.description).toContain('+4 item bonus to AC');
        expect(stance.description).toContain('Dexterity cap of +0');
        expect(stance.description).toContain('+2 circumstance bonus to defenses against Reposition, Shove, Trip, and other forced movement');
        expect(stance.description).toContain('All your Speeds are reduced by 5 feet');
        expect(stance.descriptionIt).toContain('oggetto di +4 alla CA');
        expect(stance.descriptionIt).toContain('Destrezza di +0');
        expect(stance.descriptionIt).toContain('circostanza di +2 alle difese contro Riposizionare, Spingere, Sbilanciare');
        expect(stance.descriptionIt).toContain('movimento forzato');
        expect(stance.descriptionIt).toContain('Tutte le tue Velocità');
        expect(stance.description).not.toMatch(/Fortitude|Will saves/);
        expect(stance.descriptionIt).not.toMatch(/Tempra|Volontà/);
    });
});

describe('Posizioni: lingua e distanze (SR22)', () => {
    it('il tipo di danno è in italiano solo con lingua it', () => {
        expect(localizeStanceDamageType('piercing', 'it')).toBe('perforante');
        expect(localizeStanceDamageType('bludgeoning', 'it')).toBe('contundente');
        expect(localizeStanceDamageType('slashing', 'it')).toBe('tagliente');
        expect(localizeStanceDamageType('piercing', 'en')).toBe('piercing');
        expect(localizeStanceDamageType('', 'it')).toBe('');
    });
    it('SR24: Pioggia di Braci mostra «1d4 fuoco» in italiano, «1d4 fire» in inglese', () => {
        const s = getStanceById('rain-of-embers-stance')!;
        expect(`${s.damageDice} ${localizeStanceDamageType(s.damageType, 'it')}`).toBe('1d4 fuoco');
        expect(`${s.damageDice} ${localizeStanceDamageType(s.damageType, 'en')}`).toBe('1d4 fire');
    });
    it('SR24: nessuna posizione mostra in italiano un tipo di danno rimasto in inglese', () => {
        const english = /^(fire|cold|acid|electricity|sonic|force|poison|mental|bleed|vitality|void|spirit|bludgeoning|piercing|slashing)$/;
        for (const s of getAllStances()) {
            if (s.damageDice) expect(localizeStanceDamageType(s.damageType, 'it'), s.id).not.toMatch(english);
        }
    });
    it('B02: l\'elenco del modale contiene anche Sangue di Ferro, Cobra, Medusa e Foresta Intricata, e ogni posizione con Colpo modellato', async () => {
        const { STANCE_STRIKES } = await import('./grantedUnarmedStrikes');
        const ids = getAllStances().map(s => s.id);
        for (const id of ['ironblood-stance', 'cobra-stance', 'jellyfish-stance', 'tangled-forest-stance', 'asp-stance']) expect(ids).toContain(id);
        // ogni posizione di Monaco con un Colpo modellato (esclusi gli archetipi) compare nel modale
        for (const s of STANCE_STRIKES) {
            // (archetipi non Monaco: Clawdancer, Forest's Heart, e dal lotto R4a Stonestrike Stance dello Stone Brawler)
            if (['claw-stance', 'talon-stance', 'forests-heart', 'stonestrike-stance'].includes(s.toggle.replace('stance:', ''))) continue;
            expect(ids, s.toggle).toContain(s.toggle.replace('stance:', ''));
        }
        expect(getStanceById('ironblood-stance')!.nameIt).toBe('Posizione del Sangue di Ferro');
    });
    it('ogni posizione con dado di danno ha un tipo reso in italiano e nessun testo IT usa «metri»', () => {
        for (const s of getAllStances()) {
            if (s.damageDice) expect(localizeStanceDamageType(s.damageType, 'it'), s.id).not.toMatch(/ing$/);
            expect(s.descriptionIt, s.id).not.toMatch(/\bmetri\b|\bpiedi\b/i);
        }
    });
});
