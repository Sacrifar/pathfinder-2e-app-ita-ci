/**
 * Fixture QA della linguetta «Forma» aperta da un talento senza incantesimo di forma (docs/report/fix-linguetta-forma-talenti.md).
 */
import { expect } from 'vitest';
import type { Character } from '../../types/character';
import type { QaSpec } from './qaFixtureBuilder';
import { getBattleFormChoices, getBattleFormFamilyOptions, getBattleFormRankOptions, hasBattleFormTab } from '../battleFormTab';
import { computeBattleFormView } from '../battleFormView';

type Pc = Parameters<typeof hasBattleFormTab>[0];
const familiesOf = (c: Pc) => getBattleFormFamilyOptions(c).families;

/** Anteprima della prima forma della famiglia (la prima offerta, se non è detta) al suo rango, in numeri da confrontare con la ricetta */
function preview(c: Pc, choices?: Record<string, string>, family?: string) {
    const def = (family ? familiesOf(c).find(f => f.family === family)! : familiesOf(c)[0]).forms[0];
    const v = computeBattleFormView(c, { formId: def.id, rank: def.rank, source: 'feat', ...(choices ? { choices } : {}) })!;
    return {
        rank: def.rank, ac: v.ac?.total, tempHp: v.tempHp?.granted, speeds: v.speeds,
        resistances: v.resistances.map(r => `${r.type} ${r.value}`), weaknesses: v.weaknesses.map(r => `${r.type} ${r.value}`), immunities: v.immunities.map(i => i.type),
        strikes: v.strikes.map(s => `${s.slug} +${s.attack} ${s.damage.formula} ${s.damage.damageType} | ${s.extras.map(e => `${e.formula} ${e.damageType}`).join(', ')}`),
    };
}

export const QA_SPECS_FORME_TALENTI: QaSpec[] = [
    {
        file: 'FT1-kitsune-rampaging-form-L17', no: 905, name: 'Kitsune Forma Furiosa QA L17', cls: 'Fighter', level: 17, ancestry: 'Kitsune', heritage: 'Dark Fields Kitsune',
        note: 'Solo il talento Rampaging Form (nessun incantesimo): linguetta «Forma» con la sola forma di fuoco; in più la volpe dell\'eredità (Forma Minuscola al 1°)',
        feats: [{ feat: 'Rampaging Form', slot: 'ancestry', level: 17 }],
        effective: ['Rampaging Form'],
        check: c => {
            expect(hasBattleFormTab(c)).toBe(true);
            // «Your alternate form is a fox, which has the statistics of 1st-rank pest form» (Dark Fields Kitsune)
            expect(familiesOf(c).map(f => [f.family, f.forms.map(d => d.name).join()]).sort()).toEqual([['Pest Form', 'Pest Form'], ['Rampaging Form', 'Rampaging Form']]);
            expect(getBattleFormRankOptions(c, familiesOf(c).find(f => f.family === 'Pest Form')!.forms[0], 'feat')).toEqual([1]);
            // le Fauci della forma (+18) perdono contro il Colpo senz'armi del Guerriero (+28)
            expect(preview(c, undefined, 'Rampaging Form')).toEqual({
                rank: 9, ac: 35, tempHp: 20, speeds: { fly: 40, land: 40 }, resistances: ['precision 10'], weaknesses: ['cold 5', 'water 5'], immunities: ['fire'],
                strikes: ['jaws +28 4d8+7 piercing | 1d4 fire'],
            });
        },
    },
    {
        file: 'FT2-kitsune-vento-gelido-rampaging-form-L17', no: 906, name: 'Kitsune Vento Gelido Forma Furiosa QA L17', cls: 'Fighter', level: 17, ancestry: 'Kitsune', heritage: 'Frozen Wind Kitsune',
        note: 'Rampaging Form del Kitsune del Vento Gelido: linguetta «Forma» con la sola forma di ghiaccio',
        feats: [{ feat: 'Rampaging Form', slot: 'ancestry', level: 17 }],
        effective: ['Rampaging Form'],
        check: c => {
            expect(familiesOf(c).map(f => f.forms.map(d => d.name).join())).toEqual(['Rampaging Form (Frozen Winds Kitsune)']);
            expect(preview(c)).toEqual({
                rank: 9, ac: 35, tempHp: 20, speeds: { fly: 40, land: 40 }, resistances: ['precision 10'], weaknesses: ['fire 5', 'water 5'], immunities: ['cold'],
                strikes: ['jaws +28 4d8+7 piercing | 1d4 cold'],
            });
        },
    },
    {
        file: 'FT3-guerriero-spirit-guide-form-L14', no: 907, name: 'Guerriero Forma della Guida Spirituale QA L14', cls: 'Fighter', level: 14,
        note: 'Familiar Master + Scion of Domora + Spirit Guide Form (nessun incantesimo): linguetta «Forma» con la forma del talento',
        feats: [{ feat: 'Familiar Master Dedication', level: 2 }, { feat: 'Scion of Domora Dedication', level: 4 }, { feat: 'Spirit Guide Form', level: 14 }],
        effective: ['Familiar Master Dedication', 'Scion of Domora Dedication', 'Spirit Guide Form'],
        check: c => {
            expect(hasBattleFormTab(c)).toBe(true);
            const [family] = familiesOf(c);
            expect(family.family).toBe('Spirit Guide Form');
            // «Your attack modifier is +29 or your normal unarmed attack modifier, whichever is higher»: il Guerriero L14 sta sotto il +29
            // «Claws … 3d6+5 slashing plus 1d6 force; Jaws … 3d10+5 piercing plus 1d6 force»; «resistance 10 to all damage (except force, ghost touch, or spirit; double resistance vs. non-magical)»
            const claw = preview(c, { spiritGuideForm: 'claw' });
            expect(claw).toMatchObject({ rank: 14, ac: undefined, resistances: ['all-damage 10'], strikes: ['claw +29 3d6+5 slashing | 1d6 force'] });
            expect(preview(c, { spiritGuideForm: 'jaws' }).strikes).toEqual(['jaws +29 3d10+5 piercing | 1d6 force']);
        },
    },
    {
        file: 'FT4-ratfolk-rat-form-L9', no: 908, name: 'Ratfolk Forma di Ratto QA L9', cls: 'Fighter', level: 9, ancestry: 'Ratfolk', heritage: 'Desert Rat',
        note: 'Solo il talento Rat Form: linguetta «Forma» con Forma Minuscola al 1° grado invece dell\'elenco di tutte le forme',
        feats: [{ feat: 'Rat Form', slot: 'ancestry', level: 9 }],
        effective: ['Rat Form'],
        check: c => {
            const pest = familiesOf(c);
            expect(pest.map(f => f.family)).toEqual(['Pest Form']);
            expect(getBattleFormRankOptions(c, pest[0].forms[0], 'feat')).toEqual([1]);
            expect(preview(c)).toMatchObject({ rank: 1, ac: 24, speeds: { land: 20 }, weaknesses: ['physical 5'], strikes: [] });
        },
    },
    {
        file: 'FT5-cinetista-fuoco-elemental-transformation-L10', no: 909, name: 'Cinetista Fuoco Trasformazione Elementale QA L10', cls: 'Kineticist', level: 10,
        classKey: 'con', boosts: ['con', 'dex', 'str', 'wis'], specialization: 'Fire Gate',
        note: 'Cinetista del fuoco con Elemental Transformation: linguetta «Forma» con Forma Elementale al 5° e il solo elemento fuoco (revisione #695, B1)',
        patch: { kineticistGateMode: 'single' } as Partial<Character>,
        feats: [{ feat: 'Elemental Transformation', level: 10 }],
        effective: ['Elemental Transformation'],
        check: c => {
            const [family] = familiesOf(c);
            expect(family.family).toBe('Elemental Form');
            expect(getBattleFormRankOptions(c, family.forms[0], 'feat')).toEqual([5]);
            expect(getBattleFormChoices(c, family.forms[0], 'feat', 5).map(ch => [ch.flag, ch.options.map(o => o.key)])).toEqual([['spellEffectElementalForm', ['fire']]]);
        },
    },
    {
        // Il costruttore delle fixture non ha i retaggi versatili (Beastkin): Animal Shape non ha prerequisiti, basta il talento
        file: 'FT6-guerriero-animal-shape-armatura-L17', no: 910, name: 'Guerriero Assumere Forma Animale QA L17', cls: 'Fighter', level: 17, ancestry: 'Human', heritage: 'Versatile Human',
        note: 'Guerriero con armatura completa e Animal Shape (Assumere Forma Animale): in Forma di Animale la CA resta la sua, più alta di quella della forma (revisione #695, B2)',
        items: [{ name: 'Full Plate', kind: 'armor', equip: true }],
        feats: [{ feat: 'Animal Shape', slot: 'ancestry', level: 17 }],
        effective: ['Animal Shape'],
        check: c => {
            const animal = familiesOf(c).find(f => f.family === 'Animal Form')!.forms[0];
            const ac = computeBattleFormView(c, { formId: animal.id, rank: 5, source: 'feat' })!.ac!;
            // forma: 18 + livello = 35; propria: 10 + 6 (armatura completa) + 23 (maestro, 17°) = 39
            expect({ form: ac.base + ac.bonus, own: ac.ownAc, total: ac.total }).toEqual({ form: 35, own: 39, total: 39 });
            // Lotto 2: la forma non è ancora scelta nel piano, quindi restano le quattro famiglie (la ricetta la sceglie)
            expect(familiesOf(c).map(f => f.family).sort()).toEqual(['Aerial Form', 'Animal Form', 'Dinosaur Form', 'Insect Form']);
        },
    },
    {
        file: 'FT7-barbaro-orso-animal-rage-L8', no: 911, name: 'Barbaro Orso Furia Animale QA L8', cls: 'Barbarian', level: 8, classKey: 'str', specialization: 'instinct_animal',
        note: 'Barbaro dell\'istinto animale (orso) con Animal Rage: Forma di Animale (Orso) al 3°, solo in Furia, con le sue statistiche; la Furia che finisce chiude la forma (lotto 2)',
        patch: { barbarianInstinctChoice: { animal: 'bear' } } as Partial<Character>,
        feats: [{ feat: 'Animal Rage', level: 8 }],
        effective: ['Animal Rage'],
        check: c => {
            expect(familiesOf(c).map(f => [f.family, f.forms.map(d => d.variant).join()])).toEqual([['Animal Form', 'Bear']]);
            const bear = familiesOf(c)[0].forms[0];
            expect(getBattleFormRankOptions(c, bear, 'feat')).toEqual([3]);
            const v = computeBattleFormView(c, { formId: bear.id, rank: 3, source: 'feat', grantedBy: 'Animal Rage' })!;
            expect({ ac: v.ac!.total, own: v.ac!.ownAlways, strikes: v.strikes.length, skills: v.skills.length, tempHp: v.tempHp, rage: v.flags.rageAbility })
                .toEqual({ ac: v.ac!.ownAc, own: true, strikes: 0, skills: 0, tempHp: undefined, rage: true });
        },
    },
    {
        file: 'FT8-barbaro-drago-dragon-transformation-L18', no: 912, name: 'Barbaro Drago Trasformazione in Drago QA L18', cls: 'Barbarian', level: 18, classKey: 'str', specialization: 'instinct_dragon',
        note: 'Barbaro dell\'istinto del drago (diabolico) con Dragon Transformation al 18°: Forma di Drago al 6° col solo drago diabolico, CA e attacco propri, danno della Furia, PF sommati, volo +20, danni 12, soffio con CD di classe e +14 (lotto 2)',
        patch: { barbarianInstinctChoice: { dragonType: 'diabolic' } } as Partial<Character>,
        feats: [{ feat: "Dragon's Rage Wings", level: 12 }, { feat: 'Dragon Transformation', level: 16 }],
        effective: ['Dragon Transformation'],
        check: c => {
            const dragon = familiesOf(c).find(f => f.family === 'Dragon Form')!.forms[0];
            expect(getBattleFormRankOptions(c, dragon, 'feat')).toEqual([6]);
            expect(getBattleFormChoices(c, dragon, 'feat', 6).find(ch => ch.flag === 'dragonForm')!.options.map(o => o.key)).toEqual(['diabolic']);
            const v = computeBattleFormView(c, { formId: dragon.id, rank: 6, source: 'feat', grantedBy: 'Dragon Transformation', choices: { dragonForm: 'diabolic' } })!;
            const jaws = v.strikes.find(s => s.slug === 'jaws')!;
            expect({ ownAc: v.ac!.ownAlways, jawsOwn: jaws.attack === jaws.ownBonus, jawsMod: jaws.damage.modifier, fly: v.speeds.fly, breath: v.dragonBreath?.damageBonus })
                .toEqual({ ownAc: true, jawsOwn: true, jawsMod: 12, fly: 120, breath: 14 });
        },
    },
    {
        file: 'FT9-druido-true-shapeshifter-L20', no: 913, name: 'Druido Vero Mutaforma QA L20', cls: 'Druid', level: 20, classKey: 'wis',
        note: 'Druido con True Shapeshifter e Plant Shape, senza Nature Incarnate preparato: la linguetta «Forma» offre Incarnare Natura al 10° dal talento, una volta al giorno, uomo verde o kaiju',
        feats: [{ feat: 'Untamed Form', level: 1 }, { feat: 'Plant Shape', level: 10 }, { feat: 'Dragon Shape', level: 12 }, { feat: 'True Shapeshifter', level: 20 }],
        effective: ['Plant Shape', 'True Shapeshifter'],
        check: c => {
            const nature = familiesOf(c).find(f => f.family === 'Nature Incarnate')!;
            expect(nature.sources).toEqual(['feat']);
            expect(getBattleFormRankOptions(c, nature.forms[0], 'feat')).toEqual([10]);
            expect(getBattleFormChoices(c, nature.forms[0], 'feat', 10).map(ch => [ch.flag, ch.options.map(o => o.key)])).toEqual([['natureIncarnate', ['green-man', 'kaiju']]]);
            const view = (key: string) => computeBattleFormView(c, { formId: nature.forms[0].id, rank: 10, source: 'feat', grantedBy: 'True Shapeshifter', choices: { natureIncarnate: key } })!;
            // «AC = 25 + your level», «30 temporary Hit Points», kaiju: «Speed 50 feet; resistance 5 to physical damage»
            const kaiju = view('kaiju');
            expect({ ac: kaiju.ac?.total, tempHp: kaiju.tempHp?.granted, speeds: kaiju.speeds }).toEqual({ ac: 45, tempHp: 30, speeds: { land: 50 } });
            expect(view('green-man').speeds).toEqual({ climb: 40, land: 40 });
        },
    },
];
