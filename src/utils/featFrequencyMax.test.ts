/**
 * Lotto H4 · L9: gli usi giornalieri (`frequency-max`) e gli intervalli di un'azione che un talento cambia (`frequency-per` con un'azione come bersaglio, o con un'opzione
 * del tavolo come l'Enhancement dell'Automa) sono un promemoria breve nel dettaglio del talento: la scheda non conta gli usi, il testo del talento li dice.
 * Descrizioni: Many Guises «You can use Shifting Faces three times per day instead of once per day»; Ancillary Motes «You can use Crystalline Dust one more time per day.
 * You can take this feat more than once, gaining one more use … each time»; Poison Weapon (daily preparations: «a number of simple injury poisons equal to your level»);
 * Ka Stone Ritual «Frequency a number of times each day equal to the number of class feats you have from the Living Monolith archetype»; Unbelievable Luck «You can use
 * the Accidental Shot activity … once per hour instead of once per day»; Dragonblood Paragon (Venomtail Kobold: Tail Toxin 2 times per day); Rain of Bolts «Enhancement …
 * You can use Rain of Bolts once per hour instead of once per day».
 */
import { describe, it, expect, beforeAll } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character, CharacterFeat } from '../types';
import { getFeats } from '../data/pf2e-loader';
import { loadContentTranslations } from '../data/i18n';
import { en } from '../i18n/en';
import { it as italian } from '../i18n/it';
import { featFrequencyNote } from './featFrequency';

const tEn = (k: string) => (en as Record<string, string>)[k] ?? k;
const tIt = (k: string) => (italian as Record<string, string>)[k] ?? k;
const feat = (slug: string) => { const f = getFeats().find(x => x.id === slug); expect(f, slug).toBeDefined(); return f!; };
const entry = (slug: string, level: number, extra: Partial<CharacterFeat> = {}): CharacterFeat => ({ featId: feat(slug).rawId || feat(slug).id, level, source: 'ancestry', slotType: 'ancestry', ...extra } as CharacterFeat);
const sheet = (level: number, feats: CharacterFeat[], extra: Partial<Character> = {}): Character => ({ ...createEmptyCharacter(), level, feats, ...extra } as unknown as Character);

describe('usi giornalieri e intervalli delle azioni nel dettaglio del talento (L9)', () => {
    beforeAll(async () => { await loadContentTranslations(); });

    it('Many Guises (Kitsune): Shifting Faces 3 volte al giorno, con la fonte; senza Many Guises nessuna nota', () => {
        const c = sheet(9, [entry('shifting-faces', 5), entry('many-guises-kitsune', 9)]);
        expect(featFrequencyNote(c, feat('shifting-faces'), tEn, 'en')).toBe('Frequency: 3 times per day (Many Guises (Kitsune))');
        expect(featFrequencyNote(c, feat('shifting-faces'), tIt, 'it')).toMatch(/^Frequenza: 3 volte al giorno \(/);
        expect(featFrequencyNote(sheet(9, [entry('shifting-faces', 5)]), feat('shifting-faces'), tEn, 'en')).toBeNull();
        // invariante del livello: sotto il 9° la regola non vale
        expect(featFrequencyNote(sheet(8, [entry('shifting-faces', 5), entry('many-guises-kitsune', 9)]), feat('shifting-faces'), tEn, 'en')).toBeNull();
    });

    it('Poison Weapon: usi = livello del personaggio (il livello che cambia cambia il numero)', () => {
        expect(featFrequencyNote(sheet(10, [entry('poison-weapon', 4)]), feat('poison-weapon'), tEn, 'en')).toBe('Frequency: 10 times per day (Poison Weapon)');
        expect(featFrequencyNote(sheet(4, [entry('poison-weapon', 4)]), feat('poison-weapon'), tEn, 'en')).toBe('Frequency: 4 times per day (Poison Weapon)');
    });

    it('Ancillary Motes si può prendere più volte: Crystalline Dust (Extraplanar Haze) 1 + una per copia', () => {
        expect(featFrequencyNote(sheet(9, [entry('extraplanar-haze', 5), entry('ancillary-motes', 9)]), feat('extraplanar-haze'), tEn, 'en')).toMatch(/^Frequency: 2 times per day \(/);
        const twice = sheet(11, [entry('extraplanar-haze', 5), entry('ancillary-motes', 9), entry('ancillary-motes', 11)]);
        expect(featFrequencyNote(twice, feat('extraplanar-haze'), tEn, 'en')).toMatch(/^Frequency: 3 times per day \(/);
    });

    it('Ka Stone Ritual: usi = numero di talenti dell\'archetipo Living Monolith (formula dei flag)', () => {
        const one = sheet(8, [{ featId: feat('ka-stone-ritual').rawId || 'ka-stone-ritual', level: 4, source: 'class', slotType: 'class' } as CharacterFeat]);
        // Senza Dedizione il talento non modifica la frequenza.
        expect(featFrequencyNote(one, feat('ka-stone-ritual'), tEn, 'en')).toBeNull();
        const attunement: CharacterFeat = { featId: feat('attunement-to-stone').rawId!, level: 6, source: 'class', slotType: 'class' };
        expect(featFrequencyNote(sheet(8, [...one.feats, attunement]), feat('ka-stone-ritual'), tEn, 'en')).toBeNull();
        const two = sheet(8, [{ featId: 'living-monolith-dedication', level: 2, source: 'class', slotType: 'class' }, ...one.feats]);
        expect(featFrequencyNote(two, feat('ka-stone-ritual'), tEn, 'en')).toMatch(/^Frequency: 2 times per day/);
        const three = sheet(8, [...two.feats, attunement]);
        expect(featFrequencyNote(three, feat('ka-stone-ritual'), tEn, 'en')).toMatch(/^Frequency: 3 times per day/);
    });

    it('Unbelievable Luck: Accidental Shot (azione) una volta all\'ora, scritto nel dettaglio del talento che lo cambia', () => {
        const c = sheet(8, [entry('unbelievable-luck', 8)]);
        const note = featFrequencyNote(c, feat('unbelievable-luck'), tEn, 'en');
        expect(note).toContain('Accidental Shot');
        expect(note).toContain('once per hour');
    });

    it('Dragonblood Paragon: Tail Toxin 2 volte al giorno solo scegliendo Venomtail Kobold', () => {
        const withPick = sheet(9, [entry('dragonblood-paragon', 9, { choices: ['venomtail-kobold'] })]);
        const note = featFrequencyNote(withPick, feat('dragonblood-paragon'), tEn, 'en');
        expect(note).toContain('Tail Toxin');
        expect(note).toContain('2 times per day');
        expect(featFrequencyNote(sheet(9, [entry('dragonblood-paragon', 9, { choices: ['strongjaw-kobold'] })]), feat('dragonblood-paragon'), tEn, 'en')).toBeNull();
    });

    it('Rain of Bolts: una volta all\'ora solo con l\'Enhancement scelto (Automa), una volta al giorno altrimenti', () => {
        const plain = sheet(17, [entry('rain-of-bolts', 9)]);
        expect(featFrequencyNote(plain, feat('rain-of-bolts'), tEn, 'en')).toBeNull();
        // il Potenziamento di un talento di 9° si ottiene con Greater Augmentation (17°): `choices` 0 = lista greater
        const enhanced = sheet(17, [entry('rain-of-bolts', 9), entry('greater-augmentation', 17, { choices: ['rain-of-bolts', '', '', '', ''] })]);
        expect(featFrequencyNote(enhanced, feat('rain-of-bolts'), tEn, 'en')).toBe('Frequency: once per hour (Rain of Bolts)');
    });
});
