/**
 * Soffio del Draghetto (Dragonet Breath, talento 1) e Inspira, Espira! (Inhale, Exhale, talento 5).
 * Regole: Lost Omens 21 Draconic Codex, «Dragonet Breath»: «the DC is your class DC or spell DC, whichever is higher. After you use
 * Dragonet Breath, you can't use it again for 1d4 rounds»; «At 3rd level and every 2 levels thereafter, the damage increases by 1d4»
 * (= ceil(livello/2)d4). Fey: cono 15 ft, Fortitude, Sbigottito 1; Homing: linea 30 ft acido, Riflessi base; House: cono 15 ft mentale,
 * Volontà base; Pearl: cono 15 ft, nessun danno; Tidepool: linea 15 ft fuoco, Riflessi base (sott'acqua: tratto acqua, cono 20 ft).
 * Inhale, Exhale: «add 5 feet to the length of the cone or line. If your breath deals damage, you also deal one additional die».
 */
import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { getFeats, getHeritages } from '../data/pf2e-loader';
import { ancestries, classes } from '../data';
import { getClassIdByName } from '../data/classMetadata';
import { recalculateCharacter } from './characterRecalculator';
import { getCharacterActions } from './characterActions';
import { setSituationToggle, isToggleOn } from './situationalToggles';
import { calculateClassDCWithConditions, normalizeKeyAbilityOptions } from './classProficiency';
import { getSpellcastingStats } from './spellStats';
import { getSpellSources } from './spellSources';
import {
    INHALE_EXHALE_TOGGLE, getDragonetBreath, hasDragonetBreath, hasInhaleExhale, spendInhaleExhale,
} from './dragonetBreath';

const HERITAGES = ['Fey Dragonet', 'Homing Drake', 'House Drake', 'Pearl Dragonet', 'Tidepool Dragonet'] as const;
const heritageId = (name: string): string => getHeritages().find(h => h.name === name)!.id;
const featEntry = (name: string, level: number) => {
    const f = getFeats().find(x => x.name === name)!;
    return { featId: f.rawId || f.id, level, source: 'ancestry', slotType: 'ancestry' };
};

const build = (heritage: string | null, level: number, opts: { feats?: string[]; cls?: string; heritageId?: string } = {}): Character =>
    recalculateCharacter({
        ...createEmptyCharacter(), classId: getClassIdByName(opts.cls ?? 'Fighter')!, level,
        heritageId: opts.heritageId ?? (heritage ? heritageId(heritage) : ''),
        feats: (opts.feats ?? ['Dragonet Breath']).map(n => featEntry(n, n === 'Inhale, Exhale!' ? 5 : 1)),
    } as Character);

describe('Soffio del Draghetto: dado, tipo e forma per draghetto', () => {
    it('i draghetti con danno tirano ceil(livello/2)d4: 1d4 a liv 1, 3d4 a 5 e 6, 10d4 a 20', () => {
        for (const [level, dice] of [[1, '1d4'], [3, '2d4'], [5, '3d4'], [6, '3d4'], [20, '10d4']] as const) {
            expect(getDragonetBreath(build('Homing Drake', level))?.damage?.dice).toBe(dice);
        }
    });

    it('tipo di danno, tiro salvezza e forma per ogni draghetto', () => {
        const b = (h: string) => getDragonetBreath(build(h, 5))!;
        expect(b('Homing Drake')).toMatchObject({ damage: { type: 'acid' }, save: { stat: 'reflex', basic: true }, shape: 'line', lengthFt: 30 });
        expect(b('House Drake')).toMatchObject({ damage: { type: 'mental' }, save: { stat: 'will', basic: true }, shape: 'cone', lengthFt: 15 });
        expect(b('Tidepool Dragonet')).toMatchObject({ damage: { type: 'fire' }, save: { stat: 'reflex', basic: true }, shape: 'line', lengthFt: 15 });
        // sotto l'acqua: il danno resta fuoco, il Soffio prende il tratto acqua e diventa un cono di 20 ft
        expect(b('Tidepool Dragonet').underwater).toEqual({ shape: 'cone', lengthFt: 20, trait: 'water' });
        expect(b('Homing Drake').underwater).toBeUndefined();
    });

    it('Fey e Pearl non fanno danno: solo il loro effetto', () => {
        const fey = getDragonetBreath(build('Fey Dragonet', 20))!;
        expect(fey.damage).toBeUndefined();
        expect(fey).toMatchObject({ save: { stat: 'fortitude', basic: false }, shape: 'cone', lengthFt: 15, effect: 'fey' });
        const pearl = getDragonetBreath(build('Pearl Dragonet', 20))!;
        expect(pearl.damage).toBeUndefined();
        expect(pearl).toMatchObject({ save: { stat: 'will', basic: false }, shape: 'cone', lengthFt: 15, effect: 'pearl' });
    });

    it('House Drake: conta come argento per le debolezze; gli altri no', () => {
        expect(getDragonetBreath(build('House Drake', 5))!.countsAsSilver).toBe(true);
        for (const h of ['Fey Dragonet', 'Homing Drake', 'Pearl Dragonet', 'Tidepool Dragonet']) expect(getDragonetBreath(build(h, 5))!.countsAsSilver).toBeUndefined();
    });
});

describe('Soffio del Draghetto: CD = la più alta tra CD di classe e CD degli incantesimi', () => {
    // come in produzione: le opzioni di caratteristica chiave della classe, non una lista vuota
    const classDc = (c: Character) => calculateClassDCWithConditions(c, normalizeKeyAbilityOptions(classes.find(k => k.id === c.classId)?.keyAbility))!.value;

    it('senza incantesimi vale la CD di classe', () => {
        const base = build('Homing Drake', 5);
        // il blocco `spellcasting` vuoto di un non incantatore non è una fonte: il blocco stesso non conta (nemmeno con una caratteristica e una competenza alte)
        const c = { ...base, abilityScores: { ...base.abilityScores, cha: 30 }, spellcasting: { ...base.spellcasting!, keyAbility: 'cha' as const, proficiency: 'legendary' as const } };
        expect(getSpellcastingStats(c).spellDC).toBeGreaterThan(classDc(c));
        expect(getSpellSources(c).some(s => s.kind === 'class' || s.kind === 'archetype')).toBe(false);
        // vale però la fonte innata che la scheda mostra (la competenza base unica sale con il blocco: stessa striscia della scheda)
        const innate = getSpellSources(c).find(s => s.kind === 'innate')!;
        expect(getDragonetBreath(c)!.dc).toBe(Math.max(classDc(c), getSpellcastingStats(c, { kind: 'source', source: innate }).spellDC));
    });

    it('con la CD incantesimi più alta di quella di classe vale la prima', () => {
        const base = build('Homing Drake', 5, { cls: 'Wizard' });
        const c = { ...base, spellcasting: { ...base.spellcasting!, proficiency: 'legendary' as const } };
        const spell = getSpellcastingStats(c).spellDC;
        expect(spell).toBeGreaterThan(classDc(c));
        expect(getDragonetBreath(c)!.dc).toBe(spell);
    });

    it('con la CD di classe più alta di quella incantesimi vale la seconda', () => {
        const base = build('Homing Drake', 5, { cls: 'Wizard' });
        const c = { ...base, classDCProficiency: 'legendary' as const };
        expect(classDc(c)).toBeGreaterThan(getSpellcastingStats(c).spellDC);
        expect(getDragonetBreath(c)!.dc).toBe(classDc(c));
    });

    it('la CD incantesimi di una dedica a un\'altra classe conta come le altre', () => {
        const base = build('Homing Drake', 5);
        const entry = { keyAbility: 'cha' as const, proficiency: 'legendary' as const };
        const c = { ...base, abilityScores: { ...base.abilityScores, cha: 30 }, spellcasting: { ...base.spellcasting!, archetypeEntry: entry } } as Character;
        expect(getDragonetBreath(c)!.dc).toBe(getSpellcastingStats(c, { kind: 'archetype', entry }).spellDC);
        expect(getDragonetBreath(c)!.dc).toBeGreaterThan(classDc(c));
    });

    it('un Mago liv 5 (CD di classe e CD incantesimi uguali: 10 + 0 + 5 + 2) dà 17, senza sommarli', () => {
        expect(getDragonetBreath(build('Homing Drake', 5, { cls: 'Wizard' }))!.dc).toBe(17);
    });
});

describe('Soffio del Draghetto: quando c\'è', () => {
    it('serve il talento: senza, nessun Soffio', () => {
        const c = build('Homing Drake', 5, { feats: [] });
        expect(hasDragonetBreath(c)).toBe(false);
        expect(getDragonetBreath(c)).toBeNull();
    });

    it('il talento salvato per slug (build usa l\'_id) vale come per _id', () => {
        const f = getFeats().find(x => x.name === 'Dragonet Breath')!;
        expect(f.id).toBe('dragonet-breath');
        const c = recalculateCharacter({ ...build('Homing Drake', 5, { feats: [] }), feats: [{ featId: f.id, level: 1, source: 'ancestry', slotType: 'ancestry' }] } as Character);
        expect(hasDragonetBreath(c)).toBe(true);
        expect(getDragonetBreath(c)!.heritage).toBe('homing-drake');
    });

    it('l\'eredità salvata come slug (non come _id) è riconosciuta', () => {
        expect(getDragonetBreath(build(null, 5, { heritageId: 'homing-drake' }))!.heritage).toBe('homing-drake');
        expect(getDragonetBreath(build(null, 5, { heritageId: 'EG0zqAipDIMGBAKz' }))!.heritage).toBe('homing-drake');
    });

    it('un\'eredità versatile (Nephilim) con la scelta del talento: valgono i numeri dell\'eredità scelta', () => {
        const nephilim = getHeritages().find(h => h.name === 'Nephilim')!.id;
        const feats = [{ ...featEntry('Dragonet Breath', 1), choiceMap: { dragonetHeritage: 'homing-drake' }, choices: ['homing-drake'] }];
        const c = recalculateCharacter({ ...build(null, 5, { heritageId: nephilim, feats: [] }), feats } as Character);
        expect(getDragonetBreath(c)).toMatchObject({ heritage: 'homing-drake', damage: { dice: '3d4', type: 'acid' } });
        // la scelta si legge anche come _id dell'eredità
        const pickOn = (heritage: string, value: string) => recalculateCharacter({ ...build(null, 5, { heritageId: heritage, feats: [] }), feats: [{ ...featEntry('Dragonet Breath', 1), choiceMap: { dragonetHeritage: value } }] } as Character);
        expect(getDragonetBreath(pickOn(nephilim, 'Qr1foFh24dkTqe1s'))!.heritage).toBe('tidepool-dragonet');
        // chi ha un'eredità da draghetto non ha la scelta (ChoiceSet con `nor: dragonet-heritage`): vale l'eredità, anche con una scelta rimasta salvata
        const fey = getHeritages().find(h => h.name === 'Fey Dragonet')!.id;
        expect(getDragonetBreath(pickOn(fey, 'tidepool-dragonet'))!.heritage).toBe('fey-dragonet');
        expect(getDragonetBreath(pickOn(fey, 'Qr1foFh24dkTqe1s'))!.heritage).toBe('fey-dragonet');
        // eredità versatile con una scelta non valida, o nessuna scelta: nessun Soffio
        expect(getDragonetBreath(pickOn(nephilim, 'qualcosa'))).toBeNull();
        expect(getDragonetBreath(build(null, 5, { heritageId: nephilim }))).toBeNull();
    });

    it('il talento compare come azione virtuale nel pannello Azioni (la carta sta sotto quella riga) e sparisce se non è valido', () => {
        const dragonet = ancestries.find(a => a.name === 'Dragonet')!.id;
        const human = ancestries.find(a => a.name === 'Human')!.id;
        const names = (c: Character) => getCharacterActions(c, 'en').map(a => a.name);
        expect(names(recalculateCharacter({ ...build('Homing Drake', 5), ancestryId: dragonet } as Character))).toContain('Dragonet Breath');
        expect(names(recalculateCharacter({ ...build('Homing Drake', 5), ancestryId: human } as Character))).not.toContain('Dragonet Breath');
    });

    it('un draghetto che passa a Umano non ha più il Soffio (talento di ascendenza non valido), il talento resta nella scheda', () => {
        const human = ancestries.find(a => a.name === 'Human')!.id;
        const dragonet = ancestries.find(a => a.name === 'Dragonet')!.id;
        const valid = recalculateCharacter({ ...build('Homing Drake', 5), ancestryId: dragonet } as Character);
        expect(getDragonetBreath(valid)).not.toBeNull();
        const asHuman = recalculateCharacter({ ...valid, ancestryId: human } as Character);
        expect(asHuman.feats?.some(f => f.featId === 'RaqjaXp2miOq4Bis' || f.featId === 'dragonet-breath')).toBe(true);
        expect(hasDragonetBreath(asHuman)).toBe(false);
        expect(getDragonetBreath(asHuman)).toBeNull();
    });

    it('senza un\'eredità da draghetto il Soffio non si può calcolare (la carta chiede di sceglierla)', () => {
        const c = build(null, 5);
        expect(hasDragonetBreath(c)).toBe(true);
        expect(getDragonetBreath(c)).toBeNull();
    });

    it('le cinque eredità sono tutte riconosciute', () => {
        for (const h of HERITAGES) expect(getDragonetBreath(build(h, 5))).not.toBeNull();
    });
});

describe('Inspira, Espira! (Inhale, Exhale): +1,5 m e +1 dado, una volta', () => {
    const inhaled = (h: string, level = 5) => setSituationToggle(build(h, level, { feats: ['Dragonet Breath', 'Inhale, Exhale!'] }), INHALE_EXHALE_TOGGLE, true);

    it('+5 ft di lunghezza per tutti i draghetti e +1 dado solo per quelli con danno', () => {
        const base = (h: string) => getDragonetBreath(build(h, 5, { feats: ['Dragonet Breath', 'Inhale, Exhale!'] }))!;
        const on = (h: string) => getDragonetBreath(inhaled(h))!;
        expect(on('Homing Drake')).toMatchObject({ lengthFt: 35, inhaled: true });
        expect(on('Homing Drake').damage?.dice).toBe('4d4');
        expect(on('House Drake')).toMatchObject({ lengthFt: 20 });
        expect(on('House Drake').damage?.dice).toBe('4d4');
        expect(on('Tidepool Dragonet')).toMatchObject({ lengthFt: 20 });
        expect(on('Tidepool Dragonet').underwater).toEqual({ shape: 'cone', lengthFt: 25, trait: 'water' });
        expect(on('Tidepool Dragonet').damage?.dice).toBe('4d4');
        for (const h of ['Fey Dragonet', 'Pearl Dragonet']) {
            expect(on(h).lengthFt).toBe(20);
            expect(on(h).damage).toBeUndefined();
        }
        // spenta: tutto com'è
        expect(base('Homing Drake')).toMatchObject({ lengthFt: 30, inhaled: false });
        expect(base('Homing Drake').damage?.dice).toBe('3d4');
    });

    it('la spunta accesa senza il talento (o con il talento sopra il livello) non fa nulla', () => {
        const noFeat = setSituationToggle(build('Homing Drake', 5), INHALE_EXHALE_TOGGLE, true);
        expect(hasInhaleExhale(noFeat)).toBe(false);
        expect(getDragonetBreath(noFeat)).toMatchObject({ lengthFt: 30, inhaled: false });
        const tooLow = setSituationToggle(build('Homing Drake', 4, { feats: ['Dragonet Breath', 'Inhale, Exhale!'] }), INHALE_EXHALE_TOGGLE, true);
        expect(getDragonetBreath(tooLow)).toMatchObject({ lengthFt: 30, inhaled: false });
    });

    it('è legata a un solo soffio: spendInhaleExhale (a Soffio usato) la spegne e il Soffio dopo torna normale', () => {
        const c = inhaled('Homing Drake');
        expect(isToggleOn(c, INHALE_EXHALE_TOGGLE)).toBe(true);
        const spent = spendInhaleExhale(c);
        expect(spent).not.toBeNull();
        expect(isToggleOn(spent!, INHALE_EXHALE_TOGGLE)).toBe(false);
        expect(getDragonetBreath(spent!)).toMatchObject({ lengthFt: 30, inhaled: false });
        // già spenta: niente da spendere
        expect(spendInhaleExhale(spent!)).toBeNull();
        // senza la spunta accesa nemmeno
        expect(spendInhaleExhale(build('Homing Drake', 5))).toBeNull();
    });
});

describe('guardia sui dati: la formula del Soffio nella description', () => {
    it('Homing, House e Tidepool: (ceil(@actor.level/2))d4 con il tipo atteso', () => {
        const desc = getFeats().find(f => f.name === 'Dragonet Breath')!.rawDescription!;
        expect(desc).toContain('@Damage[(ceil(@actor.level/2))d4[acid]');
        expect(desc).toContain('@Damage[(ceil(@actor.level/2))d4[mental]');
        expect(desc).toContain('@Damage[(ceil(@actor.level/2))d4[fire]');
        expect(desc).toMatch(/class DC or spell DC, whichever is higher/);
    });
});
