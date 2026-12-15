/** L2 del banco: aumenti di caratteristica come funzioni (offerta e applicazione), su schede vere di scripts/qa/fixtures */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
    applyAbilityBoosts, applyLevelUpBoosts, boostsFromSources, getBoostSources, getLevelUpBoostRules, previewBoostScores,
    toggleBoostSource, toggleLevelUpBoost, toggleVoluntaryFlaw,
} from './boostActions';
import { ancestries } from '../data';
import type { Character } from '../types';

const fixture = (name: string): Character => JSON.parse(readFileSync(join(process.cwd(), 'scripts/qa/fixtures', `${name}.json`), 'utf8'));

/** La scheda in ingresso non si tocca: con un oggetto congelato ogni scrittura è un errore */
function frozen<T>(value: T): T {
    if (value && typeof value === 'object') {
        Object.values(value).forEach(frozen);
        Object.freeze(value);
    }
    return value;
}

const trained = (character: Character, ...names: string[]): Character => ({
    ...character, skills: character.skills.map(s => names.includes(s.name) ? { ...s, proficiency: 'trained' as const } : s),
});
const rank = (character: Character, name: string) => character.skills.find(s => s.name === name)?.proficiency;

describe('aumenti al 1°', () => {
    it('le fonti: stirpe con i fissi bloccati, background, classe con le sole caratteristiche chiave, quattro liberi', () => {
        const sources = getBoostSources(fixture('DC2-guerriero-mago-L5'));
        expect(sources.map(s => s.id)).toEqual(['ancestry', 'background', 'class', 'free']);
        expect([...sources[2].choices!].sort()).toEqual(['dex', 'str']);
        expect(sources[3].required).toBe(4);
    });

    it('stirpe con aumenti fissi (Elfo: Destrezza e Intelligenza): bloccati, uno libero, il difetto in vista', () => {
        const elf = ancestries.find(a => a.name === 'Elf')!;
        const sheet = { ...fixture('Q19b-investigatore-L9'), ancestryId: elf.id };
        const ancestry = getBoostSources({ ...sheet, abilityBoosts: { ...sheet.abilityBoosts, ancestry: ['wis'] } })[0];
        expect(ancestry.locked).toEqual(['dex', 'int']);
        expect(ancestry.selected).toEqual(['dex', 'int', 'wis']);
        expect(ancestry.required).toBe(3);
        expect(ancestry.flaws).toEqual(['con']);
        // i fissi non si tolgono né si sostituiscono con un clic
        expect(toggleBoostSource(ancestry, 'dex').selected).toEqual(['dex', 'int', 'wis']);
        expect(toggleBoostSource(ancestry, 'cha').selected).toEqual(['dex', 'int', 'cha']);
    });

    it('i clic fuori dalle regole della fonte non cambiano nulla (come i pulsanti spenti della finestra)', () => {
        // fonti congelate e copiate prima: una funzione che le cambiasse e le restituisse non passerebbe
        const fighter = frozen(getBoostSources(fixture('DC2-guerriero-mago-L5')).find(s => s.id === 'class')!);
        const fighterBefore = structuredClone(fighter);
        expect(fighter.choices).toBeDefined();
        expect(toggleBoostSource(fighter, 'int')).toEqual(fighterBefore);
        expect(fighter).toEqual(fighterBefore);
        const investigator = frozen(getBoostSources(fixture('Q19b-investigatore-L9')).find(s => s.id === 'class')!);
        expect(investigator.selected).toEqual(['int']);
        expect(toggleBoostSource(investigator, 'int').selected).toEqual(['int']);
        expect(toggleBoostSource(investigator, 'str').selected).toEqual(['int']);
        expect(investigator.selected).toEqual(['int']);
        // dentro le regole il clic funziona
        const dex = fighter.choices!.find(a => !fighter.selected.includes(a))!;
        expect(toggleBoostSource(fighter, dex).selected).toEqual([dex]);
    });

    it('le fonti restituite sono copie: modificarle non cambia le chiamate successive né la scheda', () => {
        const sheet = fixture('DC2-guerriero-mago-L5');
        const clean = structuredClone(getBoostSources(sheet));
        const picked = structuredClone(sheet.abilityBoosts);
        const spoiled = getBoostSources(sheet);
        const lists = ['selected', 'boosts', 'choices', 'locked', 'backgroundOptions', 'flaws'] as const;
        try {
            for (const source of spoiled) {
                source.selected.push('cha');
                source.boosts.push('free');
                source.choices?.pop();
                source.locked?.push('cha');
                source.backgroundOptions?.pop();
                source.flaws?.push('cha');
            }
            expect(getBoostSources(sheet)).toEqual(clean);
            expect(sheet.abilityBoosts).toEqual(picked);
        } finally {
            // i dati sono condivisi (isolate: false): se un riferimento tornasse, le liste si rimettono a posto anche con la prova rossa
            spoiled.forEach((source, i) => lists.forEach(key => {
                const list = source[key] as unknown[] | undefined;
                if (list) { list.length = 0; list.push(...((clean[i][key] as unknown[] | undefined) ?? [])); }
            }));
        }
    });

    it('il clic su una fonte piena scarta la scelta più vecchia; ripremuta la toglie', () => {
        const free = { id: 'free' as const, boosts: ['free' as const, 'free' as const, 'free' as const, 'free' as const], selected: ['str', 'dex', 'con', 'int'] as const, required: 4 };
        const source = { ...free, selected: [...free.selected] };
        expect(toggleBoostSource(source, 'wis').selected).toEqual(['dex', 'con', 'int', 'wis']);
        expect(toggleBoostSource(source, 'str').selected).toEqual(['dex', 'con', 'int']);
    });

    it('il difetto volontario si mette e si toglie', () => {
        expect(toggleVoluntaryFlaw(['str'], 'dex', [])).toEqual(['str', 'dex']);
        expect(toggleVoluntaryFlaw(['str', 'dex'], 'str', [])).toEqual(['dex']);
        expect(toggleVoluntaryFlaw([], 'con', ['con'])).toEqual([]);
    });

    it('applicare salva aumenti e regole facoltative, senza toccare la scheda in ingresso', () => {
        const sheet = frozen(fixture('DC2-guerriero-mago-L5'));
        const sources = getBoostSources(sheet).map(s => s.id === 'free' ? toggleBoostSource(s, 'cha') : s);
        const boosts = boostsFromSources(sources, sheet.abilityBoosts.levelUp);
        const options = { alternateAncestryBoosts: false, voluntaryFlaws: ['cha' as const] };
        const result = applyAbilityBoosts(sheet, previewBoostScores(sheet, boosts, options), boosts, options);
        expect(result.abilityBoosts).toEqual(boosts);
        expect(result.voluntaryFlaws).toEqual(['cha']);
        expect(result.alternateAncestryBoosts).toBeUndefined();
        expect(result.abilityScores).toEqual(previewBoostScores(sheet, boosts, options));
    });

    it('le abilità di Intelligenza di un livello senza posti vanno via, quelle di classe restano addestrate', () => {
        const base = fixture('Q19b-investigatore-L9');
        const sheet = frozen(trained({ ...base, intBonusSkills: { ...base.intBonusSkills, 2: ['Performance', 'Society'] } }, 'Performance', 'Society'));
        const result = applyAbilityBoosts(sheet, sheet.abilityScores, sheet.abilityBoosts);
        expect(result.intBonusSkills).toEqual({ 7: ['Crafting'] });
        expect(rank(result, 'Performance')).toBe('untrained');
        expect(rank(result, 'Society')).not.toBe('untrained');
        expect(rank(sheet, 'Performance')).toBe('trained');
    });
});

describe('aumenti ai livelli successivi', () => {
    it('quattro aumenti, oppure uno solo con gli aumenti graduali e il blocco', () => {
        expect(getLevelUpBoostRules(undefined, {}, 5)).toEqual({ gradual: false, required: 4, usedInBlock: [] });
        const gradual = { gradualAbilityBoosts: true } as Character['variantRules'];
        const levelUp = { 2: ['str' as const], 3: ['dex' as const], 5: ['con' as const], 7: ['int' as const] };
        expect(getLevelUpBoostRules(gradual, levelUp, 5).usedInBlock).toEqual(['str', 'dex']);
        expect(getLevelUpBoostRules(gradual, levelUp, 8).usedInBlock).toEqual(['int']);
        expect(getLevelUpBoostRules(gradual, levelUp, 12).usedInBlock).toEqual([]);
        expect(getLevelUpBoostRules(gradual, levelUp, 8).required).toBe(1);
    });

    it('il clic oltre il massimo non aggiunge', () => {
        expect(toggleLevelUpBoost(['str'], 'dex', 1)).toEqual(['str']);
        expect(toggleLevelUpBoost(['str'], 'str', 1)).toEqual([]);
        expect(toggleLevelUpBoost([], 'dex', 1)).toEqual(['dex']);
    });

    it('una caratteristica già usata nel blocco non si aggiunge, ma si può togliere', () => {
        expect(toggleLevelUpBoost([], 'str', 1, ['str'])).toEqual([]);
        expect(toggleLevelUpBoost([], 'dex', 1, ['str'])).toEqual(['dex']);
        expect(toggleLevelUpBoost(['str'], 'str', 1, ['str'])).toEqual([]);
    });

    it('tolta l\'Intelligenza del livello, va via l\'abilità che pagava; la scheda in ingresso resta intera', () => {
        const sheet = frozen(fixture('Q19b-investigatore-L9'));
        const result = applyLevelUpBoosts(sheet, 7, ['str']);
        expect(result.abilityBoosts.levelUp[7]).toEqual(['str']);
        expect(result.intBonusSkills).toEqual({});
        expect(sheet.intBonusSkills).toEqual({ 7: ['Crafting'] });
    });

    it('a quattro aumenti, l\'abilità tolta torna non addestrata', () => {
        const base = fixture('DC2-guerriero-mago-L5');
        const sheet = frozen(trained({ ...base, intBonusSkills: { 5: ['Nature'] } }, 'Nature'));
        const result = applyLevelUpBoosts(sheet, 5, sheet.abilityBoosts.levelUp[5]!.filter(a => a !== 'int'));
        expect(result.intBonusSkills).toEqual({});
        expect(rank(result, 'Nature')).toBe('untrained');
    });
});
