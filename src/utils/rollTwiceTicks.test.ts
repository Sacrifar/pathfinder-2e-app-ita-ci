/**
 * «Tira due volte» (RollTwice di Foundry): le regole dei talenti diventano spunte sul tiro, mai sempre attive.
 * Regole di gioco (Player Core, «Fortune and misfortune»): fortuna + sfortuna si annullano, due fortune non si sommano.
 */
import { afterEach, describe, expect, it } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { getClassIdByName } from '../data/classMetadata';
import { getFeats, getWeapons } from '../data/pf2e-loader';
import { en } from '../i18n/en';
import { it as itDict } from '../i18n/it';
import { recalculateCharacter } from './characterRecalculator';
import { collectSituationalEffects, getOptionalRollModifiers, listOptionalRollModifiers, modifierAppliesToRoll, type OptionalRollModifier } from './situationalEffects';
import { setSituationToggle } from './situationalToggles';
import { applyArmedModifiers, clearArmedModifiers, setArmedModifier } from './optionalRollStore';
import { buildSaveRollDegree } from './saveRollDegree';
import { buildCheckRollDegree } from './checkRollDegree';
import { generalPanelModifiers, getWeaponOptionalModifiers } from './weaponOptionalModifiers';
import { rollTwiceOf } from './rollTwice';

const feat = (slug: string, level?: number) => {
    const f = getFeats().find(x => x.id === slug)!;
    return { featId: f.rawId || f.id, level: level ?? f.level ?? 1, source: 'class', slotType: 'class' };
};
const build = (className: string, level: number, slugs: string[]): Character =>
    recalculateCharacter({ ...createEmptyCharacter(), classId: getClassIdByName(className)!, level, feats: slugs.map(s => feat(s)) } as Character);
const swash = (slug: string, level = 20) => build('Swashbuckler', level, [slug]);
const twice = (c: Character): OptionalRollModifier[] => listOptionalRollModifiers(c).filter(m => m.rollTwice);
const panache = (c: Character) => recalculateCharacter(setSituationToggle(c, 'self:effect:panache', true));

afterEach(() => clearArmedModifiers());

describe('i dati: RollTwice nei talenti', () => {
    it('i talenti letti sono quelli attesi (6 regole nei dati: tutte e 6 diventano spunte, Perfect Finisher dal lotto E2)', () => {
        const withRule = getFeats().filter(f => (f.rules ?? []).some(r => r?.key === 'RollTwice')).map(f => f.id).sort();
        expect(withRule).toEqual(['ascended-celestial-dedication', 'derring-do', 'discerning-gaze', 'felicitous-riposte', 'incredible-luck-swashbuckler', 'perfect-finisher']);
    });
});

describe('Ascended Celestial Dedication: una volta all\'ora, tira due volte la salvezza sulla Volontà', () => {
    const c = () => build('Fighter', 12, ['ascended-celestial-dedication']);
    it('una spunta «migliore» sulla sola Volontà, senza condizioni da confermare (la spunta è l\'attivazione)', () => {
        const [m, ...rest] = twice(c());
        expect(rest).toHaveLength(0);
        expect(m).toMatchObject({ rollTwice: 'higher', selectors: ['will'], conditions: [], bonus: 0 });
        expect(m.degreeNote).toMatch(/roll twice/);
        expect(m.degreeNoteIt).toMatch(/due volte/);
    });
    it('non c\'è un secondo interruttore nel pannello per la stessa cosa', () => {
        const eff = collectSituationalEffects(c());
        expect(eff.groups.flatMap(g => g.effects).filter(e => e.kind === 'roll-twice')).toEqual([]);
        expect(eff.unresolved.filter(e => e.kind === 'roll-twice')).toEqual([]);
    });
    it('vale solo per la Volontà, non per Tempra, Riflessi o altri tiri', () => {
        const [m] = twice(c());
        expect(modifierAppliesToRoll(m, ['will'])).toBe(true);
        expect(modifierAppliesToRoll(m, ['fortitude'])).toBe(false);
        expect(modifierAppliesToRoll(m, ['reflex'])).toBe(false);
        expect(modifierAppliesToRoll(m, ['perception'])).toBe(false);
    });
    it('la frequenza (1/ora) è un promemoria sulla spunta, in italiano e in inglese', () => {
        const [m] = twice(c());
        expect(m.reminderKey).toBe('situational.ascendedCelestialWill');
        expect((en as Record<string, string>)[m.reminderKey!]).toMatch(/Once per hour/);
        expect((itDict as Record<string, string>)[m.reminderKey!]).toMatch(/Una volta all'ora/);
    });
    it('«una volta all\'ora» = un solo tiro: armata, la spunta è consumata dal tiro e il secondo tiro è normale', () => {
        const ch = c();
        setArmedModifier(twice(ch)[0], true);
        const first = applyArmedModifiers('will', 12, []);
        expect(first.used.map(m => m.name)).toEqual(['Ascended Celestial Dedication']);
        expect(first.modifier).toBe(12);
        expect(first.labelSuffix).toMatch(/roll twice|due volte/);
        expect(buildSaveRollDegree(ch, 'will', first.used).rollTwice).toBe('higher');
        const second = applyArmedModifiers('will', 12, []);
        expect(second.used).toEqual([]);
        expect(buildSaveRollDegree(ch, 'will', second.used).rollTwice).toBeUndefined();
    });
    it('non armata: il tiro è normale (mai sempre attivo)', () => {
        const ch = c();
        expect(buildSaveRollDegree(ch, 'will', applyArmedModifiers('will', 12, []).used).rollTwice).toBeUndefined();
    });
    it('sopra il livello del personaggio il talento resta nella scheda ma non dà la spunta', () => {
        const low = build('Fighter', 5, ['ascended-celestial-dedication']);
        expect(low.feats?.some(f => f.featId === getFeats().find(x => x.id === 'ascended-celestial-dedication')!.rawId)).toBe(true);
        expect(twice(low)).toEqual([]);
    });
});

describe('Incredible Luck (Swashbuckler): Charmed Life tira due volte la salvezza', () => {
    it('una spunta sulle tre salvezze, con «Charmed Life» come condizione da confermare', () => {
        const [m, ...rest] = twice(swash('incredible-luck-swashbuckler'));
        expect(rest).toHaveLength(0);
        expect(m).toMatchObject({ rollTwice: 'higher', selectors: ['all-saves'], conditions: ['charmed-life'] });
        for (const save of ['fortitude', 'reflex', 'will']) expect(modifierAppliesToRoll(m, [save])).toBe(true);
        expect(modifierAppliesToRoll(m, ['skill-acrobatics'])).toBe(false);
    });
});

describe('Felicitous Riposte: il tiro per colpire dell\'Opportune Riposte', () => {
    const c = () => swash('felicitous-riposte');
    it('una spunta «migliore» sul tiro per colpire dei Colpi, con la Riposta Opportuna come condizione', () => {
        const [m, ...rest] = twice(c());
        expect(rest).toHaveLength(0);
        expect(m).toMatchObject({ rollTwice: 'higher', selectors: ['strike-attack'], conditions: ['opportune-riposte'] });
    });
    it('sta sulla scheda delle armi in mischia (la Riposta Opportuna è un Colpo in mischia), non su quelle a distanza né nel pannello generale', () => {
        const ch = c();
        const longsword = getWeapons().find(w => w.name === 'Longsword')!;
        const shortbow = getWeapons().find(w => w.name === 'Shortbow')!;
        expect(getWeaponOptionalModifiers(ch, longsword, undefined, undefined, 'w1').some(m => m.rollTwice === 'higher')).toBe(true);
        expect(getWeaponOptionalModifiers(ch, shortbow, undefined, undefined, 'w2').some(m => m.rollTwice === 'higher')).toBe(false);
        expect(generalPanelModifiers(listOptionalRollModifiers(ch)).some(m => m.rollTwice)).toBe(false);
    });
    it('armata sull\'arma: il tiro per colpire diventa «tira due volte», il resto del bonus non cambia', () => {
        const ch = c();
        const longsword = getWeapons().find(w => w.name === 'Longsword')!;
        const tick = getWeaponOptionalModifiers(ch, longsword, undefined, undefined, 'w1').find(m => m.rollTwice)!;
        setArmedModifier(tick, true);
        const armed = applyArmedModifiers('attack', 15, [], 'w1');
        expect(armed.modifier).toBe(15);
        expect(buildCheckRollDegree(armed.used, 'ac').rollTwice).toBe('higher');
    });
});

describe('Derring-Do: con Panache, prove con il tratto bravado', () => {
    it('senza Panache nessuna spunta (la spunta compare solo con l\'effetto Panache acceso)', () => {
        expect(twice(swash('derring-do'))).toEqual([]);
    });
    it('con Panache: una spunta «migliore» sulle prove di abilità, con «bravado» come condizione, mai sull\'iniziativa', () => {
        const [m, ...rest] = twice(panache(swash('derring-do')));
        expect(rest).toHaveLength(0);
        expect(m).toMatchObject({ rollTwice: 'higher', selectors: ['skill-*'], conditions: ['item:trait:bravado'] });
        expect(modifierAppliesToRoll(m, ['skill-acrobatics'])).toBe(true);
        expect(modifierAppliesToRoll(m, ['skill-acrobatics', 'initiative'])).toBe(false);
        expect(modifierAppliesToRoll(m, ['fortitude'])).toBe(false);
    });
    it('il talento nel pannello sta sotto Panache (un solo interruttore: Panache)', () => {
        const eff = collectSituationalEffects(swash('derring-do'));
        const g = eff.groups.find(x => x.toggle === 'self:effect:panache')!;
        expect(g.effects.some(e => e.kind === 'roll-twice')).toBe(true);
    });
});

describe('Discerning Gaze: Cercare Motivi su un condannato dal Giudizio Severo', () => {
    it('una spunta sulla Percezione, con le due condizioni, mai sull\'iniziativa', () => {
        const [m, ...rest] = twice(build('Fighter', 10, ['vigilante-dedication', 'discerning-gaze']));
        expect(rest).toHaveLength(0);
        expect(m).toMatchObject({ rollTwice: 'higher', selectors: ['perception'], conditions: ['action:sense-motive', 'target:mark:harsh-judgement'] });
        expect(modifierAppliesToRoll(m, ['perception', 'initiative'])).toBe(false);
        expect(modifierAppliesToRoll(m, ['perception'])).toBe(true);
    });
});

describe('Perfect Finisher (lotto E2): il Colpo del finalizzatore tira due volte il tiro per colpire', () => {
    const withId = (id: string) => recalculateCharacter({ ...createEmptyCharacter(), classId: getClassIdByName('Swashbuckler')!, level: 20, feats: [{ featId: id, level: 14, source: 'class', slotType: 'class' }] } as Character);
    const rapier = () => getWeapons().find(w => w.name === 'Rapier')!;
    const tickOf = (ch: Character) => getWeaponOptionalModifiers(ch, rapier(), undefined, undefined, 'w1').find(m => m.rollTwice);
    const f = () => getFeats().find(x => x.id === 'perfect-finisher')!;
    it('la spunta non è nel pannello generale né sotto Panache: sta solo sulle armi che possono fare un finalizzatore', () => {
        expect(twice(panache(swash('perfect-finisher')))).toEqual([]);
    });
    it('arma agile o accurata in mischia con Panache: una spunta «migliore», con il finalizzatore come condizione', () => {
        const tick = tickOf(panache(swash('perfect-finisher')))!;
        expect(tick).toMatchObject({ rollTwice: 'higher', selectors: ['attack'], conditions: ['finisher'] });
        expect(tick.degreeNoteIt).toMatch(/due volte/);
    });
    it('senza Panache, senza il talento, con spada lunga (né agile né accurata) o con un arco: nessuna spunta', () => {
        expect(tickOf(swash('perfect-finisher'))).toBeUndefined();
        expect(tickOf(panache(build('Swashbuckler', 20, [])))).toBeUndefined();
        const ch = panache(swash('perfect-finisher'));
        for (const name of ['Longsword', 'Shortbow']) {
            const w = getWeapons().find(x => x.name === name)!;
            expect(getWeaponOptionalModifiers(ch, w, undefined, undefined, 'w9').some(m => m.rollTwice), name).toBe(false);
        }
    });
    it('esclusiva con gli altri finalizzatori: armarne uno spegne gli altri (Retreating, Revitalizing, effetto di fallimento di Confident Finisher)', () => {
        const ch = panache(build('Swashbuckler', 18, ['perfect-finisher', 'retreating-finisher', 'revitalizing-finisher']));
        const mods = getWeaponOptionalModifiers(ch, rapier(), undefined, undefined, 'w1');
        // gli id della scheda dell'arma portano il prefisso `weapon:<id>|`: si confronta il resto
        const bare = (id: string) => id.replace(/^weapon:[^|]+\|/, '');
        const ex = (list: OptionalRollModifier[], id: string) => (list.find(m => bare(m.id) === id)?.exclusiveWith ?? []).map(bare);
        expect(ex(mods, 'swashbuckler:perfect-finisher')).toEqual(expect.arrayContaining(['swashbuckler:confident-finisher:failure', 'swashbuckler:retreating-finisher', 'swashbuckler:revitalizing-finisher']));
        expect(ex(mods, 'swashbuckler:retreating-finisher')).toContain('swashbuckler:perfect-finisher');
        expect(ex(mods, 'swashbuckler:revitalizing-finisher')).toContain('swashbuckler:perfect-finisher');
        expect(ex(mods, 'swashbuckler:confident-finisher:failure')).toContain('swashbuckler:perfect-finisher');
        // da livello 19 (Eternal Confidence) l'effetto di fallimento di Confident Finisher si unisce a qualsiasi finalizzatore: non è esclusivo con Perfect Finisher
        const l19 = panache(build('Swashbuckler', 20, ['perfect-finisher']));
        const l19mods = getWeaponOptionalModifiers(l19, rapier(), undefined, undefined, 'w1');
        expect(l19mods.some(m => bare(m.id) === 'swashbuckler:perfect-finisher')).toBe(true);
        expect(ex(l19mods, 'swashbuckler:perfect-finisher')).not.toContain('swashbuckler:confident-finisher:failure');
    });
    it('Bleeding Finisher è un finalizzatore a sé: esclusivo con Perfect Finisher nei due sensi', () => {
        const ch = panache(build('Swashbuckler', 18, ['perfect-finisher', 'bleeding-finisher']));
        const mods = getWeaponOptionalModifiers(ch, rapier(), undefined, undefined, 'w1');
        const bare = (id: string) => id.replace(/^weapon:[^|]+\|/, '');
        const ex = (id: string) => (mods.find(m => bare(m.id) === id)?.exclusiveWith ?? []).map(bare);
        expect(ex('swashbuckler:perfect-finisher')).toContain('swashbuckler:bleeding-finisher');
        expect(ex('swashbuckler:bleeding-finisher')).toContain('swashbuckler:perfect-finisher');
        expect(ex('swashbuckler:confident-finisher:failure')).toContain('swashbuckler:bleeding-finisher');
        expect(ex('swashbuckler:bleeding-finisher')).toContain('swashbuckler:confident-finisher:failure');
    });
    it('il talento si riconosce sia dallo slug sia dall\'`_id` Foundry', () => {
        for (const id of [f().id, f().rawId!]) {
            expect(tickOf(panache(withId(id)))?.rollTwice, id).toBe('higher');
        }
    });
    it('armata il tiro per colpire diventa «tira due volte, migliore»; non armata è normale', () => {
        const ch = panache(swash('perfect-finisher'));
        const tick = tickOf(ch)!;
        expect(tick).toBeDefined();
        expect(applyArmedModifiers('attack', 15, [], 'w1').used).toEqual([]);
        setArmedModifier(tick, true);
        const armed = applyArmedModifiers('attack', 15, [], 'w1');
        expect(armed.modifier).toBe(15);
        expect(buildCheckRollDegree(armed.used, 'ac').rollTwice).toBe('higher');
    });
    it('con una sfortuna armata sullo stesso Colpo (Discomfiting Whispers) fortuna e sfortuna si annullano: tiro normale', () => {
        const ch = panache(swash('perfect-finisher'));
        const tick = tickOf(ch)!;
        const bad: OptionalRollModifier = { ...tick, id: 'test:misfortune', name: 'Misfortune', rollTwice: 'lower' };
        setArmedModifier(tick, true);
        setArmedModifier(bad, true);
        const armed = applyArmedModifiers('attack', 15, [], 'w1');
        expect(rollTwiceOf(armed.used)).toBeUndefined();
        expect(buildCheckRollDegree(armed.used, 'ac').rollTwice).toBeUndefined();
    });
    it('due fortune sullo stesso Colpo (Perfect Finisher + Sure Strike): una sola, due d20 e mai tre', () => {
        const ch = panache(swash('perfect-finisher'));
        const tick = tickOf(ch)!;
        setArmedModifier(tick, true);
        setArmedModifier({ ...tick, id: 'test:fortune-2', name: 'Sure Strike' }, true);
        expect(rollTwiceOf(applyArmedModifiers('attack', 15, [], 'w1').used)).toBe('higher');
    });
});

describe('i dati reali: ogni talento con una regola RollTwice produce una spunta «tira due volte» (rilevatore K16, lotto E2)', () => {
    const rapier = () => getWeapons().find(w => w.name === 'Rapier')!;
    // Per talento: personaggio che lo vede (classe, livello, Panache dove serve) e dove sta la spunta (pannello generale o carta dell'arma)
    // `dedication`: la Dedizione che un talento d'archetipo richiede (senza, il talento non ha effetto)
    const CASES: Record<string, { cls: string; level: number; panache?: boolean; onWeapon?: boolean; dedication?: string }> = {
        'ascended-celestial-dedication': { cls: 'Fighter', level: 12 },
        'derring-do': { cls: 'Swashbuckler', level: 20, panache: true },
        'discerning-gaze': { cls: 'Fighter', level: 10, dedication: 'vigilante-dedication' },
        'incredible-luck-swashbuckler': { cls: 'Swashbuckler', level: 20 },
        'felicitous-riposte': { cls: 'Swashbuckler', level: 20, onWeapon: true },
        'perfect-finisher': { cls: 'Swashbuckler', level: 20, panache: true, onWeapon: true },
    };
    const slugs = getFeats().filter(f => (f.rules ?? []).some(r => r?.key === 'RollTwice')).map(f => f.id).sort();
    it('i casi coprono tutti i talenti dei dati (un talento nuovo con RollTwice fa fallire il test)', () => {
        expect(Object.keys(CASES).sort()).toEqual(slugs);
    });
    it.each(slugs.flatMap(s => [[s, 'slug'] as const, [s, '_id'] as const]))('%s (%s): una spunta con rollTwice «higher»', (slug, form) => {
        const f = getFeats().find(x => x.id === slug)!;
        const c = CASES[slug];
        const id = form === 'slug' ? f.id : f.rawId || f.id;
        const dedication = c.dedication ? [{ featId: c.dedication, level: 2, source: 'class', slotType: 'class' }] : [];
        let ch = recalculateCharacter({ ...createEmptyCharacter(), classId: getClassIdByName(c.cls)!, level: c.level, feats: [...dedication, { featId: id, level: Number(f.level) || 1, source: 'class', slotType: 'class' }] } as Character);
        if (c.panache) ch = panache(ch);
        const ticks = c.onWeapon ? getWeaponOptionalModifiers(ch, rapier(), undefined, undefined, 'w1').filter(m => m.rollTwice) : twice(ch);
        expect(ticks.map(m => m.rollTwice)).toEqual(['higher']);
    });
    it('Perfect Finisher non lascia righe inerti nel pannello situazionale (gruppi, tiri, da confermare)', () => {
        const eff = collectSituationalEffects(panache(swash('perfect-finisher')));
        const names = [...eff.groups.flatMap(g => g.effects), ...eff.rollModifiers, ...eff.unresolved, ...eff.staticRollTwice].map(e => e.source.name);
        expect(names).not.toContain('Perfect Finisher');
    });
});

describe('le spunte non cambiano i modificatori degli altri tiri', () => {
    it('senza talenti con RollTwice non c\'è nessuna spunta', () => {
        expect(twice(build('Fighter', 10, []))).toEqual([]);
    });
    it('getOptionalRollModifiers per Volontà senza il talento non trova nulla', () => {
        expect(getOptionalRollModifiers(build('Fighter', 12, []), 'will').filter(m => m.rollTwice)).toEqual([]);
    });
});

describe('fortuna + sfortuna spuntate sullo stesso tiro (Player Core)', () => {
    it('due spunte opposte sulla stessa salvezza: tiro normale', () => {
        const c = build('Fighter', 12, ['ascended-celestial-dedication']);
        const higher = twice(c)[0];
        const lower: OptionalRollModifier = { ...higher, id: 'test:misfortune', name: 'Misfortune', rollTwice: 'lower' };
        setArmedModifier(higher, true);
        setArmedModifier(lower, true);
        const armed = applyArmedModifiers('will', 12, []);
        expect(armed.used).toHaveLength(2);
        expect(rollTwiceOf(armed.used)).toBeUndefined();
        expect(buildSaveRollDegree(c, 'will', armed.used).rollTwice).toBeUndefined();
        // L'etichetta del tiro dice che si annullano (una volta sola), non solo «roll twice»
        expect(armed.labelSuffix.match(/cancel out: normal roll/g)).toHaveLength(1);
    });
    it('due fortune: una sola, il tiro usa due d20 (non tre)', () => {
        const c = build('Fighter', 12, ['ascended-celestial-dedication']);
        const a = twice(c)[0];
        const b: OptionalRollModifier = { ...a, id: 'test:fortune-2', name: 'Other fortune' };
        setArmedModifier(a, true);
        setArmedModifier(b, true);
        expect(rollTwiceOf(applyArmedModifiers('will', 12, []).used)).toBe('higher');
    });
});
