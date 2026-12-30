// Lotto 1I-a «effetti d'eredità: Colpi e animali»: gli effetti delle eredità arrivano ai Colpi della scheda.
import { describe, expect, it } from 'vitest';
import { ancestries, heritages } from '../data';
import { recalculateCharacter } from './characterRecalculator';
import { getRuleGrantedStrikes } from './grantedUnarmedStrikes';
import { collectSituationalEffects, groupsForPanel } from './situationalEffects';
import { setSituationToggle } from './situationalToggles';
import { baseSheet, planLabels, translator } from '../audit/backgroundHeritageLib';
import { getFeatById, getWeapons } from '../data/pf2e-loader';
import { getEquippedStrikeItems, getStrikeLine } from './strikeData';
import { getFeaturePlanChoices } from './featurePlanChoices';
import { getWeaponOptionalModifiers } from './weaponOptionalModifiers';
import { getCharacterActions } from './characterActions';
import { AQUATIC_COMBAT_EFFECT_ID } from './rangeToggles';
import type { Character } from '../types';

const sheetOf = (ancestryName: string, heritageName: string, extra: Partial<Character> = {}, level = 20): Character => {
    const ancestry = ancestries.find(a => a.name === ancestryName)!.id;
    const heritage = heritages.find(h => h.name === heritageName)!.id;
    return recalculateCharacter({ ...baseSheet(ancestry, level), heritageId: heritage, ...extra });
};
const panel = (c: Character) => groupsForPanel(collectSituationalEffects(c).groups).map(g => g.toggle);
const turnOn = (c: Character, atom: string) => recalculateCharacter(setSituationToggle(c, atom, true));
const strikeOf = (c: Character, name: string) => getRuleGrantedStrikes(c).find(s => s.name === name);
const actionNames = (c: Character) => getCharacterActions(c, 'en').map(a => a.name);

const strikeRows = (c: Character) => getEquippedStrikeItems(c, getWeapons()).map(item => {
    const line = getStrikeLine(c, item, { language: 'it', t: translator('it') });
    return { name: line.displayName, damage: line.damageText, traits: line.weapon.traits };
});
const boxes = (c: Character) => getFeaturePlanChoices(c, planLabels('it')).filter(p => p.id.startsWith('heritage-'));
const pick = (c: Character, boxId: string, value: string) => recalculateCharacter(boxes(c).find(b => b.id === boxId)!.select(c, value));

// «one animal attack of your choice» (Awakened Animal, Howl of the Wild p. 24-26); «Your heritage gives you a special unarmed attack instead of the fist
// unarmed attack humanoids typically gain. This attack is in the brawling weapon group»
describe('BE-14: Attacco Animale delle eredità dell\'Animale Risvegliato', () => {
    it.each(['Climbing Animal', 'Flying Animal', 'Running Animal', 'Swimming Animal'])('%s offre la casella con le 11 voci in italiano', heritage => {
        const box = boxes(sheetOf('Awakened Animal', heritage)).find(b => b.id === 'heritage-animalAttack')!;
        expect(box.options.map(o => o.label)).toEqual(['Ala', 'Artiglio', 'Becco', 'Coda', 'Corno', 'Fauci', 'Lingua', 'Palco', 'Pugno', 'Sperone', 'Zanne']);
    });

    it('scelto l\'artiglio compare il Colpo (1d4 taglienti, agile, accurata, disarmato) e il Pugno sparisce', () => {
        const base = sheetOf('Awakened Animal', 'Climbing Animal');
        expect(strikeRows(base).map(s => s.name)).toContain('Pugno');
        const claw = pick(base, 'heritage-animalAttack', 'claw');
        expect(strikeRows(claw).map(s => s.name)).toContain('Artiglio');
        expect(strikeRows(claw).map(s => s.name)).not.toContain('Pugno');
        expect(strikeOf(claw, 'Claw')).toMatchObject({ damage: '1d4', damageType: 'slashing', group: 'brawling', traits: ['agile', 'finesse', 'unarmed'] });
    });

    it('la lingua ha il nome italiano', () => {
        const tongue = pick(sheetOf('Awakened Animal', 'Running Animal'), 'heritage-animalAttack', 'tongue');
        expect(strikeRows(tongue).map(s => s.name)).toContain('Lingua');
    });

    it('scelto il pugno resta il solo Pugno', () => {
        const fist = pick(sheetOf('Awakened Animal', 'Climbing Animal'), 'heritage-animalAttack', 'fist');
        expect(strikeRows(fist).filter(s => s.name === 'Pugno')).toHaveLength(1);
        expect(getRuleGrantedStrikes(fist)).toHaveLength(0);
    });

    it('cambiando eredità l\'attacco animale e la scelta non agiscono più; tornando valgono di nuovo', () => {
        const claw = pick(sheetOf('Awakened Animal', 'Climbing Animal'), 'heritage-animalAttack', 'claw');
        const dwarf = recalculateCharacter({ ...claw, heritageId: heritages.find(h => h.name === 'Elemental Heart Dwarf')!.id });
        expect(getRuleGrantedStrikes(dwarf)).toHaveLength(0);
        const back = recalculateCharacter({ ...dwarf, heritageId: claw.heritageId });
        expect(strikeOf(back, 'Claw')).toBeDefined();
    });

    it('con il pugno come secondo attacco (Dente e Artiglio) il Pugno resta accanto all\'artiglio', () => {
        const feat = getFeatById('tooth-and-claw')!;
        const c = pick(sheetOf('Awakened Animal', 'Climbing Animal', { feats: [{ featId: feat.rawId || feat.id, level: 1, source: 'ancestry', slotType: 'ancestry', choices: ['fist'] }] }), 'heritage-animalAttack', 'claw');
        expect(strikeRows(c).map(s => s.name)).toEqual(expect.arrayContaining(['Pugno', 'Artiglio']));
        expect(strikeRows(c).filter(s => s.name === 'Pugno')).toHaveLength(1);
    });

    // Tooth and Claw: «Choose a second animal attack appropriate to your animal type and heritage»
    it('con Dente e Artiglio i due Colpi si sommano (le voci che la sua casella offre non sono provate qui)', () => {
        const feat = getFeatById('tooth-and-claw')!;
        const claw = pick(sheetOf('Awakened Animal', 'Climbing Animal', { feats: [{ featId: feat.rawId || feat.id, level: 1, source: 'ancestry', slotType: 'ancestry', choices: ['jaws'] }] }), 'heritage-animalAttack', 'claw');
        expect(getRuleGrantedStrikes(claw).map(s => s.name).sort()).toEqual(['Claw', 'Jaws']);
    });
});

// Swimming Animal, aquatic: «your bludgeoning and slashing unarmed Strikes don't take the usual –2 penalty for being underwater» (Howl of the Wild p. 26)
describe('BE-19: Animale Nuotatore e Combattimento Acquatico', () => {
    const aquaticEffect = [{ id: 'e1', effectId: AQUATIC_COMBAT_EFFECT_ID }];
    const swimmer = (kind: 'aquatic' | 'water-dwelling', attack: string) => pick(pick(
        sheetOf('Awakened Animal', 'Swimming Animal', { activeEffects: aquaticEffect }), 'heritage-swimmingAnimal', kind), 'heritage-animalAttack', attack);
    const penalized = (c: Character) => getEquippedStrikeItems(c, getWeapons()).map(item => {
        const line = getStrikeLine(c, item, { language: 'it', t: translator('it') });
        const ticks = getWeaponOptionalModifiers(c, line.weapon, line.weaponRunes, line.weaponCustomization, 'x', { hands: 1 });
        return ticks.some(m => m.name === 'Aquatic Combat') ? line.displayName : undefined;
    }).filter(Boolean);

    it('un acquatico non ha il −2 con i Colpi senz\'armi taglienti, ma lo ha con la spada lunga', () => {
        const c = swimmer('aquatic', 'claw');
        expect(penalized(c)).not.toContain('Artiglio');
        expect(penalized(c)).toContain('Spada d\'Arme');
    });

    it('un legato all\'acqua ha il −2 anche con l\'artiglio', () => {
        expect(penalized(swimmer('water-dwelling', 'claw'))).toContain('Artiglio');
    });

    it('Predone Subacqueo lascia al retaggio la decisione sugli artigli', () => {
        for (const kind of ['aquatic', 'water-dwelling'] as const) {
            const c = swimmer(kind, 'claw');
            const pg = recalculateCharacter({ ...c, feats: [...c.feats, { featId: 'underwater-marauder', level: 2, source: 'skill', slotType: 'skill' }] });
            expect(penalized(pg).includes('Artiglio')).toBe(kind === 'water-dwelling');
        }
    });

    // PC pp. 264 e 275: il talento esenta le armi da mischia, non i Colpi senz'armi.
    it('Predone Subacqueo esenta anche la spada lunga di un umano', () => {
        const base = sheetOf('Human', 'Versatile Human', { activeEffects: aquaticEffect });
        const feat = getFeatById('underwater-marauder')!;
        const marauder = recalculateCharacter({ ...base, feats: [...base.feats, { featId: feat.rawId || feat.id, level: 2, source: 'skill', slotType: 'skill' }] });
        expect(penalized(base)).toContain("Spada d'Arme");
        expect(penalized(marauder)).not.toContain("Spada d'Arme");
    });
});

// Grand Metamorphosis: «You gain one of the evolutions from your surki heritage … You can take this feat multiple times, gaining a new evolution each time»
// (Howl of the Wild p. 50). Breaker Surki: «You can spend an Interact action to increase your claw unarmed attack's damage to 1d6; grant it the magical, razing,
// and versatile force traits; and remove the agile trait»
describe('BE-17: evoluzioni dei Surki con Grande Metamorfosi', () => {
    const metamorphosis = (...picks: string[]) => picks.map((evolution, i) => {
        const feat = getFeatById('grand-metamorphosis')!;
        return { featId: feat.rawId || feat.id, level: 9 + 4 * i, source: 'ancestry' as const, slotType: 'ancestry' as const, choices: [evolution] };
    });
    const surki = (heritage: string, picks: string[], level = 20) => sheetOf('Surki', heritage, { feats: metamorphosis(...picks) }, level);

    it('il cuneo da scavo acceso porta l\'artiglio a 1d6 con i tratti del cuneo', () => {
        const c = surki('Breaker Surki', ['digging-wedge']);
        expect(strikeOf(c, 'Claw')?.damage).toBe('1d4');
        expect(strikeOf(turnOn(c, 'digging-wedge-active'), 'Claw')).toMatchObject({ damage: '1d6', traits: ['finesse', 'unarmed', 'versatile-b', 'magical', 'razing', 'versatile-force'] });
    });

    it('senza quell\'evoluzione la spunta del cuneo non compare (non cambierebbe niente)', () => {
        expect(panel(surki('Breaker Surki', ['claw-spikes']))).not.toContain('digging-wedge-active');
        expect(panel(surki('Breaker Surki', []))).not.toContain('digging-wedge-active');
        expect(panel(surki('Breaker Surki', ['digging-wedge']))).toContain('digging-wedge-active');
    });

    it('preso due volte, valgono tutte e due le evoluzioni', () => {
        expect(panel(surki('Breaker Surki', ['digging-wedge', 'claw-spikes']))).toContain('digging-wedge-active');
        expect(actionNames(surki('Hardshell Surki', ['dampening-field', 'strengthened-carapace']))).toContain('Dampening Harmonics');
    });

    it('Armoniche Smorzanti arriva solo con la sua evoluzione e dal livello del talento', () => {
        expect(actionNames(surki('Hardshell Surki', ['dampening-field']))).toContain('Dampening Harmonics');
        expect(actionNames(surki('Hardshell Surki', ['strengthened-carapace']))).not.toContain('Dampening Harmonics');
        expect(actionNames(surki('Hardshell Surki', ['dampening-field'], 8))).not.toContain('Dampening Harmonics');
        expect(actionNames(surki('Breaker Surki', ['dampening-field']))).not.toContain('Dampening Harmonics');
    });
});

// «You gain a fangs unarmed attack» (Anadi, Fangs: forma di ragno); «Your fangs attack gains the grapple and trip traits» (Snaring Anadi)
describe('BE-13: Anadi Intrappolatrice', () => {
    it('in forma di ragno le Zanne ci sono e hanno Afferrare e Sbilanciare', () => {
        const off = sheetOf('Anadi', 'Snaring Anadi');
        expect(strikeOf(off, 'Fangs')).toBeUndefined();
        expect(panel(off)).toContain('change-shape:spider');
        const spider = turnOn(off, 'change-shape:spider');
        expect(strikeOf(spider, 'Fangs')?.traits).toEqual(['finesse', 'unarmed', 'grapple', 'trip']);
    });

    it('un\'altra eredità dell\'Anadi ha le Zanne senza i due tratti', () => {
        const spider = turnOn(sheetOf('Anadi', 'Adaptive Anadi'), 'change-shape:spider');
        expect(strikeOf(spider, 'Fangs')?.traits).toEqual(['finesse', 'unarmed']);
    });

    it('la riga della forma non compare a chi non è Anadi', () => {
        expect(panel(sheetOf('Dwarf', 'Elemental Heart Dwarf'))).not.toContain('change-shape:spider');
    });
});
