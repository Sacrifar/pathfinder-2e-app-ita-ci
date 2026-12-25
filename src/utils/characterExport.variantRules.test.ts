import { describe, it, expect } from 'vitest';
import { createEmptyCharacter, migrateCharacter } from '../types';
import type { Character, CharacterFeat } from '../types';
import { prepareImportedCharacter } from './characterExport';
import { CLASS_FEATURE_FEAT_GRANT_PREFIX } from './classFeatureGrantedFeats';
import { recalculateCharacter } from './characterRecalculator';
import { initializeSpellcastingForClass } from './spellcastingInitializer';
import { migrateFeatIds, recalculateDedicationTracking } from './archetypeDedication';
import { getClassIdByName } from '../data/classMetadata';
import { getFeats } from '../data';

/** Same steps CharacterSheetPage applies when it opens a stored character. */
function loadLikeSheet(c: Character): Character {
    let m = migrateCharacter(c);
    m = migrateFeatIds(m);
    if (!m.archetypeDedications || Object.keys(m.archetypeDedications).length === 0) m = recalculateDedicationTracking(m);
    return recalculateCharacter(initializeSpellcastingForClass(m));
}

function buildCharacter(): Character {
    const c = createEmptyCharacter();
    c.name = 'Variant Hero';
    c.level = 8;
    c.classId = getClassIdByName('Fighter')!;
    c.secondaryClassId = getClassIdByName('Wizard');
    c.variantRules = {
        freeArchetype: true, freeArchetypeIgnoreDedicationRestriction: true, dualClass: true, ancestryParagon: true,
        automaticBonusProgression: true, gradualAbilityBoosts: true, proficiencyWithoutLevel: true,
    };
    c.abilityBoosts = {
        ancestry: ['str', 'dex'], background: ['con', 'int'], class: 'str', free: ['wis', 'cha'],
        levelUp: { 2: ['str'], 3: ['dex'], 4: ['con'], 5: ['int'], 6: ['wis'], 7: ['cha'], 8: ['str'] },
    };
    c.abpSkillChoices = { 3: ['acrobatics'], 6: ['athletics', 'stealth'] };
    c.skillIncreases = { 3: 'athletics', 5: 'acrobatics', 7: 'stealth' };
    const names = ['Rogue Dedication', 'Toughness', 'Natural Ambition', 'Shield Block', 'Power Attack', 'Reactive Shield'];
    const all = getFeats();
    const id = (n: string) => all.find(f => f.name === n)?.id ?? n.toLowerCase().replace(/\s+/g, '-');
    const [ded, anc1, anc2, , cls, arch] = names.map(id);
    const feat = (f: Partial<CharacterFeat> & { featId: string }): CharacterFeat =>
        ({ level: 2, source: 'class', ...f });
    c.feats = [
        feat({ featId: ded, level: 2, source: 'class', slotType: 'archetype', choices: ['stealth'], choiceMap: { skill: 'stealth' } }),
        feat({ featId: arch, level: 4, source: 'class', slotType: 'archetype' }),
        feat({ featId: anc1, level: 1, source: 'ancestry', slotType: 'ancestry' }),
        feat({ featId: anc2, level: 2, source: 'ancestry', slotType: 'ancestry' }),
        feat({ featId: cls, level: 2, source: 'class', slotType: 'class' }),
        feat({ featId: cls, level: 20, source: 'class', slotType: 'class', choices: ['above-level'] }),
    ];
    return c;
}

const strip = (c: Character) => ({
    variantRules: c.variantRules,
    secondaryClassId: c.secondaryClassId,
    abilityBoosts: c.abilityBoosts,
    abpSkillChoices: c.abpSkillChoices,
    skillIncreases: c.skillIncreases,
    level: c.level,
    // le voci scelte dal giocatore: il talento che la classe concede lo riscrive il ricalcolo (controllato a parte)
    feats: c.feats.filter(f => !f.grantedBy?.startsWith(CLASS_FEATURE_FEAT_GRANT_PREFIX))
        .map(f => ({ featId: f.featId, level: f.level, source: f.source, slotType: f.slotType, choices: f.choices })),
});

describe('JSON export round-trip with every variant rule enabled', () => {
    it('is JSON-safe (no Map/Set/function values)', () => {
        const seen: string[] = [];
        const walk = (v: unknown, p: string) => {
            if (v instanceof Map || v instanceof Set || typeof v === 'function') seen.push(p);
            if (Array.isArray(v)) v.forEach((x, i) => { if (x === undefined) seen.push(`${p}[${i}]`); walk(x, `${p}[${i}]`); });
            else if (v && typeof v === 'object') Object.entries(v).forEach(([k, x]) => walk(x, `${p}.${k}`));
        };
        walk(loadLikeSheet(buildCharacter()), 'c');
        expect(seen).toEqual([]);
    });

    it('keeps all user-entered variant data through export -> import -> sheet load', () => {
        const original = buildCharacter();
        const exported = JSON.parse(JSON.stringify(original)) as Character;
        const imported = prepareImportedCharacter(migrateCharacter(exported));
        const sheet = loadLikeSheet(imported);
        expect(strip(sheet)).toEqual(strip(original));
        // il Guerriero riceve il Parare con lo Scudo dalla classe: una voce sola, anche dopo un secondo giro
        const fromClass = (c: Character) => c.feats.filter(f => f.grantedBy?.startsWith(CLASS_FEATURE_FEAT_GRANT_PREFIX)).map(f => f.featId);
        expect(fromClass(sheet)).toEqual(['shield-block']);
        expect(fromClass(loadLikeSheet(JSON.parse(JSON.stringify(sheet)) as Character))).toEqual(['shield-block']);
        // recalculation may add derived choiceMap keys but must never drop the user's own
        for (const f of original.feats.filter(f => f.choiceMap)) {
            const kept = sheet.feats.find(x => x.featId === f.featId && x.level === f.level);
            expect(kept?.choiceMap).toMatchObject(f.choiceMap!);
        }
        // exporting the loaded sheet again must still contain everything
        expect(strip(JSON.parse(JSON.stringify(sheet)))).toEqual(strip(original));
    });
});
