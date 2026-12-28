import { beforeAll, describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { getFeats } from '../data/pf2e-loader';
import { getClassIdByName } from '../data/classMetadata';
import { loadContentTranslations } from '../data/i18n';
import { getContentNameIt } from '../data/translations';
import { it as itDict } from '../i18n/it';
import { en as enDict } from '../i18n/en';
import { getFeatPlanChoices } from './featPlanChoices';
import { localizePrerequisite, localizeUnmetPrerequisites } from './spellText';
import { checkPrerequisites } from './prereqValidator';

const MK_PREREQ = 'trained in at least one of Arcana, Nature, Occultism, or Religion and expert in at least one other';

const labels = (language: 'en' | 'it') => ({
    language,
    t: (k: string) => ((language === 'it' ? itDict : enDict) as Record<string, string>)[k] ?? k,
    getName: (entity: { name: string; nameIt?: string }) => language === 'it'
        ? entity.nameIt || (['spell', 'feat', 'action', 'background', 'condition'] as const).map(c => getContentNameIt(c, entity.name)).find(Boolean) || entity.name
        : entity.name,
}) as never;

const withFeat = (name: string): Character => {
    const feat = getFeats().find(f => f.name === name)!;
    return {
        ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level: 6,
        feats: [{ featId: feat.rawId || feat.id, level: 2, source: 'class' as const, slotType: 'class' as const, choices: [] }],
    } as Character;
};

beforeAll(async () => { await loadContentTranslations(); });

describe('Seguiti 3 B1: prerequisito di Magical Knowledge in italiano', () => {
    it('il testo IT non contiene "trained in" ed elenca le quattro abilità tradotte', () => {
        const text = localizePrerequisite(MK_PREREQ, 'it');
        expect(text).not.toMatch(/trained|expert in|at least|\bor\b|\band\b/i);
        expect(text).toBe("addestrato in almeno una tra Arcano, Natura, Occultismo o Religione ed esperto in almeno un'altra");
    });
    it('in inglese resta il testo originale', () => {
        expect(localizePrerequisite(MK_PREREQ, 'en')).toBe(MK_PREREQ);
    });
    it('l\'avviso "Prerequisiti mancanti" usa lo stesso testo IT', () => {
        const mk = getFeats().find(f => f.name === 'Magical Knowledge')!;
        const c = { ...createEmptyCharacter(), level: 8 } as Character;
        const unmet = checkPrerequisites(mk, c).unmet;
        const joined = localizeUnmetPrerequisites(unmet, 'it');
        expect(joined).toContain('addestrato in almeno una tra');
        expect(joined).not.toMatch(/trained in at least/i);
    });
});

describe('Seguiti 3 B2/B3: opzioni di scelta in italiano', () => {
    it('B2: le nove specialità di Intrattenitore Virtuoso usano i nomi della tabella del talento', () => {
        const slot = getFeatPlanChoices(withFeat('Virtuosic Performer'), labels('it')).find(s => s.id === 'feat-0-performanceType')!;
        expect(slot.options.map(o => o.value).sort()).toEqual(['acting', 'comedy', 'dance', 'keyboards', 'oratory', 'percussion', 'singing', 'strings', 'winds']);
        expect(slot.options.map(o => o.label)).toEqual(['Archi', 'Canto', 'Commedia', 'Danza', 'Fiati', 'Oratoria', 'Percussioni', 'Recitazione', 'Tastiere']);
        const en = getFeatPlanChoices(withFeat('Virtuosic Performer'), labels('en')).find(s => s.id === 'feat-0-performanceType')!;
        expect(en.options.map(o => o.label)).toEqual(['Acting', 'Comedy', 'Dance', 'Keyboards', 'Oratory', 'Percussion', 'Singing', 'Strings', 'Winds']);
    });
    it('B3: le quattro scuole della Dedizione dell\'Allievo della Perfezione concordano con i nomi degli incantesimi', async () => {
        await loadContentTranslations();
        const slot = getFeatPlanChoices(withFeat('Student of Perfection Dedication'), labels('it')).find(s => s.id === 'feat-0-houseOfPerfectionElement')!;
        expect(slot.options.map(o => o.value).sort()).toEqual(['air', 'earth', 'fire', 'water']);
        expect(slot.options.map(o => o.label)).toEqual(['Ferro Dipanato', 'Fiamma Vigile', 'Onde Indomite', 'Vento Dispiegato']);
        // Ogni nome di scuola e' il nucleo dei nomi italiani degli incantesimi concessi ("Rivelazione della Fiamma Vigile")
        const spellIt = (n: string) => getContentNameIt('spell', n);
        expect(spellIt('Unblinking Flame Aura')).toContain('Fiamma Vigile');
        expect(spellIt('Unfolding Wind Rush')).toContain('Vento Dispiegato');
        expect(spellIt('Untwisting Iron Pillar')).toContain('Ferro Dipanato');
        expect(spellIt('Unbreaking Wave Barrier')).toContain('Onda Indomita');
        const en = getFeatPlanChoices(withFeat('Student of Perfection Dedication'), labels('en')).find(s => s.id === 'feat-0-houseOfPerfectionElement')!;
        expect(en.options.map(o => o.label)).toEqual(['Unblinking Flame', 'Unbreaking Waves', 'Unfolding Wind', 'Untwisting Iron']);
    });
});
