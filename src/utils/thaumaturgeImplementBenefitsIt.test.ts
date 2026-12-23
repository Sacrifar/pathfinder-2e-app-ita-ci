import { describe, it, expect } from 'vitest';
import { THAUMATURGE_IMPLEMENTS, getImplementBenefitText, type ImplementBenefitTier } from './thaumaturgeImplement';
import { THAUMATURGE_IMPLEMENT_BENEFITS_IT } from '../data/thaumaturgeImplementBenefitsIt';
import { parsePF2EAnnotations } from './pf2eAnnotationParser';

const TIERS: ImplementBenefitTier[] = ['initiate', 'adept', 'intensify', 'paragon'];
// Parole inglesi chiave che non devono comparire nelle sintesi italiane
const ENGLISH_WORDS = /\b(the|and|your|you|gain|against|target|bonus to|level|feet|foot|Strike|Exploit Vulnerability|Intensify)\b/;

describe('Taumaturgo: benefici implementi in italiano', () => {
    it('ogni implemento ha i 4 benefici IT non vuoti', () => {
        for (const impl of THAUMATURGE_IMPLEMENTS) {
            const it = THAUMATURGE_IMPLEMENT_BENEFITS_IT[impl.id];
            expect(it, impl.id).toBeDefined();
            for (const tier of TIERS) expect(it[tier].trim().length, `${impl.id} ${tier}`).toBeGreaterThan(10);
        }
    });

    it('i benefici IT non contengono parole inglesi chiave né nomi inglesi dei privilegi', () => {
        for (const impl of THAUMATURGE_IMPLEMENTS) {
            for (const tier of TIERS) {
                const text = getImplementBenefitText(impl.id, tier, 'it');
                expect(text, `${impl.id} ${tier}`).not.toMatch(ENGLISH_WORDS);
            }
        }
    });

    it('la lingua sceglie il testo: it → italiano, en (default) → inglese originale', () => {
        const amulet = THAUMATURGE_IMPLEMENTS.find(i => i.id === 'amulet')!;
        expect(getImplementBenefitText('amulet', 'initiate', 'en')).toBe(amulet.initiateBenefit);
        expect(getImplementBenefitText('amulet', 'initiate')).toBe(amulet.initiateBenefit);
        expect(getImplementBenefitText('amulet', 'initiate', 'it')).toBe(THAUMATURGE_IMPLEMENT_BENEFITS_IT.amulet.initiate);
        expect(getImplementBenefitText('amulet', 'initiate', 'it')).not.toBe(amulet.initiateBenefit);
        expect(getImplementBenefitText('nope', 'adept', 'it')).toBe('');
    });

    it('Regalia ha lo stesso nome IT della scelta (Regalia, non Insegne)', () => {
        expect(THAUMATURGE_IMPLEMENTS.find(i => i.id === 'regalia')!.nameIt).toBe('Regalia');
    });

    it('i link @UUID ...classfeatures.Item.<Implemento> mostrano il nome italiano', () => {
        const names: Record<string, string> = {
            Amulet: 'Amuleto', Bell: 'Campana', Chalice: 'Calice', Lantern: 'Lanterna', Mirror: 'Specchio',
            Regalia: 'Regalia', Shield: 'Scudo', Tome: 'Tomo', Wand: 'Bacchetta', Weapon: 'Arma',
        };
        for (const [en, it] of Object.entries(names)) {
            expect(parsePF2EAnnotations(`<li>@UUID[Compendium.pf2e.classfeatures.Item.${en}]</li>`, 'it')).toContain(it);
        }
        expect(parsePF2EAnnotations('<li>@UUID[Compendium.pf2e.classfeatures.Item.Amulet]</li>', 'en')).toContain('Amulet');
    });
});
