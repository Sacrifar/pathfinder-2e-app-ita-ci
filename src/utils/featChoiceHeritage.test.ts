/**
 * Scelte che dipendono dal retaggio (`self:heritage:…`: Foxfire, Sprite's Spark) e dal livello (`gte self:level`: Precious Alloys):
 * la casella offre le voci giuste, con un nome, e dice quello che fa il Colpo.
 */
import { describe, expect, it } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character, CharacterFeat } from '../types/character';
import { ancestries, classes } from '../data';
import { getFeats, getHeritages } from '../data/pf2e-loader';
import { en } from '../i18n/en';
import { it as itDict } from '../i18n/it';
import { recalculateCharacter } from './characterRecalculator';
import { getRuleGrantedStrikes } from './grantedUnarmedStrikes';
import { getFeatPlanChoices } from './featPlanChoices';
import { getFeatChoiceDisplayLabels } from './featChoiceDisplay';
import { getChoiceDisplayValue } from './featChoiceOptions';
import { parseFeatChoices } from './featChoiceParsing';
import { buildSheetFacts, getActiveRules } from './activeRules';
import { applyStrikeRuleProperties } from './grantedStrikeAlterations';
import type { LoadedWeapon } from '../data/pf2e-loader';

const labels: Parameters<typeof getFeatPlanChoices>[1] = { language: 'en', t: key => key, getName: entity => entity.name };

const itLabels: typeof labels = { language: 'it', t: key => (itDict as Record<string, string>)[key] ?? key, getName: entity => entity.nameIt || entity.name };

const feat = (name: string) => getFeats().find(f => f.name === name)!;

const entry = (name: string, choices: string[] = [], level = 1): CharacterFeat =>
    ({ featId: feat(name).rawId, level, source: 'bonus', ...(choices.length ? { choices } : {}) }) as unknown as CharacterFeat;

const sheet = (feats: CharacterFeat[], ancestry: string, heritage?: string, level = 20): Character => {
    const found = heritage ? getHeritages().find(h => h.name === heritage) : undefined;
    if (heritage && !found) throw new Error(`retaggio ${heritage} assente`);
    return recalculateCharacter({
        ...createEmptyCharacter(), classId: classes.find(c => c.name === 'Fighter')!.id, level,
        ancestryId: ancestries.find(a => a.name === ancestry)!.id, ...(found ? { heritageId: found.id } : {}), feats,
    } as Character);
};

const box = (c: Character) => getFeatPlanChoices(c, labels).filter(b => b.parentId === 'feat-0')[0];
const offered = (c: Character) => box(c).options.map(o => o.value);
const strikes = (c: Character, slug: string) => getRuleGrantedStrikes(c).filter(w => w.id.startsWith(`granted-${slug}`));

/** Retaggio → tipo di danno (description di Sprite's Spark; Leungli: Tian Xia Character Guide, come la regola del dato) */
const SPARKS: Array<[string, string]> = [
    ['Dijiang', 'spirit'], ['Draxie Sprite', 'mental'], ['Firefly Sprite', 'fire'], ['Murxie Sprite', 'fire'], ['Gandharva', 'sonic'],
    ['Kanchil', 'mental'], ['Kaztili Sprite', 'sonic'], ['Kirakor Sprite', 'sonic'], ['Leungli', 'bludgeoning'], ['Melixie Sprite', 'poison'],
    ['Nyktera Sprite', 'sonic'], ['Pixie Sprite', 'mental'], ['Veredram Sprite', 'piercing'],
];

// La description: «most sprite heritages not presented in this book also use luminous spark». Con un retaggio non elencato (versatile)
// o senza retaggio la scintilla luminosa (fuoco) è la predefinita e il giocatore può prendere gli altri tipi (decisione del 2026-12-13,
// al posto della casella vuota col Colpo «senza tipo»).
describe('Sprite’s Spark: retaggio non elencato', () => {
    const types = ['bludgeoning', 'fire', 'mental', 'piercing', 'poison', 'sonic', 'spirit'];
    const sprite = (heritage?: string, extra: Record<string, unknown> = {}) => ({ ...sheet([entry('Sprite\'s Spark')], 'Sprite', heritage), ...extra });
    const spark = (c: ReturnType<typeof sprite>) => getFeatPlanChoices(c, itLabels).find(b => b.parentId === 'feat-0')!;
    const typeOf = (value: string) => (JSON.parse(value) as { damageType: string }).damageType;
    const damage = (c: ReturnType<typeof sprite>) => strikes(c, 'sprites-spark').map(w => w.damageType);

    it.each([['senza retaggio', undefined], ['retaggio versatile', 'Nephilim']])('%s: fuoco predefinito, gli altri tipi a scelta', (_label, heritage) => {
        const c = sprite(heritage);
        const box = spark(c);
        expect(typeOf(box.value)).toBe('fire');
        expect(box.options.map(o => typeOf(o.value)).sort()).toEqual(types);
        expect(new Set(box.options.map(o => o.label)).size).toBe(types.length);
        expect(damage(c)).toEqual(['fire']);
        for (const option of box.options) {
            const picked = box.select(c, option.value);
            expect(spark(picked).value).toBe(option.value);
            expect(spark(picked).stalePick).toBeUndefined();
            expect(damage(picked)).toEqual([typeOf(option.value)]);
        }
    });

    it('chi ha adottato la stirpe del folletto (Adopted Ancestry) ha la scintilla luminosa', () => {
        const c = sheet([entry('Adopted Ancestry', ['sprite']), entry('Sprite\'s Spark')], 'Human');
        expect(damage(c)).toEqual(['fire']);
    });

    it('la scelta resta salvata: con un retaggio elencato vale il suo, tornando torna la scelta', () => {
        const c = sprite();
        const picked = spark(c).select(c, spark(c).options.find(o => typeOf(o.value) === 'poison')!.value);
        const dijiang = { ...picked, heritageId: getHeritages().find(h => h.name === 'Dijiang')!.id };
        expect(damage(dijiang)).toEqual(['spirit']);
        expect(damage({ ...dijiang, heritageId: picked.heritageId })).toEqual(['poison']);
    });

    it('una scelta salvata di un altro folletto con lo stesso tipo (Murxie, fuoco) non doppia la voce', () => {
        const murxie = JSON.stringify({ damageType: 'fire', strikeLabel: 'Murxie' });
        const box = spark({ ...sheet([entry('Sprite\'s Spark', [murxie])], 'Sprite') });
        expect(box.value).toBe(murxie);
        expect(box.options.map(o => typeOf(o.value)).sort()).toEqual(types);
    });
});

describe('Sprite’s Spark: la casella segue il retaggio', () => {
    it.each(SPARKS)('%s: una voce col nome del danno (%s), già indicata, e il Colpo la usa anche dopo averla salvata', (heritage, damage) => {
        const c = sheet([entry('Sprite\'s Spark')], 'Sprite', heritage);
        const slot = box(c);
        expect(slot.options.map(o => [JSON.parse(o.value).damageType, o.label])).toEqual([[damage, `damage.${damage}`]]);
        expect(slot.value).toBe(slot.options[0].value);
        expect(strikes(c, 'sprites-spark').map(w => w.damageType)).toEqual([damage]);

        const picked = slot.select(c, slot.options[0].value);
        expect(strikes(picked, 'sprites-spark').map(w => w.damageType)).toEqual([damage]);
        expect(strikes(picked, 'sprites-spark')[0].traits.includes('water')).toBe(heritage === 'Leungli');
        expect([...getFeatChoiceDisplayLabels(picked, labels).values()]).toEqual([[`damage.${damage}`]]);
        const choice = parseFeatChoices(feat('Sprite\'s Spark'))[0];
        expect(getChoiceDisplayValue(slot.options[0].value, choice).toLowerCase()).toBe(damage);
    });

    it('in italiano la voce ha il nome del danno', () => {
        const slot = getFeatPlanChoices(sheet([entry('Sprite\'s Spark')], 'Sprite', 'Dijiang'), itLabels).find(b => b.parentId === 'feat-0')!;
        expect(slot.options.map(o => o.label)).toEqual(['Spirituale']);
    });

    it('i nomi dei danni esistono in italiano e in inglese', () => {
        for (const [, damage] of SPARKS) {
            expect(en[`damage.${damage}` as keyof typeof en], damage).toBeTruthy();
            expect(itDict[`damage.${damage}` as keyof typeof itDict], damage).toBeTruthy();
        }
    });

    it('Draxie salvata e poi Firefly: la casella dice Fuoco come il Colpo, la scelta resta salvata e torna con il retaggio', () => {
        const draxie = sheet([entry('Sprite\'s Spark')], 'Sprite', 'Draxie Sprite');
        const saved = box(draxie).select(draxie, box(draxie).options[0].value);
        const firefly = { ...saved, heritageId: getHeritages().find(h => h.name === 'Firefly Sprite')!.id };
        expect(offered(firefly).map(v => JSON.parse(v).damageType)).toEqual(['fire']);
        expect(JSON.parse(box(firefly).value).damageType).toBe('fire');
        expect([...getFeatChoiceDisplayLabels(firefly, labels).values()]).toEqual([['damage.fire']]);
        expect(strikes(firefly, 'sprites-spark').map(w => w.damageType)).toEqual(['fire']);
        expect(firefly.feats).toEqual(saved.feats);
        expect(box({ ...firefly, heritageId: draxie.heritageId }).value).toBe(box(saved).value);
    });
});

describe('Foxfire: la casella segue il retaggio', () => {
    it('Kitsune del Vento Gelido: solo Freddo, già indicato', () => {
        const c = sheet([entry('Foxfire')], 'Kitsune', 'Frozen Wind Kitsune');
        expect(offered(c)).toEqual(['cold']);
        expect(box(c).value).toBe('cold');
        expect(strikes(c, 'foxfire').map(w => w.damageType)).toEqual(['cold']);
    });

    it('un altro Kitsune: Elettricità e Fuoco, nessuna indicata finché non si sceglie', () => {
        const c = sheet([entry('Foxfire')], 'Kitsune');
        expect(offered(c)).toEqual(['electricity', 'fire']);
        expect(box(c).value).toBe('');
    });

    it('Fuoco salvato e poi Vento Gelido: la casella dice Freddo come il Colpo', () => {
        const c = sheet([entry('Foxfire', ['fire'])], 'Kitsune', 'Frozen Wind Kitsune');
        expect(offered(c)).toEqual(['cold']);
        expect(box(c).value).toBe('cold');
        expect(box(c).stalePick?.reason).toBe('heritage');
        expect(en['featChoice.staleHeritage']).toContain('{name}');
        expect(itDict['featChoice.staleHeritage']).toContain('{name}');
        expect([...getFeatChoiceDisplayLabels(c, labels).values()]).toEqual([['Cold']]);
        expect(strikes(c, 'foxfire').map(w => w.damageType)).toEqual(['cold']);
        expect(c.feats[0].choices).toEqual(['fire']);
    });

    it('Freddo salvato senza Vento Gelido: casella da scegliere e nessun Colpo di freddo', () => {
        const c = sheet([entry('Foxfire', ['cold'])], 'Kitsune');
        expect(offered(c)).toEqual(['electricity', 'fire']);
        expect(box(c).value).toBe('');
        expect([...getFeatChoiceDisplayLabels(c, labels).values()]).toEqual([]);
        expect(strikes(c, 'foxfire')).toEqual([]);
    });
});

describe('Precious Alloys: l’adamantio dal 13° livello del posto del talento', () => {
    it.each([[5, ['cold-iron', 'silver']], [13, ['adamantine', 'cold-iron', 'silver']]])('posto di %i° livello', (level, expected) => {
        const c = sheet([entry('Precious Alloys', [], level as number)], 'Human');
        expect(offered(c)).toEqual(expected);
    });

    const fistMaterials = (c: Character) => applyStrikeRuleProperties(
        { id: 'fist', name: 'Fist', category: 'unarmed', group: 'brawling', damage: '1d4', damageType: 'bludgeoning', traits: ['agile', 'finesse', 'nonlethal', 'unarmed'], range: null } as unknown as LoadedWeapon,
        getActiveRules(c, ['AdjustStrike']), buildSheetFacts(c),
    ).materials ?? [];

    it('adamantio salvato al 5°: la casella lo dice non valido, il Pugno non è di adamantio e la scelta resta salvata', () => {
        const c = sheet([entry('Precious Alloys', ['adamantine'], 5)], 'Human');
        expect(box(c).value).toBe('');
        expect(offered(c)).toEqual(['cold-iron', 'silver']);
        expect(box(c).stalePick).toEqual({ label: 'materials.adamantine', reason: 'level' });
        expect([...getFeatChoiceDisplayLabels(c, labels).values()]).toEqual([]);
        expect(fistMaterials(c)).toEqual([]);
        expect(c.feats[0].choices).toEqual(['adamantine']);
        expect(en['featChoice.staleLevel']).toContain('{name}');
        expect(itDict['featChoice.staleLevel']).toContain('{name}');
    });

    it('lo stesso adamantio in un posto di 13° vale, e il Pugno è di adamantio anche nel profilo di prima', () => {
        const c = sheet([entry('Precious Alloys', ['adamantine'], 13)], 'Human');
        expect(box(c).value).toBe('adamantine');
        expect(box(c).stalePick).toBeUndefined();
        expect(fistMaterials(c)).toEqual(['adamantine']);
        expect(fistMaterials(sheet([entry('Precious Alloys', ['silver'], 5)], 'Human'))).toEqual(['silver']);
    });
});
