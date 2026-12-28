/**
 * Blood Magic in piu' dello Stregone: Propelling Sorcery, Explosion of Power, Terraforming Trickery, Reflect Harm
 * ("You know the following blood magic effect"). Con il Blood Magic si sceglie UN effetto tra quelli conosciuti (lignaggio + talenti).
 * Stato di scheda: `blood-magic:<chiave>` in activeToggles (nessuno = l'effetto del lignaggio, come prima).
 */
import { describe, it, expect } from 'vitest';
import type { Character } from '@/types/character';
import { getClassIdByName } from '../data/classMetadata';
import { getFeats } from '../data/pf2e-loader';
import { calculateSpellSlots } from '../data/spellSlotProgression';
import { recalculateCharacter } from './characterRecalculator';
import { collectSituationalEffects } from './situationalEffects';
import { getBloodMagicSelfModifiers, getBloodMagicDamageModifiers } from './sorcererBloodMagic';
import { getElementalFuryModifier } from './sorcererPotency';
import { getSecondaryBloodline } from './sorcererCrossblood';
import {
    BLOOD_MAGIC_FEAT_SLUGS,
    getKnownBloodMagicEffects,
    getChosenBloodMagicEffect,
    getEffectiveBloodMagicEffect,
    setBloodMagicChoice,
    canUseSecondBloodMagic,
    hasBloodAscendancy,
    getSecondBloodMagicEffect,
    getActiveBloodMagicEffects,
    setSecondBloodMagicChoice,
} from './sorcererBloodMagicEffects';
import { en } from '../i18n/en';
import { it as italian } from '../i18n/it';

const classId = getClassIdByName('Sorcerer')!;
const rawId = (slug: string) => getFeats().find(f => f.id === slug)!.rawId as string;

interface Opt { level?: number; spec?: string; toggles?: string[]; slotType?: string; freeArchetype?: boolean; exemplar?: string }
function sorc(featSlugs: string[], opt: Opt = {}, byRawId = false): Character {
    const level = opt.level ?? 14;
    const slots: Record<number, { max: number; used: number }> = {};
    for (const [r, d] of Object.entries(calculateSpellSlots(classId, level))) slots[Number(r)] = { max: d.max, used: 0 };
    return {
        classId, level, classSpecializationId: opt.spec ?? 'bloodline_aesir', skills: [],
        ...(opt.exemplar ? { sorcererExemplar: opt.exemplar } : {}),
        feats: featSlugs.map(s => ({ featId: byRawId ? rawId(s) : s, level: 2, ...(opt.slotType ? { slotType: opt.slotType } : {}) })),
        ...(opt.freeArchetype !== undefined ? { variantRules: { freeArchetype: opt.freeArchetype } } : {}),
        ...(opt.toggles ? { activeToggles: opt.toggles } : {}),
        spellcasting: { spellcastingType: 'spontaneous', tradition: 'occult', knownSpells: [], spellSlots: slots, focusSpells: [] },
    } as unknown as Character;
}
const keys = (c: Character) => getKnownBloodMagicEffects(c).map(e => e.key);

describe('effetti di Blood Magic conosciuti', () => {
    it('i quattro talenti esistono nei dati con lo slug atteso', () => {
        expect([...BLOOD_MAGIC_FEAT_SLUGS].sort()).toEqual(['explosion-of-power', 'propelling-sorcery', 'reflect-harm', 'terraforming-trickery']);
        for (const slug of BLOOD_MAGIC_FEAT_SLUGS) expect(rawId(slug), slug).toBeTruthy();
    });
    it('senza talenti: solo l\'effetto del lignaggio', () => {
        expect(keys(sorc([]))).toEqual(['bloodline_aesir']);
    });
    it('ogni talento posseduto aggiunge il suo effetto (slug e _id Foundry)', () => {
        for (const slug of BLOOD_MAGIC_FEAT_SLUGS) {
            expect(keys(sorc([slug])), `${slug} (slug)`).toEqual(['bloodline_aesir', slug]);
            expect(keys(sorc([slug], {}, true)), `${slug} (_id)`).toEqual(['bloodline_aesir', slug]);
        }
        expect(keys(sorc(['propelling-sorcery', 'reflect-harm']))).toEqual(['bloodline_aesir', 'propelling-sorcery', 'reflect-harm']);
    });
    it('Crossblooded Evolution: il lignaggio secondario e\' un effetto a se\'', () => {
        const c = { ...sorc(['propelling-sorcery']), feats: [{ featId: 'crossblooded-evolution', level: 8, choiceMap: { bloodline: 'undead' } }, { featId: 'propelling-sorcery', level: 2 }] } as unknown as Character;
        expect(keys(c)).toEqual(['bloodline_aesir', 'bloodline_undead', 'propelling-sorcery']);
    });
    it('invariante del builder: sotto il livello del talento l\'effetto non c\'e\', il talento resta nella scheda e al ritorno riappare', () => {
        const high = { ...sorc(['explosion-of-power']), feats: [{ featId: 'explosion-of-power', level: 8 }] } as unknown as Character;
        const low = { ...high, level: 6 } as Character;
        expect(keys(low)).toEqual(['bloodline_aesir']);
        expect(low.feats.map(f => f.featId)).toEqual(['explosion-of-power']);
        expect(keys({ ...low, level: 8 } as Character)).toEqual(['bloodline_aesir', 'explosion-of-power']);
    });
    it('talento in slot archetipo: escluso con Free Archetype spento, incluso con Free Archetype acceso', () => {
        expect(keys(sorc(['propelling-sorcery'], { slotType: 'archetype', freeArchetype: false }))).toEqual(['bloodline_aesir']);
        expect(keys(sorc(['propelling-sorcery'], { slotType: 'archetype', freeArchetype: true }))).toEqual(['bloodline_aesir', 'propelling-sorcery']);
    });
    it('chi non e\' Stregone non ha Blood Magic (nemmeno con il talento)', () => {
        const c = { ...sorc(['propelling-sorcery']), classId: getClassIdByName('Fighter')! } as Character;
        expect(keys(c)).toEqual([]);
    });
});

describe('archetipo Stregone (Sorcerer Dedication): solo gli effetti dei talenti', () => {
    const archetype = (featSlugs: string[], opt: Opt = {}) => ({
        ...sorc(['sorcerer-dedication', ...featSlugs], { ...opt, spec: undefined }), classId: getClassIdByName('Fighter')!, classSpecializationId: undefined,
    }) as unknown as Character;
    it('la Dedizione sola non da\' nessun effetto (nessun lignaggio di classe)', () => {
        expect(keys(archetype([]))).toEqual([]);
        expect(getEffectiveBloodMagicEffect(archetype([]))).toBeUndefined();
    });
    it('con un talento di Blood Magic quell\'effetto e\' conosciuto e in uso (slug e _id)', () => {
        expect(keys(archetype(['propelling-sorcery']))).toEqual(['propelling-sorcery']);
        expect(getEffectiveBloodMagicEffect(archetype(['reflect-harm']))?.key).toBe('reflect-harm');
    });
    it('B209: con Crossblooded Evolution (via Advanced Blood Potency) il lignaggio scelto da quel talento e\' un effetto conosciuto; quello della Dedizione no (slug e _id)', () => {
        for (const byRaw of [false, true]) {
            const id = (s: string) => (byRaw ? rawId(s) : s);
            const base = archetype([]);
            const withCross = (extra: string[] = []) => ({
                ...base,
                feats: [
                    { featId: id('sorcerer-dedication'), level: 2 },
                    { featId: id('crossblooded-evolution'), level: 8, choiceMap: { bloodline: 'draconic' } },
                    ...extra.map(s => ({ featId: id(s), level: 2 })),
                ],
            }) as unknown as Character;
            // senza Crossblooded: niente
            expect(keys({ ...base, feats: [{ featId: id('sorcerer-dedication'), level: 2 }] } as unknown as Character)).toEqual([]);
            // con Crossblooded: solo il lignaggio scelto, in uso di default
            expect(keys(withCross())).toEqual(['bloodline_draconic']);
            expect(getEffectiveBloodMagicEffect(withCross())?.key).toBe('bloodline_draconic');
            expect(getBloodMagicSelfModifiers(withCross()).map(m => m.name)).toEqual(['Blood Magic — Scaly Hide']);
            // insieme a un talento di Blood Magic: lignaggio prima, talento dopo
            expect(keys(withCross(['propelling-sorcery']))).toEqual(['bloodline_draconic', 'propelling-sorcery']);
            // sopra il livello del talento: niente, e il talento resta nella scheda (builder)
            const low = { ...withCross(), level: 7 } as Character;
            expect(keys(low)).toEqual([]);
            expect(low.feats).toHaveLength(2);
            // senza la Dedizione: niente
            expect(keys({ ...withCross(), feats: withCross().feats!.slice(1) } as Character)).toEqual([]);
        }
    });
    it('B209: Crossblooded con lo stesso lignaggio della Dedizione non da\' nulla ("Choose another bloodline"), con slug e _id', () => {
        for (const byRaw of [false, true]) {
            const id = (s: string) => (byRaw ? rawId(s) : s);
            const mk = (dedBloodline: string, crossBloodline: string) => ({
                ...archetype([]),
                feats: [
                    { featId: id('sorcerer-dedication'), level: 2, choiceMap: { bloodline: dedBloodline } },
                    { featId: id('crossblooded-evolution'), level: 8, choiceMap: { bloodline: crossBloodline } },
                ],
            }) as unknown as Character;
            expect(keys(mk('draconic', 'draconic'))).toEqual([]);
            expect(getSecondaryBloodline(mk('draconic', 'draconic'))).toBeUndefined();
            // forma con prefisso e maiuscole, come la salvano alcune schede
            expect(keys(mk('bloodline_draconic', 'Draconic'))).toEqual([]);
            // lignaggio diverso: vale
            expect(keys(mk('draconic', 'undead'))).toEqual(['bloodline_undead']);
        }
    });
    it('senza la Dedizione (solo il talento) resta vuoto', () => {
        const c = { ...sorc(['propelling-sorcery']), classId: getClassIdByName('Fighter')! } as Character;
        expect(keys(c)).toEqual([]);
    });
    it('Dedizione sopra il livello del personaggio: vuoto', () => {
        const c = { ...archetype(['propelling-sorcery']), level: 1 } as Character;
        expect(keys(c)).toEqual([]);
    });
    it('uno Stregone di classe non cambia', () => {
        expect(keys(sorc(['propelling-sorcery']))).toEqual(['bloodline_aesir', 'propelling-sorcery']);
    });
});

describe('secondo effetto (Blood Sovereignty / Blood Ascendancy)', () => {
    it('senza i talenti il secondo effetto non e\' permesso e il toggle e\' ignorato', () => {
        const c = sorc(['propelling-sorcery'], { toggles: ['second-blood-magic:propelling-sorcery'] });
        expect(canUseSecondBloodMagic(c)).toBe(false);
        expect(getSecondBloodMagicEffect(c)).toBeUndefined();
        expect(getActiveBloodMagicEffects(c).map(e => e.key)).toEqual(['bloodline_aesir']);
    });
    it('Blood Ascendancy vale solo tramite Blood Rising: nessun secondo effetto permanente, solo il promemoria', () => {
        const c = sorc(['propelling-sorcery', 'blood-rising', 'blood-ascendancy'], { toggles: ['second-blood-magic:propelling-sorcery'] });
        expect(canUseSecondBloodMagic(c)).toBe(false);
        expect(hasBloodAscendancy(c)).toBe(true);
        expect(getSecondBloodMagicEffect(c)).toBeUndefined();
        expect(getActiveBloodMagicEffects(c).map(e => e.key)).toEqual(['bloodline_aesir']);
        // Ascendancy insieme a Sovereignty: il secondo effetto c'e' per la Sovranita'
        const both = sorc(['propelling-sorcery', 'blood-ascendancy', 'blood-sovereignty'], { toggles: ['second-blood-magic:propelling-sorcery'] });
        expect(getActiveBloodMagicEffects(both).map(e => e.key)).toEqual(['bloodline_aesir', 'propelling-sorcery']);
        expect(hasBloodAscendancy(sorc(['propelling-sorcery']))).toBe(false);
    });
    for (const feat of ['blood-sovereignty']) {
        it(`${feat}: due effetti insieme, la stirpe e il talento`, () => {
            const c = sorc(['propelling-sorcery', feat], { toggles: ['second-blood-magic:propelling-sorcery'] });
            expect(canUseSecondBloodMagic(c)).toBe(true);
            expect(getActiveBloodMagicEffects(c).map(e => e.key)).toEqual(['bloodline_aesir', 'propelling-sorcery']);
        });
    }
    it('il secondo effetto non puo\' essere uguale al primo e senza altri effetti conosciuti non e\' offerto', () => {
        const same = sorc(['propelling-sorcery', 'blood-sovereignty'], { toggles: ['blood-magic:propelling-sorcery', 'second-blood-magic:propelling-sorcery'] });
        expect(getActiveBloodMagicEffects(same).map(e => e.key)).toEqual(['propelling-sorcery']);
        expect(canUseSecondBloodMagic(sorc(['blood-sovereignty']))).toBe(false);
    });
    it('i modificatori del lignaggio restano offerti anche se il primo effetto e\' un talento, quando il lignaggio e\' il secondo', () => {
        const base = sorc(['propelling-sorcery', 'blood-sovereignty'], { toggles: ['blood-magic:propelling-sorcery'] });
        expect(getBloodMagicDamageModifiers(base, 3)).toEqual([]);
        const both = sorc(['propelling-sorcery', 'blood-sovereignty'], { toggles: ['blood-magic:propelling-sorcery', 'second-blood-magic:bloodline_aesir'] });
        expect(getBloodMagicDamageModifiers(both, 3).map(m => m.id)).toEqual(['class:blood-magic-damage:bloodline_aesir']);
    });
    it('setSecondBloodMagicChoice: scrive e toglie solo il proprio toggle, setBloodMagicChoice non lo tocca', () => {
        let c = sorc(['propelling-sorcery', 'blood-sovereignty']);
        c = setSecondBloodMagicChoice(c, 'propelling-sorcery');
        c = setBloodMagicChoice(c, 'bloodline_aesir');
        expect(c.activeToggles).toEqual(['second-blood-magic:propelling-sorcery', 'blood-magic:bloodline_aesir']);
        expect(setSecondBloodMagicChoice(c, null).activeToggles).toEqual(['blood-magic:bloodline_aesir']);
    });
    it('invariante del builder: sotto il livello di Blood Sovereignty (12) il secondo effetto sparisce e il toggle resta', () => {
        const base = sorc(['propelling-sorcery', 'blood-sovereignty'], { toggles: ['second-blood-magic:propelling-sorcery'] });
        const feats = [{ featId: 'propelling-sorcery', level: 2 }, { featId: 'blood-sovereignty', level: 12 }];
        expect(getSecondBloodMagicEffect({ ...base, feats, level: 12 } as unknown as Character)?.key).toBe('propelling-sorcery');
        const c = { ...base, feats, level: 8 } as unknown as Character;
        expect(getSecondBloodMagicEffect(c)).toBeUndefined();
        expect(c.activeToggles).toContain('second-blood-magic:propelling-sorcery');
    });
    it('Explosion of Power come secondo effetto riporta le righe del tipo di danno', () => {
        const toggles = ['second-blood-magic:explosion-of-power'];
        const c = sorc(['explosion-of-power', 'blood-sovereignty'], { toggles });
        expect(getActiveBloodMagicEffects(c).map(e => e.key)).toEqual(['bloodline_aesir', 'explosion-of-power']);
    });
    it('Archetipo Stregone con due talenti e Blood Sovereignty: due effetti da talento', () => {
        const c = { ...sorc(['sorcerer-dedication', 'propelling-sorcery', 'reflect-harm', 'blood-sovereignty'], { toggles: ['second-blood-magic:reflect-harm'], spec: undefined }), classId: getClassIdByName('Fighter')!, classSpecializationId: undefined } as unknown as Character;
        expect(getActiveBloodMagicEffects(c).map(e => e.key)).toEqual(['propelling-sorcery', 'reflect-harm']);
    });
});

describe('scelta dell\'effetto al lancio', () => {
    it('nessuna scelta = nessun filtro (il lignaggio, come prima)', () => {
        const c = sorc(['propelling-sorcery']);
        expect(getChosenBloodMagicEffect(c)).toBeUndefined();
        expect(getBloodMagicSelfModifiers(c).length).toBeGreaterThan(0);
        expect(getBloodMagicDamageModifiers(c, 4).length).toBe(1);
    });
    it('setBloodMagicChoice: uno alla volta, `null` torna al lignaggio, gli altri toggle restano', () => {
        const c0 = sorc(['propelling-sorcery', 'reflect-harm'], { toggles: ['raging'] });
        const c1 = setBloodMagicChoice(c0, 'propelling-sorcery');
        expect(c1.activeToggles).toEqual(['raging', 'blood-magic:propelling-sorcery']);
        const c2 = setBloodMagicChoice(c1, 'reflect-harm');
        expect(c2.activeToggles).toEqual(['raging', 'blood-magic:reflect-harm']);
        expect(getChosenBloodMagicEffect(c2)?.key).toBe('reflect-harm');
        const c3 = setBloodMagicChoice(c2, null);
        expect(c3.activeToggles).toEqual(['raging']);
        expect(getChosenBloodMagicEffect(c3)).toBeUndefined();
    });
    it('con un effetto da talento scelto, i modificatori del lignaggio spariscono (il Blood Magic e\' uno solo)', () => {
        const c = setBloodMagicChoice(sorc(['propelling-sorcery']), 'propelling-sorcery');
        expect(getBloodMagicSelfModifiers(c)).toEqual([]);
        expect(getBloodMagicDamageModifiers(c, 4)).toEqual([]);
        // la stessa scelta con il lignaggio rimette l'effetto del lignaggio
        const back = setBloodMagicChoice(c, 'bloodline_aesir');
        expect(getBloodMagicSelfModifiers(back).map(m => m.id)).toEqual(['class:blood-magic:bloodline_aesir:Call the Storm']);
        expect(getBloodMagicDamageModifiers(back, 4).length).toBe(1);
    });
    it('Crossblooded: senza scelta vale la stirpe primaria (non entrambe); scegliere un lignaggio lascia solo il suo effetto', () => {
        const base = { ...sorc([], { spec: 'bloodline_imperial' }), feats: [{ featId: 'crossblooded-evolution', level: 8, choiceMap: { bloodline: 'aesir' } }] } as unknown as Character;
        expect(getEffectiveBloodMagicEffect(base)?.key).toBe('bloodline_imperial');
        expect(getBloodMagicSelfModifiers(base).length).toBe(2); // solo Imperial (CA e TS), niente Aesir
        expect(getBloodMagicDamageModifiers(base, 4)).toEqual([]);
        expect(getBloodMagicSelfModifiers(setBloodMagicChoice(base, 'bloodline_aesir')).map(m => m.id)).toEqual(['class:blood-magic:bloodline_aesir:Call the Storm']);
        expect(getBloodMagicDamageModifiers(setBloodMagicChoice(base, 'bloodline_imperial'), 4)).toEqual([]);
    });
    it('Elemental (Elemental Fury) onora la scelta', () => {
        const el = sorc(['reflect-harm'], { spec: 'bloodline_elemental', exemplar: 'fire' });
        expect(getElementalFuryModifier(el, 3)).toMatchObject({ bonus: 3 });
        expect(getElementalFuryModifier(setBloodMagicChoice(el, 'reflect-harm'), 3)).toBeNull();
        expect(getElementalFuryModifier(setBloodMagicChoice(el, 'bloodline_elemental'), 3)).toMatchObject({ bonus: 3 });
    });
    it('scelta non valida (talento tolto, sopra il livello, archetipo spento) ignorata in lettura e mai cancellata', () => {
        const chosen = (c: Character) => setBloodMagicChoice(c, 'propelling-sorcery');
        const ok = chosen(sorc(['propelling-sorcery']));
        expect(getChosenBloodMagicEffect(ok)?.key).toBe('propelling-sorcery');
        // talento tolto
        const removed = { ...ok, feats: [] } as unknown as Character;
        expect(getChosenBloodMagicEffect(removed)).toBeUndefined();
        expect(getBloodMagicSelfModifiers(removed).length).toBeGreaterThan(0);
        expect(removed.activeToggles).toContain('blood-magic:propelling-sorcery');
        // livello sotto il talento, poi di nuovo su
        const down = { ...ok, level: 1, feats: [{ featId: 'propelling-sorcery', level: 2 }] } as unknown as Character;
        expect(getChosenBloodMagicEffect(down)).toBeUndefined();
        expect(getChosenBloodMagicEffect({ ...down, level: 2 } as Character)?.key).toBe('propelling-sorcery');
        // archetipo spento
        const arch = chosen(sorc(['propelling-sorcery'], { slotType: 'archetype', freeArchetype: false }));
        expect(getChosenBloodMagicEffect(arch)).toBeUndefined();
        // chiave inventata
        expect(getChosenBloodMagicEffect({ ...ok, activeToggles: ['blood-magic:inventato'] } as Character)).toBeUndefined();
    });
    it('la scelta sopravvive al ricalcolo e non compare come riga del pannello situazionale', () => {
        const c = recalculateCharacter(setBloodMagicChoice(sorc(['propelling-sorcery']), 'propelling-sorcery'));
        expect(c.activeToggles).toContain('blood-magic:propelling-sorcery');
        expect(JSON.stringify(collectSituationalEffects(c))).not.toMatch(/blood-magic:propelling-sorcery/);
    });
});

describe('testi en/it degli effetti da talento', () => {
    it('titolo e testo in entrambe le lingue, e il tipo di danno di Explosion of Power per tradizione', () => {
        const dictEn = en as Record<string, string>;
        const dictIt = italian as Record<string, string>;
        for (const slug of BLOOD_MAGIC_FEAT_SLUGS) for (const part of ['title', 'text']) {
            const k = `sorcerer.bloodMagicFeat.${slug}.${part}`;
            expect(dictEn[k], k).toBeTruthy();
            expect(dictIt[k], k).toBeTruthy();
            expect(dictIt[k], `${k} deve essere tradotto`).not.toBe(dictEn[k]);
        }
        for (const tr of ['arcane', 'divine', 'occult', 'primal']) {
            expect(dictEn[`sorcerer.bloodMagicExplosionType.${tr}`], tr).toBeTruthy();
            expect(dictIt[`sorcerer.bloodMagicExplosionType.${tr}`], tr).toBeTruthy();
        }
        for (const k of ['sorcerer.bloodMagicChoose', 'sorcerer.bloodMagicChooseHint', 'sorcerer.bloodMagicLineage']) {
            expect(dictEn[k], k).toBeTruthy();
            expect(dictIt[k], k).toBeTruthy();
        }
    });
});

describe('pannello situazionale: il tipo di danno di Explosion of Power (PG-11, D12)', () => {
    const explosionRows = (c: Character) => {
        const e = collectSituationalEffects(recalculateCharacter(c));
        return [...e.groups.flatMap(g => g.effects ?? []), ...e.rollModifiers, ...e.unresolved]
            .filter(x => x.kind === 'damage-alteration' && x.id.startsWith('feat:explosion-of-power:'));
    };
    it('con l\'effetto del lignaggio (o di un altro talento) scelto non compare nessuna riga «Il tipo di danno diventa»', () => {
        expect(explosionRows(sorc(['explosion-of-power', 'propelling-sorcery']))).toEqual([]);
        expect(explosionRows(sorc(['explosion-of-power', 'propelling-sorcery'], { toggles: ['blood-magic:propelling-sorcery'] }))).toEqual([]);
    });
    it('senza il selettore (nessuna stirpe conosciuta, p. es. Stregone d\'archetipo) le righe restano: nessuna regressione', () => {
        const archetype = { ...sorc(['explosion-of-power']), classId: getClassIdByName('Fighter')!, classSpecializationId: undefined } as unknown as Character;
        expect(getKnownBloodMagicEffects(archetype)).toEqual([]);
        expect(explosionRows(archetype).length).toBeGreaterThan(0);
    });
    it('Stregone d\'archetipo (Sorcerer Dedication, senza selettore): le righe del tipo di danno restano anche con Explosion of Power come unico effetto', () => {
        const archetype = { ...sorc(['sorcerer-dedication', 'explosion-of-power', 'propelling-sorcery']), classId: getClassIdByName('Fighter')!, classSpecializationId: undefined } as unknown as Character;
        expect(getKnownBloodMagicEffects(archetype).length).toBeGreaterThan(0);
        // il primo effetto in uso e' Propelling Sorcery, ma senza selettore le righe di Explosion non si nascondono
        expect(explosionRows(archetype).length).toBeGreaterThan(0);
    });
    it('con Explosion of Power scelta le righe tornano', () => {
        expect(explosionRows(sorc(['explosion-of-power'], { toggles: ['blood-magic:explosion-of-power'] })).length).toBeGreaterThan(0);
    });
});
