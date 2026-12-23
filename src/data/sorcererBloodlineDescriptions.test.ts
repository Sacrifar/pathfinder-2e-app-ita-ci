/**
 * Revisione #518 P1: le descrizioni brevi delle stirpi dello Stregone (barra laterale e scheda) erano inventate
 * («Ottieni resistenze elementali», «resistenze draconiche e arma a soffio»). Ora dicono tradizione, abilità della stirpe
 * e Magia del Sangue: qui si confrontano con le tabelle dell'app e con la description Foundry del privilegio.
 */
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { getSpecializationById } from './classSpecializations';
import { BLOODLINE_SKILLS, getBloodlineSkillIds } from '../utils/bloodlineSkills';
import { getBloodlineTradition } from '../utils/sorcererBloodlineInfo';
import { en as enDict } from '../i18n/en';
import { it as itDict } from '../i18n/it';

const TRADITION_IT: Record<string, string> = { arcane: 'arcana', divine: 'divina', occult: 'occulta', primal: 'primordiale' };

/** Testo semplice della description Foundry del privilegio «Bloodline: <Nome>» */
function foundryText(key: string): string {
    const file = resolve(__dirname, `pf2e/class-features/bloodline-${key}.json`);
    const json = JSON.parse(readFileSync(file, 'utf8')) as { system: { description: { value: string } } };
    return json.system.description.value
        .replace(/@UUID\[[^\]]*\]\{([^}]*)\}/g, '$1')
        .replace(/@UUID\[[^\]]*\.Item\.([^\]]*)\]/g, '$1')
        .replace(/<[^>]+>/g, ' ')
        .replace(/\s+/g, ' ');
}

const skillName = (dict: Record<string, string>, id: string) => dict[`effects.choiceValue.${id}`];
const KEYS = Object.keys(BLOODLINE_SKILLS);

describe('descrizioni brevi delle stirpi dello Stregone', () => {
    it('ci sono tutte le 18 stirpi', () => {
        expect(KEYS).toHaveLength(18);
        for (const key of KEYS) expect(getSpecializationById(`bloodline_${key}`), key).not.toBeNull();
    });

    it.each(KEYS.filter(k => k !== 'draconic'))('%s: tradizione e abilità uguali alle tabelle e ai dati Foundry', key => {
        const spec = getSpecializationById(`bloodline_${key}`)!;
        const tradition = getBloodlineTradition(key)!;
        const skills = getBloodlineSkillIds(key);
        const foundry = foundryText(key);

        // Le tabelle dell'app concordano con la Foundry
        expect(foundry).toMatch(new RegExp(`(?:Tradition|Spell List) ${tradition}\\b`));
        expect(foundry).toContain(`Bloodline Skills ${skills.map(s => skillName(enDict, s)).join(', ')}`);

        // EN e IT dicono la stessa tradizione e le stesse abilità
        expect(spec.description).toMatch(new RegExp(`^Tradition: ${tradition}\\. Bloodline skills: ${skills.map(s => skillName(enDict, s)).join(', ')}\\. `));
        expect(spec.descriptionIt).toMatch(new RegExp(`^Tradizione: ${TRADITION_IT[tradition]}\\. Abilità della linea di sangue: ${skills.map(s => skillName(itDict, s)).join(', ')}\\. `));
    });

    it('draconica: tradizione e seconda abilità dipendono dall\'esemplare, come nei dati', () => {
        const spec = getSpecializationById('bloodline_draconic')!;
        expect(foundryText('draconic')).toContain('Tradition variable');
        expect(spec.description).toContain('Tradition: that of your dragon exemplar (arcane, divine, occult or primal). Bloodline skills: Intimidation and');
        expect(spec.descriptionIt).toContain('Tradizione: quella del tuo esemplare di drago (arcana, divina, occulta o primordiale). Abilità della linea di sangue: Intimidazione e');
        for (const exemplar of ['arcane', 'divine', 'occult', 'primal']) {
            expect(getBloodlineTradition('draconic', exemplar)).toBe(exemplar);
            expect(getBloodlineSkillIds('draconic', exemplar)).toHaveLength(2);
        }
    });

    it.each(KEYS)('%s: i bonus e le penalità della Magia del Sangue sono quelli della Foundry', key => {
        const spec = getSpecializationById(`bloodline_${key}`)!;
        const foundry = foundryText(key);
        expect(foundry, key).toContain('Blood Magic');
        const bloodMagic = foundry.slice(foundry.indexOf('Blood Magic'));
        expect(spec.description).toContain('Blood Magic');
        expect(spec.descriptionIt).toContain('Magia del Sangue');
        const numbers = (text: string) => (text.match(/[+–-]\d+ status (?:bonus|penalty)/g) ?? []).map(n => n.replace('-', '–'));
        for (const n of numbers(spec.description)) expect(numbers(bloodMagic), `${key}: ${n}`).toContain(n);
        // Le stesse cifre in italiano
        const it = (spec.descriptionIt ?? '').match(/(?:bonus|penalità) di stato di [+–-]\d+/g) ?? [];
        expect(it.length, key).toBe(numbers(spec.description).length);
    });

    it('nessuna resistenza o arma a soffio inventata', () => {
        for (const key of KEYS) {
            const spec = getSpecializationById(`bloodline_${key}`)!;
            expect(spec.description, key).not.toMatch(/resistance|breath weapon/i);
            expect(spec.descriptionIt, key).not.toMatch(/resistenz|arma a soffio/i);
        }
    });
});
