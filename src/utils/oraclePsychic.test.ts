import { expect, it } from 'vitest';
import oracle from '../../scripts/qa/fixtures/oracle-psychic/oracolo.json';
import psychic from '../../scripts/qa/fixtures/oracle-psychic/psichico.json';
import oracleDedication from '../../scripts/qa/fixtures/oracle-psychic/dedizione-oracolo.json';
import psychicDedication from '../../scripts/qa/fixtures/oracle-psychic/dedizione-psichico.json';
import { getFeats, getSpells } from '../data';
import { getClassIdByName } from '../data/classMetadata';
import { createEmptyCharacter, type Character } from '../types/character';
import { recalculateCharacter } from './characterRecalculator';
import { prepareStoredCharacter } from './prepareStoredCharacter';
import { getAllMysteries } from './oracleMystery';
import { getDivineAccessDeities, getDivineAccessOptions } from './oracleChoices';
import { getPrintActions } from './printActions';
import { getCharacterActions } from './characterActions';
import { checkPrerequisites } from './prereqValidator';
import { decreaseCurseboundValue, increaseCurseboundValue } from './oracleCurse';
import { getOracleCurseSuppressedTypes } from './oracleCurseEffects';
import { getDedicationSpellcasting } from './dedicationSpellcasting';
import { setFeatPlanChoice } from './featPlanChoices';
import { addPsiCantrip, getArchetypePsiCantrips } from './psychicArchetype';
import { applyAmp } from './psychicAmps';

const feat = (slug: string) => getFeats().find(f => f.id === slug)!;
const pick = (featId: string, level: number) => ({ featId, level, source: 'class' as const });
const make = (name: string, level = 20): Character => ({ ...createEmptyCharacter(), classId: getClassIdByName(name)!, level });
const reload = (c: Character) => prepareStoredCharacter(JSON.parse(JSON.stringify(c)));
const conduit = () => feat('conduit-of-void-and-vitality');

it.each([20, 1])('B2216 · il piano cambia il primo trucchetto al livello %i e conserva il secondo con il suo amp', level => {
    const saved = addPsiCantrip(prepareStoredCharacter(JSON.parse(JSON.stringify(psychicDedication))), 'Telekinetic Rend');
    const plan = reload({ ...saved, level });
    const index = plan.feats.findIndex(f => f.featId === 'psychic-dedication');
    const changed = setFeatPlanChoice(plan, index, 'psiCantrip', 'Telekinetic Projectile');
    const pair = ['Telekinetic Projectile', 'Telekinetic Rend'];
    expect(plan.psychicArchetype?.selectedPsiCantrips).toEqual(['Telekinetic Hand', pair[1]]);
    expect(changed.psychicArchetype?.selectedPsiCantrips).toEqual(pair);
    const down = reload({ ...changed, level: 1 });
    expect(getArchetypePsiCantrips(down)).toEqual([]);
    const up = reload({ ...down, level: 20 });
    expect(getArchetypePsiCantrips(up)).toEqual(pair);
    expect(applyAmp(up, 'telekinetic-rend', 'standard').character.psychicAmpTracking?.activeAmp?.cantrip).toBe('telekinetic-rend');
});

it.each(['Telekinetic Projectile', 'Daze'])('B2216 · niente doppioni o seconde scelte di un’altra mente (%s)', second => {
    const c = prepareStoredCharacter(JSON.parse(JSON.stringify(psychicDedication)));
    const plan = { ...c, psychicArchetype: { ...c.psychicArchetype!, selectedPsiCantrips: ['Telekinetic Hand', second] } };
    const index = plan.feats.findIndex(f => f.featId === 'psychic-dedication');
    const changed = setFeatPlanChoice(plan, index, 'psiCantrip', 'Telekinetic Projectile');
    expect(reload(changed).psychicArchetype?.selectedPsiCantrips).toEqual(['Telekinetic Projectile']);
});

it('le quattro fixture QA riaperte dopo la discesa conservano riserva e scelte', () => {
    for (const data of [oracle, psychic, oracleDedication, psychicDedication]) {
        const c = prepareStoredCharacter(JSON.parse(JSON.stringify(data)));
        const up = reload({ ...reload({ ...c, level: 1 }), level: c.level });
        expect(up.spellcasting?.focusPool?.max, c.name).toBe(data.spellcasting.focusPool.max);
        expect(up.oracleChoices).toEqual(c.oracleChoices);
        expect(up.psychicArchetype?.selectedPsiCantrips).toEqual(c.psychicArchetype?.selectedPsiCantrips);
    }
});

it.each(['Bard', 'Psychic', 'Witch'])('scheda precedente %s · riserva, requisiti e repertorio 20 → 1 → 20', name => {
    const saved = reload(make(name));
    const down = recalculateCharacter({ ...saved, level: 1 });
    const up = reload({ ...down, level: 20 });
    expect(saved.spellcasting?.focusPool?.max).toBe(name === 'Psychic' ? 3 : 1);
    expect(down.spellcasting?.focusPool?.max).toBe(name === 'Psychic' ? 2 : 1);
    expect(up.spellcasting?.focusPool).toEqual(saved.spellcasting?.focusPool);
    expect(up.spellcasting?.knownSpells).toEqual(saved.spellcasting?.knownSpells);
    // Il requisito testuale di Advanced Revelation resta un avviso sulla base.
    expect(checkPrerequisites(feat('advanced-revelation'), up)).toEqual(checkPrerequisites(feat('advanced-revelation'), saved));
    for (const c of [saved, down, up]) expect(checkPrerequisites(conduit(), c).met).toBe(false);
});

it.each(['psychic', 'oracle', 'bard'])('scheda precedente · Dedizione %s 20 → 4 → 8 → 20', name => {
    let c = reload({ ...make('Fighter'), feats: [pick(name + '-dedication', 2),
        ...['basic', 'expert', 'master'].map((tier, i) => pick(tier + '-' + name + '-spellcasting', [4, 12, 18][i]))] });
    for (const [level, count] of [[20, 8], [4, 1], [8, 3], [20, 8]]) {
        c = reload({ ...c, level });
        expect(Object.values(getDedicationSpellcasting(c)!.slots)).toEqual(Array(count).fill(1));
    }
});

it.each(['diverse-mystery', 'paradoxical-mystery'])('O1 · riserva con %s, doppione e discesa', slug => {
    const spell = getSpells().find(s => s.name === 'Soul Siphon')!.id;
    const c = { ...make('Oracle'), classSpecializationId: 'mystery_flames',
        feats: [pick(feat(slug).rawId!, feat(slug).level)],
        oracleChoices: { diverseMysterySpell: spell, paradoxicalSpell: spell } };
    expect(reload({ ...c, oracleChoices: {} }).spellcasting?.focusPool?.max).toBe(1);
    const saved = reload(c);
    expect.soft(saved.spellcasting?.focusPool?.max).toBe(2);
    const down = reload({ ...saved, level: 5 });
    expect(down.spellcasting?.focusPool?.max).toBe(1);
    expect.soft(reload({ ...down, level: 20 }).spellcasting?.focusPool?.max).toBe(2);
    const both = { ...c, feats: [pick('diverse-mystery', 16), pick('paradoxical-mystery', 20)] };
    expect.soft(reload(both).spellcasting?.focusPool?.max).toBe(2);
    expect.soft(reload({ ...both, feats: [...both.feats, pick('advanced-revelation', 6)] }).spellcasting?.focusPool?.max).toBe(3);
});

it('O2 · Conduit con ciascun mistero e senza', () => {
    for (const mystery of getAllMysteries()) {
        const c = { ...make('Oracle', 16), classSpecializationId: mystery.id };
        expect.soft(checkPrerequisites(conduit(), c).met, mystery.id).toBe(true);
        expect(checkPrerequisites(conduit(), { ...c, level: 15 }).met).toBe(false);
    }
    expect(checkPrerequisites(conduit(), make('Oracle')).met).toBe(false);
});

it.each(['oracle-dedication', 'OUNj8nXTHwGcEdlh'])('O3 · Fiamme, Rifocalizzarsi e massimo della Dedizione %s', id => {
    const saved = reload({ ...make('Fighter'), feats: [{ ...pick(id, 2), choices: ['GTSvbFb36InvuH0w'] }, pick('first-revelation', 4)] });
    const active = recalculateCharacter(increaseCurseboundValue(saved, 4));
    expect(active.feats.map(f => f.featId)).not.toContain('foretell-harm');
    expect(active.oracleCurse).toMatchObject({ curseboundValue: 2, maxCurseboundValue: 2 });
    expect(getOracleCurseSuppressedTypes(active)).toEqual(['fire']);
    expect(decreaseCurseboundValue(active).oracleCurse?.curseboundValue).toBe(1);
    const down = reload({ ...active, level: 1 });
    expect(getOracleCurseSuppressedTypes(down)).toEqual([]);
    const up = reload({ ...down, level: 6 });
    expect(up.oracleCurse?.curseboundValue).toBe(2);
    expect(getOracleCurseSuppressedTypes(up)).toEqual(['fire']);
    expect(getOracleCurseSuppressedTypes(reload({ ...up, feats: [] }))).toEqual([]);
});

it('P4 · quattro menti subconsce e rispettivi talenti', () => {
    const minds = ['wandering-reverie', 'emotional-acceptance', 'precise-discipline', 'gathered-lore'];
    for (const [index, slug] of ['dream-guise', 'emotional-surge', 'impose-order-psychic', 'scour-the-library'].entries()) {
        for (const mind of [...minds, undefined]) {
            const result = checkPrerequisites(feat(slug), { ...make('Psychic'), psychicSubconsciousMind: mind });
            expect.soft(result.met, slug + '/' + mind).toBe(minds[index] === mind);
            if (minds[index] === mind) expect.soft(result.warnings ?? []).toEqual([]);
        }
    }
});

it('O9 · Forestall Curse è gratuita al 14° in scheda e stampa', () => {
    const f = feat('forestall-curse');
    expect.soft(f).toMatchObject({ actionType: 'free', actionCost: null });
    for (const id of [f.id, f.rawId!]) {
        const c = reload({ ...make('Oracle', 14), classSpecializationId: 'mystery_flames', feats: [pick(id, 14)] });
        const cost = (owner: Character) => getCharacterActions(owner, 'it').find(a => a.id === 'feat-forestall-curse')?.cost;
        expect.soft(cost(c)).toBe('free');
        const down = reload({ ...c, level: 13 });
        expect(cost(down)).toBeUndefined();
        expect.soft(getPrintActions(reload({ ...down, level: 14 }), 'en').find(a => a.id === 'feat-forestall-curse')?.cost).toBe('free');
    }
});

it.each(['it', 'en'] as const)('Momentary Respite · l’effetto segue l’innesco nella stessa riga %s', lang => {
    const c = reload({ ...make('Fighter'), feats: [pick('momentary-respite', 16)] });
    const row = getPrintActions(c, lang).find(a => a.id === 'feat-momentary-respite');
    expect.soft(row?.trigger).toBe(lang === 'it' ? 'Perdi Punti Ferita a causa di danni persistenti.' : 'You lose Hit Points from persistent damage.');
    expect.soft(row?.descriptionPlain).toContain('8d8');
    expect.soft(row?.descriptionPlain).toContain(lang === 'it' ? 'Frequenza' : 'Frequency');
});

it.each(['Oracle', 'Psychic', 'Commander'])('testi su scheda salvata %s 20 → 1 → 20', name => {
    const slug = name === 'Oracle' ? 'waters-of-creation' : name === 'Psychic' ? 'psi-burst' : 'rallying-banner';
    const c = reload({ ...make(name), feats: [pick(slug, feat(slug).level)] });
    const down = reload({ ...c, level: 1 });
    const up = reload({ ...down, level: 20 });
    for (const lang of ['en', 'it'] as const) {
        const action = (owner: Character) => getPrintActions(owner, lang, 2000).find(a => a.id === 'feat-' + slug);
        expect(action(c)).toBeDefined();
        expect(action(up)).toEqual(action(c));
        if (feat(slug).level > 1) expect(action(down)).toBeUndefined();
    }
});

it('O4 · Gifted Power segue Accesso Divino', () => {
    const c = { ...make('Oracle'), classSpecializationId: 'mystery_flames', feats: [pick('gifted-power', 6)] };
    const allowed = (owner: Character) => reload(owner).spellcasting?.restrictedSlots?.find(s => s.source === 'oracle-gifted-power')?.allowed;
    const before = allowed(c)!;
    const [deity, spell] = getDivineAccessDeities(c).flatMap(d => getDivineAccessOptions(d.id)
        .filter(o => !before.includes(o.spellId) && o.rank <= 9).map(o => [d.id, o.spellId]))[0];
    const chosen = { ...c, oracleChoices: { divineAccessDeityId: deity, divineAccessSpells: [spell] } };
    expect(allowed(chosen)).toContain(spell);
    expect(allowed({ ...chosen, level: 10 })).not.toContain(spell);
});

it.each(['it', 'en'] as const)('X1–2 · azioni e stampa %s', lang => {
    const oracle = ['debilitating-dichotomy', 'waters-of-creation', 'divine-aegis', 'oracular-warning'];
    const psychic = ['psi-burst', 'violent-unleash', 'foreseen-failure', 'cranial-detonation', "dark-persona's-presence"];
    for (const [index, slug] of [...oracle, ...psychic].entries()) {
        const c = reload({ ...make(index < 4 ? 'Oracle' : 'Psychic'), feats: [pick(slug, feat(slug).level)] });
        const row = getPrintActions(c, lang, 2000).find(a => a.id === 'feat-' + slug);
        expect.soft(row, slug).toBeDefined();
        const dice = ['27d6', '10d6', '', '', '10d4', '10d6'][index];
        if (dice) {
            expect.soft(row?.descriptionPlain, slug).toContain(dice);
            expect.soft(getCharacterActions(c, lang).find(a => a.id === row?.id)?.description, slug).toContain(dice);
        } else {
            expect.soft(row?.trigger, slug).toBeTruthy();
            expect.soft(row?.descriptionPlain.length, slug).toBeGreaterThan(55);
        }
    }
});
