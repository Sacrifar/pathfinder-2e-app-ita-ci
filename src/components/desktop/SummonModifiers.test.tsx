import type React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { loadContentTranslations } from '../../data/i18n';
import { createGMMonster } from '../../data/gmMonsters';
import { DiceRollerProvider } from '../../hooks/useDiceRoller';
import { LanguageProvider } from '../../hooks/useLanguage';
import { en } from '../../i18n/en';
import { it as itStrings } from '../../i18n/it';
import { createEmptyCharacter, type Character, type CharacterFeat } from '../../types/character';
import { setSummonPrimalElement, toggleSummonTempHpSource, toggleSummonThoughtform } from '../../utils/summonModifiers';
import { createSummonedPet, type SummonPet } from '../../utils/summonedCreatures';
import { SummonCard } from './SummonCard';

const context = { language: 'en' as 'en' | 'it' };
const render = (node: React.ReactElement) => {
    vi.stubGlobal('localStorage', { getItem: () => context.language, setItem: () => undefined });
    return renderToStaticMarkup(<LanguageProvider><DiceRollerProvider>{node}</DiceRollerProvider></LanguageProvider>);
};
afterEach(() => { context.language = 'en'; vi.unstubAllGlobals(); });
beforeAll(async () => { await loadContentTranslations(); }, 60_000);

const noop = () => undefined;
const monster = () => ({ ...createGMMonster(), name: 'Test Wolf', level: 4, hp: 40, speeds: '25 ft', attacks: [{ name: 'Jaws', bonus: 9, damage: '1d8+4 piercing', traits: '' }] });
const pet = (rank = 3): SummonPet => createSummonedPet(monster(), { creatureId: 'wolf', sourceKind: 'spell', sourceId: 'summon-animal', sourceName: 'Summon Animal', castRank: rank, now: 1, id: 's1' });
const feat = (featId: string, level: number): CharacterFeat => ({ featId, level } as CharacterFeat);
const druid: Character = { ...createEmptyCharacter(), level: 12, feats: [feat('primal-summons', 12)] };
const psychic: Character = { ...createEmptyCharacter(), level: 4, feats: [feat('thoughtform-summoning', 4)] };
const staffOwner: Character = { ...createEmptyCharacter(), equipment: [{ id: 'v0IrX97Pf96jPvxP', name: 'Staff of Summoning', bulk: 1, instanceId: 'a' }] };
const card = (p: SummonPet, character?: Character) => render(<SummonCard pet={p} character={character} onChange={noop} onDismiss={noop} />);

describe('SummonCard: modificatori manuali', () => {
    it('senza fonte (o senza personaggio) nessun interruttore', () => {
        expect(card(pet(), createEmptyCharacter())).not.toContain('summon-card-modifiers');
        expect(card(pet())).not.toContain('summon-card-modifiers');
    });

    it('con lo Staff of Summoning: interruttore spento, effetto scritto con il rango; acceso: spuntato e PF temporanei sulla scheda', () => {
        const off = card(pet(3), staffOwner);
        expect(off).toContain('Manual modifiers');
        expect(off).toContain('Staff of Summoning');
        expect(off).toContain('gains 3 temporary HP');
        expect(off).not.toMatch(/type="checkbox"[^>]*checked/);
        const on = card(toggleSummonTempHpSource(pet(3), 'staff-of-summoning'), staffOwner);
        expect(on).toMatch(/checked/);
        expect(on).toMatch(/summon-temp-s1"[^>]*value="3"/);
    });

    it('Primal Summons solo col talento e su Summon Animal: select con i sei elementi, effetto scritto dopo la scelta e statblock cambiato', () => {
        const html = card(pet(), druid);
        expect(html).toContain('Primal Summons');
        for (const label of ['Air', 'Earth', 'Fire', 'Metal', 'Water', 'Wood']) expect(html).toContain(`>${label}</option>`);
        expect(html).toContain('Order spell');
        const fire = card(setSummonPrimalElement(pet(), 'fire'), druid);
        expect(fire).toContain('Its Strikes deal 1d6 extra fire damage');
        expect(fire).toMatch(/<option value="fire" selected/);
        expect(fire).toContain('1d6 fire');
        const undead = createSummonedPet(monster(), { creatureId: 'x', sourceKind: 'spell', sourceId: 'summon-undead', castRank: 1, now: 1, id: 's2' });
        expect(card(undead, druid)).not.toContain('Primal Summons');
    });

    it('Thoughtform: solo col talento; acceso mostra la resistenza (meta\' del livello) e lo statblock la contiene', () => {
        expect(card(pet(), psychic)).toContain('Thoughtform Summoning');
        const on = card(toggleSummonThoughtform(pet()), psychic);
        expect(on).toContain('Resistance 2 to physical damage');
        expect(on).toContain('physical 2');
        expect(on).toContain('force 5, mental 5');
        expect(card(pet(), createEmptyCharacter())).not.toContain('Thoughtform');
    });

    it('in italiano: etichette e effetti tradotti, nomi degli oggetti dall\'archivio', () => {
        context.language = 'it';
        const html = card(pet(3), { ...staffOwner, level: 12, feats: [feat('primal-summons', 12), feat('thoughtform-summoning', 12)] });
        expect(html).toContain('Modificatori manuali');
        expect(html).toContain('Bastone della Convocazione');
        expect(html).toContain('ottiene 3 PF temporanei');
        expect(html).toContain('Evocazione Primordiale');
        expect(html).toContain('Evocazione Forma-Pensiero');
    });

    it('chiavi i18n: tutte presenti in en e it, senza ft in italiano', () => {
        const keys = Object.keys(en).filter(k => k.startsWith('summon.mod.'));
        expect(keys.length).toBeGreaterThanOrEqual(20);
        const it = itStrings as Record<string, string>;
        for (const key of keys) {
            expect(it[key], key).toBeTruthy();
            expect(/\b\d+ ?(ft|feet)\b/.test(it[key]), key).toBe(false);
        }
    });
});
