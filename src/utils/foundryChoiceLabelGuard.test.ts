import { beforeAll, describe, expect, it } from 'vitest';
import { getAncestryFeatures, getBackgrounds, getFeats, getHeritages } from '../data/pf2e-loader';
import { loadClassFeatures } from '../data/classFeatures';
import { loadContentTranslations } from '../data/i18n';
import { it as itDict } from '../i18n/it';
import { en as enDict } from '../i18n/en';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { foundryChoiceLabel } from './featChoiceLabels';
import { getFeaturePlanChoices } from './featurePlanChoices';
import { getFeatPlanChoices } from './featPlanChoices';
import { getOriginChoices } from './originGrants';

/* QA del lotto E1, difetto B: nelle scelte delle eredità compariva la chiave Foundry grezza («PF2E.TraitAcid»).
 * La guardia copre le etichette delle scelte (opzioni e domande) di talenti, eredità, background e privilegi dei dati. */
const labelsFor = (language: 'en' | 'it') => {
    const dict = language === 'it' ? itDict : enDict;
    return { language, t: (k: string) => dict[k] ?? k, getName: (e: { name: string; nameIt?: string }) => (language === 'it' ? e.nameIt || e.name : e.name) };
};
const LANGUAGES = ['it', 'en'] as const;
const RAW = /PF2E\.|\b(?:Yes|No) Label\b/;

const choiceRules = (rules: unknown[] | undefined) => ((rules ?? []) as Array<Record<string, unknown>>).filter(r => r.key === 'ChoiceSet');
const dataLabels = (): Array<{ where: string; label: string }> => {
    const lists: Array<[string, ReadonlyArray<{ name: string; rules?: unknown[] }>]> = [
        ['talento', getFeats()], ['retaggio', getHeritages()], ['background', getBackgrounds()],
        ['privilegio', [...loadClassFeatures().values()] as unknown as Array<{ name: string; rules?: unknown[] }>], ['capacità di stirpe', getAncestryFeatures()],
    ];
    return lists.flatMap(([kind, list]) => list.flatMap(entity => choiceRules(entity.rules).flatMap(rule => [
        ...(Array.isArray(rule.choices) ? (rule.choices as Array<{ label?: unknown }>).map(c => c?.label) : []), rule.prompt,
    ].filter((label): label is string => typeof label === 'string').map(label => ({ where: `${kind} ${entity.name}`, label })))));
};

/** Opzioni nate da una chiave che in italiano si scrivono come in inglese: nomi propri, oppure la stessa parola nelle due lingue */
const SAME_IN_BOTH = new Set([
    // draghi
    'Magma', 'Requiem', 'Vorpal',
    // casate di Brevic e del Cheliax
    'Garess', 'Lebeda', 'Lodovka', 'Medvyed', 'Orlovsky', 'Surtova', 'Charthagnion', 'Elliendo', 'Henderthane', 'Jeggare', 'Leroung', 'Narikopolus', 'Sarini', 'Thrune',
    // clan nanici
    'Aringeld', 'Breakiron', 'Firecask', 'Gelderon', 'Grimmark', 'Ironfist', 'Molgrade', 'Oriddus', 'Runebinder', 'Stonefist', 'Tolorr', 'Vanderholl',
    // stessa parola (o nome invariato per decisione dell'utente)
    'No', 'Magenta', 'Cat Sith', 'Gremlin', 'Agathion', 'Azata',
]);

type Slot = { options: Array<{ value: string; label: string }> };
/** Raccoglie ciò che i riquadri mostrano: chiavi grezze, e le opzioni nate da una chiave uguali nelle due lingue */
const newScreenReport = () => {
    const report = {
        checked: 0, raw: [] as string[], english: [] as string[], same: new Set<string>(),
        read(name: string, italian: Slot[], english: Slot[], fromKey: Set<string>) {
            for (const [language, slots] of [['it', italian], ['en', english]] as const) {
                for (const o of slots.flatMap(s => s.options)) if (RAW.test(o.label)) report.raw.push(`${language} ${name}: ${o.label}`);
            }
            italian.forEach((slot, i) => slot.options.filter(o => fromKey.has(o.value)).forEach(o => {
                report.checked++;
                if (english[i]?.options.find(x => x.value === o.value)?.label !== o.label) return;
                report.same.add(o.label);
                if (!SAME_IN_BOTH.has(o.label)) report.english.push(`${name}: ${o.label}`);
            }));
        },
    };
    return report;
};

const readOriginBoxes = () => {
    const screen = newScreenReport();
    for (const [kind, list] of [['heritage', getHeritages()], ['background', getBackgrounds()]] as const) {
        for (const entity of list) {
            const choices = getOriginChoices(kind, entity.id);
            if (choices.length === 0) continue;
            const fromKey = new Set(choices.flatMap(c => c.options.filter(o => !o.featId && o.label.startsWith('PF2E.')).map(o => o.value)));
            const character = { ...createEmptyCharacter(), level: 1, [kind === 'heritage' ? 'heritageId' : 'backgroundId']: entity.id } as Character;
            const slots = (language: 'en' | 'it') => getFeaturePlanChoices(character, labelsFor(language)).filter(s => s.parentId === kind);
            screen.read(entity.name, slots('it'), slots('en'), fromKey);
        }
    }
    return screen;
};

const readFeatBoxes = () => {
    const screen = newScreenReport();
    for (const feat of getFeats()) {
        const rules = choiceRules(feat.rules).filter(r => Array.isArray(r.choices));
        const keyed = rules.flatMap(r => (r.choices as Array<{ label?: unknown; value?: unknown }>).filter(c => String(c?.label).startsWith('PF2E.')));
        if (keyed.length === 0) continue;
        const fromKey = new Set(keyed.map(c => (typeof c.value === 'string' ? c.value : JSON.stringify(c.value))));
        const character = { ...createEmptyCharacter(), level: 20, feats: [{ featId: feat.id, level: Math.max(1, feat.level), source: 'class', slotType: 'class', choices: [] }] } as Character;
        const slots = (language: 'en' | 'it') => getFeatPlanChoices(character, labelsFor(language)).filter(s => s.parentId === 'feat-0');
        screen.read(feat.name, slots('it'), slots('en'), fromKey);
    }
    return screen;
};

beforeAll(async () => { await loadContentTranslations(); }, 60000);

describe('nessuna chiave Foundry grezza nelle scelte', () => {
    it('ogni opzione e ogni domanda delle scelte dei dati ha un testo leggibile, in italiano e in inglese', () => {
        const all = dataLabels();
        expect(all.filter(x => x.label.startsWith('PF2E.')).length).toBeGreaterThan(900);
        for (const language of LANGUAGES) {
            const { t, getName } = labelsFor(language);
            const raw = all.map(x => ({ ...x, shown: foundryChoiceLabel(x.label, language, t, getName) }))
                .filter(x => RAW.test(x.shown) || !x.shown.trim()).map(x => `${x.where}: ${x.label} → ${x.shown}`);
            expect(raw.slice(0, 10).join('\n'), language).toBe('');
        }
    });

    // In italiano, un'opzione nata da una chiave non resta uguale all'inglese, salvo l'elenco dei nomi ammessi.
    // I due giri stanno in un beforeAll: ogni caso li trova anche quando il file gira filtrato con -t
    describe('riquadri veri di lignaggi, background e talenti', () => {
        let origins: ReturnType<typeof newScreenReport>;
        let feats: ReturnType<typeof newScreenReport>;
        beforeAll(() => { origins = readOriginBoxes(); feats = readFeatBoxes(); }, 240000);

        it('i riquadri delle scelte di lignaggio e background: nessuna chiave, nessuna parola inglese', () => {
            expect(origins.checked).toBeGreaterThan(100);
            expect(origins.raw.slice(0, 10).join('\n')).toBe('');
            expect(origins.english.join('\n')).toBe('');
        });

        it('i riquadri delle scelte dei talenti: nessuna chiave, nessuna parola inglese', () => {
            expect(feats.checked).toBeGreaterThan(250);
            expect(feats.raw.slice(0, 10).join('\n')).toBe('');
            expect(feats.english.join('\n')).toBe('');
        });

        it('l’elenco dei nomi ammessi non tiene voci che nessun riquadro dei talenti, dei lignaggi o dei background mostra più', () => {
            const seen = new Set([...origins.same, ...feats.same]);
            expect([...SAME_IN_BOTH].filter(name => !seen.has(name))).toEqual([]);
        });
    });

    // Il risultato che il giocatore legge: le voci segnalate dal QA e una per ogni famiglia di chiavi
    it.each([
        ['Elemental Heart Dwarf', ['Acido', 'Freddo', 'Elettricità', 'Fuoco'], ['Acid', 'Cold', 'Electricity', 'Fire']],
        ['Born of Vegetation', ['Fungo', 'Vegetale'], ['Fungus', 'Plant']],
        ['Tsukumogami Poppet', ['Stoffa', 'Ceramica'], ['Cloth', 'Ceramic']],
        ['Warden Human (BB)', ['Punti Ferita', 'Tempra', 'Armature medie'], ['Hit Points', 'Fortitude', 'Medium Armor']],
        ['Swimming Animal', ['Legato all\'acqua'], ['Water Dwelling']],
    ])('%s: le opzioni si leggono nella lingua', (name, italian, english) => {
        const heritage = getHeritages().find(h => h.name === name)!;
        const character = { ...createEmptyCharacter(), level: 1, heritageId: heritage.id } as Character;
        for (const [language, expected] of [['it', italian], ['en', english]] as const) {
            const options = getFeaturePlanChoices(character, labelsFor(language)).filter(s => s.parentId === 'heritage').flatMap(s => s.options.map(o => o.label));
            for (const label of expected) expect(options, `${name} ${language}`).toContain(label);
        }
    });

    // Revisione di #317 (B2): se la domanda chiede un tipo di danno, l'opzione si legge come il danno («spirituale», non il tratto «Spirito»)
    it('Ranged Combatant (Evocatore): le opzioni sono tipi di danno', () => {
        const feat = getFeats().find(f => f.name === 'Ranged Combatant')!;
        const character = { ...createEmptyCharacter(), level: 20, feats: [{ featId: feat.id, level: 2, source: 'class', slotType: 'class', choices: [] }] } as Character;
        const options = (language: 'en' | 'it') => getFeatPlanChoices(character, labelsFor(language)).filter(s => s.parentId === 'feat-0').flatMap(s => s.options.map(o => o.label));
        expect(options('it')).toContain('Spirituale');
        expect(options('it')).not.toContain('Spirito');
        for (const label of ['Contundente', 'Perforante', 'Tagliente', 'Vuoto']) expect(options('it'), label).toContain(label);
        expect(options('en')).toContain('Spirit');
    });

    it('una domanda sul tipo di danno usa il nome del danno, le altre il nome del tratto', () => {
        const { t, getName } = labelsFor('it');
        expect(foundryChoiceLabel('PF2E.TraitSpirit', 'it', t, getName, 'PF2E.SpecificRule.Prompt.DamageType')).toBe('Spirituale');
        expect(foundryChoiceLabel('PF2E.TraitSpirit', 'it', t, getName, 'PF2E.SpecificRule.Prompt.Trait')).toBe('Spirito');
        expect(foundryChoiceLabel('PF2E.TraitSpirit', 'it', t, getName)).toBe('Spirito');
        // un tratto che non è un tipo di danno resta il tratto anche con quella domanda
        expect(foundryChoiceLabel('PF2E.TraitPlant', 'it', t, getName, 'PF2E.SpecificRule.Prompt.DamageType')).toBe('Vegetale');
    });

    it.each([
        ['PF2E.TraitSlashing', 'Tagliente', 'Slashing'],
        // un tratto senza nome nell'app ma con una voce propria nella tabella (Rinascita Celestiale)
        ['PF2E.TraitAngel', 'Angelo', 'Angel'],
        ['PF2E.TraitArchon', 'Arconte', 'Archon'],
        ['PF2E.Dragon.Adamantine', 'Adamantino', 'Adamantine'],
        // approvato invariato dall'utente (2026-11-26)
        ['PF2E.Dragon.Vorpal', 'Vorpal', 'Vorpal'],
        ['PF2E.PreciousMaterialColdIron', 'Ferro freddo', 'Cold Iron'],
        ['PF2E.SpecificRule.StarlitSentinel.Constellation.Archer', 'L\'Arciere', 'The Archer'],
        ['PF2E.SpecificRule.MartialProficiency.HellknightBreastplate', 'Corsaletto dei Cavalieri Infernali', 'Hellknight Breastplate'],
        ['PF2E.UI.RuleElements.ChoiceSet.YesLabel', 'Sì', 'Yes'],
        ['PF2E.SpecificRule.ChelaxianScion.NobleHouse.Jeggare.Label', 'Jeggare', 'Jeggare'],
        ['PF2E.SpecificRule.UnknownThing.SomeNewChoice', 'Some New Choice', 'Some New Choice'],
        ['Testo semplice', 'Testo semplice', 'Testo semplice'],
    ])('%s', (key, italian, english) => {
        for (const [language, expected] of [['it', italian], ['en', english]] as const) {
            const { t, getName } = labelsFor(language);
            expect(foundryChoiceLabel(key, language, t, getName), language).toBe(expected);
        }
    });
});
