import { describe, it, expect, beforeAll } from 'vitest';
import { loadContentTranslations } from '../data/i18n';
import { localizeSpellRange, localizeSpellArea, localizeSpellDamage, localizeSpellDuration } from './spellText';

describe('spellText: residui inglesi (mini 3a)', () => {
    beforeAll(async () => { await loadContentTranslations(); });
    it('traduce miglia, "see text" e durate libere (mini 3a)', () => {
        // miglia in chilometri, 1 miglio = 1,5 km (glossario)
        expect(localizeSpellRange('15 miles', 'it')).toBe('22,5 km');
        expect(localizeSpellRange('1 mile', 'it')).toBe('1,5 km');
        expect(localizeSpellRange('1,000 miles', 'it')).toBe('1.500 km');
        expect(localizeSpellRange('half a mile', 'it')).toBe('750 m');
        expect(localizeSpellRange('1000 miles', 'it')).toBe('1.500 km');
        expect(localizeSpellRange('25 miles', 'it')).toBe('37,5 km');
        // punto decimale inglese: «1.5 miles» non diventa «1,5 miglia» né «5 miglia»
        expect(localizeSpellRange('1.5 miles', 'it')).toBe('2,25 km');
        expect(localizeSpellRange('2.5-mile radius circle centered on you', 'it')).toBe('cerchio di 3,75 km di raggio centrato su di te');
        // gittate dei rituali: forma intera in italiano, niente «radius circle» a metà frase
        expect(localizeSpellRange('1-mile radius circle centered on you', 'it')).toBe('cerchio di 1,5 km di raggio centrato su di te');
        expect(localizeSpellRange('1-mile-radius circle centered on you', 'it')).toBe('cerchio di 1,5 km di raggio centrato su di te');
        expect(localizeSpellRange('8-mile radius circle centered on you', 'it')).toBe('cerchio di 12 km di raggio centrato su di te');
        expect(localizeSpellRange('60 feet; 10-foot radius, 60-foot tall cylinder', 'it')).toBe('18 m; cilindro di 3 m di raggio e 18 m di altezza');
        expect(localizeSpellRange('8-mile radius circle centered on you', 'en')).toBe('8-mile radius circle centered on you');
        expect(localizeSpellRange('1,000 feet', 'it')).toBe('300 m');
        expect(localizeSpellRange('see text', 'it')).toBe('vedi testo');
        expect(localizeSpellRange('30 feet (see text)', 'it')).toBe('9 m (vedi testo)');
        expect(localizeSpellRange('touch or 30 feet', 'it')).toBe('contatto o 9 m');
        expect(localizeSpellRange('15 miles', 'en')).toBe('15 miles');
        expect(localizeSpellArea('1-mile burst', 'it')).toBe('esplosione di 1,5 km');
        expect(localizeSpellArea('100-mile burst', 'it')).toBe('esplosione di 150 km');
        expect(localizeSpellArea('1-mile emanation', 'it')).toBe('emanazione di 1,5 km');
        expect(localizeSpellDuration('a year and a day', 'it')).toBe('un anno e un giorno');
        expect(localizeSpellDuration('a year and a day', 'en')).toBe('a year and a day');
        expect(localizeSpellDuration('see text', 'it')).toBe('vedi testo');
        expect(localizeSpellDuration('1 minute (see text)', 'it')).toBe('1 minuto (vedi testo)');
        expect(localizeSpellDuration('until the end of your turn', 'it')).toBe('fino alla fine del tuo turno');
        expect(localizeSpellDuration('1 minute or until discharged', 'it')).toBe('1 minuto o finché non viene scaricato');
        expect(localizeSpellDuration('1 year or until dismissed', 'it')).toBe('1 anno o finché non viene interrotto');
        expect(localizeSpellDuration('until used 10 times or until the target\'s body parts are removed from the doll', 'it'))
            .toBe('finché non viene usato 10 volte o finché le parti del corpo del bersaglio non vengono rimosse dalla bambola');
        expect(localizeSpellDuration('1 or more rounds', 'it')).toBe('1 o più round');
        expect(localizeSpellDuration('4d12 hours', 'it')).toBe('4d12 ore');
        // tipo di danno delle armi nel browser contenuti (ContentBrowser: browse.damage)
        expect(localizeSpellDamage('1d6 piercing', 'it')).toBe('1d6 perforante');
        expect(localizeSpellDamage('1d6 slashing', 'it')).toBe('1d6 tagliente');
    });
});
