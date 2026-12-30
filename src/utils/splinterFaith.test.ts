import { expect, it } from 'vitest';
import { createEmptyCharacter, type Character, type CharacterFeat } from '../types';
import { getClassIdByName } from '../data/classMetadata';
import { getSpellById } from '../data/pf2e-loader';
import { buildSpellRollData } from '../components/desktop/spells/buildSpellRollData';
import { recalculateCharacter } from './characterRecalculator';
import { getFeatPlanChoices } from './featPlanChoices';
import { DOMAINS, getAlternateDomainOptions, getDeityDomainIds } from './clericDomainSystem';
import { prepareStoredCharacter } from './prepareStoredCharacter';
import { getFocusSpellList } from './spellListData';
import { getSpellDamageRank } from './spellRollModifiers';
import { getVariantCastRank } from './spellVariants';
import { getAutoHeightenedSpellData } from './spellHeightening';
import { buildPrintPage4 } from './printSpellPage';

const picks = ['fire', 'healing', 'repose', 'lightning'];
const feat = (featId: string, choices: string[], level = 1): CharacterFeat =>
    ({ featId, level, slotType: 'class', source: 'class', customSlot: true, choices });
const sheet = (feats: CharacterFeat[], cls = 'Cleric') => recalculateCharacter({
    ...createEmptyCharacter(), level: 10, deityId: 'deity-sarenrae', classId: getClassIdByName(cls)!,
    classSpecializationId: cls === 'Cleric' ? 'doctrine_warpriest' : undefined, feats,
});
const reopen = (c: Character) => prepareStoredCharacter(JSON.parse(JSON.stringify(c)));
const slots = (c: Character, index = 0) => getFeatPlanChoices(c, { language: 'it', t: k => k, getName: e => e.nameIt || e.name }, index);
const lightning = DOMAINS.lightning;
const initial = lightning.initialSpellId;
const advanced = lightning.advancedSpellId!;

it('quattro caselle distinte, niente anatema, un solo esterno anche cambiando ordine', () => {
    let c = sheet([feat('dGFQvkDRmyvvf4IQ', [])]);
    expect(slots(c)).toHaveLength(4);
    for (const i of [3, 0, 1, 2]) {
        const slot = slots(c)[i];
        const ids = slot.options.map(o => o.value);
        expect(ids).not.toContain('undeath');
        expect(ids).not.toContain('trickery');
        expect(ids).toContain(picks[i]);
        if (i !== 3) {
            expect(ids).not.toContain('lightning');
            expect(ids).not.toContain('air');
        }
        c = reopen(slot.select(c, picks[i]));
    }
    expect(slots(c).map(s => s.value)).toEqual(picks);
    expect(getDeityDomainIds(c)).toEqual(picks);
    expect(getAlternateDomainOptions(c).sort()).toEqual(['sun', 'truth']);
    expect(slots(c)[3].options.some(o => o.value === 'air')).toBe(true);
    expect(slots(c)[3].options.some(o => o.value === 'fire')).toBe(false);
    expect(slots(c)[0].select(c, 'air')).toBe(c);
    expect(slots(c)[3].select(c, 'undeath')).toBe(c);
});

it.each(['splinter-faith', 'dGFQvkDRmyvvf4IQ'])('%s sospende anche il dominio avanzato e recupera le risposte al cambio di livello', id => {
    const c = sheet([feat(id, picks, 6), feat('domain-initiate', ['sun']), feat('advanced-domain', ['sun'], 8)]);
    const sun = DOMAINS.sun;
    expect(c.spellcasting?.focusSpells).not.toContain(sun.initialSpellId);
    expect(c.spellcasting?.focusSpells).not.toContain(sun.advancedSpellId);
    expect(slots(c, 1)[0].value).toBe('');
    const low = reopen({ ...c, level: 5 });
    expect(low.spellcasting?.focusSpells).toContain(sun.initialSpellId);
    const up = reopen({ ...low, level: 10 });
    expect(up.spellcasting?.focusSpells).not.toContain(sun.initialSpellId);
    const changed = reopen(slots(up)[0].select(up, 'sun'));
    expect(changed.spellcasting?.focusSpells).toEqual(expect.arrayContaining([sun.initialSpellId, sun.advancedSpellId]));
    expect(reopen(slots(changed)[0].select(changed, 'fire')).spellcasting?.focusSpells).not.toContain(sun.initialSpellId);
});

it('l’alternativo escluso resta accessibile con Expanded Domain Initiate', () => {
    const c = sheet([feat('splinter-faith', picks), feat('expanded-domain-initiate', ['truth'], 4)]);
    expect(slots(c, 1)[0].options.map(o => o.value)).toContain('sun');
    expect(c.spellcasting?.focusSpells).toContain(DOMAINS.truth.initialSpellId);
});

it('una scelta importata illegale non sostituisce i domini della divinità', () => {
    for (const bad of ['air', 'undeath', 'fire', '']) {
        const c = sheet([feat('splinter-faith', ['fire', 'sun', 'lightning', bad])]);
        expect(getDeityDomainIds(c)).toContain('truth');
        expect(getDeityDomainIds(c)).not.toContain('lightning');
    }
});

it.each(['Cleric', 'Champion', 'Fighter'])('%s, grado e danno in scheda, tiro e stampa, anche dopo riapertura', cls => {
    const champion = cls === 'Champion';
    const c = reopen(sheet([feat('splinter-faith', picks),
        feat(champion ? "deity's-domain" : 'domain-initiate', ['lightning']),
        feat(champion ? "advanced-deity's-domain" : 'advanced-domain', ['lightning'], 8),
    ], cls));
    const list = getFocusSpellList(c, getSpellById);
    const spell = list.find(s => s.id === initial)!;
    expect(spell).toBeDefined();
    expect(list.filter(s => s.id === advanced)).toHaveLength(1);
    expect.soft(getSpellDamageRank(c, spell)).toBe(4);
    expect.soft(getVariantCastRank(spell, c.level)).toBe(4);
    expect.soft(getAutoHeightenedSpellData(spell, c.level).damage).toBe('4d6 electricity + 4 persistent electricity');
    const { spellData } = buildSpellRollData({
        character: c, spell, castSource: 'slot', variantActions: {}, focusSpellIdSet: new Set([initial]),
        mainStats: { keyAbility: 'wis', keyMod: 4, spellAttack: 20, spellDC: 30 }, language: 'en', t: k => k, getName: e => e.name,
        spellRequiresAttackRoll: () => true, bloodragerCastDrained: () => undefined,
    });
    expect.soft(spellData.damage).toBe('4d6 electricity + 4 persistent electricity');
    expect.soft(spellData.heightenedLevel).toBe(4);
    const lines = buildPrintPage4(c, 'en')!.columns.columns.flat();
    expect(lines).toContainEqual(expect.objectContaining({ kind: 'spell', name: spell.name, rank: 4 }));
    expect(lines).toContainEqual(expect.objectContaining({ kind: 'spell', name: getSpellById(advanced)!.name, rank: 4 }));
});

it('il Campione perde entrambe le magie incompatibili senza perdere la scelta', () => {
    const c = sheet([feat('splinter-faith', picks), feat("deity's-domain", ['sun']), feat("advanced-deity's-domain", [], 8)], 'Champion');
    expect(c.spellcasting?.focusSpells).not.toContain(DOMAINS.sun.initialSpellId);
    expect(c.spellcasting?.focusSpells).not.toContain(DOMAINS.sun.advancedSpellId);
});

it('il dominio nativo resta di grado 5 e il grado non scende sotto quello base', () => {
    const c = sheet([feat('splinter-faith', picks), feat('domain-initiate', ['lightning']), feat('domain-initiate', ['fire'])]);
    expect(getSpellDamageRank(c, getSpellById(DOMAINS.fire.initialSpellId)!)).toBe(5);
    const low = reopen({ ...c, level: 1 });
    expect(getSpellDamageRank(low, getFocusSpellList(low, getSpellById).find(s => s.id === initial)!)).toBe(1);
});
