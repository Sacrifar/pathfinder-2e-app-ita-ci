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
import { activateStance, deactivateStance, getStanceInfoForUI, switchStance } from './monkStances';
import { getStrikeRows } from './printStrikes';
import { getCharacterActions } from './characterActions';
import { getMonkActionStrikeModifiers } from './monkStrikeAlterations';
import { recalculateCharacter } from './characterRecalculator';
import { getEffectiveToggles } from './situationalToggles';
import { applyEncounterEndEffects } from './turnEffects';
import { getEffectByName } from '../data/effectLibrary';
import { createActiveEffect } from './effectInstances';
import { stanceEffects } from './stanceState';
import { collectSituationalEffects } from './situationalEffects';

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
    it('il cambio negato non fa uscire dalla posizione precedente', () => {
        const base = pg('Gorilla Stance', 'Tiger Stance');
        const active = activateStance({ ...base, equippedArmor: getArmor().find(a => a.category === 'light')!.id }, 'gorilla-stance');
        expect(getActiveStrikeStance(active)?.toggle).toBe('stance:gorilla-stance');
        expect(getActiveStrikeStance(switchStance(active, 'tiger-stance'))?.toggle).toBe('stance:gorilla-stance');
        expect(getActiveStrikeStance(switchStance(active, 'fuse-stance'))?.toggle).toBe('stance:gorilla-stance');
    });
    it('con armatura nega solo l’ingresso nelle posizioni che lo richiedono, anche dalla finestra del Monaco', () => {
        const leather = getArmor().find(a => a.name === 'Leather Armor')!.id;
        const clothing = getArmor().find(a => a.category === 'unarmored')!.id;
        const required = ['crane', 'dragon', 'mountain', 'tiger', 'wolf', 'rain-of-embers', 'reflective-ripple',
            'rushing-goat', 'stoked-flame', 'twisting-petal', 'ironblood', 'jellyfish', 'kaiju', 'tangled-forest'];
        for (const name of [...required, 'gorilla', 'stumbling', 'cobra', 'flood']) {
            const id = name + '-stance';
            const base = pg(getFeatById(id)!.name, 'Dragon Stance');
            const single = 'stance:' + id;
            const armored = { ...base, equippedArmor: leather };
            const active = setStrikeStance({ ...base, equippedArmor: clothing }, single, true);
            expect(getActiveStrikeStance(active)?.toggle, id).toBe(single);
            expect(getActiveStrikeStance(setStrikeStance(armored, single, true))?.toggle, id)
                .toBe(required.includes(name) ? undefined : single);
            const changed = { ...active, equippedArmor: leather };
            expect(getActiveStrikeStance(changed)?.toggle, id).toBe(single);
            expect(getActiveStrikeStance(setStrikeStance(changed, single, false))).toBeUndefined();
        }
        for (const id of ['tiger-stance', 'monastic-archer-stance']) {
            const monk = pg(getFeatById(id)!.name, 'Dragon Stance');
            const armored = { ...monk, equippedArmor: leather };
            expect(activateStance(armored, id)).toBe(armored);
        }
    });
    for (const [stance, benefit] of [
        ['Stoked Flame', 'Inner Fire (Monk)'], ['Gorilla', 'Gorilla Pound'], ['Mountain', 'Mountain Stronghold'],
        ['Mountain', 'Mountain Quake'], ['Crane', 'Crane Flutter'], ['Dragon', 'Dragon Roar'],
        ['Tiger', 'Tiger Slash'], ['Wolf', 'Wolf Drag'],
    ]) {
        it(`${benefit}: entrando da soli o in Fusione valgono solo gli effetti passivi`, () => {
            const base = pg(stance + ' Stance', 'Stumbling Stance');
            base.feats.push(talento(benefit, benefit === 'Mountain Quake' ? 14 : 6));
            const id = base.feats[2].choiceMap!.stance1;
            const single = recalculateCharacter(setStrikeStance(base, 'stance:' + id, true));
            for (const c of [single, enter(base)]) {
                const on = getEffectiveToggles(c);
                expect(on.has('stance:' + id)).toBe(true);
                expect(on.has(benefit.toLowerCase().replace(/ /g, '-'))).toBe(false);
                const rows = collectSituationalEffects(c).groups.filter(g => g.toggle.endsWith(':' + id));
                expect.soft(rows.filter(r => r.toggle === 'self:effect:' + id)).toHaveLength(0);
                if (stance === 'Stoked Flame') {
                    for (const type of ['fire', 'cold']) expect.soft(c.resistances.filter(r => r.type === type && !r.conditional).map(r => r.value)).toEqual([8]);
                }
                if (stance === 'Gorilla') expect.soft(c.speed.climb).toBe(15);
                if (stance === 'Mountain') expect(getStanceAcEffects(c)).toMatchObject({ dexCap: benefit === 'Mountain Quake' ? 2 : 1, circumstance: 0 });
                if (stance === 'Crane') expect(getStanceAcEffects(c).circumstance).toBe(1);
            }
        });
    }
    it('senza Fusione restano la singola Tigre e la carta attivata a mano', () => {
        const c = pg('Tiger Stance', 'Shattershields');
        c.feats.pop();
        c.activeEffects = [createActiveEffect(getEffectByName('Shattershields')!, 'manual')];
        const single = recalculateCharacter(setStrikeStance(c, 'stance:tiger-stance', true));
        expect(ids(single)).toEqual(['stance-tiger-claw']);
        expect(stanceEffects(single)).toBe(single.activeEffects);
        expect(setStrikeStance(single, toggle, true)).toBe(single);
        expect(getAvailableStrikeStances(single).some(s => s.toggle === toggle)).toBe(false);
    });

    for (const [feat, id] of [['Wild Winds Initiate', 'wild-winds-stance'], ['Clinging Shadows Initiate', 'clinging-shadows-stance']]) {
        it(`qi da ${feat} nel prerequisito e in entrambe le liste`, () => {
            const c = pg('Tiger Stance', feat);
            c.feats.push(talento('Qi Spells', 2));
            c.feats[2].choiceMap = {};
            for (const featId of [c.feats[1].featId, getFeatById(c.feats[1].featId)!.id]) {
                c.feats = c.feats.map((f, index) => index === 1 ? { ...f, featId } : f);
                expect(checkPrerequisites(getFeatById('fuse-stance')!, { ...c, feats: c.feats.filter((_, i) => i !== 2) }).met).toBe(true);
                for (const box of boxes(c).slice(0, 2)) expect(box.options.map(o => o.value).sort()).toEqual([id, 'tiger-stance'].sort());
            }
            c.feats = c.feats.map((f, index) => index === 1 ? { ...f, level: 18 } : f);
            expect(boxes({ ...c, level: 20 })[0].options.map(o => o.value)).toEqual(['tiger-stance']);
        });
    }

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

    it('Tigre e Gru: solo Ala della Gru, CA, avviso, azione e stampa', () => {
        const c = enter(pg('Tiger Stance', 'Crane Stance', 'Alba'));
        expect(getActiveStrikeStance(c)).toMatchObject({ toggle, name: 'Alba' });
        expect(ids(c)).toEqual(['stance-crane-wing']);
        expect(boxes(c)[1].prompt).toContain('fuseLimit');
        expect(getStanceAcEffects(c).circumstance).toBe(1);
        expect(getStanceStrikes(c).flatMap(w => getMonkActionStrikeModifiers(c, w))).toEqual([]);
        expect(getCharacterActions(c, 'en').filter(a => a.name === 'Alba').map(a => a.cost)).toEqual(['1']);
        expect(getStrikeRows(c, { language: 'it' }).map(r => r.name)).toEqual(['Ala della Gru']);
        const unrestricted = enter(pg('Tiger Stance', 'Dragon Stance'));
        expect(getStanceStrikes(unrestricted).flatMap(w => getMonkActionStrikeModifiers(unrestricted, w)).map(m => m.id)).toEqual(['monk-tiger-claw-bleed']);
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
        expect(ids(c)).toEqual(['stance-frenzied-claw']);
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

    it('Cielo e Paradiso e Tigre: le resistenze della carta e solo il tiro consentito', () => {
        const base = pg('Tiger Stance', 'Sky and Heaven Stance');
        base.feats.push(talento('Jalmeri Heavenseeker Dedication', 4));
        const c = enter(base);
        const views = getEquippedStrikeItems(c, getWeapons()).map(item =>
            buildWeaponStrikeViews(c, item.weaponData, item, false, () => '').view.damage);
        expect(views).toEqual([expect.stringMatching(/^1d10/)]);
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
        expect(ids(c)).toEqual([bow.id]);
        const lost = recalculateCharacter({ ...c, equipment: [] });
        expect(ids(recalculateCharacter({ ...lost, equipment: base.equipment }))).toEqual(['fist', bow.id]);
    });

    it('un limite solo vale anche invertendo la coppia e per gli altri Colpi esclusivi', () => {
        for (const [name, id] of [
            ['Crane', 'crane-wing'], ['Flood', 'flooded-river'], ['Gorilla', 'gorilla-slam'],
            ['Mountain', 'falling-stone'], ['Rain of Embers', 'fire-talon'], ['Rushing Goat', 'ramming-horn'],
            ['Stumbling', 'stumbling-swing'], ['Cobra', 'cobra-fang'], ['Kaiju', 'shattering-earth'],
        ]) {
            const c = enter(pg(name + ' Stance', 'Tiger Stance'));
            expect(ids(c), name).toEqual(['stance-' + id]);
        }
        const talon = pg('Clawdancer Dedication', 'Tiger Stance');
        talon.feats[2].choiceMap!.stance1 = 'talon-stance';
        expect(ids(enter(talon))).toEqual(['stance-spinning-talon']);
    });

    const wield = (name: string) => {
        const weapon = getWeapons().find(w => w.name === name)!;
        return { id: weapon.id, name, bulk: 1, wielded: { hands: 1 as const } };
    };
    it('Spear of Doom limita solo la reazione aggiuntiva e conserva i Colpi di Tigre', () => {
        const c = pg('Tiger Stance', 'Spear of Doom');
        c.feats[1].level = 10;
        c.feats.push(talento('Warrior of Legend Dedication', 2));
        expect(boxes(c)[1].value).toBe('spear-of-doom');
        expect(ids(enter(c))).toEqual(['fist', 'stance-tiger-claw']);
        expect(boxes(c)[1].prompt).not.toContain('fuseLimit');
    });
    it('Pavone con Tigre tiene solo la spada, con Gru anche l’Ala e avvisa il GM', () => {
        const sword = wield('Temple Sword');
        const c = { ...pg('Peafowl Stance', 'Tiger Stance'), equipment: [sword] };
        expect(ids(enter(c))).toEqual([sword.id]);
        const both = { ...pg('Crane Stance', 'Peafowl Stance'), equipment: [sword] };
        expect(boxes(both)[1].prompt).toContain('fuseConflict');
        expect(ids(enter(both))).toEqual(['stance-crane-wing', sword.id]);
    });

    it('Danzatore richiede l’arma da fuoco o combinata e limita i Colpi anche con Tigre', () => {
        const c = pg('Bullet Dancer Dedication', 'Tiger Stance');
        c.feats[2].choiceMap!.stance1 = 'bullet-dancer-stance';
        expect(getActiveStrikeStance(enter(c))).toBeUndefined();
        const sword = wield('Temple Sword');
        const bayonet = wield('Bayonet');
        expect(getActiveStrikeStance(enter({ ...c, equipment: [bayonet] }))).toBeUndefined();
        for (const gun of [wield('Flintlock Pistol'), wield('Dagger Pistol')]) {
            const active = enter({ ...c, equipment: [sword, gun, bayonet] });
            expect(ids(active)).toEqual([gun.id, bayonet.id]);
            expect(getActiveStrikeStance(recalculateCharacter({ ...active, equipment: [bayonet] }))).toBeUndefined();
        }
    });

    it('Tenacious richiede armatura e avverte del conflitto con Tigre', () => {
        const armor = getArmor().find(a => a.category === 'heavy')!.id;
        for (const other of ['Tiger Stance', 'Gorilla Stance']) {
            const c = pg('Stalwart Defender Dedication', other);
            c.feats[2].choiceMap!.stance1 = 'tenacious-stance';
            expect(boxes(c)[1].prompt.includes('fuseConflict')).toBe(other === 'Tiger Stance');
            expect(getActiveStrikeStance(enter(c))).toBeUndefined();
            const active = enter({ ...c, equippedArmor: armor });
            expect(getActiveStrikeStance(active)?.toggle).toBe(other === 'Tiger Stance' ? undefined : toggle);
            expect(getActiveStrikeStance(recalculateCharacter({ ...active, equippedArmor: undefined }))).toBeUndefined();
        }
    });

    for (const name of ['Shattershields', 'Kindle Inner Flames', 'Sea Glass Guardians', 'Ghosts in the Storm',
        "Orchard's Endurance", 'Push Back the Dead!', 'Thermal Nimbus', 'Masquerade of Seasons Stance',
        'Inspiring Marshal Stance', "Devrin's Cunning Stance"]) {
        it(`${name} in fusione equivale alla carta singola, senza doppioni`, () => {
            const c = { ...pg('Tiger Stance', name), level: 20 };
            if (['Push Back the Dead!', 'Inspiring Marshal Stance', "Devrin's Cunning Stance"].includes(name)) {
                c.feats.push(talento('Marshal Dedication', 2));
            }
            const def = getEffectByName(name)!;
            const choice = def.choices[0];
            const picks = choice ? { [choice.flag]: 'fire' } : {};
            if (choice) {
                const slot = boxes(c).find(s => s.options.some(o => o.value === 'fire'));
                expect(slot).toBeDefined();
                expect(getActiveStrikeStance(enter(c))).toBeUndefined();
                expect(slot!.select(c, 'acid')).toBe(c);
                c.feats = slot!.select(c, 'fire').feats;
            }
            const card = createActiveEffect(def, 'manual', { choices: picks });
            const alone = recalculateCharacter({ ...c, activeEffects: [card] });
            const fused = enter(c);
            const numbers = (sheet: Character) => ({
                bonuses: sheet.buffs.filter(b => b.source?.startsWith('effect:')).map(b => [b.selector, b.type, b.bonus]),
                resistances: sheet.resistances.map(r => [r.type, r.value]),
                options: collectSituationalEffects(sheet).rollModifiers.map(r => [r.source.name, r.value, r.rollAtoms]),
            });
            expect(numbers(fused)).toEqual(numbers(alone));
            expect(stanceEffects(fused).map(e => e.effectId)).toContain(def.id);
            expect(stanceEffects({ ...fused, activeEffects: [card] }).filter(e => e.effectId === def.id)).toHaveLength(1);
            expect(fused.activeEffects ?? []).toEqual([]);
            if (choice) {
                const value = name === 'Thermal Nimbus' ? 20 : 10;
                expect(numbers(fused).resistances).toContainEqual(['fire', value]);
                const changed = boxes(fused).find(s => s.options.some(o => o.value === 'cold'))!.select(fused, 'cold');
                expect(numbers(recalculateCharacter(changed)).resistances).toEqual([['cold', value]]);
            }
        });
    }

    it('due carte con scelte distinte, salvataggio, livello, modifica e finestra ormai superata', () => {
        const c = pg('Masquerade of Seasons Stance', 'Thermal Nimbus');
        c.feats.push(talento('Tiger Stance', 4));
        const pick = (sheet: Character, flag: string) => boxes(sheet).find(s => s.id.endsWith('-' + flag))!;
        const first = pick(c, 'masqueradeOfSeasons').select(c, 'water');
        const second = pick(first, 'thermalNimbus').select(first, 'fire');
        const saved = JSON.parse(JSON.stringify(enter(second))) as Character;
        const resist = (sheet: Character) => recalculateCharacter(sheet).resistances.map(r => [r.type, r.value]);
        expect(resist(saved)).toEqual(expect.arrayContaining([['water', 8], ['fire', 16]]));
        expect(resist({ ...saved, level: 15 })).toEqual([]);
        const old = pick(saved, 'thermalNimbus');
        const changed = boxes(saved)[1].select(saved, 'tiger-stance');
        expect(old.select(changed, 'cold')).toBe(changed);
        expect(resist(changed)).toEqual([['water', 8]]);
        expect(resist(applyEncounterEndEffects(changed))).toEqual([]);
        expect(pick(boxes(changed)[1].select(changed, 'thermal-nimbus'), 'thermalNimbus').value).toBe('');
    });
});
