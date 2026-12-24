import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types/character';
import { getClassIdByName } from '../data/classSpecializations';
import { ancestries } from '../data';
import { it as itDict } from '../i18n/it';
import { en as enDict } from '../i18n/en';
import { EXEMPLAR_IKONS } from './exemplarIkons';
import { IKON, IKON_BUFF_SOURCE, getExemplarImmanenceResistances } from './exemplarImmanence';
import { recalculateCharacter } from './characterRecalculator';
import { getBuffDisplayName } from './buffDisplayName';
import { getEffectiveConditions } from './conditionModifiers';
import { setImbue } from './exemplarSpark';

describe('Esemplare: etichette leggibili (B410)', () => {
    it('ogni itemType degli ikon ha un\'etichetta EN e IT (niente chiavi grezze nel modale)', () => {
        for (const ikon of EXEMPLAR_IKONS) {
            const key = `exemplar.itemType.${ikon.itemType}`;
            expect((enDict as Record<string, string>)[key], `EN ${key}`).toBeTruthy();
            expect((itDict as Record<string, string>)[key], `IT ${key}`).toBeTruthy();
            expect((itDict as Record<string, string>)[key]).not.toBe(ikon.itemType);
        }
    });

    it('la resistenza dell\'immanenza di Fasce di Prigionia porta il nome italiano dell\'ikon', () => {
        const c = createEmptyCharacter();
        c.classId = getClassIdByName('Exemplar')!;
        c.level = 4;
        c.ancestryId = ancestries.find(a => a.name === 'Human')?.id ?? '';
        c.exemplarIkons = { selectedIkons: [IKON.bands, IKON.scar, IKON.blade], activeIkon: IKON.bands };
        const [r] = getExemplarImmanenceResistances(c);
        expect(r.sourceName).toBe('Bands of Imprisonment');
        expect(r.sourceNameIt).toBe('Fasce di Prigionia');
    });
});

describe('Esemplare: nome italiano dell\'immanenza in resistenze e buff (B410)', () => {
    const bandsAt = (level: number) => {
        const c = createEmptyCharacter();
        c.classId = getClassIdByName('Exemplar')!;
        c.level = level;
        c.ancestryId = ancestries.find(a => a.name === 'Human')?.id ?? '';
        c.exemplarIkons = { selectedIkons: [IKON.bands, IKON.scar, IKON.blade], activeIkon: IKON.bands };
        return recalculateCharacter(c);
    };
    it('la resistenza mentale ha nome inglese e nome italiano «Fasce di Prigionia (immanenza)»', () => {
        const r = bandsAt(4).resistances?.find(x => x.type === 'mental');
        expect(r?.source?.name).toBe('Bands of Imprisonment (immanence)');
        expect(r?.source?.nameIt).toBe('Fasce di Prigionia (immanenza)');
    });
    it('il buff dell\'immanenza è localizzato solo in italiano', () => {
        const buff = (bandsAt(4).buffs ?? []).find(b => b.source === IKON_BUFF_SOURCE)!;
        expect(buff.name).toBe('Bands of Imprisonment (immanence)');
        expect(getBuffDisplayName(buff, 'en')).toBe('Bands of Imprisonment (immanence)');
        expect(getBuffDisplayName(buff, 'it')).toBe('Fasce di Prigionia (immanenza)');
    });
    it('la penalità di Warped by Rage è «Distorto dalla Furia (Ingrandire: Maldestro 1)» in italiano, invariata in inglese (B412)', () => {
        let c = createEmptyCharacter();
        c.classId = getClassIdByName('Exemplar')!;
        c.level = 12;
        c.ancestryId = ancestries.find(a => a.name === 'Human')?.id ?? '';
        c.feats = [{ featId: 'warped-by-rage', level: 12, source: 'class' as const }];
        c.exemplarIkons = { selectedIkons: [IKON.scar, IKON.sandals, IKON.blade], activeIkon: IKON.scar };
        c = recalculateCharacter(setImbue(c, 'warped-by-rage', IKON.scar));
        expect(getEffectiveConditions(c)).toContainEqual({ id: 'clumsy', value: 1, source: 'Warped by Rage (Enlarge)', sourceIt: 'Distorto dalla Furia (Ingrandire)' });
        const penalty = { id: IKON_BUFF_SOURCE + ':warped-by-rage:ac', source: IKON_BUFF_SOURCE, name: 'Warped by Rage (Enlarge: Clumsy 1)' };
        expect(getBuffDisplayName(penalty, 'en')).toBe('Warped by Rage (Enlarge: Clumsy 1)');
        expect(getBuffDisplayName(penalty, 'it')).toBe('Distorto dalla Furia (Ingrandire: Maldestro 1)');
    });
    it('un buff di altra fonte non cambia nome', () => {
        expect(getBuffDisplayName({ id: 'x', name: 'Bless', source: 'effect:bless' }, 'it')).toBe('Bless');
    });
});

describe('Spargimento Esteso (B409): un solo termine italiano per splash', () => {
    it('toggle, tratto e nome del talento usano «Spargimento»', () => {
        const d = itDict as Record<string, string>;
        expect(d['alchemist.expandedSplashToggle']).toContain('Spargimento Esteso');
        expect(d['traits.splash']).toBe('Spargimento');
        expect(JSON.stringify(d)).not.toMatch(/Spruzzo Esteso|Schizzo(?! del personaggio)/);
    });
});
