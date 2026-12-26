import { describe, expect, it } from 'vitest';
import { loadContentTranslations } from '../data/i18n';
import { createEmptyCharacter, type Character } from '../types/character';
import { monsterTraitLabel } from './monsterDisplay';
import { getClassIdByName } from '../data/classMetadata';
import { getBattleFormById, getBattleForms, getBattleFormsByFamily } from '../data/battleForms';
import { getFeats } from '../data/pf2e-loader';
import {
    battleFormSwitchKey, getSwitchedOn, toggleSwitch,
    canActivateBattleForm, getBattleFormChoiceOptionLabel, getBattleFormChoiceTitleKey, getBattleFormDamageRollFormula, getBattleFormFamilyOptions,
    getBattleFormRankOptions, getBattleFormStrikeName, getBattleFormTargetAtomLabel, hasBattleFormTab, maxCastableRank,
} from './battleFormTab';

await loadContentTranslations();

const ANIMAL_FORM_SPELL ='wp09USMB3GIW1qbp'; // Foundry _id of the spell
const ANIMAL_BEAR = 'gQnDKDeBTtjwOWAk';

const base = (overrides: Partial<Character> = {}): Character => ({ ...createEmptyCharacter(), level: 5, ...overrides } as Character);
const withSpell = (c: Character): Character => ({ ...c, spellcasting: { ...(c.spellcasting ?? {}), knownSpells: [ANIMAL_FORM_SPELL] } as unknown as Character['spellcasting'] });

describe('hasBattleFormTab', () => {
    it('un PG senza fonti di forme non ha la tab', () => {
        expect(hasBattleFormTab(base())).toBe(false);
    });

    it('con l\'incantesimo Forma di Animale c\'è; una forma attiva la tiene anche con un id sconosciuto (così si può terminare)', () => {
        expect(hasBattleFormTab(withSpell(base()))).toBe(true);
        expect(hasBattleFormTab(base({ battleForm: { formId: 'non-esiste', rank: 2, source: 'spell' } }))).toBe(true);
    });

    it('sf2: un talento forma (Rat Form) preso a mano in uno slot d\'archetipo conta solo con Archetipo Gratuito acceso', () => {
        const inArchetypeSlot = (freeArchetype: boolean): Character => base({
            variantRules: { ...createEmptyCharacter().variantRules, freeArchetype },
            feats: [{ featId: 'rat-form', level: 2, source: 'class', slotType: 'archetype' }],
        });
        expect(hasBattleFormTab(inArchetypeSlot(false))).toBe(false);
        expect(hasBattleFormTab(inArchetypeSlot(true))).toBe(true);
    });

    it('sf2: le opzioni di famiglia (fonte talento) ignorano un talento d\'archetipo inattivo', () => {
        // a feat that shares its name with a family of the catalog (the 'feat' source)
        const families = new Set(getBattleForms().map(d => d.family));
        const feat = getFeats().find(f => families.has(f.name));
        expect(feat, 'no feat named like a battle form family').toBeDefined();
        const dedication = getFeats().find(f => / Dedication$/.test(f.name) && feat!.prerequisites.includes(f.name));
        const inArchetypeSlot = (freeArchetype: boolean): Character => base({
            variantRules: { ...createEmptyCharacter().variantRules, freeArchetype },
            // the Dedication the feat requires sits in a class slot, always active: only the slot of the feat decides
            feats: [
                ...(dedication ? [{ featId: dedication.id, level: 2, source: 'class' as const, slotType: 'class' as const }] : []),
                { featId: feat!.id, level: 2, source: 'class', slotType: 'archetype' },
            ],
        });
        // off: no source at all (the full list is the fallback); on: only that family, with the 'feat' source
        expect(getBattleFormFamilyOptions(inArchetypeSlot(false)).fallbackAll).toBe(true);
        const on = getBattleFormFamilyOptions(inArchetypeSlot(true));
        expect(on.fallbackAll).toBe(false);
        expect(on.families.map(f => f.family)).toEqual([feat!.name]);
        expect(on.families[0].sources).toEqual(['feat']);
    });
});

describe('famiglie e ranghi offerti', () => {
    it('lo spell Animal Form offre la famiglia con le 13 varianti, fonte incantesimo, ranghi dal 2 al massimo del livello (5 -> 3)', () => {
        const options = getBattleFormFamilyOptions(withSpell(base()));
        expect(options.fallbackAll).toBe(false);
        expect(options.families.map(f => f.family)).toEqual(['Animal Form']);
        expect(options.families[0].forms).toHaveLength(13);
        expect(options.families[0].sources).toEqual(['spell']);
        const bear = getBattleFormById(ANIMAL_BEAR)!;
        expect(maxCastableRank(base())).toBe(3);
        expect(getBattleFormRankOptions(withSpell(base()), bear, 'spell')).toEqual([2, 3]);
        // never above ceil(level / 2), never under the form's own rank: a level-1 character (max rank 1) gets no rank for a rank-2 form
        expect(getBattleFormRankOptions(base({ level: 1 }), bear, 'spell')).toEqual([]);
        // level 3: maximum rank 2
        expect(getBattleFormRankOptions(base({ level: 3 }), bear, 'spell')).toEqual([2]);
    });

    it('con Forma Selvaggia del Druido attiva non si può attivare un\'altra forma (canActivateBattleForm)', () => {
        expect(canActivateBattleForm(base())).toBe(true);
        const wild = base({ druidWildShape: { isActive: true, currentFormId: 'x' } as unknown as Character['druidWildShape'] });
        expect(canActivateBattleForm(wild)).toBe(false);
        expect(canActivateBattleForm(base({ druidWildShape: { isActive: false } as unknown as Character['druidWildShape'] }))).toBe(true);
    });

    it('etichette del ChoiceSet: i tratti sono localizzati (Elemental Form, aria -> «Aria»), le armi come i Colpi, il resto in inglese leggibile', () => {
        const t = (k: string) => k;
        expect(getBattleFormChoiceOptionLabel('air', 'PF2E.TraitAir', 'it', t)).toBe('Aria');
        expect(getBattleFormChoiceOptionLabel('air', 'PF2E.TraitAir', 'en', t)).toBe('Air');
        expect(getBattleFormChoiceOptionLabel('claw', 'PF2E.Weapon.Base.claw', 'it', t)).toBe('Artiglio');
        expect(getBattleFormChoiceOptionLabel('black-pudding', 'PF2E.BattleForm.OozeForm.ChoiceSet.BlackPudding', 'en', t)).toBe('Black pudding');
        expect(getBattleFormChoiceOptionLabel('bog', undefined, 'it', t)).toBe('Bog');
    });

    it('titolo del ChoiceSet: elemento / drago / attacco per le forme che lo dicono, «Forma» per le altre', () => {
        expect(getBattleFormChoiceTitleKey('spellEffectElementalForm')).toBe('battleForm.choice.element');
        expect(getBattleFormChoiceTitleKey('dragonForm')).toBe('battleForm.choice.dragon');
        expect(getBattleFormChoiceTitleKey('spiritGuideForm')).toBe('battleForm.choice.strike');
        expect(getBattleFormChoiceTitleKey('ooze-form')).toBe('battleForm.choice.form');
    });

    it('un Druido L9 con Untamed Form: Pest e Animal solo al rango di Untamed Form (5), niente Dragon', () => {
        const druid = base({
            level: 9, classId: getClassIdByName('Druid'),
            feats: [{ featId: 'untamed-form', level: 1, source: 'class', choices: {} }] as unknown as Character['feats'],
        });
        const options = getBattleFormFamilyOptions(druid);
        expect(options.families.map(f => f.family).sort()).toEqual(['Animal Form', 'Pest Form']);
        expect(options.families.every(f => f.sources.join() === 'untamed-form')).toBe(true);
        const bear = getBattleFormsByFamily('Animal Form').find(f => f.variant === 'Bear')!;
        expect(getBattleFormRankOptions(druid, bear, 'untamed-form')).toEqual([5]);
    });

    it('senza nessuna famiglia corrispondente le mostra tutte (fallback)', () => {
        const options = getBattleFormFamilyOptions(base());
        expect(options.fallbackAll).toBe(true);
        expect(options.families.length).toBeGreaterThan(20);
    });
});

describe('CC-11: Angel Form, la variante «coro» si raggiunge dal selettore della forma', () => {
    const ANGEL_FORM_SPELL = 'E3zIZ4pjlOuWeGRz'; // Foundry _id of the spell (rank 7)
    const caster = (): Character => base({ level: 15, spellcasting: { ...(createEmptyCharacter().spellcasting ?? {}), knownSpells: [ANGEL_FORM_SPELL] } as unknown as Character['spellcasting'] });

    it('la famiglia ha 3 forme nel selettore «Variante» (Deva Monadico, Deva Movanico e «Angel Form», tutte [legacy]); solo l\'ultima ha la scelta a 4 voci, e il coro è tra queste', () => {
        const family = getBattleFormFamilyOptions(caster()).families.find(f => f.family === 'Angel Form')!;
        expect(family, 'la famiglia Angel Form compare per chi conosce l\'incantesimo').toBeDefined();
        expect(family.forms).toHaveLength(3);
        const withChoice = family.forms.filter(f => f.choices.length > 0);
        expect(withChoice).toHaveLength(1);
        expect(withChoice[0].variant).toBeUndefined(); // la «Forma Angelica» senza variante: il selettore «Variante» la mostra col nome intero
        expect(withChoice[0].choices[0].flag).toBe('angel-form');
        expect(withChoice[0].choices[0].options.map(o => o.key)).toEqual(['balisse', 'choral', 'kuribu', 'tennin']);
        // le due forme Deva sono da mischia e non hanno scelte: per questo con la prima voce del selettore («coro» non c'è) pare che manchino
        expect(family.forms.filter(f => f.choices.length === 0).map(f => f.variant).sort()).toEqual(['Monadic Deva', 'Movanic Deva']);
    });
});

describe('getBattleFormStrikeName', () => {
    // «talon» si chiama come il Colpo della scheda: «Artiglio» è il nome di claw
    it('il colpo talon si chiama «Sperone», distinto da claw', () => {
        expect(getBattleFormStrikeName('talon', 'it')).toBe('Sperone');
        expect(getBattleFormStrikeName('claw', 'it')).toBe('Artiglio');
    });

    it('in italiano usa la tabella, in inglese il nome con la maiuscola; le etichette PF2E.* si riducono al loro ultimo pezzo', () => {
        expect(getBattleFormStrikeName('jaws', 'it')).toBe('Fauci');
        expect(getBattleFormStrikeName('jaws', 'en')).toBe('Jaws');
        expect(getBattleFormStrikeName('fist', 'it', 'PF2E.Weapon.Base.fist')).toBe('Pugno');
        expect(getBattleFormStrikeName('piercing-hymn', 'en', 'PF2E.BattleForm.Attack.PiercingHymn')).toBe('Piercing Hymn');
        expect(getBattleFormStrikeName('holy-mace', 'it', 'Holy Mace')).toBe('Mazza Sacra');
        expect(getBattleFormStrikeName('holy-mace', 'en', 'Holy Mace')).toBe('Holy Mace');
    });

    it('un\'arma vera (Longspear di Demon Form) in italiano usa il nome delle traduzioni equipaggiamento, in inglese resta com\'è', () => {
        expect(getBattleFormStrikeName('longspear', 'it', 'PF2E.Weapon.Base.longspear')).toBe('Lancia Lunga');
        expect(getBattleFormStrikeName('longspear', 'en', 'PF2E.Weapon.Base.longspear')).toBe('Longspear');
    });
});

describe('tratti dei colpi con la portata (monsterTraitLabel)', () => {
    const t = (k: string) => k;
    it('in italiano reach-10 diventa «Portata 3 m», in inglese «Reach 10 ft»', () => {
        expect(monsterTraitLabel('reach-10', 'it', t)).toBe('Portata 3 m');
        expect(monsterTraitLabel('reach-10', 'en', t)).toBe('Reach 10 ft');
    });
});

describe('formula dei danni con i dadi extra (L7)', () => {
    const strike = {
        damage: { modifier: 6, formula: '2d12+6', totalFormula: '2d12+6+2d6' },
        extras: [
            { id: 'jaws-0', kind: 'always', dice: 2, die: 'd6', formula: '2d6', target: [] },
            { id: 'jaws-1', kind: 'conditional', dice: 2, die: 'd6', formula: '2d6', category: 'precision', target: ['target:condition:off-guard'] },
            { id: 'jaws-2', kind: 'persistent', dice: 1, die: 'd4', formula: '1d4', target: [] },
        ],
    } as Parameters<typeof getBattleFormDamageRollFormula>[0];

    it('senza interruttori: danno base + extra sempre attivi; persistente e condizionali fuori', () => {
        expect(getBattleFormDamageRollFormula(strike, new Set())).toBe('2d12+6+2d6');
    });

    it('con l\'interruttore del dado condizionale acceso lo aggiunge; un id acceso di un dado non condizionale non conta', () => {
        expect(getBattleFormDamageRollFormula(strike, new Set(['jaws-1']))).toBe('2d12+6+2d6+2d6');
        expect(getBattleFormDamageRollFormula(strike, new Set(['jaws-2']))).toBe('2d12+6+2d6');
    });
});

describe('interruttori dei dadi condizionali legati alla forma (L7 ritocchi)', () => {
    const sel = (formId: string, rank = 6, choices?: Record<string, string>) => ({ formId, rank, ...(choices ? { choices } : {}) });

    it('lo stesso id di extra (stesso colpo, stesso indice) in un\'altra forma, rango o scelta risulta spento', () => {
        const babau = battleFormSwitchKey(sel('babau'), true);
        const on = toggleSwitch({ key: '', ids: [] }, babau, 'claw-0');
        expect([...getSwitchedOn(on, babau)]).toEqual(['claw-0']);
        expect(getSwitchedOn(on, battleFormSwitchKey(sel('hezrou'), true)).size).toBe(0);
        expect(getSwitchedOn(on, battleFormSwitchKey(sel('babau', 7), true)).size).toBe(0);
        expect(getSwitchedOn(on, battleFormSwitchKey(sel('babau', 6, { 'demon-form': 'x' }), true)).size).toBe(0);
        // anteprima e forma attiva sono contesti diversi
        expect(getSwitchedOn(on, battleFormSwitchKey(sel('babau'), false)).size).toBe(0);
    });

    it('toggle: acceso, poi spento; un toggle in un\'altra forma riparte da vuoto; la chiave non dipende dall\'ordine delle scelte', () => {
        const key = battleFormSwitchKey(sel('x'), true);
        const on = toggleSwitch({ key: '', ids: [] }, key, 'a-0');
        expect(getSwitchedOn(toggleSwitch(on, key, 'a-0'), key).size).toBe(0);
        const other = toggleSwitch(on, battleFormSwitchKey(sel('y'), true), 'a-0');
        expect(other.ids).toEqual(['a-0']);
        expect(other.key).not.toBe(key);
        expect(battleFormSwitchKey(sel('x', 6, { a: '1', b: '2' }), true)).toBe(battleFormSwitchKey(sel('x', 6, { b: '2', a: '1' }), true));
        expect(battleFormSwitchKey(undefined, false)).toBe('');
    });
});

describe('etichette dei bersagli e della tradizione (L7)', () => {
    const t = (k: string) => ({ 'gmCheat.cond.off-guard.name': 'Impreparato', 'traditions.primal': 'Primevo', 'battleForm.noTradition': 'Nessuna' }[k] ?? k);

    it('condizione e tratto del bersaglio; condizione senza traduzione in inglese umanizzata', () => {
        expect(getBattleFormTargetAtomLabel('target:condition:off-guard', 'it', t)).toBe('Impreparato');
        expect(getBattleFormTargetAtomLabel('target:condition:grabbed', 'en', t)).toBe('Grabbed');
        expect(getBattleFormTargetAtomLabel('target:trait:animal', 'en', t).toLowerCase()).toBe('animal');
    });

    it('opzioni della tradizione: "nessuna" e le quattro tradizioni localizzate; titolo del selettore', () => {
        expect(getBattleFormChoiceOptionLabel('no-tradition', undefined, 'it', t)).toBe('Nessuna');
        expect(getBattleFormChoiceOptionLabel('primal', undefined, 'it', t)).toBe('Primevo');
        expect(getBattleFormChoiceTitleKey('spellTradition')).toBe('battleForm.choice.tradition');
    });
});
