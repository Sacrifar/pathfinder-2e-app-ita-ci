import { describe, expect, it } from 'vitest';
import { createEmptyCharacter, migrateCharacter } from '../types';
import { ancestries } from '../data';
import { buildLevelSections } from '../components/desktop/levelSections';
import { getFeatChoiceDisplayLabels, hasShownFeatChoices } from './featChoiceDisplay';
import { getOfferedSpells, type SpellBrowserQuery } from './spellOffers';
import { getSpellBySlug } from './spellSlug';
import { spellRowTraditionMismatch } from './spellPanelStats';
import { addBrowserSpellTo } from './spellsPanelState';
import type { Character } from '../types/character';
import { getClassIdByName } from '../data/classMetadata';
import { en } from '../i18n/en';
import { it as italian } from '../i18n/it';
import { getCharacterActions } from './characterActions';
import { getSkillProficienciesBeforeIncrease, recalculateCharacter } from './characterRecalculator';
import { applySkillIncrease, getIncreasableSkills, getNextProficiency, getSkillRank } from './skillActions';
import { ANIMIST_APPARITIONS, getActiveApparitions } from './animistApparitions';
import { getFeatPlanChoices } from './featPlanChoices';
import type { PlanChoiceLabels } from './planChoiceTypes';

const labels: PlanChoiceLabels = { language: 'en', t: key => en[key] || key, getName: entity => entity.name };
const itLabels: PlanChoiceLabels = { language: 'it', t: key => italian[key] || key, getName: e => e.nameIt || e.name };

describe('Dedizione dell’Animista', () => {
    const custodian = 'custodian-of-groves';
    const query = (character: Character, separate = false): SpellBrowserQuery => ({
        character, activeSubTab: 'class', browserTarget: separate ? 'archetype' : 'class',
        browserArchetypeSlug: separate ? 'animist' : null, browserSlotRank: null, browserSlotIndex: null,
        browserSlotAlt: false, browserMiraculous: false,
    });
    const bonded = (className = 'Fighter'): Character => recalculateCharacter({
        ...createEmptyCharacter(), classId: getClassIdByName(className)!, level: 6,
        feats: [{ featId: 'animist-dedication', source: 'class', level: 6, choiceMap: { apparition: custodian } }],
    });

    it.each(['Guerriero con Dedizione', 'Animista'])('%s in sintonia: anteprima e Applica partono dal grado permanente di Agricoltura', source => {
        const c = bonded();
        const attuned = source === 'Animista'
            ? { ...createEmptyCharacter(), classId: getClassIdByName('Animist')!, animistApparitions: { boundApparitions: [custodian] } }
            : getFeatPlanChoices(c, labels).find(s => s.optional)!.select(c, custodian);
        const lore = 'Farming Lore';
        const seventh = recalculateCharacter({ ...attuned, level: 7 });
        expect(getSkillRank(seventh.skills, lore)).toBe('trained');
        const before = getSkillProficienciesBeforeIncrease(seventh, 7);
        expect(getIncreasableSkills(before, 7).filter(s => s.name === lore)).toHaveLength(1);
        const preview = getNextProficiency(getSkillRank(before, lore));
        const applied = applySkillIncrease(seventh, 7, lore);
        expect.soft(getSkillRank(applied.skills, lore)).toBe(preview);
        expect.soft(preview).toBe('trained');

        // Al 9° la sintonia dà già Esperto, ma il primo aumento ha lasciato Addestrato permanente.
        const ninth = recalculateCharacter({ ...applied, level: 9 });
        expect(getSkillRank(ninth.skills, lore)).toBe('expert');
        const previous = getSkillRank(getSkillProficienciesBeforeIncrease(ninth, 9), lore);
        expect.soft(previous).toBe('trained');
        expect(getSkillRank(applySkillIncrease(ninth, 9, lore).skills, lore)).toBe(getNextProficiency(previous));
    });

    it('Guerriero, sintonia al 6°: niente promozione retroattiva degli aumenti del 3° e del 7°', () => {
        const c = bonded();
        const daily = getFeatPlanChoices(c, labels).find(s => s.optional)!;
        const trained = daily.select({ ...c, skillIncreases: { 3: 'Farming Lore' } }, custodian);
        const rank = (sheet: Character) => sheet.skills.filter(s => s.name === 'Farming Lore').map(s => s.proficiency);
        expect.soft(rank(trained)).toEqual(['trained']);
        const expert = recalculateCharacter({ ...trained, level: 8, skillIncreases: { 3: 'Farming Lore', 7: 'Farming Lore' } });
        expect.soft(rank(expert)).toEqual(['expert']);
        expect(rank(daily.select(expert, 'none'))).toEqual(['expert']);
        expect(rank(recalculateCharacter({ ...expert, level: 9, skillIncreases: { ...expert.skillIncreases, 9: 'Farming Lore' } }))).toEqual(['master']);
    });

    it('anche la sintonia di classe si sovrappone agli aumenti già spesi senza promuoverli', () => {
        const c = recalculateCharacter({ ...createEmptyCharacter(), classId: getClassIdByName('Animist')!, level: 8,
            skillIncreases: { 3: 'Farming Lore', 7: 'Farming Lore' }, animistApparitions: { boundApparitions: [custodian] } });
        expect(c.skills.find(s => s.name === 'Farming Lore')?.proficiency).toBe('expert');
    });

    it.each(['basic-animist-spellcasting', 'l64p70oQ6a3AtMq9'])('Protector Tree dal legame solo con %s, anche nella voce separata', featId => {
        const tree = getSpellBySlug('protector-tree')!;
        for (const name of ['Fighter', 'Wizard']) {
            const c = bonded(name);
            const separate = name === 'Wizard';
            const offers = (sheet: Character) => getOfferedSpells([tree], query(sheet, separate));
            expect(offers(c)).toHaveLength(0);
            const basic = recalculateCharacter({ ...c, level: 8, feats: [...c.feats, { featId, source: 'class', level: 8 }] });
            expect.soft(offers(basic).map(s => s.id)).toEqual([tree.id]);
            if (separate) {
                expect(getOfferedSpells([tree], query(basic))).toHaveLength(0);
                expect(basic.spellcasting?.archetypeEntry?.archetypeSlug).toBe('animist');
            }
            expect.soft(spellRowTraditionMismatch(basic, tree, false, basic.spellcasting?.archetypeEntry)).toBe(false);
            expect(offers(recalculateCharacter({ ...basic, level: 7 }))).toHaveLength(0);
        }
    });

    it('il riepilogo Talenti mostra una volta il legame, anche in sintonia', () => {
        const c = bonded();
        const daily = getFeatPlanChoices(c, labels).find(s => s.optional)!;
        for (const sheet of [c, daily.select(c, custodian)]) {
            expect(getFeatChoiceDisplayLabels(sheet, itLabels).get(0)).toEqual(['Custode di Boschi e Giardini']);
        }
    });

    it('Truffatore Mistico al 1°: trucchetto del legame e Conoscenze solo in sintonia, con i gradi del livello', () => {
        const c = recalculateCharacter({ ...createEmptyCharacter(), classId: getClassIdByName('Rogue')!,
            classSpecializationId: 'racket_eldritch_trickster', eldritchTricksterArchetype: 'animist' });
        const bond = getFeatPlanChoices(c, labels).find(s => s.options.some(o => o.value === 'custodian-of-groves'))!;
        expect(bond?.options.find(o => o.value === 'custodian-of-groves')?.description).toContain('Tangle Vine');
        const bound = bond.select(c, 'custodian-of-groves');
        const vine = getSpellBySlug('tangle-vine')!;
        const offered = (sheet: Character) => getOfferedSpells([vine], query(sheet)).map(s => s.id);
        expect.soft(offered(bound)).toEqual([vine.id]);
        const prepared = addBrowserSpellTo(bound, vine, { ...query(bound), slotMode: false, altMode: null });
        expect(prepared.spellcasting?.knownSpells).toContain(vine.id);
        expect.soft(spellRowTraditionMismatch(prepared, vine, false)).toBe(false);
        const rank = (sheet: Character) => sheet.skills.find(s => s.name === 'Farming Lore')?.proficiency;
        expect(rank(bound)).toBeUndefined();
        const daily = getFeatPlanChoices(bound, labels).find(s => s.optional)!;
        const attuned = daily.select(bound, 'custodian-of-groves');
        expect(attuned.skills.find(s => s.name === 'Herbalism Lore')?.proficiency).toBe('trained');
        expect([1, 7, 8, 15, 16, 1].map(level => rank(recalculateCharacter({ ...attuned, level }))))
            .toEqual(['trained', 'trained', 'expert', 'expert', 'master', 'trained']);
        expect(rank(daily.select(attuned, 'none'))).toBeUndefined();
        const changed = bond.select(attuned, 'crafter-in-the-vault');
        expect(offered(changed)).toEqual([]);
        expect(changed.feats.find(f => f.grantedBy === 'eldritch-trickster')?.choiceMap).not.toHaveProperty('apparitionAttunement');
        expect(rank(bond.select(changed, custodian))).toBeUndefined();
        expect(rank(changed)).toBeUndefined();
        expect(getFeatPlanChoices(changed, labels).find(s => s.optional)?.value).toBe('none');
        expect(changed.animistApparitions).toBeUndefined();
    });

    it.each(['animist-dedication', '5hFFM5TmhKYSQwtG'])('legame permanente separato dalle apparizioni di classe (%s)', featId => {
        const base = createEmptyCharacter();
        const c: Character = { ...base, classId: getClassIdByName('Rogue')!, level: 2,
            variantRules: { ...base.variantRules, freeArchetype: true },
            feats: [{ featId, source: 'class', slotType: 'archetype', level: 2 }] };
        const slots = getFeatPlanChoices(c, itLabels);
        expect(slots).toHaveLength(1);
        expect(slots[0].options).toHaveLength(ANIMIST_APPARITIONS.length);
        const option = slots[0].options.find(o => o.label === 'Artefice nel Caveau')!;
        const chosen = slots[0].select(c, option.value);
        expect(getFeatPlanChoices(chosen, labels)[0].value).toBe('crafter-in-the-vault');
        expect(getActiveApparitions(chosen)).toEqual([]);
        expect(chosen.spellcasting?.apparitionEntry).toBeUndefined();
        expect(chosen.spellcasting?.keyAbility).toBe('wis');
        expect(c.feats[0].choiceMap).toBeUndefined();
        const active = getFeatPlanChoices(chosen, labels).find(s => s.optional)!.select(chosen, option.value);
        const low = recalculateCharacter({ ...active, level: 1 });
        expect(getFeatPlanChoices(low, labels)[0].value).toBe(option.value);
        expect(low.skills.some(s => s.name === 'Architecture Lore')).toBe(false);
        const restored = recalculateCharacter({ ...low, level: 2 });
        expect(restored.feats[0].choiceMap).toEqual(active.feats[0].choiceMap);
        expect(restored.skills.find(s => s.name === 'Architecture Lore')?.proficiency).toBe('trained');
        const inactive = recalculateCharacter({ ...restored, variantRules: { ...restored.variantRules, freeArchetype: false } });
        expect(inactive.feats[0].choiceMap).toEqual(active.feats[0].choiceMap);
        expect(inactive.skills.some(s => s.name === 'Architecture Lore')).toBe(false);
    });
});

describe('Scelte dal testo dei talenti', () => {
    it('Secret Speech offre le due società una sola volta fra copie dello stesso livello', () => {
        const c = recalculateCharacter({ ...createEmptyCharacter(), level: 4, feats:
            ['secret-speech', 'wbjTkaKRygpaZS0r'].map(featId => ({ featId, level: 4, source: 'skill' as const })) });
        const boxes = getFeatPlanChoices(c, labels);
        expect(boxes.map(b => b.prompt)).toEqual(['Secret society', 'Secret society']);
        expect(boxes[0].options.map(o => o.label).sort()).toEqual(['Bellflower Network', 'Lacunafex']);
        const one = boxes[0].select(c, 'bellflower-network');
        expect(boxes[1].select(one, 'bellflower-network')).toBe(one);
        expect(boxes[1].select(one, 'unknown')).toBe(one);
        const second = getFeatPlanChoices(one, itLabels, 1)[0];
        expect(second.options.map(o => o.label)).toEqual(['Lacunafex']);
        const two = second.select(one, 'lacunafex');
        const low = recalculateCharacter({ ...two, level: 3 });
        const shown = getFeatChoiceDisplayLabels(recalculateCharacter({ ...low, level: 4 }), itLabels);
        expect(shown.get(0)).toEqual(['Rete del Campanulino']);
        expect(shown.get(1)).toEqual(['Lacunafex']);
    });

    it.each(['pet', '6yPrvbSDaa8glLjn'])('Pet %s mostra tipo libero, variante acquatica e due capacità distinte', featId => {
        let c = recalculateCharacter({ ...createEmptyCharacter(), level: 3, feats: [{ featId, source: 'general', level: 3 }] });
        const boxes = () => getFeatPlanChoices(c, itLabels, 0);
        expect(boxes().map(b => b.prompt)).toEqual(['Tipo di animale', 'Ambiente', 'Capacità 1', 'Capacità 2']);
        expect(boxes()[0].text).toBe(true);
        expect(boxes()[1].options.map(o => o.label)).toEqual(['Terrestre', 'Acquatico']);
        expect(boxes()[2].options).toHaveLength(10);
        c = boxes()[0].select(c, 'Cavalluccio marino');
        c = boxes()[1].select(c, 'aquatic');
        c = boxes()[2].select(c, 'darkvision');
        expect(boxes()[3].options.map(o => o.value)).not.toContain('darkvision');
        expect(boxes()[3].select(c, 'darkvision')).toBe(c);
        c = boxes()[3].select(c, 'tough');
        const low = recalculateCharacter({ ...c, level: 2 });
        expect(getFeatChoiceDisplayLabels(recalculateCharacter({ ...low, level: 3 }), itLabels).get(0))
            .toEqual(['Cavalluccio marino', 'Acquatico', 'Scurovisione', 'Resistente']);
        expect(getFeatChoiceDisplayLabels(c, labels).get(0)).toEqual(['Cavalluccio marino', 'Aquatic', 'Darkvision', 'Tough']);
    });

    it('il piano mostra la specie del Pet senza trasformarla in una Conoscenza', () => {
        const species = (name: string) => {
            const character = recalculateCharacter({ ...createEmptyCharacter(), level: 3, classId: getClassIdByName('Fighter')!,
                feats: [{ featId: 'pet', level: 3, source: 'general', choiceMap: { petType: name } }] });
            return buildLevelSections({
                character, ...itLabels, choiceSummary: () => '', ancestryName: '', className: '', secondaryClassName: null,
                backgroundName: '', heritageName: '', selectedAncestry: undefined, selectedBackground: undefined, selectedClass: undefined,
                onOpenSelection: () => {}, openChoiceModal: () => {},
            }).flatMap(s => s.choices).find(b => b.id === 'feat-0-petType')?.value;
        };
        expect.soft(species('cat')).toBe('Gatto');
        expect(species('Cavalluccio marino')).toBe('Cavalluccio marino');
    });

    it.each(['familiar', 'bcxIg7wi8ZAhvhOD'])('il Pet interno di %s non chiede un secondo animale', grantedBy => {
        const c = recalculateCharacter({ ...createEmptyCharacter(), level: 1,
            feats: [{ featId: 'pet', source: 'bonus', level: 1, grantedBy }] });
        expect(getFeatPlanChoices(c, labels, 0).map(b => b.id)).toEqual([]);
    });

    it('svuotare il quah toglie la sola Assurance concessa e lascia intatte le altre copie', () => {
        const c = recalculateCharacter({ ...createEmptyCharacter(), level: 5, classId: getClassIdByName('Fighter')!,
            ancestryId: ancestries.find(a => a.name === 'Human')!.id, skillIncreases: { 3: 'Stealth' },
            feats: [{ featId: 'quah-bond', source: 'ancestry', level: 5 },
                { featId: 'assurance', source: 'skill', level: 4, choices: ['stealth'] }] });
        const pick = getFeatPlanChoices(c, labels, 0)[0];
        const chosen = pick.select(c, 'medicine');
        const cleared = pick.select(chosen, '');
        expect(cleared.skills.filter(s => s.assuranceRanks).map(s => s.name)).toEqual(['Stealth']);
        expect(getSkillRank(cleared.skills, 'Medicine')).toBe('untrained');
    });

    it.each(['quah-bond', 'liqDAd5xk2b3xzeE'])('Quah Bond %s addestra e vincola Assurance anche dopo una sostituzione', featId => {
        const c = recalculateCharacter({ ...createEmptyCharacter(), level: 5, classId: getClassIdByName('Fighter')!,
            ancestryId: ancestries.find(a => a.name === 'Human')!.id, skillIncreases: { 3: 'Religion' },
            feats: [{ featId, source: 'ancestry', level: 5 }] });
        const boxes = (pg: Character) => getFeatPlanChoices(pg, itLabels, 0);
        const assured = (pg: Character) => pg.skills.filter(s => s.assuranceRanks).map(s => s.name);
        expect(boxes(c)).toHaveLength(1);
        expect(boxes(c)[0].options).toHaveLength(7);
        expect(boxes(c)[0].options.map(o => o.label)).toContain('Skoan-Quah — Medicina');
        const direct = boxes(c)[0].select(c, 'medicine');
        expect(getSkillRank(direct.skills, 'Medicine')).toBe('trained');
        expect(assured(direct)).toEqual(['Medicine']);
        expect(getFeatPlanChoices(direct, labels)).toHaveLength(1);
        const overlap = boxes(direct)[0].select(direct, 'religion');
        expect(assured(overlap)).toEqual([]);
        const replacement = boxes(overlap)[1];
        expect(replacement.options.map(o => o.label)).not.toContain('Religione');
        const chosen = replacement.select(overlap, 'Stealth');
        expect(getSkillRank(chosen.skills, 'Stealth')).toBe('trained');
        expect(getSkillRank(chosen.skills, 'Religion')).toBe('trained');
        expect(assured(chosen)).toEqual(['Stealth']);
        expect(chosen.feats.find(f => f.grantedBy === 'quah-bond')?.choices).toEqual(['stealth']);
        const low = recalculateCharacter({ ...chosen, level: 4 });
        expect(assured(low)).toEqual([]);
        expect(getSkillRank(low.skills, 'Stealth')).toBe('untrained');
        expect(assured(recalculateCharacter({ ...low, level: 5 }))).toEqual(['Stealth']);
        const changed = recalculateCharacter({ ...chosen, skillIncreases: {} });
        expect(assured(changed)).toEqual(['Religion']);
        expect(getSkillRank(changed.skills, 'Stealth')).toBe('untrained');
        expect(assured(recalculateCharacter({ ...changed, skillIncreases: { 3: 'Religion' } }))).toEqual(['Stealth']);
    });
});

describe('Kreighton', () => {
    it('il piano richiede una specialità, anche con una scelta importata non testuale', () => {
        const c = migrateCharacter({ ...createEmptyCharacter(), level: 4, feats: [{ featId: 'kIXFNPFBStOKunq4', level: 4,
            source: 'skill', choiceMap: { crossoverSkill1: 'lore', crossoverLore: 42 } }] });
        expect(getFeatPlanChoices(c, itLabels).find(s => s.text)?.value).toBe('');
    });
    it('Lore da sola lascia vuota la specialità', () => {
        const c: Character = { ...createEmptyCharacter(), level: 4, feats: [{ featId: 'kIXFNPFBStOKunq4', level: 4, source: 'skill' }] };
        const picked = getFeatPlanChoices(c, labels)[0].select(c, 'lore');
        const generic = getFeatPlanChoices(picked, labels).find(s => s.text)!.select(picked, 'Lore');
        expect(getFeatPlanChoices(generic, labels).find(s => s.text)?.value).toBe('');
    });
    it.each(["kreighton's-cognitive-crossover", 'kIXFNPFBStOKunq4'])('due abilità distinte e reazione al livello del talento (%s)', featId => {
        const c: Character = { ...createEmptyCharacter(), level: 4, feats: [{ featId, level: 4, source: 'skill' }] };
        const [first, second] = getFeatPlanChoices(c, labels);
        expect(first?.options.map(o => o.label)).toEqual(['Arcana', 'Crafting', 'Lore', 'Medicine', 'Nature', 'Occultism', 'Religion', 'Society']);
        expect(second.id).not.toBe(first.id);
        const one = first.select(c, 'arcana');
        expect(getFeatPlanChoices(one, labels)[1].options.some(o => o.value === 'arcana')).toBe(false);
        expect(second.select(one, 'arcana')).toBe(one);
        const two = second.select(one, 'society');
        expect.soft(hasShownFeatChoices(two)).toBe(true);
        expect.soft(getFeatChoiceDisplayLabels(two, itLabels).get(0)).toEqual(['Arcano', 'Società']);
        const action = getCharacterActions(two, 'it').find(a => a.name.includes('Kreighton'))!;
        expect.soft(action.description).toContain('Arcano ↔ Società');
        expect.soft(action.rawDescription).toContain('Arcano ↔ Società');
        expect.soft(getCharacterActions(two, 'en').find(a => a.name.includes('Kreighton'))?.description).toContain('Arcana ↔ Society');
        expect(getFeatPlanChoices(two, itLabels).map(s => s.options.find(o => o.value === s.value)?.label)).toEqual(['Arcano', 'Società']);
        expect(getFeatPlanChoices(two, itLabels).map(s => s.prompt)).toEqual([
            'Se Ricordare Conoscenza con Società non dà informazioni, riprova con', 'Se Ricordare Conoscenza con Arcano non dà informazioni, riprova con',
        ]);
        expect(getFeatPlanChoices(two, labels)[0].options.some(o => o.value === 'society')).toBe(false);
        expect(c.feats[0].choiceMap).toBeUndefined();
        const low = { ...two, level: 3 };
        expect(getFeatPlanChoices(low, labels).map(s => s.value)).toEqual(['arcana', 'society']);
        const reaction = (sheet: Character) => getCharacterActions(sheet, 'en').find(a => a.name.includes('Kreighton'));
        expect(reaction(low)).toBeUndefined();
        expect(reaction({ ...low, level: 4 })?.cost).toBe('reaction');
    });

    it('una Conoscenza specifica senza concedere addestramento', () => {
        const c: Character = { ...createEmptyCharacter(), level: 4, feats: [{ featId: 'kIXFNPFBStOKunq4', level: 4, source: 'skill' }] };
        const picked = getFeatPlanChoices(c, labels)[1].select(c, 'lore');
        const lore = getFeatPlanChoices(picked, labels).find(s => s.text)!;
        const saved = lore.select(picked, 'Warfare Lore');
        expect(getFeatPlanChoices(saved, labels).find(s => s.text)?.value).toBe('Warfare Lore');
        expect(saved.skills.some(s => s.name === 'Warfare Lore')).toBe(false);
        const paired = getFeatPlanChoices(saved, labels)[0].select(saved, 'nature');
        expect(getFeatPlanChoices(paired, labels)[0].prompt).toContain('Recall Knowledge with Warfare Lore');
        expect(getFeatChoiceDisplayLabels(paired, itLabels).get(0)).toEqual(['Natura', 'Conoscenza (Guerra)']);
        expect(getCharacterActions(paired, 'it').find(a => a.name.includes('Kreighton'))?.description).toContain('Natura ↔ Conoscenza (Guerra)');
        const changed = getFeatPlanChoices(saved, labels)[1].select(saved, 'nature');
        expect(getFeatPlanChoices(changed, labels)).toHaveLength(2);
        expect(changed.feats[0].choiceMap).not.toHaveProperty('crossoverLore');
        const again = getFeatPlanChoices(changed, labels)[1].select(changed, 'lore');
        expect(getFeatPlanChoices(again, labels).find(s => s.text)?.value).toBe('');
    });
});

// Aldori Duelist Dedication taken at level 2 (each skill offered "untrained -> trained" or "trained -> expert", by the rank
// the character had BEFORE the feat). The Fighter is trained in Athletics from level 1; Athletics goes to expert at level 3.
// The choice belongs to the character as he was at the slot's level (2), never to the character as he is now (B598).
const aldori = (level: number): Character => {
    const base = createEmptyCharacter();
    return {
        ...base, classId: getClassIdByName('Fighter')!, level,
        variantRules: { ...base.variantRules, freeArchetype: true },
        skillIncreases: { 3: 'athletics' },
        feats: [{ featId: 'aldori-duelist-dedication', level: 2, source: 'class', slotType: 'archetype' }],
    };
};

const skillOptions = (character: Character) =>
    getFeatPlanChoices(character, labels).find(s => s.options.some(o => /slug/.test(o.value)))?.options.map(o => o.label) ?? [];

describe('Rank-gated sub-choices are judged on the build at the slot level, not the current level (B598)', () => {
    it('level 10, feat taken at level 2: Athletics (trained at 2, expert only from 3) is still offered', () => {
        expect(skillOptions(aldori(10))).toEqual(['Acrobatics', 'Athletics']);
    });

    it('level 2 and level 10 offer the same options, so lowering and raising the level changes nothing', () => {
        expect(skillOptions(aldori(2))).toEqual(skillOptions(aldori(10)));
    });

    it('below the slot (level 1) the feat stays in the plan and the choice still resolves', () => {
        const character = aldori(1);
        expect(character.feats).toHaveLength(1);
        expect(() => getFeatPlanChoices(character, labels)).not.toThrow();
        expect(skillOptions(character)).toEqual(skillOptions(aldori(2)));
    });
});
