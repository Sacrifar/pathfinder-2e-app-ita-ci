/**
 * Prova dell'oracolo contro esempi con i numeri scritti nei manuali (cartella "Manuali txt").
 * Ogni test cita file e sezione. L'oracolo non importa dal motore: qui non c'è nessun import dal motore.
 */
import { describe, it, expect } from 'vitest';
import {
    armorCheckPenalty, armorClass, attributeModifiers, bumpRank, classDC, expectedFor, hitPoints, perception, proficiencyBonus,
    rankAt, savingThrow, skillRank, spellAttack, spellDC, stepValueAt, strikeAttack, strikeDamage, weaponSpecializationBonus,
} from './oracle';
import type { ArmorGear, ReferenceSpec, WeaponGear } from './referenceSpec';

describe('oracolo: esempi letterali dei manuali', () => {
    // 1. Player Core.txt, "Sample Character" (righe ~2585-2650, pp. 27-28): Gar, nano druido di 1° livello.
    // Aumenti: nano Cos e Sag + libero Des, difetto Car; background Sag e Cos; classe Sag; quattro liberi Sag, For, Des, Cos.
    // Risultato scritto nel testo: For +1, Des +2, Cos +3, Sag +4, Car -1, Int +0.
    it('Player Core, Sample Character: modificatori finali di Gar (For +1, Des +2, Cos +3, Sag +4, Car -1)', () => {
        const mods = attributeModifiers({
            ancestry: ['con', 'wis', 'dex'], background: ['wis', 'con'], class: 'wis', free: ['wis', 'str', 'dex', 'con'], levelUp: {},
        }, 1, ['cha']);
        expect(mods).toEqual({ str: 1, dex: 2, con: 3, int: 0, wis: 4, cha: -1 });
    });

    // 2. Stesso esempio: "adds the 8 Hit Points from the druid class and his Constitution modifier of +3 to the 10 Hit Points
    // from his dwarf ancestry for an impressive 21 total Hit Points."
    it('Player Core, Sample Character: 10 (nano) + 8 (druido) + Cos 3 = 21 PF', () => {
        expect(hitPoints(10, 8, 3, 1).value).toBe(21);
    });

    // 3. Stesso esempio, Step 9: "a +3 in the Prof box ... (1 for his level, plus 2 for being trained) and +5 in any that he is an expert".
    it('Player Core, Sample Character: addestrato al 1° livello +3, esperto +5', () => {
        expect(proficiencyBonus(1, 'T')).toBe(3);
        expect(proficiencyBonus(1, 'E')).toBe(5);
        // Gar: Percezione addestrata Sag +4 + 3 = 7 (Sag +4 dal punto 1)
        expect(perception({ wisMod: 4, rank: 'T', level: 1 }).value).toBe(7);
    });

    // 4. Player Core.txt, tabella "Proficiency Rank / Proficiency Bonus" (righe ~30762-30775): 0, livello + 2, +4, +6, +8.
    it('Player Core, tabella delle competenze: 0 / livello+2 / +4 / +6 / +8', () => {
        expect(proficiencyBonus(5, 'U')).toBe(0);
        expect([proficiencyBonus(5, 'T'), proficiencyBonus(5, 'E'), proficiencyBonus(5, 'M'), proficiencyBonus(5, 'L')]).toEqual([7, 9, 11, 13]);
        expect(proficiencyBonus(20, 'L')).toBe(28);
    });

    // 5. Player Core.txt, Fighter, "Attribute Boosts" (righe ~10858): "If an attribute modifier is already +4 or higher,
    // it takes two boosts to increase; you get a partial boost and must boost that attribute again at a later level to increase it by 1."
    it('Player Core, Fighter: sopra +4 servono due aumenti (aumento parziale)', () => {
        // For +3 al livello 1 (ascendenza, classe, libero); i quattro aumenti ai livelli 5/10/15/20 vanno sempre su For
        const base = { ancestry: ['str' as const], background: [], class: 'str' as const, free: ['str' as const] };
        const lv = (l: 5 | 10 | 15 | 20) => ({ [l]: ['str' as const] });
        const at = (level: number) => attributeModifiers({ ...base, levelUp: { ...lv(5), ...lv(10), ...lv(15), ...lv(20) } }, level).str;
        expect([at(1), at(5), at(10), at(15), at(20)]).toEqual([3, 4, 4, 5, 5]);
    });

    // 6. Player Core.txt, Fighter, "Weapon Specialization" (7°, righe ~10897) e "Greater Weapon Specialization" (15°, ~10947):
    // 2 danni da esperto, 3 da maestro, 4 da leggendario; la versione maggiore sale a 4, 6, 8.
    it('Player Core, Fighter: specializzazione nelle armi 2/3/4 e maggiore 4/6/8', () => {
        expect(['E', 'M', 'L'].map(r => weaponSpecializationBonus(r as 'E' | 'M' | 'L', false))).toEqual([2, 3, 4]);
        expect(['E', 'M', 'L'].map(r => weaponSpecializationBonus(r as 'E' | 'M' | 'L', true))).toEqual([4, 6, 8]);
        expect(weaponSpecializationBonus('T', false)).toBe(0);
    });

    // 7. Player Core.txt, "Armor Class" (riga ~20852): "AC = 10 + Dexterity modifier (up to your armor's Dex Cap) + proficiency bonus
    // + armor's item bonus to AC"; tabella armature (riga ~21015): maglia +4, tetto Des +1, For +3; piena +6, tetto +0, For +4.
    it('Player Core, Armor Class con la tabella delle armature: maglia (liv 1, Des +3 addestrato) = 18; piena (liv 11, maestro) = 33', () => {
        const chain: ArmorGear = { name: 'Chain Mail', category: 'medium', acBonus: 4, dexCap: 1, checkPenalty: -2, strengthMod: 3, potency: 0, resilient: 0 };
        const plate: ArmorGear = { name: 'Full Plate', category: 'heavy', acBonus: 6, dexCap: 0, checkPenalty: -3, strengthMod: 4, potency: 0, resilient: 0 };
        expect(armorClass({ dexMod: 3, armor: chain, rank: 'T', level: 1 }).value).toBe(10 + 1 + 4 + 3);
        expect(armorClass({ dexMod: 4, armor: plate, rank: 'M', level: 11 }).value).toBe(10 + 0 + 6 + 17);
        // senza armatura: 10 + Des + competenza nella difesa senza armatura
        expect(armorClass({ dexMod: 2, rank: 'T', level: 1 }).value).toBe(15);
    });

    // 8. Player Core.txt, "Check Penalty" e "Strength" (righe ~20842-20870): la penalità vale per prove di For e Des
    // finché il modificatore di Forza non raggiunge la soglia dell'armatura (maglia: +3).
    it('Player Core, penalità di armatura: solo For/Des e solo sotto la soglia di Forza', () => {
        const chain: ArmorGear = { name: 'Chain Mail', category: 'medium', acBonus: 4, dexCap: 1, checkPenalty: -2, strengthMod: 3, potency: 0, resilient: 0 };
        expect(armorCheckPenalty(chain, 2, 'str')).toBe(-2);
        expect(armorCheckPenalty(chain, 2, 'dex')).toBe(-2);
        expect(armorCheckPenalty(chain, 2, 'int')).toBe(0);
        expect(armorCheckPenalty(chain, 3, 'str')).toBe(0);
        expect(armorCheckPenalty(undefined, 0, 'str')).toBe(0);
    });

    // 8b. Player Core.txt, tratti armatura (righe ~20954-20960): Flexible = niente penalità ad Acrobazia e Atletica;
    // Noisy = la penalità si applica a Furtività anche con la Forza richiesta. Chain mail (riga ~21015): "Flexible, noisy", For +3, penalità -2.
    it('Player Core, tratti Flexible e Noisy della cotta di maglia', () => {
        const chain: ArmorGear = { name: 'Chain Mail', category: 'medium', acBonus: 4, dexCap: 1, checkPenalty: -2, strengthMod: 3, potency: 0, resilient: 0, traits: ['flexible', 'noisy'] };
        // Forza insufficiente (+2 < +3): Atletica/Acrobazia senza penalità (Flexible), Furtività con penalità
        expect(armorCheckPenalty(chain, 2, 'str', 'athletics')).toBe(0);
        expect(armorCheckPenalty(chain, 2, 'dex', 'acrobatics')).toBe(0);
        expect(armorCheckPenalty(chain, 2, 'dex', 'stealth')).toBe(-2);
        // Forza sufficiente (+3): Furtività ha comunque la penalità (Noisy), le altre prove di Des no
        expect(armorCheckPenalty(chain, 3, 'dex', 'stealth')).toBe(-2);
        expect(armorCheckPenalty(chain, 3, 'dex', 'thievery')).toBe(0);
        // armatura senza tratti (Full plate): la Forza richiesta annulla la penalità anche a Furtività
        const plate: ArmorGear = { name: 'Full Plate', category: 'heavy', acBonus: 6, dexCap: 0, checkPenalty: -3, strengthMod: 4, potency: 0, resilient: 0 };
        expect(armorCheckPenalty(plate, 5, 'dex', 'stealth')).toBe(0);
        expect(armorCheckPenalty(plate, 3, 'str', 'athletics')).toBe(-3);
    });

    // 9. Player Core.txt, "Saving Throws" (righe ~31055-31070): "Reflex save = Dexterity modifier + proficiency bonus + other bonuses";
    // la runa resiliente è un bonus oggetto. Fighter: Riflessi esperto al 1°, maestro al 15° (Tempered Reflexes).
    it('Player Core, tiro salvezza: caratteristica + competenza + resiliente', () => {
        expect(savingThrow({ abilityMod: 3, rank: 'E', level: 1, resilient: 0 }).value).toBe(3 + 5);
        expect(savingThrow({ abilityMod: 4, rank: 'M', level: 15, resilient: 2 }).value).toBe(4 + 21 + 2);
    });

    // 10. Player Core.txt, Fighter "Fighter Weapon Mastery"/"Weapon Legend": i passi di rango si leggono al livello giusto.
    it('rankAt prende il passo più alto già raggiunto e addestrato non scende mai', () => {
        const steps = [[1, 'E'], [7, 'M']] as const;
        expect([1, 6, 7, 20].map(l => rankAt(steps, l))).toEqual(['E', 'E', 'M', 'M']);
        expect(rankAt(undefined, 5)).toBe('U');
        expect(rankAt([[3, 'T']], 2)).toBe('U');
    });

    // 11. Player Core.txt, "Skill Increases" (Fighter, riga ~10840): al 3° e ogni 2 livelli; addestrato, poi esperto,
    // dal 7° maestro, dal 15° leggendario. L'oracolo conta un grado per aumento.
    it('Player Core, aumenti di abilità: un grado per aumento a partire da addestrato', () => {
        const increases = { 3: 'Athletics', 7: 'Athletics', 15: 'Athletics' };
        expect([1, 3, 7, 15].map(l => skillRank(['Athletics'], increases, 'athletics', l))).toEqual(['T', 'E', 'M', 'L']);
        expect(skillRank([], { 3: 'Stealth' }, 'stealth', 3)).toBe('T');
        expect(bumpRank('L')).toBe('L');
    });

    // 12. Player Core.txt, "Class DC" / "Spell DC" (formule di tutte le classi): CD = 10 + caratteristica + competenza,
    // attacco degli incantesimi = caratteristica + competenza.
    it('CD di classe e CD/attacco incantesimi: 10 + car + competenza; attacco senza il 10', () => {
        expect(classDC({ keyMod: 3, rank: 'T', level: 1 }).value).toBe(16);
        expect(spellDC({ abilityMod: 4, rank: 'E', level: 7 }).value).toBe(10 + 4 + 11);
        expect(spellAttack({ abilityMod: 4, rank: 'E', level: 7 }).value).toBe(4 + 11);
    });

    // 13. Player Core.txt, "Striking" (rune, cap. 6): un dado extra per tipo di runa; danno = dadi + For in mischia.
    it('danno con runa colpitrice: 1+N dadi, For in mischia, nessuna For a distanza', () => {
        const sword: WeaponGear = { name: 'Longsword', category: 'martial', group: 'sword', die: 8, kind: 'melee', potency: 1, striking: 2 };
        const mods = { str: 4, dex: 2, con: 0, int: 0, wis: 0, cha: 0 };
        expect(strikeDamage({ weapon: sword, abilityMods: mods, specialization: 3 })).toBe('3d8+7');
        expect(strikeDamage({ weapon: { ...sword, kind: 'ranged' }, abilityMods: mods, specialization: 0 })).toBe('3d8');
    });

    // 13b. Player Core.txt, "Ranged damage roll" (riga ~21213) e tratti Propulsive / Thrown (~21697, ~21738):
    // le armi da lancio sommano la For intera, le propulsive metà For (se positiva, altrimenti intera).
    it('danno a distanza: lancio = For piena, propulsiva = metà For (per difetto; intera se negativa)', () => {
        const dagger: WeaponGear = { name: 'Dagger', category: 'simple', group: 'knife', die: 4, kind: 'ranged', potency: 0, striking: 0, traits: ['thrown'] };
        const sling: WeaponGear = { name: 'Sling', category: 'simple', group: 'sling', die: 6, kind: 'ranged', potency: 0, striking: 0, traits: ['propulsive'] };
        const mods = { str: 3, dex: 2, con: 0, int: 0, wis: 0, cha: 0 };
        expect(strikeDamage({ weapon: dagger, abilityMods: mods, specialization: 0 })).toBe('1d4+3');
        expect(strikeDamage({ weapon: sling, abilityMods: mods, specialization: 0 })).toBe('1d6+1');
        expect(strikeDamage({ weapon: sling, abilityMods: { ...mods, str: -1 }, specialization: 0 })).toBe('1d6-1');
        expect(strikeDamage({ weapon: sling, abilityMods: { ...mods, str: 4 }, specialization: 2 })).toBe('1d6+4');
    });

    // 14. Player Core.txt, Sample Character (Gar, nano): aumenti fissi dell'ascendenza (Cos, Sag) e difetto (Car) passati
    // a `expectedFor` come campi della spec, non mescolati agli aumenti liberi. Risultato scritto: For +1, Des +2, Cos +3, Sag +4, Car -1.
    it('expectedFor applica aumenti fissi e difetti di ascendenza della spec (Gar, nano druido)', () => {
        const spec: ReferenceSpec = {
            id: 'gar', className: 'Druid', source: 'Player Core, Sample Character', ancestry: 'Dwarf', key: 'wis',
            ancestryHp: 10, hpPerLevel: 8,
            boosts: {
                ancestryFixed: ['con', 'wis'], ancestryFlaws: ['cha'], ancestry: ['dex'],
                background: ['wis', 'con'], class: 'wis', free: ['wis', 'str', 'dex', 'con'], levelUp: {},
            },
            ranks: {
                perception: [[1, 'T']], fortitude: [[1, 'T']], reflex: [[1, 'T']], will: [[1, 'E']], classDC: [[1, 'T']],
                armor: { unarmored: [[1, 'T']], light: [[1, 'T']], medium: [[1, 'T']], heavy: [], },
                weapon: { simple: [[1, 'T']], martial: [], advanced: [], unarmed: [[1, 'T']] },
            },
            skills: { trained: [], increases: {}, manualTraining: [] },
            gear: {}, anchors: {},
        };
        const e = expectedFor(spec, 1);
        expect(e.mods).toEqual({ str: 1, dex: 2, con: 3, int: 0, wis: 4, cha: -1 });
        // 10 (nano) + 8 (druido) + Cos 3 = 21 PF
        expect(e.hp.value).toBe(21);
    });

    // 15. Player Core.txt, Rogue, racket Thief (righe ~12980-12984): "When you attack with a finesse melee weapon or finesse melee
    // unarmed attack, you can add your Dexterity modifier to damage rolls instead of your Strength modifier." Tratto Finesse (tabella armi,
    // ~21417 Shortsword "Agile, finesse"): tiro per colpire con Des al posto di For.
    it('Finezza: colpire col migliore tra For e Des; solo il Thief somma la Des ai danni', () => {
        const shortsword: WeaponGear = { name: 'Shortsword', category: 'martial', group: 'sword', die: 6, kind: 'melee', finesse: true, potency: 0, striking: 0 };
        const mods = { str: 0, dex: 3, con: 0, int: 0, wis: 0, cha: 0 };
        expect(strikeAttack({ weapon: shortsword, abilityMods: mods, rank: 'T', level: 1 }).value).toBe(3 + 3); // Des +3, addestrato 1+2
        expect(strikeAttack({ weapon: { ...shortsword, finesse: false }, abilityMods: mods, rank: 'T', level: 1 }).value).toBe(0 + 3); // senza Finezza For +0
        expect(strikeDamage({ weapon: shortsword, abilityMods: mods, specialization: 0, thiefDexDamage: true })).toBe('1d6+3');
        expect(strikeDamage({ weapon: shortsword, abilityMods: mods, specialization: 0 })).toBe('1d6');
        // a distanza la Finezza non c'entra: Des al colpire, nessun bonus ai danni
        const bow: WeaponGear = { name: 'Longbow', category: 'martial', group: 'bow', die: 8, kind: 'ranged', potency: 0, striking: 0 };
        expect(strikeAttack({ weapon: bow, abilityMods: mods, rank: 'T', level: 1 }).value).toBe(3 + 3);
        expect(strikeDamage({ weapon: bow, abilityMods: mods, specialization: 0, thiefDexDamage: true })).toBe('1d8');
    });

    // 16. Player Core.txt, ROGUE ADVANCEMENT (~12890-12940): Sneak attack 1d6 (1°), 2d6 (5°), 3d6 (11°), 4d6 (17°).
    // Player Core 2, SWASHBUCKLER ADVANCEMENT (~9770): precise strike 3 (3d6) al 5°, 4 al 9°, 5 al 13°, 6 al 17°.
    it('tabelle a passi: dadi furtivi del Ladro e Precise Strike dello Schermidore per livello', () => {
        const sneak = [[1, 1], [5, 2], [11, 3], [17, 4]] as const;
        expect([1, 4, 5, 10, 11, 16, 17, 20].map(l => stepValueAt(sneak, l))).toEqual([1, 1, 2, 2, 3, 3, 4, 4]);
        const precise = [[1, 2], [5, 3], [9, 4], [13, 5], [17, 6]] as const;
        expect([1, 4, 5, 8, 9, 12, 13, 16, 17, 20].map(l => stepValueAt(precise, l))).toEqual([2, 2, 3, 3, 4, 4, 5, 5, 6, 6]);
    });
});
