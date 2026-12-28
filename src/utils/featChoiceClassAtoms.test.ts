/**
 * Le opzioni con gli atomi `class:` e `feature:` (Dragon Disciple, Swashbuckler Dedication, Second Blessing, Manifold Modifications),
 * una per una contro quello che fa il ricalcolo. Gli altri usi di questi atomi sono in privilegi di classe, che non passano dalle caselle.
 */
import { beforeAll, describe, expect, it } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character, CharacterFeat } from '../types/character';
import { ancestries, classes } from '../data';
import { getFeats, getWeapons } from '../data/pf2e-loader';
import { getSpecializationsForClass } from '../data/classSpecializations';
import { modSlug } from '../data/classFeatures';
import { recalculateCharacter } from './characterRecalculator';
import { getFeatPlanChoices } from './featPlanChoices';
import { getFeaturePlanChoices } from './featurePlanChoices';
import { getSelectedBlessings, getBlessingSlots } from './championBlessingChoice';
import { withToggledBlessing as toggleBlessing } from './championBlessingSystem';
import { DRAGON_TYPES, getDragonDiscipleResistanceType, getDragonDiscipleType } from './dragonDisciple';
import { getInventorInnovation } from './inventorInnovation';
import { getActiveWeaponModifications } from './inventorWeapon';
import { getInventorSlotOptions, modificationName } from './inventorModificationSlots';
import { SWASHBUCKLER_STYLES } from './swashbucklerPanache';

const labels: Parameters<typeof getFeatPlanChoices>[1] = { language: 'en', t: k => k, getName: e => e.name };
const feat = (name: string) => getFeats().find(f => f.name === name)!;
const entry = (name: string, level: number, extra: Partial<CharacterFeat> = {}): CharacterFeat =>
    ({ featId: feat(name).rawId, level, source: 'class', slotType: 'class', choices: [], ...extra } as CharacterFeat);
const sheet = (cls: string, feats: CharacterFeat[], extra: Partial<Character> = {}, level = 20): Character => recalculateCharacter({
    ...createEmptyCharacter(), level, classId: classes.find(c => c.name === cls)!.id, ancestryId: ancestries.find(a => a.name === 'Human')!.id, feats, ...extra,
} as Character);
const box = (c: Character, flag: string) => getFeatPlanChoices(c, labels).find(b => b.id === `feat-0-${flag}`)!;

describe('Swashbuckler Dedication: l’abilità segue lo stile', () => {
    const make = (style?: string) => sheet('Fighter', [entry('Swashbuckler Dedication', 2)], {}, 4);
    const withStyle = (style: string) => { const c = make(); return box(c, 'swashbucklersStyle').select(c, style); };
    const rank = (c: Character, skill: string) => c.skills.find(s => s.name.toLowerCase() === skill)?.proficiency;

    it.each(Object.values(SWASHBUCKLER_STYLES).map(s => [s.id, s.skill]))('%s: Acrobazia o %s, e il calcolo la addestra', (style, skill) => {
        const c = withStyle(style);
        expect(box(c, 'skill').options.map(o => o.value).sort()).toEqual(['acrobatics', skill].sort());
        expect(rank(box(c, 'skill').select(c, skill), skill)).toBe('trained');
    });

    it('cambiato lo stile, l’abilità salvata del vecchio non vale: la casella lo dice e il calcolo non la addestra', () => {
        const braggart = withStyle('braggart');
        const saved = box(braggart, 'skill').select(braggart, 'intimidation');
        const fencer = box(saved, 'swashbucklersStyle').select(saved, 'fencer');
        expect(box(fencer, 'skill').value).toBe('');
        expect(box(fencer, 'skill').stalePick).toEqual({ label: expect.any(String), reason: 'style' });
        expect(rank(fencer, 'intimidation')).toBe('untrained');
        // La scelta resta salvata e torna con lo stile
        const back = box(fencer, 'swashbucklersStyle').select(fencer, 'braggart');
        expect(box(back, 'skill').value).toBe('intimidation');
        expect(rank(back, 'intimidation')).toBe('trained');
    });
});

describe('Second Blessing: una benedizione diversa dalla prima, e il calcolo la legge', () => {
    const ALL = ['blessed-armament', 'blessed-shield', 'blessed-swiftness'] as const;
    const uuid = (slug: string) => `Compendium.pf2e.classfeatures.Item.Blessed ${slug.split('-')[1].replace(/^./, c => c.toUpperCase())}`;
    const make = (selections: string[], extra: Partial<CharacterFeat> = {}, level = 8) =>
        sheet('Champion', [entry('Second Blessing', 8, extra)], { championData: { blessingSelections: selections } }, level);

    it.each(ALL)('prima %s: non riofferta; ogni altra, scelta nella casella, vale sulla scheda', first => {
        const c = make([first]);
        expect(box(c, 'blessing').options.map(o => o.value)).toEqual(ALL.filter(b => b !== first).map(uuid));
        for (const second of ALL.filter(b => b !== first)) {
            const picked = box(c, 'blessing').select(c, uuid(second));
            expect(getSelectedBlessings(picked)).toEqual([first, second]);
            expect(box(picked, 'blessing').value).toBe(uuid(second));
        }
    });

    it('scelte nella finestra del Campione: la casella mostra la seconda', () => {
        expect(box(make(['blessed-armament', 'blessed-swiftness']), 'blessing').value).toBe(uuid('blessed-swiftness'));
    });

    it('forme salvate vecchie (uuid della casella, slug) lette; mai più benedizioni dei posti', () => {
        for (const saved of [uuid('blessed-shield'), 'blessed-shield']) {
            const c = make(['blessed-armament'], { choices: [saved] });
            expect(getSelectedBlessings(c)).toEqual(['blessed-armament', 'blessed-shield']);
            const full = make(['blessed-armament', 'blessed-swiftness'], { choices: [saved] });
            expect(getSelectedBlessings(full)).toHaveLength(getBlessingSlots(full));
        }
    });

    it('svuotata la casella resta solo la prima, e la finestra ne aggiunge un’altra senza perderla', () => {
        const c = make(['blessed-armament']);
        const picked = box(c, 'blessing').select(c, uuid('blessed-shield'));
        const cleared = box(picked, 'blessing').select(picked, '');
        expect(getSelectedBlessings(cleared)).toEqual(['blessed-armament']);
        expect(getSelectedBlessings(toggleBlessing(cleared, 'blessed-swiftness'))).toEqual(['blessed-armament', 'blessed-swiftness']);
    });

    it('la finestra spegne anche la benedizione scelta nella casella, e non ricompare', () => {
        const c = make(['blessed-armament']);
        const picked = box(c, 'blessing').select(c, uuid('blessed-shield'));
        expect(getSelectedBlessings(toggleBlessing(picked, 'blessed-shield'))).toEqual(['blessed-armament']);
        expect(getSelectedBlessings(toggleBlessing(picked, 'blessed-armament'))).toEqual(['blessed-shield']);
        const old = make([], { choices: [uuid('blessed-shield')] });
        expect(getSelectedBlessings(toggleBlessing(old, 'blessed-shield'))).toEqual([]);
    });
});

describe('Scelte che non valgono più: nessuna si perde e la casella lo dice', () => {
    const uuid = (name: string) => `Compendium.pf2e.classfeatures.Item.${name}`;

    it('la finestra del Campione non svuota la casella di una Seconda Benedizione non ancora attiva', () => {
        const c = sheet('Champion', [entry('Second Blessing', 8), entry('Second Blessing', 10, { choices: [uuid('Blessed Swiftness')] })],
            { championData: { blessingSelections: ['blessed-armament'] } }, 8);
        const toggled = toggleBlessing(c, 'blessed-shield');
        expect(toggled.feats[1].choices).toEqual([uuid('Blessed Swiftness')]);
    });

    it('Seconda Benedizione uguale alla prima (scelta poi nella finestra a un livello più basso): nota, non un valore valido', () => {
        const c = sheet('Champion', [entry('Second Blessing', 8, { choices: [uuid('Blessed Shield')] })], { championData: { blessingSelections: ['blessed-shield'] } }, 8);
        expect(getSelectedBlessings(c)).toEqual(['blessed-shield']);
        expect(box(c, 'blessing').value).toBe('');
        expect(box(c, 'blessing').stalePick).toEqual({ label: 'Blessed Shield', reason: 'chosen' });
        const other = box(c, 'blessing').select(c, uuid('Blessed Armament'));
        expect(getSelectedBlessings(other)).toEqual(['blessed-shield', 'blessed-armament']);
    });

    it('cambiata innovazione, la modifica di Manifold dell’altra: nota e nessun riferimento grezzo', () => {
        const armor = getSpecializationsForClass(classes.find(c => c.name === 'Inventor')!.id).flatMap(t => t.options).find(o => o.name === 'Armor Innovation')!;
        const c = sheet('Inventor', [entry('Manifold Modifications', 8)], { classSpecializationId: armor.id, inventorModifications: [{ name: 'Razor Prongs', level: 8 }] }, 8);
        expect(box(c, 'modification').value).toBe('');
        expect(box(c, 'modification').stalePick).toEqual({ label: 'Razor Prongs', reason: 'innovation' });
        expect(box(c, 'modification').options.map(o => o.label)).not.toContain('Razor Prongs');
    });

    it('cambiata l’arma o ripresa in uno slot più basso: la modifica di Manifold resta e la casella lo dice', () => {
        const weapon = getSpecializationsForClass(classes.find(c => c.name === 'Inventor')!.id).flatMap(t => t.options).find(o => o.name === 'Weapon Innovation')!;
        const make = (name: string, mods: Array<{ name: string; level: number }>) => sheet('Inventor', [entry('Manifold Modifications', 8)], {
            classSpecializationId: weapon.id, inventorModifications: mods,
            equipment: [{ id: getWeapons().find(w => w.name === name)!.id, name, quantity: 1, bulk: 1, innovation: 'weapon' }] as Character['equipment'],
        }, 8);
        for (const c of [make('Crossbow', [{ name: 'Razor Prongs', level: 8 }]), make('Longsword', [{ name: 'Razor Prongs', level: 1 }, { name: 'Razor Prongs', level: 8 }])]) {
            expect(modificationName(box(c, 'modification').value!)).toBe('Razor Prongs');
            expect(box(c, 'modification').stalePick).toEqual({ label: 'Razor Prongs', reason: 'innovation' });
        }
        expect(box(make('Longsword', [{ name: 'Razor Prongs', level: 8 }]), 'modification').stalePick).toBeUndefined();
    });

    it('stile dello Spadaccino svuotato: l’abilità dello stile non resta addestrata, con la nota', () => {
        const start = sheet('Fighter', [entry('Swashbuckler Dedication', 2)], {}, 4);
        const styled = box(start, 'swashbucklersStyle').select(start, 'braggart');
        const saved = box(styled, 'skill').select(styled, 'intimidation');
        const cleared = box(saved, 'swashbucklersStyle').select(saved, '');
        expect(box(cleared, 'skill').value).toBe('');
        expect(box(cleared, 'skill').stalePick?.reason).toBe('style');
        expect(cleared.skills.find(s => s.name === 'Intimidation')?.proficiency).toBe('untrained');
    });
});

describe('Manifold Modifications: la casella offre le modifiche della finestra dell’Inventore e le scrive lì', () => {
    const innovations = getSpecializationsForClass(classes.find(c => c.name === 'Inventor')!.id).flatMap(t => t.options);
    const make = (id: string, extra: Partial<Character> = {}) =>
        sheet('Inventor', [entry('Manifold Modifications', 8)], { classSpecializationId: id, ...extra }, 8);

    it.each(innovations.map(o => [o.name, o.id]))('%s', (_name, id) => {
        const c = make(id);
        const kind = getInventorInnovation(c)!.id;
        const values = box(c, 'modification').options.map(o => o.value);
        const offered = values.map(modificationName);
        expect(offered.length).toBeGreaterThan(1);
        expect(offered).toEqual(getInventorSlotOptions(c, 8).map(o => o.name));
        // Armatura e arma: le voci del dato per quell'innovazione (costrutto e mortaio non sono nella ChoiceSet)
        if (kind === 'armor' || kind === 'weapon') {
            const rules = feat('Manifold Modifications').rules as Array<{ choices?: Array<{ value: string; predicate: unknown }> }>;
            const listed = rules.find(r => r.choices)!.choices!.filter(o => JSON.stringify(o.predicate).includes(`${kind}-innovation`));
            expect([...values].sort()).toEqual(listed.map(o => o.value).sort());
        }
        const picked = box(c, 'modification').select(c, values[0]);
        expect(picked.inventorModifications).toEqual([{ name: offered[0], level: 8 }]);
        expect(getActiveWeaponModifications(picked)).toEqual([offered[0]]);
        expect(box(picked, 'modification').value).toBe(values[0]);
        // Quella presa come modifica iniziale non si riprende
        const initial = make(id, { inventorModifications: [{ name: offered[0], level: 1 }] });
        expect(box(initial, 'modification').options.map(o => modSlug(modificationName(o.value)))).not.toContain(modSlug(offered[0]));
        // In italiano ogni voce ha il nome italiano
        const italian = getFeatPlanChoices(c, { ...labels, language: 'it' }).find(b => b.id === 'feat-0-modification')!;
        expect(italian.options.filter(o => o.label === modificationName(o.value)).map(o => o.value)).toEqual([]);
        expect(kind).toBeTruthy();
    });
});

describe('Dragon Disciple: il tipo di drago dà il danno scritto nella ChoiceSet', () => {
    type Option = { label: string; value: string };
    let options: Option[] = [];
    beforeAll(() => {
        const rules = feat('Dragon Disciple Dedication').rules as Array<{ flag?: string; choices?: Option[] }>;
        options = rules.find(r => r.flag === 'damageType')!.choices!;
    });
    const dragonBox = (c: Character) => getFeaturePlanChoices(c, labels).find(b => b.id === 'legacy-0-dragonType')!;

    it('le 50 opzioni del dato: nella casella, e la resistenza è quella', () => {
        const c = sheet('Fighter', [entry('Dragon Disciple Dedication', 2)], {}, 4);
        expect(dragonBox(c).options.map(o => o.value).sort()).toEqual(options.map(o => o.label.split('.').pop()!.toLowerCase()).sort());
        for (const option of options) {
            const type = option.label.split('.').pop()!.toLowerCase();
            const picked = dragonBox(c).select(c, type);
            expect(getDragonDiscipleType(picked)).toBe(type);
            expect(DRAGON_TYPES[type].damageType).toBe(option.value);
            expect(picked.resistances?.map(r => r.type)).toEqual([option.value]);
        }
    });

    // «if you are a sorcerer with the draconic bloodline, this must be the same type as your bloodline»: la scheda salva dell'esemplare
    // la tradizione, e il dato dice la tradizione di ogni drago; il drago preciso è la scelta salvata sul talento (chiesta una volta)
    const sorcerer = (classSpecializationId: string, sorcererExemplar?: string) =>
        sheet('Sorcerer', [entry('Dragon Disciple Dedication', 2)], { classSpecializationId, sorcererExemplar }, 4);
    const offered = (c: Character) => dragonBox(c).options.map(o => o.value);

    const perTradition = [['arcane', 'red', 'adamantine'], ['primal', 'adamantine', 'red'], ['divine', 'diabolic', 'red'], ['occult', 'sage', 'red']];
    it.each(perTradition)('stregone draconico %s: solo i draghi di quella tradizione', (tradition, inside, outside) => {
        const list = offered(sorcerer('bloodline_draconic', tradition));
        expect(list).toContain(inside);
        expect(list).not.toContain(outside);
    });

    it('le quattro tradizioni si dividono tutti i tipi; senza esemplare scelto nessun limite', () => {
        const all = ['arcane', 'divine', 'occult', 'primal'].flatMap(t => offered(sorcerer('bloodline_draconic', t)));
        // Il drago del cielo è nel dato due volte, arcano e divino
        expect([...new Set(all)].sort()).toEqual(offered(sheet('Fighter', [entry('Dragon Disciple Dedication', 2)], {}, 4)).sort());
        expect(offered(sorcerer('bloodline_draconic'))).toHaveLength(options.length);
    });

    it('benedetto dal Wyrm: solo i draghi della sua stirpe', () => {
        const list = offered(sorcerer('bloodline_wyrmblessed'));
        expect(list).toHaveLength(20);
        expect(list).toContain('red');
        expect(list).not.toContain('adamantine');
    });

    // Lo stesso campo conserva l'elemento o il genio di un'altra stirpe: non è una tradizione, e non limita
    it('esemplare rimasto da un’altra stirpe (fuoco): nessun limite', () => {
        expect(offered(sorcerer('bloodline_draconic', 'fire'))).toHaveLength(options.length);
    });

    it('stregone come seconda classe: stesso limite', () => {
        const c = sheet('Fighter', [entry('Dragon Disciple Dedication', 2)], {
            secondaryClassId: classes.find(k => k.name === 'Sorcerer')!.id, secondaryClassSpecializationId: 'bloodline_draconic', sorcererExemplar: 'primal',
        }, 4);
        expect(offered(c)).toContain('adamantine');
        expect(offered(c)).not.toContain('red');
    });

    it('cambiata la tradizione, il tipo salvato non vale: nota, niente resistenza; tornando torna', () => {
        const arcane = sorcerer('bloodline_draconic', 'arcane');
        const picked = dragonBox(arcane).select(arcane, 'red');
        expect(picked.resistances?.map(r => r.type)).toEqual(['fire']);
        const primal = recalculateCharacter({ ...picked, sorcererExemplar: 'primal' });
        expect(dragonBox(primal).value).toBe('');
        expect(dragonBox(primal).stalePick).toEqual({ label: 'Red', reason: 'bloodline' });
        expect(getDragonDiscipleType(primal)).toBeUndefined();
        expect(getDragonDiscipleResistanceType(primal)).toBeUndefined();
        expect(primal.resistances?.map(r => r.type) ?? []).toEqual([]);
        const back = recalculateCharacter({ ...primal, sorcererExemplar: 'arcane' });
        expect(back.resistances?.map(r => r.type)).toEqual(['fire']);
        expect(dragonBox(back).value).toBe('red');
    });
});
