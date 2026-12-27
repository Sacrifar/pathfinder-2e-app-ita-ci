import { renderToStaticMarkup } from 'react-dom/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { en } from '../../i18n/en';
import { it as itDict } from '../../i18n/it';
import type { Character } from '../../types';

let currentLanguage: 'en' | 'it' = 'it';
vi.mock('../../hooks/useLanguage', () => ({
    useLanguage: () => {
        const dict = (currentLanguage === 'it' ? itDict : en) as Record<string, string>;
        return { t: (key: string) => dict[key] ?? key, language: currentLanguage };
    },
    useLocalizedName: () => (entity: { name: string; nameIt?: string }) => (currentLanguage === 'it' ? entity.nameIt ?? entity.name : entity.name),
    useLocalizedDescription: () => (entity: { description?: string }) => entity.description ?? '',
}));

import { CharacterChoiceModal } from './CharacterChoiceModal';
import { SkillDetailContent } from './DetailModal';
import { SkillOverlapBonusModal } from './SkillOverlapBonusModal';

const unique = (html: string, pattern: RegExp) => [...new Set([...html.matchAll(pattern)].map(m => m[1]))].sort();

/** Le sigle che il giocatore legge nei tre punti che le ricavavano dal nome interno della caratteristica (T17). */
const overlap = () => unique(renderToStaticMarkup(<SkillOverlapBonusModal onClose={() => {}} onSelect={() => {}} currentSkills={[]} overlappingSkill="" />),
    /<span class="skill-ability">\(([^)<]*)\)<\/span>/g);
const subconscious = () => unique(renderToStaticMarkup(<CharacterChoiceModal kind="psychicSubconscious" character={{ feats: [] } as unknown as Character} onCharacterUpdate={() => {}} onClose={() => {}} />),
    /<option[^>]*>[^<]*: ([A-Z]+)\)<\/option>/g);
const detail = (ability: string) => unique(renderToStaticMarkup(<SkillDetailContent name="Atletica" modifier={4} proficiency="trained" ability={ability} />),
    /<span class="ability-key">([^<]*)<\/span>/g);

describe('sigle delle caratteristiche (T17), gli altri punti', () => {
    beforeEach(() => { currentLanguage = 'it'; });

    it('abilità sovrapposta: sigle italiane', () => {
        expect(overlap()).toEqual(['CAR', 'DES', 'FOR', 'INT', 'SAG']);
    });

    it('mente subconscia dello Psichico: la caratteristica chiave ha la sigla italiana', () => {
        expect(subconscious()).toEqual(['CAR', 'INT']);
    });

    it('dettaglio di un\'abilità: sigla italiana', () => {
        expect(['str', 'dex', 'wis', 'cha', 'int'].flatMap(detail)).toEqual(['FOR', 'DES', 'SAG', 'CAR', 'INT']);
    });

    it('in inglese i tre punti restano come prima', () => {
        currentLanguage = 'en';
        expect(overlap()).toEqual(['CHA', 'DEX', 'INT', 'STR', 'WIS']);
        expect(subconscious()).toEqual(['CHA', 'INT']);
        expect(['str', 'dex'].flatMap(detail)).toEqual(['STR', 'DEX']);
    });
});
