import { describe, expect, it } from 'vitest';
import { classe, talento } from '../pages/personaggioTestUtils';
import { createEmptyCharacter, type Character } from '../types';
import { getAncestries, getArmor, getFeatById, getWeapons } from '../data/pf2e-loader';
import { checkPrerequisites } from './prereqValidator';
import { getEquippedStrikeItems } from './strikeData';
import { buildWeaponStrikeViews } from './weaponStrikeView';
import { getKiDamageTypes } from './monkKiPool';
import { getFeatPlanChoices } from './featPlanChoices';
import { getFeatChoiceDisplayLabels } from './featChoiceDisplay';
import { getActiveStrikeStance, getAvailableStrikeStances, getStanceAcEffects, getStanceStrikes, setStrikeStance } from './grantedUnarmedStrikes';
import { activateStance, deactivateStance, getStanceInfoForUI } from './monkStances';
import { getStrikeRows } from './printStrikes';
import { getCharacterActions } from './characterActions';
import { getMonkActionStrikeModifiers } from './monkStrikeAlterations';
import { recalculateCharacter } from './characterRecalculator';
import { getEffectiveToggles } from './situationalToggles';
import { applyEncounterEndEffects } from './turnEffects';

const labels = { language: 'en' as const, t: (k: string) => k, getName: (x: { name: string }) => x.name };
const toggle = 'stance:fuse-stance';
const pg = (a: string, b: string, name = ''): Character => ({
    ...createEmptyCharacter(), classId: classe('Monk'), ancestryId: getAncestries().find(x => x.name === 'Human')!.id,
    level: 16, feats: [talento(a, 1), talento(b, 8), { ...talento('Fuse Stance', 16),
        choiceMap: { stance1: a.toLowerCase().replace(/ /g, '-'), stance2: b.toLowerCase().replace(/ /g, '-'), fusedName: name } }],
});
const boxes = (c: Character) => getFeatPlanChoices(c, labels, 2);
const enter = (c: Character) => recalculateCharacter(setStrikeStance(c, toggle, true));
const ids = (c: Character) => getStrikeRows(c, { language: 'en' }).map(r => r.id);

describe('Fuse Stance', () => {
    it('il prerequisito conta le posizioni distinte, comprese le azioni della Dedizione', () => {
        const feat = getFeatById('fuse-stance')!;
        const base = pg('Tiger Stance', 'Dragon Stance');
        const one = { ...base, feats: [talento('Tiger Stance', 1), talento('Dragon Stance', 18)] };
        expect(checkPrerequisites(feat, one).met).toBe(false);
        const granted = checkPrerequisites(feat, { ...base, feats: [talento('Clawdancer Dedication', 4)] });
        expect(granted.met).toBe(true);
        expect(granted.warnings ?? []).toEqual([]);
    });

    it('piano e dettaglio: due posizioni distinte al livello del posto, nome libero, scelta obsoleta', () => {
        const c = pg('Tiger Stance', 'Crane Stance');
        c.level = 20;
        c.feats.push(talento('Dragon Stance', 18), talento('Clawdancer Dedication', 4));
        const [first, second, name] = boxes(c);
        expect(boxes(c)).toHaveLength(3);
        expect(first.options.map(x => x.value).sort()).toEqual(['claw-stance', 'talon-stance', 'tiger-stance']);
        expect(second.options.map(x => x.value)).not.toContain('tiger-stance');
        expect(second.select(c, 'tiger-stance')).toBe(c);
        expect(first.select(c, 'dragon-stance')).toBe(c);
        const renamed = name.select(c, 'Alba');
        expect(getFeatChoiceDisplayLabels(renamed, labels).get(2)).toEqual(['Tiger Stance', 'Crane Stance', 'Alba']);
        const changed = { ...renamed, feats: renamed.feats.map((f, i) => i ? f : talento('Wolf Stance', 1)) };
        expect(boxes(changed)[0]).toMatchObject({ value: '', stalePick: { label: 'Tiger Stance' } });
        expect(getActiveStrikeStance(enter(changed))).toBeUndefined();
        expect(boxes(renamed)[0].value).toBe('tiger-stance');
    });

    it('Tigre e Gru: due soli Colpi, CA e sanguinamento una volta, azione e stampa', () => {
        const c = enter(pg('Tiger Stance', 'Crane Stance', 'Alba'));
        expect(getActiveStrikeStance(c)).toMatchObject({ toggle, name: 'Alba' });
        expect(ids(c)).toEqual(['stance-tiger-claw', 'stance-crane-wing']);
        expect(getStanceAcEffects(c).circumstance).toBe(1);
        expect(getStanceStrikes(c).flatMap(w => getMonkActionStrikeModifiers(c, w)).map(m => m.id)).toEqual(['monk-tiger-claw-bleed']);
        expect(getCharacterActions(c, 'en').filter(a => a.name === 'Alba').map(a => a.cost)).toEqual(['1']);
        expect(getStrikeRows(c, { language: 'it' }).map(r => r.name)).toEqual(['Artiglio della Tigre', 'Ala della Gru']);
    });

    it('Lupo e Drago non limitano i Colpi, slug, livello giù e su, cambio e fine incontro', () => {
        const base = pg('Wolf Stance', 'Dragon Stance');
        base.feats[2].featId = 'fuse-stance';
        const c = enter(base);
        expect(ids(c)).toEqual(['fist', 'stance-wolf-jaw', 'stance-dragon-tail']);
        expect(getStanceInfoForUI(c).activeStance?.name).toBe('Wolf Stance + Dragon Stance');
        const low = recalculateCharacter({ ...c, level: 15 });
        expect(ids(low)).toEqual(['fist']);
        expect(getEffectiveToggles(low).has('stance:wolf-stance')).toBe(false);
        const back = recalculateCharacter({ ...low, level: 16 });
        expect(ids(back)).toEqual(ids(c));
        expect(ids(activateStance(back, 'dragon-stance'))).toEqual(['stance-dragon-tail']);
        expect(ids(deactivateStance(back))).toEqual(['fist']);
        expect(ids(applyEncounterEndEffects(back))).toEqual(['fist']);
    });

    it('Montagna e Gru: avviso GM senza blocco, tetto, due tipi di CA e velocità', () => {
        const base = pg('Mountain Stance', 'Crane Stance');
        expect(boxes(base).some(s => s.prompt.includes('fuseConflict'))).toBe(true);
        const c = recalculateCharacter(activateStance(base, 'fuse-stance'));
        expect(ids(c)).toEqual(['stance-falling-stone', 'stance-crane-wing']);
        expect(getStanceAcEffects(c)).toMatchObject({ item: 4, circumstance: 1, dexCap: 0 });
        expect(getStanceInfoForUI(c).acBonus).toBe(5);
        expect(c.speed.land).toBe(recalculateCharacter(base).speed.land - 5);
        expect(ids(setStrikeStance(c, 'stance:crane-stance', true))).toEqual(['stance-crane-wing']);
    });

    it('posizione concessa dalla Dedizione e resistenza della seconda', () => {
        const base = pg('Clawdancer Dedication', 'Ironblood Stance');
        base.feats[2].choiceMap!.stance1 = 'claw-stance';
        const c = enter(base);
        expect(ids(c)).toEqual(['stance-frenzied-claw', 'stance-iron-sweep']);
        expect(c.resistances.filter(r => r.type === 'all-damage' && !r.conditional).map(r => r.value)).toEqual([4]);
        expect(getAvailableStrikeStances(c).filter(x => x.toggle === toggle)).toHaveLength(1);
    });

    it('armatura incompatibile e opzione duplicata impediscono di entrare', () => {
        const base = pg('Tiger Stance', 'Crane Stance');
        expect(getAvailableStrikeStances(base).some(x => x.toggle === toggle)).toBe(true);
        const armor = getArmor().find(a => a.category === 'heavy')!;
        expect(ids(enter({ ...base, equippedArmor: armor.id }))).toEqual(['fist']);
        base.feats[2].choiceMap!.stance2 = 'tiger-stance';
        expect(ids(enter(base))).toEqual(['fist']);
    });

    it('Cielo e Paradiso e Tigre: anche le regole della carta e le formule di entrambi i tiri', () => {
        const base = pg('Tiger Stance', 'Sky and Heaven Stance');
        base.feats.push(talento('Jalmeri Heavenseeker Dedication', 4));
        const c = enter(base);
        const views = getEquippedStrikeItems(c, getWeapons()).map(item =>
            buildWeaponStrikeViews(c, item.weaponData, item, false, () => '').view.damage);
        expect(views).toEqual([expect.stringMatching(/^1d8/), expect.stringMatching(/^1d10/)]);
        expect(c.resistances.filter(r => ['electricity', 'sonic'].includes(r.type)).map(r => r.value)).toEqual([5, 5]);
        expect(c.activeEffects ?? []).toEqual([]);
    });

    it('due posizioni con fuoco: un solo tipo per il qi, entrambe le regole persistono al ricalcolo', () => {
        const base = pg('Stoked Flame Stance', 'Rain of Embers Stance');
        const c = recalculateCharacter(enter(base));
        expect(getKiDamageTypes(c)).toEqual(['force', 'fire']);
        expect(c.speed.land).toBe(recalculateCharacter(base).speed.land + 5);
        expect(c.resistances.filter(r => r.type === 'fire' && !r.conditional).map(r => r.value)).toEqual([8]);
    });

    it('Arciere e Lupo: richiede un arco e limita le armi ai soli archi', () => {
        const base = pg('Monastic Archer Stance', 'Wolf Stance');
        expect(ids(enter(base))).toEqual(['fist']);
        const bow = getWeapons().find(w => w.name === 'Shortbow')!;
        base.equipment = [{ id: bow.id, name: bow.name, bulk: 1, wielded: { hands: 1 } }];
        const c = enter(base);
        expect(ids(c)).toEqual(['stance-wolf-jaw', bow.id]);
        const lost = recalculateCharacter({ ...c, equipment: [] });
        expect(ids(recalculateCharacter({ ...lost, equipment: base.equipment }))).toEqual(['fist', bow.id]);
    });
});
