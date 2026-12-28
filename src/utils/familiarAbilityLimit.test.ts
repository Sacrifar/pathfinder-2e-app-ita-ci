/**
 * Numero di abilità del famiglio selezionabili al giorno. Fonte: le regole `ActiveEffectLike` su `system.attributes.familiarAbilities.value` dei
 * talenti (e le loro description): base = il valore `upgrade` più alto (2 con Pet), più le aggiunte. Strega: una selezionabile in più al 1°, 6°,
 * 12° e 18° (quella unica del patrono è a parte); la Dedizione da Strega no («the normal number of abilities for a familiar»).
 */
import fs from 'node:fs';
import path from 'node:path';
import { describe, it, expect } from 'vitest';
import { createEmptyCharacter, type Character } from '../types/character';
import { getClassIdByName } from '../data/classMetadata';
import { getFeats } from '../data/pf2e-loader';
import { getFamiliarAbilityLimit, FAMILIAR_BASE_FEATS, FAMILIAR_EXTRA_FEATS } from './runesmithFamiliar';

const character = (className: string, level: number, feats: Array<[string, number]> = []): Character => ({
    ...createEmptyCharacter(),
    classId: getClassIdByName(className)!,
    level,
    feats: feats.map(([featId, featLevel]) => ({ featId, level: featLevel, source: 'class' as const, slotType: 'class' as const })),
});
const limit = (className: string, level: number, feats: Array<[string, number]> = []) => getFamiliarAbilityLimit(character(className, level, feats));

describe('limite delle abilità del famiglio', () => {
    it('Animista con Famiglio Incredibile dal 10° o concesso al 9°', () => {
        for (const id of ['incredible-familiar-animist', 'OnlmhRfHvtwgY2Z4']) {
            const feats: Array<[string, number]> = [['enhanced-familiar', 2], [id, 10]];
            expect(limit('Animist', 9, feats)).toBe(4);
            expect(limit('Animist', 10, feats)).toBe(6);
            expect(limit('Animist', 9, [[id, 9]])).toBe(6);
        }
    });
    it('senza talenti: 2', () => {
        expect(limit('Fighter', 20)).toBe(2);
    });

    it.each([['enhanced-familiar'], ['N7dTFxpjXGn4ddq8']])('Famiglio Potenziato (%s): 4, e non sopra il suo livello', featId => {
        expect(limit('Sorcerer', 2, [[featId, 2]])).toBe(4);
        expect(limit('Sorcerer', 1, [[featId, 2]])).toBe(2);
    });

    it.each([['incredible-familiar'], ['Joy1e6pdqx6fN9mH'], ['incredible-familiar-familiar-master']])('Famiglio Incredibile (%s): 6', featId => {
        // quello del Maestro dei Famigli è un talento d'archetipo: vale solo con la sua Dedizione
        const dedication: Array<[string, number]> = featId === 'incredible-familiar-familiar-master' ? [['familiar-master-dedication', 4]] : [];
        const feats: Array<[string, number]> = [['enhanced-familiar', 2], ...dedication, [featId, 10]];
        expect(limit('Thaumaturge', 10, feats)).toBe(6);
        expect(limit('Thaumaturge', 9, feats)).toBe(4);
    });

    it.each([[1, 3], [5, 3], [6, 4], [12, 5], [18, 6], [20, 6]])('Strega di %i° livello: %i', (level, want) => {
        expect(limit('Witch', level)).toBe(want);
    });

    it('Strega con Famiglio Incredibile: 6 più le sue', () => {
        expect(limit('Witch', 12, [['enhanced-familiar', 2], ['incredible-familiar', 8]])).toBe(9);
    });

    it('la Dedizione da Strega non dà le abilità in più della Strega', () => {
        expect(limit('Fighter', 12, [['witch-dedication', 2]])).toBe(2);
    });

    it('Compagno Reincarnato: due abilità in più dal 14°', () => {
        for (const featId of ['reincarnated-companion', 'z74e0oQxRSiviC91']) {
            expect(limit('Fighter', 14, [[featId, 14]]), featId).toBe(4);
            expect(limit('Fighter', 13, [[featId, 14]]), featId).toBe(2);
        }
    });

    it('i talenti con scelte riservate danno il loro numero (le riserve sono in familiarAbilitySlots.ts)', () => {
        const rows: Array<[string, number, string]> = [
            ['psychopomp-familiar', 3, 'soul-warden-dedication'], ['enhanced-psychopomp-familiar', 4, 'soul-warden-dedication'],
            ['draconic-familiar', 4, 'draconic-acolyte-dedication'], ['emissary-familiar', 4, 'rivethun-emissary-dedication'],
            ['elemental-familiar', 3, 'elementalist-dedication'],
        ];
        for (const [featId, want, dedication] of rows) {
            expect(limit('Fighter', 12, [[dedication, 2], [featId, 8]]), featId).toBe(want);
            expect(limit('Fighter', 7, [[dedication, 2], [featId, 8]]), `${featId} sotto il livello`).toBe(2);
        }
    });

    it('il famiglio non morto ne sceglie una sola, anche con Pet; potenziato, tre', () => {
        expect(limit('Necromancer', 4, [['undead-familiar', 1], ['pet', 1]])).toBe(1);
        expect(limit('Necromancer', 4, [['undead-familiar', 1], ['enhanced-undead-familiar', 2]])).toBe(3);
    });

    it('la tabella copre le regole Foundry: ogni talento che cambia il numero è in tabella o ha un motivo per non esserci', () => {
        /** Regole che la tabella non traduce, col motivo */
        const RESERVED = 'una o più scelte sono riservate ad abilità che il catalogo non offre ancora (causa N03): contarle darebbe scelte libere in più';
        const NOT_COUNTED: Record<string, string> = {
            // slot a parte, già contati da canToggleAbility (utils/leshyFamiliar.ts)
            'leshy-familiar-secrets': 'slot leshy fuori dal limite',
            'elemental-familiar': RESERVED, // un'abilità elementale
            'psychopomp-familiar': RESERVED, // Parlare obbligata e una da psicopompo
            'enhanced-psychopomp-familiar': RESERVED, // come sopra, con due da psicopompo
            'draconic-familiar': RESERVED, // Drago obbligata
            'emissary-familiar': RESERVED, // Sincronizzare lo Spirito obbligata
        };
        const root = path.resolve(__dirname, '../data/pf2e/feats');
        const walk = (dir: string): string[] => fs.readdirSync(dir, { withFileTypes: true })
            .flatMap(e => (e.isDirectory() ? walk(path.join(dir, e.name)) : e.name.endsWith('.json') ? [path.join(dir, e.name)] : []));
        const bySlug = new Map(getFeats().map(f => [f.rawId, f.id]));
        const problems: string[] = [];
        let seen = 0;
        for (const file of walk(root)) {
            const text = fs.readFileSync(file, 'utf8');
            if (!text.includes('system.attributes.familiarAbilities.value')) continue;
            const json = JSON.parse(text) as { _id: string; system: { rules: Array<{ path?: string; mode?: string; value?: unknown }> } };
            const name = path.basename(file, '.json');
            for (const rule of json.system.rules.filter(r => r.path === 'system.attributes.familiarAbilities.value')) {
                seen += 1;
                if (NOT_COUNTED[name]) continue;
                const table = rule.mode === 'add' ? FAMILIAR_EXTRA_FEATS : FAMILIAR_BASE_FEATS;
                const entry = table.find(e => e.id === json._id);
                // un `upgrade` a 2 è la base di tutti i famigli (Pet): in tabella solo se supera un talento che la abbassa
                if (!entry) { if (!(rule.mode === 'upgrade' && rule.value === 2)) problems.push(`${name}: ${rule.mode} ${rule.value} non in tabella`); continue; }
                if (entry.value !== rule.value) problems.push(`${name}: ${entry.value} in tabella, ${rule.value} nei dati`);
                if (bySlug.get(json._id) !== entry.slug) problems.push(`${name}: slug ${entry.slug}, nel loader ${bySlug.get(json._id)}`);
            }
        }
        expect(seen).toBeGreaterThan(25);
        expect(problems).toEqual([]);
    });
});
