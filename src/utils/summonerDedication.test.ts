/**
 * Summoner Dedication (Impossible Magic p. 91): "Choose an eidolon type. You become trained in your eidolon's listed skills.
 * For each of those skills that you're already trained in, you become trained in a different skill of your choice." The
 * eidolon is trained in unarmed attacks and unarmored defense, shares the proficiency ranks, starts with +3 / +2 (+4 from
 * 5th level); no Act Together, no tandem actions.
 */
import { describe, expect, it } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character, CharacterFeat, EidolonData } from '../types';
import { getClassIdByName } from '../data/classMetadata';
import { getFeatById } from '../data/pf2e-loader';
import { createEidolon } from '../data/pets';
import { recalculateCharacter } from './characterRecalculator';
import { parseFeatChoices } from './featChoiceParsing';
import { foundryChoiceLabel } from './featChoiceLabels';
import { calculateDedicationAdditionalChoices } from './dedicationAnalyzer';
import { checkPrerequisites } from './prereqValidator';
import { getDedicationSpellcasting } from './dedicationSpellcasting';
import { EIDOLON_TYPES, getEidolonType } from './summonerEidolon';
import { applyFeatSelection } from './featSelection';
import { getSummonerTradition } from './summonerSpells';
import { calculateEidolonStats, isEidolonPet } from './petStats';
import { hasCompanionSource } from './sheetTabs';
import { getCharacterActions } from './characterActions';
import { getChoiceOptions } from './featChoiceOptions';

const entry = (featId: string, level = 2, choices?: string[]): CharacterFeat =>
    ({ featId, level, source: 'class', slotType: 'class', ...(choices ? { choices } : {}) });
const dedication = (type?: string, tradition = '', ...picks: string[]) =>
    entry('summoner-dedication', 2, type ? [type, tradition, ...picks] : undefined);
const hero = (feats: CharacterFeat[], level = 12, className = 'Fighter'): Character =>
    recalculateCharacter({ ...createEmptyCharacter(), level, classId: getClassIdByName(className)!, abilityScores: { str: 14, dex: 14, con: 14, int: 10, wis: 10, cha: 16 }, feats });

const rank = (c: Character, name: string) => c.skills.find(s => s.name === name)?.proficiency ?? 'untrained';
const eidolonOf = (master: Character, type = 'angel', patch: Partial<EidolonData> = {}) => {
    const pet = createEidolon('Test', type, master.level);
    if (!isEidolonPet(pet)) throw new Error('expected eidolon');
    return calculateEidolonStats({ ...pet, data: { ...pet.data, ...patch } }, master)!;
};
const summonerFeat = () => getFeatById('summoner-dedication')!;

describe('Dedizione dell\'Evocatore: la scelta dell\'eidolon', () => {
    it('chiede il tipo (15) e, solo per il drago, la tradizione, con i nomi italiani', () => {
        const choices = parseFeatChoices(summonerFeat());
        const type = choices.find(c => c.flag === 'eidolonType')!;
        expect(type.options).toHaveLength(15);
        const tradition = choices.find(c => c.flag === 'eidolonTradition')!;
        expect(tradition.showWhen).toEqual({ flag: 'eidolonType', value: 'dragon' });
        expect(tradition.options!.map(o => o.value)).toEqual(['arcane', 'divine', 'occult', 'primal']);
        const label = (text: string, language: 'en' | 'it') => foundryChoiceLabel(text, language, k => k, e => (language === 'it' ? e.nameIt || e.name : e.name));
        for (const option of type.options!) {
            const info = EIDOLON_TYPES[option.value as keyof typeof EIDOLON_TYPES];
            expect(label(option.label, 'it'), option.value).toBe(info.nameIt);
            expect(label(option.label, 'en'), option.value).toBe(info.name);
        }
    });

    it('salvata come la scrive la scheda (applyFeatSelection, chiavi per flag e posizione)', () => {
        const feat = summonerFeat();
        const base = hero([], 4, 'Cleric'); // già addestrato in Religione
        const select = (choices: Record<string, string>) => applyFeatSelection(base, { feat, source: 'class', slotType: 'class', level: 2, choices, grantedItems: [] }, 99)!;
        const typed = select({ [`${feat.id}_eidolonType_0`]: 'angel' });
        const asked = [...parseFeatChoices(feat), ...calculateDedicationAdditionalChoices(feat, typed)];
        const skill = asked.findIndex(c => c.flag.startsWith('grantPick'));
        expect(skill).toBeGreaterThan(1);
        const saved = recalculateCharacter(select({ [`${feat.id}_eidolonType_0`]: 'angel', [`${feat.id}_${asked[skill].flag}_${skill}`]: 'Arcana' }));
        expect(getEidolonType(saved)?.id).toBe('angel');
        expect([rank(saved, 'Diplomacy'), rank(saved, 'Arcana')]).toEqual(['trained', 'trained']);
        const dragon = recalculateCharacter(select({ [`${feat.id}_eidolonType_0`]: 'dragon', [`${feat.id}_eidolonTradition_1`]: 'occult' }));
        expect(getSummonerTradition(dragon)).toBe('occult');
        expect(rank(dragon, 'Occultism')).toBe('trained');
    });

    it('il drago senza tradizione dà solo Intimidazione, senza scelte in più', () => {
        const c = hero([dedication('dragon')]);
        expect([rank(c, 'Intimidation'), rank(c, 'Arcana')]).toEqual(['trained', 'untrained']);
        // le scelte in più si calcolano sul personaggio senza il talento, come fa la scheda
        expect(calculateDedicationAdditionalChoices(summonerFeat(), { ...hero([]), feats: [dedication('dragon')] })).toEqual([]);
    });

    it('non dà incantesimi di legame né privilegi di classe dell\'Evocatore', () => {
        const c = hero([dedication('angel')], 12);
        expect(c.spellcasting?.focusSpells ?? []).toEqual([]);
        expect(c.spellcasting?.innateSpells ?? []).toEqual([]);
        expect(c.spellcasting?.knownSpells ?? []).toEqual([]);
    });

    it('dà il grado di addestrato nelle abilità dell\'eidolon (il drago: Intimidazione e quella della tradizione)', () => {
        const angel = hero([dedication('angel')]);
        expect([rank(angel, 'Diplomacy'), rank(angel, 'Religion')]).toEqual(['trained', 'trained']);
        const dragon = hero([dedication('dragon', 'primal')]);
        expect([rank(dragon, 'Intimidation'), rank(dragon, 'Nature'), rank(dragon, 'Arcana')]).toEqual(['trained', 'trained', 'untrained']);
        expect(rank(hero([dedication()]), 'Diplomacy')).toBe('untrained');
        expect(rank(hero([dedication('angel')], 1), 'Diplomacy')).toBe('untrained'); // talento sopra il livello
    });

    it('per un\'abilità già addestrata si sceglie un\'altra abilità', () => {
        // il Chierico è già addestrato in Religione
        const base = hero([], 2, 'Cleric');
        const asked = calculateDedicationAdditionalChoices(summonerFeat(), { ...base, feats: [dedication('angel')] });
        expect(asked.map(c => c.type)).toEqual(['skill']);
        const picked = hero([dedication('angel', '', 'Arcana')], 2, 'Cleric');
        expect(rank(picked, 'Arcana')).toBe('trained');
    });

    it('la tradizione dell\'eidolon vale per i prerequisiti e per gli incantesimi d\'archetipo', () => {
        const prereq = "master in the skill associated with your eidolon's tradition";
        const check = (c: Character) => checkPrerequisites({ id: 'x', name: 'X', level: 1, prerequisites: [prereq] } as never, c);
        const withMaster = (c: Character, skill: string): Character => ({ ...c, skills: c.skills.map(s => s.name === skill ? { ...s, proficiency: 'master' as const } : s) });
        expect(check(withMaster(hero([dedication('angel')]), 'Religion')).met).toBe(true);
        expect(check(withMaster(hero([dedication('angel')]), 'Occultism')).met).toBe(false);
        expect(check(withMaster(hero([dedication('dragon', 'occult')]), 'Occultism')).met).toBe(true);
        expect(check(hero([dedication('dragon')])).warnings).toContain(prereq);

        const spells = (c: Character) => getDedicationSpellcasting(c)?.tradition;
        const basic = entry('basic-summoner-spellcasting', 4);
        expect(spells(hero([dedication('angel', '', 'Arcana'), basic]))).toBe('divine');
        expect(spells(hero([dedication('dragon', 'primal'), basic]))).toBe('primal');
        expect(spells(hero([dedication('construct'), basic]))).toBe('arcane');
    });

    it('il tipo di eidolon si legge dalla dedizione', () => {
        const c = hero([dedication('angel')]);
        expect(getEidolonType(c)?.id).toBe('angel');
        expect(getSummonerTradition(c)).toBe('divine');
        expect(getEidolonType(hero([]))).toBeUndefined();
    });

    it('vale anche con il _id Foundry; scendendo sotto il 2° gli effetti spariscono e risalendo tornano', () => {
        const feats = [entry('SwzPqEsLzZpNufvm', 2, ['angel'])];
        const up = hero(feats);
        expect([getEidolonType(up)?.id, rank(up, 'Diplomacy')]).toEqual(['angel', 'trained']);
        const down = recalculateCharacter({ ...up, level: 1 });
        expect([getEidolonType(down), rank(down, 'Diplomacy')]).toEqual([undefined, 'untrained']);
        expect(down.feats).toHaveLength(up.feats.length);
        expect(rank(recalculateCharacter({ ...down, level: 2 }), 'Diplomacy')).toBe('trained');
    });

    it('i talenti di Sinergia non offrono azioni in tandem', () => {
        const choice = parseFeatChoices(getFeatById('advanced-synergy')!)[0];
        const options = getChoiceOptions(choice, hero([dedication('angel')], 12));
        expect(options.length).toBeGreaterThan(0);
        expect(options).not.toContain('tandem-movement');
    });
});

describe('Dedizione dell\'Evocatore: l\'eidolon', () => {
    it('parte con +3 e +2, il +3 diventa +4 al 5° livello', () => {
        const low = eidolonOf(hero([dedication('angel')], 4));
        expect([low.attributes.str, low.attributes.dex]).toEqual([3, 2]);
        const dex = eidolonOf(hero([dedication('angel')], 4), 'angel', { keyAttribute: 'dex' });
        expect([dex.attributes.str, dex.attributes.dex]).toEqual([2, 3]);
        const high = eidolonOf(hero([dedication('angel')], 5));
        expect([high.attributes.str, high.attributes.dex]).toEqual([4, 2]);
    });

    it('è addestrato in attacchi e difesa e condivide Percezione e tiri salvezza dell\'evocatore', () => {
        const c = hero([dedication('angel')], 12);
        const stats = eidolonOf(c);
        expect(stats.perception.rank).toBe(c.perception);
        expect([stats.saves.fortitude.rank, stats.saves.reflex.rank, stats.saves.will.rank])
            .toEqual([c.saves.fortitude, c.saves.reflex, c.saves.will]);
        // 10 + Des 2 + bonus di oggetto 2 + addestrato al 12° (14)
        expect(stats.armorClass).toBe(28);
        // For 4 + addestrato (14)
        expect(stats.attacks[0].attackBonus).toBe(18);
    });

    it('ha l\'abilità iniziale solo con Abilità Iniziale dell\'Eidolon, mai quelle di simbiosi e trascendenza', () => {
        expect(eidolonOf(hero([dedication('angel')], 20)).abilities).toEqual([]);
        const trained = eidolonOf(hero([dedication('angel'), entry('initial-eidolon-ability', 4)], 20));
        expect(trained.abilities.map(a => a.id)).toEqual(['eid-angel-hallowed-strikes']);
    });

    it('con Eidolon Esperto in Combattimento è esperto e ottiene la specializzazione nelle armi', () => {
        const plain = eidolonOf(hero([dedication('angel')], 12));
        const expert = eidolonOf(hero([dedication('angel'), entry('expert-combat-eidolon', 12)], 12));
        expect(expert.attacks[0].attackBonus).toBe(plain.attacks[0].attackBonus + 2);
        const modifier = (damage: string) => Number(/\+(\d+)/.exec(damage)?.[1] ?? 0);
        expect(modifier(expert.attacks[0].damage)).toBe(modifier(plain.attacks[0].damage) + 2);
        // il Guerriero al 12° è esperto anche senz'armatura
        expect(expert.armorClass).toBe(plain.armorClass + 2);
    });

    it('il Mago al 12° non ha ancora la specializzazione e non è esperto senz\'armatura', () => {
        const plain = eidolonOf(hero([dedication('angel')], 12, 'Wizard'));
        const expert = eidolonOf(hero([dedication('angel'), entry('expert-combat-eidolon', 12)], 12, 'Wizard'));
        expect(expert.attacks[0].damage).toBe(plain.attacks[0].damage);
        expect(expert.attacks[0].attackBonus).toBe(plain.attacks[0].attackBonus + 2);
        expect(expert.armorClass).toBe(plain.armorClass);
    });

    it('non ha i privilegi di classe: niente Titani Gemelli, Risolutezza Condivisa, Potenzia o Impeto; Rinforza solo col talento', () => {
        const c = hero([dedication('devotion-phantom')], 15);
        const stored = { spellEffect: 'boost' as const, surgeSpeed: true };
        const plain = eidolonOf(c, 'devotion-phantom');
        const forced = eidolonOf(c, 'devotion-phantom', stored);
        expect(plain.notes ?? []).toEqual([]);
        expect(forced.attacks[0].damage).toBe(plain.attacks[0].damage);
        expect(forced.speed.land).toBe(plain.speed.land);
        expect(eidolonOf(c, 'devotion-phantom', { spellEffect: 'reinforce' }).armorClass).toBe(plain.armorClass);
        const reinforced = hero([dedication('devotion-phantom'), entry('basic-synergy', 4), entry('reinforce-eidolon', 4)], 15);
        expect(eidolonOf(reinforced, 'devotion-phantom', { spellEffect: 'reinforce' }).armorClass).toBe(plain.armorClass + 1);
        // l'Evocatore di classe li tiene
        expect(eidolonOf(hero([], 15, 'Summoner'), 'devotion-phantom', stored).notes).toContain('eidolon.note.twinJuggernauts');
    });

    it('la Dedizione usa il testo completo delle due azioni anche al 19°, senza Manifestazione Istantanea', () => {
        for (const lang of ['en', 'it'] as const) {
            const actions = getCharacterActions(hero([dedication('angel')], 19), lang);
            for (const name of ['Manifest Eidolon', 'Share Senses']) {
                const card = actions.find(a => a.name === name);
                const original = getCharacterActions(hero([], 19, 'Summoner'), lang).find(a => a.name === name);
                expect.soft(card?.rawDescription).toBeTruthy();
                expect.soft(card?.rawDescription).toBe(original?.rawDescription);
                expect.soft(card?.cost).toBe(name === 'Manifest Eidolon' ? '3' : '1');
            }
        }
    });

    it('l\'Evocatore di classe resta com\'era', () => {
        const summoner = hero([], 12, 'Summoner');
        const stats = eidolonOf(summoner);
        expect(stats.attributes.str).toBeGreaterThanOrEqual(4);
        expect(stats.abilities.length).toBe(2);
    });

    it('mostra la scheda dei compagni e l\'azione Manifestare l\'Eidolon, senza Agire Insieme', () => {
        const c = hero([dedication('angel')], 4);
        expect(hasCompanionSource(c)).toBe(true);
        const names = (x: Character) => getCharacterActions(x, 'en').map(a => a.name);
        for (const character of [c, { ...c, pets: [createEidolon('Test', 'angel', 4)] }]) {
            expect(names(character).filter(n => n === 'Manifest Eidolon')).toHaveLength(1);
            expect(names(character)).not.toContain('Act Together');
        }
        expect(names(hero([], 4))).not.toContain('Manifest Eidolon');
    });
});
