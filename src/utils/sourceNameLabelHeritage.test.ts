import { describe, expect, it } from 'vitest';
import { getHeritages } from '../data/pf2e-loader';
import { heritageTranslations } from '../data/translations';
import { localizeSourceName } from './sourceNameLabel';

describe('localizeSourceName: retaggi (RK-32)', () => {
    it('traduce i tre retaggi segnalati dal QA', () => {
        expect(localizeSourceName('Cliffscale Lizardfolk', 'it')).toBe(heritageTranslations['Cliffscale Lizardfolk'].nameIt);
        expect(localizeSourceName('Caveclimber Kobold', 'it')).toBe(heritageTranslations['Caveclimber Kobold'].nameIt);
        expect(localizeSourceName('Gutsy Halfling', 'it')).toBe(heritageTranslations['Gutsy Halfling'].nameIt);
    });

    it('ogni retaggio con una traduzione viene tradotto come fonte', () => {
        const nonTradotti = getHeritages()
            .map(h => h.name)
            .filter(n => localizeSourceName(n, 'it') !== heritageTranslations[n]?.nameIt);
        expect(nonTradotti).toEqual([]);
    });

    it('Condividi Cacciatore: gli effetti accettati da un alleato hanno il nome italiano (18-11, 18-12)', () => {
        expect(localizeSourceName("Share Hunter's Edge (Precision)", 'it')).toBe('Vantaggio del Cacciatore condiviso (Precisione)');
        expect(localizeSourceName("Share Hunter's Edge (Flurry)", 'it')).toBe('Vantaggio del Cacciatore condiviso (Raffica)');
        expect(localizeSourceName("Share Hunter's Edge (Outwit)", 'it')).toBe('Vantaggio del Cacciatore condiviso (Astuzia Superiore)');
        expect(localizeSourceName("Share Hunter's Edge (Vindication)", 'it')).toBe('Vantaggio del Cacciatore condiviso (Giustiziere)');
    });

    it('in inglese il nome resta quello originale', () => {
        expect(localizeSourceName('Gutsy Halfling', 'en')).toBe('Gutsy Halfling');
    });
});
