// L'adattatore prende dal copione ciò che è esplicito e dal PG solo le scelte lasciate aperte (oracolo.md §4).
import { describe, expect, it } from 'vitest';
import type { Character } from '../../types';
import { createEmptyCharacter } from '../../types/character';
import type { Copione } from '../banco/azioni';
import { colpiDaRighe, flagDi, scelteDa } from './adattatore';

const copione: Copione = [
    { a: 'specializzazione', livello: 1, nome: 'Thief' },
    { a: 'aumenti iniziali', livello: 1, chiave: 'dex', stirpe: ['dex', 'con'], background: ['dex', 'con'], liberi: ['dex', 'con', 'wis', 'int'] },
    { a: 'addestramento', livello: 1, nomi: ['Acrobatics'], completa: true, riservate: [] },
    { a: 'abilità', livello: 2, nome: 'stealth', grado: 'expert', riservate: [] },
    { a: 'talento', livello: 3, posto: 'general', nome: 'Toughness' },
    { a: 'aumenti', livello: 5, nomi: ['dex', 'int', 'con', 'wis'] },
];

const pg = (dati: Partial<Character>): Character => ({ ...createEmptyCharacter(), level: 5, ...dati });
const tough = { featId: 'toughness', level: 3, source: 'general' as const };

describe('adattatore copione + PG → scelte dell’oracolo', () => {
    it('aumenti e sottoclasse dal copione, abilità aperte dal PG', () => {
        const { scelte, avvisi, discordanze } = scelteDa('rogue', copione, pg({
            manualSkillTraining: ['Acrobatics', 'Deception'], skillIncreases: { 2: 'Stealth', 4: 'Athletics' }, intBonusSkills: { 5: ['Arcana'] },
            feats: [tough],
        }));
        expect(scelte.sottoclasse).toBe('Thief');
        expect(scelte.aumenti).toEqual({ stirpe: ['dex', 'con'], background: ['dex', 'con'], classe: 'dex', liberi: ['dex', 'con', 'wis', 'int'],
            livelli: { 5: ['dex', 'int', 'con', 'wis'] } });
        expect(scelte.abilitaIniziali).toEqual(['acrobatics', 'deception']);
        expect(scelte.aumentiAbilita).toEqual({ 2: 'stealth', 4: 'athletics' });
        expect(scelte.abilitaInt).toEqual({ 5: ['arcana'] });
        expect(scelte.talenti).toEqual([{ slug: 'toughness', livello: 3, scelte: {} }]);
        expect(scelte.colpi).toHaveProperty('fist-0');
        expect([avvisi, discordanze]).toEqual([[], []]);
    });
    it('una scelta del copione salvata diversamente diventa una discordanza, e l’atteso usa il copione (Codex R12)', () => {
        const { scelte, discordanze } = scelteDa('rogue', copione, pg({ manualSkillTraining: ['Deception'], skillIncreases: { 2: 'Thievery' }, feats: [tough] }));
        expect(discordanze).toEqual([
            'abilità del copione non salvata fra le iniziali: acrobatics',
            'aumento di abilità al 2° del copione (stealth) salvato come thievery',
        ]);
        expect(scelte.aumentiAbilita).toEqual({ 2: 'stealth' });
        expect(scelte.abilitaIniziali).toContain('acrobatics');
    });
    it('il pugno c’è sempre, una sola volta (Codex R3)', () => {
        const pugno = (righe: Array<{ id: string; key: string }>) => {
            const avvisi: string[] = [], discordanze: string[] = [];
            return { colpi: Object.keys(colpiDaRighe(righe, avvisi, discordanze)), avvisi, discordanze };
        };
        expect(pugno([])).toEqual({ colpi: ['fist-0'], avvisi: [], discordanze: ['riga del pugno assente nell’app'] });
        expect(pugno([{ id: 'fist', key: 'fist-0' }, { id: 'fist', key: 'fist-1' }]).discordanze).toEqual(['pugno in 2 righe dell’app']);
        expect(pugno([{ id: 'fist', key: 'fist-0' }, { id: 'dagger', key: 'dagger-0' }]))
            .toEqual({ colpi: ['fist-0'], avvisi: ['Colpo non descritto dall’oracolo: dagger-0'], discordanze: [] });
    });
    it('talenti del copione contro talenti salvati (B4): mancanti e in più, i concessi esclusi', () => {
        const base = { manualSkillTraining: ['Acrobatics'], skillIncreases: { 2: 'Stealth' } };
        expect(scelteDa('rogue', copione, pg({ ...base, feats: [] })).discordanze)
            .toEqual(['talento del copione non salvato: toughness (copione 1, PG 0)']);
        expect(scelteDa('rogue', copione, pg({ ...base, feats: [tough, { featId: 'fleet', level: 3, source: 'general' }] })).discordanze)
            .toEqual(['talento salvato fuori dal copione: fleet (copione 0, PG 1)']);
        expect(scelteDa('rogue', copione, pg({ ...base, feats: [tough, { featId: 'shield-block', level: 3, source: 'bonus', grantedBy: 'x' }] })).discordanze)
            .toEqual([]);
        // Due copie proprie dove il copione ne chiede una (verifica 1, R21)
        expect(scelteDa('rogue', copione, pg({ ...base, feats: [tough, { ...tough, level: 5 }] })).discordanze)
            .toEqual(['talento salvato fuori dal copione: toughness (copione 1, PG 2)']);
        // Un talento del copione che l'app salva come concesso (Avenger Dedication dall'archetipo di classe) c'è.
        expect(scelteDa('rogue', copione, pg({ ...base, feats: [{ ...tough, grantedBy: 'class-archetype:x' }] })).discordanze).toEqual([]);
    });
    it('le scelte arrivano all’oracolo per flag, qualunque sia la chiave salvata', () => {
        expect(flagDi('skill')).toBe('skill');
        expect(flagDi('skill-training_skill_0')).toBe('skill');
        expect(flagDi('unconventional-weaponry_weapon_0')).toBe('weapon');
        // Un flag con il trattino basso resta intero, nudo o con il prefisso (verifica 1, R23; banco/sessione.ts)
        expect(flagDi('quah-bond_grantPick_0_0')).toBe('grantPick_0');
        expect(flagDi('grantPick_0')).toBe('grantPick_0');
        const { scelte } = scelteDa('rogue', copione, pg({ manualSkillTraining: ['Acrobatics'], skillIncreases: { 2: 'Stealth' },
            feats: [{ ...tough, choiceMap: { 'toughness_skill_0': 'arcana', altro: 'x' } }] }));
        expect(scelte.talenti[0].scelte).toEqual({ skill: 'arcana', altro: 'x' });
    });
    it('Mastermind: l’abilità scelta viene da mastermindSkill', () => {
        const mastermind: Copione = copione.map(a => a.a === 'specializzazione' ? { ...a, nome: 'Mastermind' } : a);
        const base = { manualSkillTraining: ['Acrobatics'], skillIncreases: { 2: 'Stealth' }, feats: [tough] };
        const { scelte, discordanze } = scelteDa('rogue', mastermind, pg({ ...base, mastermindSkill: 'arcana', classSkillChoice: undefined }));
        expect(scelte.abilitaSottoclasse).toEqual(['arcana']);
        expect(discordanze).toEqual([]);
        expect(scelteDa('rogue', mastermind, pg(base)).discordanze).toEqual(['Mastermind senza abilità scelta']);
    });
    it('le azioni sopra il livello del PG non contano', () => {
        const { scelte } = scelteDa('rogue', copione, pg({ level: 4, manualSkillTraining: ['Acrobatics'], skillIncreases: { 2: 'Stealth' } }));
        expect(scelte.aumenti.livelli).toEqual({});
    });
});
