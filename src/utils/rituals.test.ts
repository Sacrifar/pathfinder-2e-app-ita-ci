import { describe, it, expect, beforeAll } from 'vitest';
import { loadContentTranslations } from '../data/i18n';
import { getSpells } from '../data/pf2e-loader';
import { localizeRitualCheck, localizeRitualCost, ritualFacts, spellToRitual } from './rituals';

// Cause T07: the ritual list showed English names, descriptions, checks and the cost
describe('rituals in Italian', () => {
    beforeAll(async () => { await loadContentTranslations(); });

    // Not through getRituals()/the loader cache: with isolate: false it may have been built before the Italian files
    it('copies the Italian name and description of the spell', () => {
        const base = getSpells().find(s => s.isRitual)!;
        const ritual = spellToRitual({ ...base, nameIt: 'Nome di prova', descriptionIt: 'Testo di prova' })!;
        expect(ritual.nameIt).toBe('Nome di prova');
        expect(ritual.descriptionIt).toBe('Testo di prova');
    });

    it('translates the checks of the known list', () => {
        expect(localizeRitualCheck('Occultism (trained)', 'it')).toBe('Occultismo (addestrato)');
        expect(localizeRitualCheck('Deception, Performance, Occultism, or Thievery', 'it')).toBe('Inganno, Intrattenere, Occultismo o Furto');
        expect(localizeRitualCheck('Fungus Lore (trained), Nature (expert)', 'it')).toBe('Conoscenza (Funghi) (addestrato), Natura (esperto)');
        expect(localizeRitualCheck('Religion (expert; you must be an angel)', 'it')).toBe('Religione (esperto; devi essere un angelo)');
        expect(localizeRitualCheck('Arcana (Expert) or Occultism (Expert)', 'it')).toBe('Arcano (esperto) o Occultismo (esperto)');
        expect(localizeRitualCheck('Arcana (master), Nature (master), Occultism (master), or Religion (master)', 'it'))
            .toBe('Arcano (maestro), Natura (maestro), Occultismo (maestro) o Religione (maestro)');
        expect(localizeRitualCheck('Arcana or Occultism (legendary)', 'it')).toBe('Arcano o Occultismo (leggendario)');
    });

    it('keeps the whole English text when a part is unknown, never a mix', () => {
        // Testo inventato, non presente nella tabella dei dati (`ritualTextsIt.ts`): resta intero in inglese
        const text = 'Arcana or Occultism (whichever the GM chooses), Survival';
        expect(localizeRitualCheck(text, 'it')).toBe(text);
        expect(localizeRitualCheck('see the text', 'it')).toBe('see the text');
        // Un testo libero dei dati si rende intero dalla tabella
        expect(localizeRitualCheck('see below', 'it')).toBe('vedi sotto');
    });

    it('leaves English untouched', () => {
        expect(localizeRitualCheck('Occultism (trained)', 'en')).toBe('Occultism (trained)');
        const cost = 'costumes, props, and reagents, plus cloth worth a total value of 10 gp x the target\'s level';
        expect(localizeRitualCost(cost, 'en')).toBe(cost);
        expect(localizeRitualCost(cost, 'it')).toBe('costumi, oggetti di scena e reagenti, più stoffa per un valore totale di 10 mo × il livello del bersaglio');
    });

    // QA ondata 2, FL-2: la riga dei rituali nel pannello Incantesimi e il suo browser non mostravano prove né costo
    describe('ritualFacts: prova primaria, secondaria e costo come sul pannello dei rituali', () => {
        const label = (key: string) => ({ 'rituals.primary': 'Primario', 'rituals.secondary': 'Secondario', 'rituals.cost': 'Costo' } as Record<string, string>)[key] ?? key;
        const full = () => getSpells().find(s => s.isRitual && s.ritualInfo?.primaryCheck && s.ritualInfo.secondaryCasters > 0 && s.ritualInfo.cost)!;

        it('un rituale con prove e costo ha tre voci, nell\'ordine primario, secondario, costo', () => {
            const spell = full();
            const facts = ritualFacts(spell, 'en', label);
            expect(facts.map(f => f.key)).toEqual(['primary', 'secondary', 'cost']);
            expect(facts[0].value).toBe(spell.ritualInfo!.primaryCheck);
            expect(facts[1].value).toBe(`${spell.ritualInfo!.secondaryCheck} ×${spell.ritualInfo!.secondaryCasters}`);
            expect(facts[2].value).toBe(spell.ritualInfo!.cost);
            expect(facts.map(f => f.label)).toEqual(['Primario', 'Secondario', 'Costo']);
        });

        it('in italiano le prove sono tradotte come nel pannello dei rituali', () => {
            const spell = { ...full(), ritualInfo: { primaryCheck: 'Occultism (trained)', secondaryCasters: 2, secondaryCheck: 'Arcana', cost: '' } };
            const facts = ritualFacts(spell, 'it', label);
            expect(facts).toEqual([
                { key: 'primary', label: 'Primario', value: 'Occultismo (addestrato)' },
                { key: 'secondary', label: 'Secondario', value: 'Arcano ×2' },
            ]);
        });

        it('senza dati del rito (incantesimo normale o rito senza prove) non c\'è nessuna voce, mai «—» o «undefined»', () => {
            const plain = getSpells().find(s => !s.isRitual)!;
            expect(ritualFacts(plain, 'it', label)).toEqual([]);
            expect(ritualFacts({ ...full(), ritualInfo: { primaryCheck: '', secondaryCasters: 0, secondaryCheck: '', cost: '' } }, 'en', label)).toEqual([]);
        });
    });

    // Without the loader cache: the names come from the same tables applyItalian reads
    it('every ritual of the data has an Italian name', async () => {
        const { getContentNameIt } = await import('../data/translations');
        const missing = getSpells().filter(s => s.isRitual && !getContentNameIt('spell', s.name)).map(s => s.name);
        expect(missing).toEqual([]);
    });
});
