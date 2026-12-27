/**
 * Decisione dell'utente: i tiri salvezza si scrivono sempre «su Tempra/Riflessi/Volontà», senza articolo.
 */
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const FILES = [
    'feats.it.json', 'spells.it.json', 'equipment.it.json', 'equipment-combat.it.json',
    'actions.it.json', 'conditions.it.json', 'backgrounds.it.json', 'criticaldeck.it.json',
];
const CON_ARTICOLO = /(?<![\p{L}])su(?:lla|lle|llo|ll['’]|l|i|gli)\s+(?:Tempra|Riflessi|Volontà)(?![\p{L}])/giu;

// Anche le CD: «CD su Tempra/Riflessi/Volontà», mai «CD di» (decisione utente 2026-12-07)
const CD_SBAGLIATA = /(?<![\p{L}])CD (?:di|della|del|dei|sulla|sul|sui|sulle) (?:Tempra|Riflessi|Volontà)(?![\p{L}])/giu;
// La seconda difesa di una coppia segue la stessa forma: «CD su Tempra o su Riflessi», non «o di/dei Riflessi»
const CD_A_META = /(?<![\p{L}])CD su (?:Tempra|Riflessi|Volontà),? (?:e|o|oppure) (?:di|dei|della|del|sui|sulla|sul) (?:Tempra|Riflessi|Volontà)(?![\p{L}])/giu;

describe('CD «su» anche per la seconda difesa', () => {
    it('nessuna frase a metà nei testi italiani', () => {
        const dir = join(process.cwd(), 'src/data');
        const files = (readdirSync(dir, { recursive: true }) as string[])
            .map(f => f.replace(/\\/g, '/'))
            .filter(f => /^(i18n\/.*\.json|[^/]*\.ts|classFeatureDescriptionsIt\/.*\.ts|heritageDescriptionsItParts\/.*\.ts)$/.test(f) && !f.endsWith('.test.ts'));
        const trovati = files.flatMap(f => (readFileSync(join(dir, f), 'utf8').match(CD_A_META) ?? []).map(m => `${f}: ${m}`));
        expect(trovati).toEqual([]);
    });
});

// Testi italiani scritti nei .ts di src/data
const TS_FILES = [
    'translations.ts', 'armorRunes.ts', 'eidolonTemplates.ts', 'classSpecializationDescriptionsIt.ts', 'heritageDescriptionsIt.ts',
    'classFeatureDescriptionsIt/psychic.ts', 'classFeatureDescriptionsIt/summoner.ts',
    'heritageDescriptionsItParts/part1.ts', 'heritageDescriptionsItParts/part2.ts', 'heritageDescriptionsItParts/part3.ts',
];

describe('CD «su», mai «di»', () => {
    it.each([...FILES.map(f => `i18n/${f}`), ...TS_FILES])('%s', file => {
        const text = readFileSync(join(process.cwd(), 'src/data', file), 'utf8');
        expect(text.match(CD_SBAGLIATA) ?? []).toEqual([]);
    });
});

const CREATURE_FILES = (readdirSync(join(process.cwd(), 'src/data/i18n'), { recursive: true }) as string[])
    .filter(f => f.startsWith('creature') && f.endsWith('.json'));

describe('CD «su» nei testi delle creature', () => {
    it.each(CREATURE_FILES)('%s', file => {
        const text = readFileSync(join(process.cwd(), 'src/data/i18n', file), 'utf8');
        expect(text.match(CD_SBAGLIATA) ?? []).toEqual([]);
    });
});

// Anche con il collegamento al tiro («sulla @Check[will…]») e con «di» («tiro salvezza di Tempra», «su Volontà e di Riflessi»)
const CON_ARTICOLO_CHECK = /(?<![\p{L}])su(?:lla|lle|llo|l|i|gli)\s+@Check\[(?:type:)?(?:fortitude|reflex|will)/giu;
const CON_DI = /(?:salvezza(?: base)?|su (?:Tempra|Riflessi|Volontà) (?:e|o)) di (?:Tempra|Riflessi|Volontà)(?![\p{L}])/giu;
const CLASS_FEATURE_FILES = (readdirSync(join(process.cwd(), 'src/data/classFeatureDescriptionsIt')) as string[])
    .filter(f => f.endsWith('.ts') && !f.endsWith('.test.ts'))
    .map(f => `classFeatureDescriptionsIt/${f}`);

describe('tiri salvezza «su», senza articolo', () => {
    it.each([...new Set([...FILES.map(f => `i18n/${f}`), ...TS_FILES, ...CLASS_FEATURE_FILES])])('%s', file => {
        const text = readFileSync(join(process.cwd(), 'src/data', file), 'utf8');
        expect([CON_ARTICOLO, CON_ARTICOLO_CHECK, CON_DI].flatMap(re => text.match(re) ?? [])).toEqual([]);
    });
});
