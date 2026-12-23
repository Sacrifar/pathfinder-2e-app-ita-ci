/**
 * Ritocchi dal QA K16-3b (testi): etichetta Volo in testata/Profilo, nomi IT delle spunte di volo,
 * tipi di danno tradotti nel gruppo «Aura cinetica».
 */
import { describe, it, expect, beforeAll } from 'vitest';
import { getFeats } from '../data/pf2e-loader';
import { getContentNameIt } from '../data/translations';
import { getClassFeatureNameIt } from '../data/classFeatureNamesIt';
import { loadContentTranslations } from '../data/i18n';
import { it as itDict } from '../i18n/it';
import { en as enDict } from '../i18n/en';
import { formatSpeedLine, formatTypedSpeed, speedTypeLabel } from './speedLabel';
import { situationalTypeText } from './situationalTypeText';

const tIt = (k: string) => (itDict as Record<string, string>)[k] ?? k;
const tEn = (k: string) => (enDict as Record<string, string>)[k] ?? k;

describe('etichetta della Velocità di volo (testata e Profilo)', () => {
    it('IT: «Volo 9 m», mai «volare»', () => {
        expect(formatTypedSpeed('fly', 30, tIt, 'it')).toBe('Volo 9 m');
        const line = formatSpeedLine(30, { fly: 30 }, tIt, 'it');
        expect(line).toBe('9 m, Volo 9 m');
        expect(line).not.toMatch(/volare/i);
    });
    it('EN: «Fly 30 ft»', () => {
        expect(formatTypedSpeed('fly', 30, tEn, 'en')).toBe('Fly 30 ft');
        expect(formatSpeedLine(30, { fly: 30 }, tEn, 'en')).toBe('30 ft, Fly 30 ft');
    });
    it('gli altri tipi sono sostantivi come il pannello situazionale e senza velocità extra resta la sola terra', () => {
        expect(speedTypeLabel('swim', tIt)).toBe('Nuoto');
        expect(speedTypeLabel('climb', tIt)).toBe('Scalata');
        expect(speedTypeLabel('burrow', tIt)).toBe('Scavo');
        expect(formatSpeedLine(25, undefined, tIt, 'it')).toBe('7,5 m');
    });
});

describe('spunte di volo: etichetta IT leggibile', () => {
    beforeAll(async () => { await loadContentTranslations(); });
    const ATOMS = ['fly-on-shadowed-wings', 'furnace-form', 'liberating-dive', 'crowned-in-tempests-fury', 'rise-up', 'klingegeist', 'sanguine-evasion', 'unlimited-ghost-flight'];
    // Stessa catena del pannello situazionale (situationName): chiave i18n, poi nome IT del talento/impulso
    const feats = () => getFeats();
    const labelIt = (slug: string): { english: string; label: string } => {
        const norm = (s: string) => s.toLowerCase().replace(/['’]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
        const feat = feats().find(f => norm(f.name) === slug);
        expect(feat, `talento non trovato per ${slug}`).toBeTruthy();
        const key = `situational.situation.self:effect:${slug}`;
        const known = (itDict as Record<string, string>)[key];
        const label = known || getContentNameIt('feat', feat!.name) || getClassFeatureNameIt(feat!.name) || feat!.name;
        return { english: feat!.name, label };
    };
    it.each(ATOMS)('%s: nome IT, non quello inglese', slug => {
        const { english, label } = labelIt(slug);
        expect(label.toLowerCase()).not.toContain(english.toLowerCase().replace(/!$/, ''));
    });
    it('«Volare su Ali d\'Ombra attivo» (chiave della spunta)', () => {
        expect(tIt('situational.situation.self:effect:fly-on-shadowed-wings')).toBe("Volare su Ali d'Ombra attivo");
    });
});

describe('gruppo «Aura cinetica»: tipi di danno di resistenze e immunità', () => {
    it('IT: «air, electricity» → «Aria, Elettricità»', () => {
        const text = situationalTypeText('air, electricity', tIt, 'it');
        expect(text).toBe('Aria, Elettricità');
        expect(text).not.toMatch(/air|electricity/i);
    });
    it('EN: i tipi restano leggibili', () => {
        expect(situationalTypeText('fire', tEn, 'en')).toBe(tEn('damage.fire'));
        expect(situationalTypeText('air, electricity', tEn, 'en')).toMatch(/^Air, /);
    });
    it('un tipo singolo non cambia', () => {
        expect(situationalTypeText('fire', tIt, 'it')).toBe('Fuoco');
    });
});
