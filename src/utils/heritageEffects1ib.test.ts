/* Lotto 1I-b (docs/report/fix-1i-b-scelte.md), parte di N16: BE-24 (Umano Custode), BE-26 (Lucertoloide Makari), BE-29 (Marchiato dalla
 * Maledizione). Le frasi citate sono delle description dei dati. */
import { describe, expect, it } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { ancestries, backgrounds, classes, heritages } from '../data';
import { getArmor, getFeats, getSpellById, getSpells } from '../data/pf2e-loader';
import { getInnateSpellList } from './spellListData';
import { getAllInnateSpellsForCharacter } from '../data/innateSpellSources';
import { recalculateCharacter } from './characterRecalculator';
import { getAC } from './sheetStats';
import { calculateConditionPenalties, getEffectiveConditions } from './conditionModifiers';
import { collectSituationalEffects, getOptionalRollModifiers, groupsForPanel, listOptionalRollModifiers } from './situationalEffects';
import { setSituationToggle } from './situationalToggles';
import { stackOptionalBonus } from './optionalRollStore';
import { en } from '../i18n/en';
import { it as it_ } from '../i18n/it';

const ancestry = (name: string) => ancestries.find(a => a.name === name)!.id;
const heritage = (name: string) => heritages.find(h => h.name === name)!.id;
const classId = (name: string) => classes.find(c => c.name === name)!.id;
const sheet = (extra: Partial<Character> = {}): Character => recalculateCharacter({ ...createEmptyCharacter(), level: 1, ancestryId: ancestry('Human'), ...extra });
const armorRank = (c: Character, category: string) => c.armorProficiencies?.find(p => p.category === category)?.proficiency ?? 'untrained';

const spellId = (name: string) => getSpells().find(s => s.name === name)!.id;
const innateRows = (c: Character) => getInnateSpellList(c, id => getSpellById(id));

// «which you can cast as a divine innate cantrip at will […] When you cast this cantrip, it loses the manipulate trait»
describe('BE-26 Lucertoloide Makari: trucchetto innato divino senza Manipolazione', () => {
    const makari = (spell: string, extra: Partial<Character> = {}) => sheet({
        ancestryId: ancestry('Lizardfolk'), heritageId: heritage('Makari Lizardfolk'), classId: classId('Fighter'), heritageChoice: spellId(spell), ...extra,
    });

    it.each(['Divine Lance', 'Forbidding Ward'])('%s: la riga innata non ha Manipolazione ed è divina', spell => {
        expect(getSpellById(spellId(spell))!.traits).toContain('manipulate');
        const rows = innateRows(makari(spell));
        expect(rows.map(r => r.spell.name)).toEqual([spell]);
        expect(rows[0].spell.traits).not.toContain('manipulate');
        expect(rows[0].spell.traits).toContain('cantrip');
        expect(rows[0].tradition).toBe('divine');
    });

    it('l’incantesimo dei dati resta com’è: la riga ne usa una copia', () => {
        innateRows(makari('Divine Lance'));
        expect(getSpellById(spellId('Divine Lance'))!.traits).toContain('manipulate');
    });

    it('cambiato retaggio la riga sparisce; ricalcolo stabile', () => {
        const c = makari('Divine Lance');
        expect(innateRows(recalculateCharacter(c))[0].spell.traits).not.toContain('manipulate');
        expect(innateRows(recalculateCharacter({ ...c, heritageId: undefined, heritageChoice: undefined }))).toEqual([]);
    });

    it('un altro retaggio col trucchetto non perde tratti', () => {
        const kholo = sheet({ ancestryId: ancestry('Kholo'), heritageId: heritage('Witch Kholo'), classId: classId('Fighter') });
        for (const row of innateRows(kholo)) expect(row.spell.traits).toEqual(getSpellById(row.spellId)!.traits);
        expect(innateRows(kholo)).toHaveLength(1);
    });
});

// Tian Xia Character Guide: «The tradition of any spells or magical abilities you gain from a lizardfolk heritage or ancestry feat is divine
// instead of its normal tradition»
describe('BE-26 Lucertoloide Makari: anche i talenti di stirpe sono divini', () => {
    const boneMagic = getFeats().find(f => f.name === 'Bone Magic')!;
    const cantrip = spellId('Tangle Vine');
    const withBoneMagic = (heritageName: string, featId: string, extra: Partial<Character> = {}) => sheet({
        ancestryId: ancestry('Lizardfolk'), heritageId: heritage(heritageName), classId: classId('Fighter'),
        feats: [{ featId, level: 1, source: 'ancestry', slotType: 'ancestry', choices: [cantrip], choiceMap: { cantrip } }], ...extra,
    });
    const boneRow = (c: Character) => innateRows(c).find(r => r.spellId === cantrip);

    it.each([['_id', boneMagic.rawId!], ['slug', boneMagic.id]])('Magia delle Ossa (%s) col Makari: il trucchetto è divino', (_kind, featId) => {
        expect(boneRow(withBoneMagic('Makari Lizardfolk', featId))?.tradition).toBe('divine');
    });

    it('con un altro retaggio lucertoloide resta primale', () => {
        expect(boneRow(withBoneMagic('Cliffscale Lizardfolk', boneMagic.rawId!))?.tradition).toBe('primal');
    });

    it('cambiato retaggio torna primale; la scelta resta', () => {
        const makari = withBoneMagic('Makari Lizardfolk', boneMagic.rawId!);
        const changed = recalculateCharacter({ ...makari, heritageId: heritage('Cliffscale Lizardfolk') });
        expect(boneRow(changed)?.tradition).toBe('primal');
        expect(boneRow(recalculateCharacter({ ...changed, heritageId: makari.heritageId }))?.tradition).toBe('divine');
    });

    it('Magia delle Ossa non perde Manipolazione: lo perde solo il trucchetto del retaggio', () => {
        const row = boneRow(withBoneMagic('Makari Lizardfolk', boneMagic.rawId!))!;
        expect(row.spell.traits).toEqual(getSpellById(cantrip)!.traits);
    });

    // fonti registrate in automatico dal testo del talento
    it.each(['Ancestral Form', 'Bone Caller', 'Bone Investiture', 'Primal Rampage', 'Fossil Rider', 'Mooneater'])('%s: primale con un altro retaggio, divino col Makari', name => {
        const feat = getFeats().find(f => f.name === name)!;
        const traditions = (heritageName: string) => innateRows(sheet({
            level: 20, ancestryId: ancestry('Lizardfolk'), heritageId: heritage(heritageName), classId: classId('Fighter'),
            feats: [{ featId: feat.rawId!, level: feat.level, source: 'ancestry', slotType: 'ancestry' }],
        })).filter(r => r.sourceType === 'feat').map(r => r.tradition);
        const normal = traditions('Cliffscale Lizardfolk');
        expect(normal.length).toBeGreaterThan(0);
        expect(new Set(normal)).toEqual(new Set(['primal']));
        expect(traditions('Makari Lizardfolk')).toEqual(normal.map(() => 'divine'));
    });

    it('un talento di un’altra stirpe tiene la sua tradizione', () => {
        const gnomeFeat = getFeats().find(f => f.name === 'First World Magic')!;
        const spell = spellId('Electric Arc');
        // sulla funzione degli innati: il ricalcolo ignora i talenti di un'altra stirpe (guardia, verde anche prima)
        const rows = getAllInnateSpellsForCharacter({ level: 1, heritageId: heritage('Makari Lizardfolk'), feats: [{ featId: gnomeFeat.rawId!, level: 1, choiceMap: { cantrip: spell } }] });
        expect(rows.find(r => r.spellId === spell)?.tradition).toBe('primal');
    });
});

// «As long as you are not cursed yourself […] you gain a +2 circumstance bonus on checks made to counteract curses, on saving throws to resist
// curses, and on any skill check to disable a hazard capable of inflicting a curse. If you are cursed, you instead gain a –2 circumstance penalty»
describe('BE-29 Marchiato dalla Maledizione: spunta «sono maledetto»', () => {
    const TOGGLE = 'curse-marked:cursed';
    const marked = (extra: Partial<Character> = {}) => sheet({ classId: classId('Fighter'), backgroundId: backgrounds.find(b => b.name === 'Curse-Marked')!.id, ...extra });
    const cursed = () => recalculateCharacter(setSituationToggle(marked(), TOGGLE, true));
    const row = (c: Character) => groupsForPanel(collectSituationalEffects(c).groups).find(g => g.toggle === TOGGLE);
    const ticks = (c: Character) => listOptionalRollModifiers(c).map(m => [m.selectors.join(), m.bonus, m.bonusType]);

    it('spenta: la riga c’è, dice cosa dà, e i tiri restano a +2', () => {
        const c = marked();
        expect(row(c)?.on).toBe(false);
        expect(row(c)!.effects.map(e => [e.bonusSelectors?.join(), e.value, e.bonusType])).toEqual([['all-saves', -2, 'circumstance'], ['skill-*', -2, 'circumstance']]);
        expect(ticks(c)).toEqual([['all-saves', 2, 'circumstance'], ['skill-*', 2, 'circumstance']]);
    });

    it('accesa: i due tiri diventano −2 di circostanza, senza spunte in più; resta accesa dopo il ricalcolo', () => {
        const c = recalculateCharacter(cursed());
        expect(row(c)?.on).toBe(true);
        expect(ticks(c)).toEqual([['all-saves', -2, 'circumstance'], ['skill-*', -2, 'circumstance']]);
    });

    it('sul tiro salvezza il −2 si sottrae; con un’altra penalità di circostanza conta la peggiore', () => {
        const save = getOptionalRollModifiers(cursed(), 'will');
        expect(save).toHaveLength(1);
        expect(stackOptionalBonus(save, 'will')).toBe(-2);
        expect(stackOptionalBonus([...save, { ...save[0], id: 'other', bonus: -1 }], 'will')).toBe(-2);
    });

    it('spenta di nuovo torna +2; tolto il background spariscono riga e spunte', () => {
        const off = recalculateCharacter(setSituationToggle(cursed(), TOGGLE, false));
        expect(ticks(off)).toEqual([['all-saves', 2, 'circumstance'], ['skill-*', 2, 'circumstance']]);
        const gone = recalculateCharacter({ ...cursed(), backgroundId: '' });
        expect(row(gone)).toBeUndefined();
        expect(ticks(gone)).toEqual([]);
    });

    it('il nome della riga è nelle due lingue', () => {
        const key = `situational.situation.${TOGGLE}`;
        expect((it_ as Record<string, string>)[key]).toBe('Sono maledetto (esclusa la maledizione di classe)');
        expect((en as Record<string, string>)[key]).toBe('I am cursed (class curses excluded)');
    });
});

// «Pick one of the following benefits»: «You become an expert in Fortitude saving throws» / «You become trained in medium armor»
describe('BE-24 Umano Custode: Tempra e armatura media', () => {
    const warden = (pick: string | undefined, extra: Partial<Character> = {}) => sheet({
        classId: classId('Wizard'), heritageId: heritage('Warden Human (BB)'), heritageChoices: pick ? { wardenHumanBB: pick } : undefined, ...extra,
    });

    it('Tempra: diventa esperto, e non cambia l’armatura', () => {
        expect(warden('fortitude').saves.fortitude).toBe('expert');
        expect(armorRank(warden('fortitude'), 'medium')).toBe('untrained');
    });

    it('armatura media: addestrato, e non cambia la Tempra', () => {
        expect(armorRank(warden('armor'), 'medium')).toBe('trained');
        expect(warden('armor').saves.fortitude).toBe('trained');
    });

    it('armatura media indossata: la CA somma la competenza', () => {
        const breastplate = getArmor().find(a => a.name === 'Breastplate')!.id;
        const without = warden(undefined, { equippedArmor: breastplate });
        const withPick = warden('armor', { equippedArmor: breastplate });
        expect(withPick.armorClass.proficiency).toBe('trained');
        // addestrato al 1° livello = +3 (livello + 2)
        const ac = (c: Character) => getAC(c, calculateConditionPenalties(getEffectiveConditions(c)));
        expect(ac(withPick) - ac(without)).toBe(3);
    });

    it('senza scelta o con i Punti Ferita: niente di nuovo', () => {
        for (const pick of [undefined, 'hp']) {
            const c = warden(pick);
            expect(c.saves.fortitude, String(pick)).toBe('trained');
            expect(armorRank(c, 'medium'), String(pick)).toBe('untrained');
        }
    });

    it('«upgrade»: non abbassa un grado più alto della classe', () => {
        const c = sheet({ level: 9, classId: classId('Fighter'), heritageId: heritage('Warden Human (BB)'), heritageChoices: { wardenHumanBB: 'fortitude' } });
        expect(c.saves.fortitude).toBe(sheet({ level: 9, classId: classId('Fighter') }).saves.fortitude);
        const armored = sheet({ level: 11, classId: classId('Fighter'), heritageId: heritage('Warden Human (BB)'), heritageChoices: { wardenHumanBB: 'armor' } });
        expect(armorRank(armored, 'medium')).toBe('expert');
    });

    it('cambiato retaggio, i gradi spariscono; ricalcolo stabile', () => {
        const chosen = warden('armor');
        expect(armorRank(recalculateCharacter(chosen), 'medium')).toBe('trained');
        expect(armorRank(recalculateCharacter({ ...chosen, heritageId: heritage('Versatile Human') }), 'medium')).toBe('untrained');
    });
});
