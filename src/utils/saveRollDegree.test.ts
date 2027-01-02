import { classSpecializationOverrides } from '../data/classProgressions';
import { describe, it, expect, afterEach, vi } from 'vitest';
import { loadContentTranslations } from '../data/i18n';
import { getSaveDegreeAdjustments } from './saveDegreeUpgrades';
import { createEmptyCharacter } from '../types';
import type { Character, CharacterFeat } from '../types';
import { ancestries, classes, getArmor } from '../data';
import { getFeats } from '../data/pf2e-loader';
import { recalculateCharacter } from './characterRecalculator';
import { listOptionalRollModifiers } from './situationalEffects';
import { getEffectByName } from '../data/effectLibrary';
import { createActiveEffect } from './effectInstances';
import { applyArmedModifiers, clearArmedModifiers, setArmedModifier } from './optionalRollStore';
import { buildSaveRollDegree, saveRollOutcome, saveSourceLabel } from './saveRollDegree';
import { degreeName, describeDegreeAdjustments } from './degreeOfSuccess';
import { getClassIdByName } from '../data/classMetadata';
import { secondaryClassModalView } from './secondaryClassView';

const feat = (name: string, level = 1): CharacterFeat => {
    const f = getFeats().find(x => x.name === name)!;
    return { featId: f.rawId || f.id, level, source: 'ancestry' };
};
const build = (className: string, level: number, feats: CharacterFeat[] = []): Character =>
    recalculateCharacter({ ...createEmptyCharacter(), classId: classes.find(c => c.name === className)!.id, level, ancestryId: ancestries.find(a => a.name === 'Android')?.id ?? ancestries[0].id, feats } as Character);

afterEach(() => clearArmedModifiers());

describe('effetti accesi con regola di grado sui TS (L-K16-3b-2)', () => {
    const withEffect = (name: string): Character =>
        recalculateCharacter({ ...build('Fighter', 5), activeEffects: [createActiveEffect(getEffectByName(name)!, 'e0', { rank: 4 })] } as Character);
    it('Tentare la Sorte: successo → critico, fallimento → fallimento critico; Abbandono Sconsiderato (Goblin): fallimento e fallimento critico → successo', () => {
        const fate = buildSaveRollDegree(withEffect('Tempt Fate'), 'will', []);
        expect(saveRollOutcome({ total: 20, d20: 12, saveRoll: fate }, 20)).toMatchObject({ unadjusted: 2, degree: 3 });
        expect(saveRollOutcome({ total: 15, d20: 8, saveRoll: fate }, 20)).toMatchObject({ unadjusted: 1, degree: 0 });
        const reckless = buildSaveRollDegree(withEffect('Reckless Abandon (Goblin)'), 'reflex', []);
        expect(saveRollOutcome({ total: 15, d20: 8, saveRoll: reckless }, 20)).toMatchObject({ unadjusted: 1, degree: 2 });
        expect(saveRollOutcome({ total: 5, d20: 3, saveRoll: reckless }, 20)).toMatchObject({ unadjusted: 0, degree: 2 });
        // senza l'effetto nessuna regola
        expect(buildSaveRollDegree(build('Fighter', 5), 'will', []).rules.some(r => r.label === 'Tempt Fate')).toBe(false);
    });
});

describe('Path to Perfection del Monaco (L-K16-3b-2)', () => {
    it('Monaco di livello 7 con Path to Perfection su Tempra: successo di Tempra → critico (una sola regola, nessuna spunta), Riflessi invariato', () => {
        const c = { ...build('Monk', 7), monkPathToPerfection: ['fortitude', 'reflex', 'will'] } as Character;
        const fort = buildSaveRollDegree(c, 'fortitude', []);
        // la regola Foundry di Path to Perfection (selettore scelto) non crea una seconda voce: la copre la tabella di classe
        expect(fort.rules.map(r => r.label)).toEqual(['Path to Perfection']);
        expect(saveRollOutcome({ total: 20, d20: 12, saveRoll: fort }, 20)).toMatchObject({ unadjusted: 2, degree: 3 });
        const refl = buildSaveRollDegree(c, 'reflex', []);
        expect(refl.rules).toEqual([]);
        expect(saveRollOutcome({ total: 20, d20: 12, saveRoll: refl }, 20)).toMatchObject({ unadjusted: 2, degree: 2, applied: null });
        // nessun tick di grado né promemoria in più nel pannello situazionale per la regola con selettore da scelta
        expect(listOptionalRollModifiers(c).some(m => m.name === 'Path to Perfection')).toBe(false);
    });
});

describe('esito di un tiro salvezza (L-K16-3a)', () => {
    it('Emotionless: il tick esiste sui TS, non come promemoria solo testo', () => {
        const mods = listOptionalRollModifiers(build('Fighter', 1, [feat('Emotionless')]));
        const tick = mods.find(m => m.name === 'Emotionless' && m.degreeRule);
        expect(tick).toBeDefined();
        expect(tick!.selectors).toEqual(['all-saves']);
        expect(tick!.degreeRule).toEqual({ success: 'one-degree-better' });
        expect(tick!.conditions.join(' ')).toMatch(/emotion|fear/);
    });

    it('con la condizione confermata (tick armato) un successo di Volontà contro la CD diventa successo critico', () => {
        const c = build('Fighter', 1, [feat('Emotionless')]);
        const tick = listOptionalRollModifiers(c).find(m => m.name === 'Emotionless' && m.degreeRule)!;
        setArmedModifier(tick, true);
        const armed = applyArmedModifiers('will', 5, c.buffs);
        expect(armed.used.map(m => m.name)).toEqual(['Emotionless']);
        // senza CD l'informazione resta nell'etichetta del tiro
        expect(armed.labelSuffix).toContain('Emotionless: ');
        expect(armed.labelSuffix).toContain('success → one degree better');
        const saveRoll = buildSaveRollDegree(c, 'will', armed.used);
        // d20 10 + 5 = 15 contro CD 15: successo -> critico
        const out = saveRollOutcome({ total: 15, d20: 10, saveRoll }, 15)!;
        expect(out.unadjusted).toBe(2);
        expect(out.degree).toBe(3);
        expect(out.applied?.label).toBe('Emotionless');
        expect(degreeName(out.degree, 'it')).toBe('successo critico');
    });

    it('condizione non confermata (tick non armato): esito invariato', () => {
        const c = build('Fighter', 1, [feat('Emotionless')]);
        const armed = applyArmedModifiers('will', 5, c.buffs);
        expect(armed.used).toEqual([]);
        const saveRoll = buildSaveRollDegree(c, 'will', armed.used);
        const out = saveRollOutcome({ total: 15, d20: 10, saveRoll }, 15)!;
        expect(out).toMatchObject({ degree: 2, applied: null });
    });

    it('senza CD non c\'è esito', () => {
        const c = build('Fighter', 1);
        expect(saveRollOutcome({ total: 15, d20: 10, saveRoll: buildSaveRollDegree(c, 'will', []) }, null)).toBeNull();
    });

    it('un privilegio di classe statico si applica da solo: Barbaro 11 (Juggernaut) su Tempra', () => {
        const barbarian = build('Barbarian', 11);
        const fort = buildSaveRollDegree(barbarian, 'fortitude', []);
        expect(fort.rules.length).toBeGreaterThan(0);
        expect(saveRollOutcome({ total: 20, d20: 10, saveRoll: fort }, 20)!.degree).toBe(3);
        // Un fallimento resta fallimento
        expect(saveRollOutcome({ total: 19, d20: 10, saveRoll: fort }, 20)!.degree).toBe(1);
    });

    it('Hechicere 17 (Majestic Will): successo di Volontà diventa critico, non sui TS Tempra', () => {
        const sorc = build('Sorcerer', 17);
        expect(saveRollOutcome({ total: 20, d20: 10, saveRoll: buildSaveRollDegree(sorc, 'will', []) }, 20)!.degree).toBe(3);
        expect(saveRollOutcome({ total: 20, d20: 10, saveRoll: buildSaveRollDegree(sorc, 'fortitude', []) }, 20)!.degree).toBe(2);
    });

    it('il vecchio promemoria testuale dei privilegi (Majestic Will…) non è più nel pannello situazionale', () => {
        const names = listOptionalRollModifiers(build('Sorcerer', 17)).map(m => m.name);
        expect(names).not.toContain('Majestic Will');
    });

    // I privilegi di classe condizionati arrivano all'esito come spunte (L-K16-3a, revisione)
    const classTick = (c: Character, name: string) => listOptionalRollModifiers(c).filter(m => m.name === name && m.degreeRule);
    const successOver = (c: Character, save: 'fortitude' | 'reflex' | 'will', tickName: string) => {
        const ticks = classTick(c, tickName);
        expect(ticks).toHaveLength(1);
        setArmedModifier(ticks[0], true);
        const armed = applyArmedModifiers(save, 5, c.buffs);
        expect(armed.used.map(m => m.name)).toEqual([tickName]);
        return saveRollOutcome({ total: 15, d20: 10, saveRoll: buildSaveRollDegree(c, save, armed.used) }, 15)!;
    };

    it('Bravery (Guerriero 3): Volontà contro paura, CD = totale -> successo critico (Bravery)', () => {
        const c = build('Fighter', 3);
        expect(classTick(c, 'Bravery')[0].selectors).toEqual(['will']);
        const out = successOver(c, 'will', 'Bravery');
        expect(out.unadjusted).toBe(2);
        expect(out.degree).toBe(3);
        expect(out.applied?.label).toBe('Bravery');
    });

    it('Bravery non armata: resta un successo', () => {
        const c = build('Fighter', 3);
        const out = saveRollOutcome({ total: 15, d20: 10, saveRoll: buildSaveRollDegree(c, 'will', []) }, 15)!;
        expect(out).toMatchObject({ degree: 2, applied: null });
    });

    it('Classe Doppia, Mago + Guerriero 3: la spunta Bravery della seconda classe c\'e\' e porta il successo a critico; spenta no; nella vista una sola', () => {
        const mk = (on: boolean) => {
            const base = createEmptyCharacter();
            return recalculateCharacter({
                ...base, level: 3, classId: getClassIdByName('Wizard')!, secondaryClassId: getClassIdByName('Fighter')!,
                variantRules: { ...base.variantRules, dualClass: on },
            } as Character);
        };
        const c = mk(true);
        const out = successOver(c, 'will', 'Bravery');
        expect(out).toMatchObject({ unadjusted: 2, degree: 3 });
        expect(out.applied?.label).toBe('Bravery');
        expect(classTick(mk(false), 'Bravery')).toHaveLength(0);
        expect(classTick(secondaryClassModalView(c)!, 'Bravery')).toHaveLength(1);
    });

    it('Bravery non compare né sotto il livello 3 né per un\'altra classe', () => {
        expect(classTick(build('Fighter', 2), 'Bravery')).toHaveLength(0);
        expect(classTick(build('Wizard', 3), 'Bravery')).toHaveLength(0);
    });

    it('Mental Wards (Necromante 3): Volontà, successo -> critico', () => {
        const out = successOver(build('Necromancer', 3), 'will', 'Mental Wards');
        expect(out.degree).toBe(3);
        expect(out.applied?.label).toBe('Mental Wards');
    });

    it('Guardian Mastery (Guardiano 19): Riflessi contro un effetto che infligge danni, successo -> critico', () => {
        const c = build('Guardian', 19);
        expect(classTick(c, 'Guardian Mastery')).toHaveLength(0);
        const out = successOver({ ...c, equippedArmor: getArmor().find(a => a.name === 'Full Plate')!.id }, 'reflex', 'Guardian Mastery');
        expect(out.degree).toBe(3);
        expect(out.applied?.label).toBe('Guardian Mastery');
    });

    it('un privilegio statico non raddoppia con la lettura delle regole di classe (Barbaro 11: nessuna spunta Juggernaut)', () => {
        expect(listOptionalRollModifiers(build('Barbarian', 11)).filter(m => m.name === 'Juggernaut')).toHaveLength(0);
    });

    // Nomi veri e localizzati (L-K16-3a, revisione punto 2)
    it('Stregone 17, app in italiano: l\'esito cita «Volontà Maestosa», non «Class feature»', async () => {
        await loadContentTranslations();
        const rules = buildSaveRollDegree(build('Sorcerer', 17), 'will', []).rules;
        expect(rules.map(r => r.label)).toEqual(['Majestic Will']);
        const out = saveRollOutcome({ total: 20, d20: 10, saveRoll: { save: 'will', rules } }, 20)!;
        expect(out.degree).toBe(3);
        expect(saveSourceLabel(out.applied!.label, 'it')).toBe('Volontà Maestosa');
        expect(saveSourceLabel(out.applied!.label, 'en')).toBe('Majestic Will');
    });

    it('nessun privilegio di classe che porta una salvezza a maestro si chiama «Class feature»', () => {
        const unnamed: string[] = [];
        for (const cls of classes) {
            for (const spec of [undefined, ...Object.keys(classSpecializationOverrides[cls.id] ?? {})]) {
                for (let level = 1; level <= 20; level++) {
                    const c = { ...createEmptyCharacter(), classId: cls.id, classSpecializationId: spec, level } as Character;
                    for (const [save, adj] of Object.entries(getSaveDegreeAdjustments(c))) {
                        if (adj.successToCriticalSuccess && adj.sources.includes('Class feature')) unnamed.push(`${cls.name} ${spec ?? ''} ${save} L${level}`);
                    }
                }
            }
        }
        expect(unnamed).toEqual([]);
    });

    it('un\'etichetta di più privilegi si traduce un nome alla volta: «Titano, Mutageno Juggernaut (Superiore)»', async () => {
        await loadContentTranslations();
        expect(saveSourceLabel('Juggernaut, Juggernaut Mutagen (Greater)', 'it')).toBe('Titano, Mutageno Juggernaut (Superiore)');
        expect(saveSourceLabel('Juggernaut, Juggernaut Mutagen (Greater)', 'en')).toBe('Juggernaut, Juggernaut Mutagen (Greater)');
    });

    it('con l\'app in italiano la nota della spunta resta nell\'etichetta del tiro in italiano', () => {
        const c = build('Fighter', 1, [feat('Emotionless')]);
        const tick = listOptionalRollModifiers(c).find(m => m.name === 'Emotionless' && m.degreeRule)!;
        const lang = { value: 'it' };
        vi.stubGlobal('localStorage', { getItem: () => lang.value, setItem: () => undefined });
        try {
            setArmedModifier(tick, true);
            const it = applyArmedModifiers('will', 5, c.buffs);
            expect(it.labelSuffix).toContain(describeDegreeAdjustments({ success: 'one-degree-better' }, 'it'));
            expect(it.labelSuffix).not.toContain('one degree better');
            setArmedModifier(tick, true);
            lang.value = 'en';
            const en = applyArmedModifiers('will', 5, c.buffs);
            expect(en.labelSuffix).toContain('success → one degree better');
        } finally {
            vi.unstubAllGlobals();
        }
    });

    it('un solo passo: privilegio statico e tick che dicono entrambi successo -> critico danno critico, non due gradi', () => {
        const c = build('Barbarian', 11, [feat('Emotionless')]);
        const tick = listOptionalRollModifiers(c).find(m => m.name === 'Emotionless')!;
        const saveRoll = buildSaveRollDegree(c, 'fortitude', [tick]);
        expect(saveRollOutcome({ total: 20, d20: 10, saveRoll }, 20)!.degree).toBe(3);
    });
});
