import { describe, expect, it } from 'vitest';
import { createEmptyCharacter, type Character, type CharacterFeat } from '../types';
import { getClassIdByName } from '../data/classMetadata';
import { getFeatById, getSpellById } from '../data/pf2e-loader';
import { prepareStoredCharacter } from './prepareStoredCharacter';
import { prepareCharacterUpdate } from './characterUpdate';
import { DOMAINS, getSelectedDomains } from './clericDomainSystem';
import { getFocusSpellList } from './spellListData';
import { getFeatPlanChoices } from './featPlanChoices';

const classes = [
    ['Cleric', 'doctrine_warpriest'], ['Cleric', 'doctrine_cloistered'], ['Champion'], ['Fighter'],
];
const faith = ['fire', 'healing', 'repose', 'lightning'];
const feat = (featId: string, choices: string[], level = 6): CharacterFeat =>
    ({ featId, level, slotType: 'class', source: 'class', customSlot: true, choices });
const open = (c: Character) => prepareStoredCharacter(JSON.parse(JSON.stringify(c)));

// The sheet updates slots after recalculating the character. Opening alone misses that second pass.
function stages(c: Character) {
    const initial = open(c);
    const edited = prepareCharacterUpdate({ ...initial, name: 'Ezren' });
    const down = prepareCharacterUpdate({ ...edited, level: 9 });
    const up = prepareCharacterUpdate({ ...down, level: 10 });
    return { initial, edited, down, up, reopened: open(up) };
}

const independent = [
    ...['ambition', 'cities', 'darkness', 'dreams', 'family', 'fire', 'freedom', 'healing', 'moon', 'passion', 'sun']
        .map(d => ['blessing-of-the-sun-gods', d, 'sunGodsDomain']),
    ...['freedom', 'zeal'].map(d => ['holy-bloom', d, 'holyBloomDomain']),
    ['time-mage-dedication', 'time'], ['shadowcaster-dedication', 'darkness'],
    ['domain-acumen', 'fire', 'domainAcumen'], ['godling-dedication', 'might', 'godlingDomain'],
];
const restricted = [
    ...['duty', 'might', 'perfection', 'protection'].map(d => ['dedication-to-the-five', d, 'dedicationFiveDomain']),
    ["listener's-boon", 'travel', 'listenersBoonDomain'], ['diabolic-usurpation', 'tyranny', 'diabolicDomain'],
    ["liberty's-promise", 'zeal', 'libertyDomain'], ['unholy-pact', 'trickery', 'unholyPactDomain'],
    ['seeker-of-truths', 'truth', 'archetypeSpell'],
];

it('due fonti di Ritardare le Conseguenze, cambio di fede e rimozione dell’ultima fonte', () => {
    const time = DOMAINS.time.initialSpellId;
    const base = open({
        ...createEmptyCharacter(), level: 10, deityId: 'deity-sarenrae', classId: getClassIdByName('Cleric')!,
        classSpecializationId: 'doctrine_warpriest',
        feats: [feat('domain-initiate', ['time'], 2), feat('time-mage-dedication', [])],
    });
    expect(base.spellcasting?.focusSpells).toEqual([time]);
    const changed = prepareCharacterUpdate({ ...base, feats: [...base.feats, feat('splinter-faith', faith, 1)] });
    expect(changed.spellcasting?.focusSpells).toEqual([time]);
    const low = prepareCharacterUpdate({ ...changed, level: 5 });
    expect(low.spellcasting?.focusSpells).not.toContain(time);
    const up = prepareCharacterUpdate({ ...low, level: 10 });
    expect(up.spellcasting?.focusSpells).toEqual([time]);
    const removed = prepareCharacterUpdate({ ...up, feats: up.feats.filter(f => f.featId !== 'time-mage-dedication') });
    expect(open(removed).spellcasting?.focusSpells).not.toContain(time);
});

for (const [cls, doctrine] of classes) describe(doctrine ?? cls, () => {
    const sheet = (feats: CharacterFeat[]) => ({
        ...createEmptyCharacter(), level: 10, deityId: 'deity-sarenrae', classId: getClassIdByName(cls)!,
        classSpecializationId: doctrine, feats,
    });
    for (const withFaith of [false, true]) {
        it.each([...independent, ...restricted])(`%s %s, ${withFaith ? 'con' : 'senza'} Fede Frammentata`, (id, domain, flag) => {
            const spell = DOMAINS[domain].initialSpellId;
            const value = flag === 'archetypeSpell' ? getSpellById(spell)!.name : domain;
            const source = feat(withFaith ? getFeatById(id)!.rawId! : id, flag ? [value] : [], id === 'dedication-to-the-five' ? 8 : 6);
            if (flag) source.choiceMap = { [flag]: value };
            const feats = [source];
            if (id === 'dedication-to-the-five') {
                feats.unshift({ ...feat('hellknight-dedication', ['godclaw'], 2), choiceMap: { hellknightOrder: 'godclaw' } },
                    feat('order-training', [], 8));
                Object.assign(source, { source: 'bonus', grantedBy: 'order-training' });
            }
            if (withFaith) feats.push(feat('splinter-faith', faith, 1));
            const sequence = stages(sheet(feats));
            const expected = sequence.initial.spellcasting?.focusSpells;
            expect(expected).toContain(spell);
            for (const [step, c] of Object.entries(sequence)) {
                expect.soft(c.spellcasting?.focusSpells, step).toEqual(expected);
                expect.soft(getFocusSpellList(c, getSpellById).filter(s => s.id === spell), step).toHaveLength(1);
                if (restricted.some(([owner]) => owner === id)) expect.soft(getSelectedDomains(c), step).toContain(domain);
            }
        });
    }

    it('Dedizione ai Cinque con Potenza esclusa dalla fede, Resistenza Duratura richiede Dominio Avanzato', () => {
        const c = open(sheet([
            { ...feat('hellknight-dedication', ['godclaw'], 2), choiceMap: { hellknightOrder: 'godclaw' } },
            feat('order-training', [], 8),
            { ...feat('dedication-to-the-five', ['might'], 8), source: 'bonus', grantedBy: 'order-training',
                choiceMap: { dedicationFiveDomain: 'might' } },
            feat('splinter-faith', faith, 1),
        ]));
        const names = (state: Character) => getFocusSpellList(state, getSpellById).map(s => s.name);
        expect(names(c)).toContain('Athletic Rush');
        expect(names(c)).not.toContain('Enduring Might');
        const advanced = { ...c, feats: [...c.feats, feat('advanced-domain', ['might'], 8)] };
        for (const state of Object.values(stages(advanced))) {
            expect(names(state)).toEqual(expect.arrayContaining(['Athletic Rush', 'Enduring Might']));
        }
    });

    it('Verità già scelto con Iniziato del Dominio Esteso diventa primario e resta attivo', () => {
        const c = open(sheet([feat('expanded-domain-initiate', ['truth'], 4)]));
        const spell = DOMAINS.truth.initialSpellId;
        expect(c.spellcasting?.focusSpells).toContain(spell);
        const changed = prepareCharacterUpdate({ ...c, feats: [...c.feats, feat('splinter-faith', [...faith.slice(0, 3), 'truth'])] });
        for (const state of [changed, ...Object.values(stages(changed))]) {
            expect.soft(state.spellcasting?.focusSpells).toContain(spell);
            const box = getFeatPlanChoices(state, { language: 'it', t: k => k, getName: e => e.name })
                .find(b => b.id.endsWith('-expandedDomain'));
            expect.soft(box?.value).toBe('truth');
        }
    });
});
