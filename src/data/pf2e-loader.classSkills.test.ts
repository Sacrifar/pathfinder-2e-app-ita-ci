import { describe, it, expect } from 'vitest';
import { getClasses } from './pf2e-loader';

const byName = (name: string) => getClasses().find(c => c.name === name)!;

describe('abilità iniziali delle classi dal loader (B384, B391)', () => {
    it('il Taumaturgo è addestrato in tutte e quattro le abilità, senza scelta', () => {
        const c = byName('Thaumaturge');
        expect([...c.trainedSkills].sort()).toEqual(['arcana', 'nature', 'occultism', 'religion']);
        expect(c.skillChoices).toBeUndefined();
    });

    it('l\'Animista ha Religione fissa e una scelta tra Natura e Occultismo', () => {
        const c = byName('Animist');
        expect(c.trainedSkills).toEqual(['religion']);
        expect(c.skillChoices?.options).toEqual(['nature', 'occultism']);
    });

    it('il Guerriero mantiene la sua scelta da ChoiceSet Foundry', () => {
        const c = byName('Fighter');
        expect(c.skillChoices?.options.map(o => o.toLowerCase()).sort()).toEqual(['acrobatics', 'athletics']);
    });
});
