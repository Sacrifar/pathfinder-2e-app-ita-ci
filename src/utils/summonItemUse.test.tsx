/**
 * Evocazioni lanciate da un oggetto. La pergamena si consuma: si usa dal selettore, che la consuma solo aggiungendo la creatura
 * (come Frammenti e bulbi). Bacchette e bastoni restano: l'uso si spende dalla riga e il selettore resta utilizzabile, prima o dopo.
 * In tutti i casi non evoca chi dall'oggetto non può lanciare (GM Core: l'incantesimo deve essere nella propria lista).
 */
import { readFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { getActiveExtraSummonSources, SummonPickerContent } from '../components/desktop/SummonPickerModal';
import { StaffSection } from '../components/desktop/spells/StaffSection';
import { customItemRowStillThere, staffRowStillThere, summonCharacterFromChoice, summonConfirmFailure, summonOntoCurrentCharacter, type SummonPickChoice } from '../components/desktop/summonPickerLogic';
import { getClassIdByName } from '../data/classMetadata';
import { getCreatureIndex, type CreatureIndexEntry } from '../data/creatureIndex';
import { loadContentTranslations } from '../data/i18n';
import { getArmor, getGear, getSpells, getWeapons } from '../data/pf2e-loader';
import { getContentNameIt } from '../data/translations';
import { DiceRollerProvider } from '../hooks/useDiceRoller';
import { LanguageProvider } from '../hooks/useLanguage';
import { createEmptyCharacter, migrateCharacter, type Character, type EquippedItem } from '../types/character';
import { recalculateCharacter } from './characterRecalculator';
import { initializeSpellcastingForClass } from './spellcastingInitializer';
import { hasBattleFormTab } from './battleFormTab';
import { getItemGrantedSpellEntries, overchargeWand, recordWandFlatCheck, resetItemGrantedSpellsOnRest, spendItemGrantedSpell } from './itemGrantedSpellList';
import { hasCompanionSource } from './sheetTabs';
import { prepareStoredCharacter } from './prepareStoredCharacter';
import { createCustomEquippedItem, emptyCustomItemForm, spendCustomItemSpell } from './customItems';
import { getStaffDefinition, prepareStaff, spendStaffCast, getStaffViews } from './staves';
import { filterSummonCandidates } from './summonRules';
import { getSummons } from './summonedCreatures';
import { getSourceCandidates, getSummonSpellSources, type SummonExtraSource } from './summonSources';

let index: readonly CreatureIndexEntry[];
beforeAll(async () => {
    await loadContentTranslations();
    index = await getCreatureIndex();
}, 90_000);
afterEach(() => { vi.unstubAllGlobals(); });

const spell = (name: string) => getSpells().find(s => s.name === name)!;
const gear = (name: string) => [...getGear(), ...getWeapons()].find(g => g.name === name)!;
const scroll = (spellName: string, extra: Partial<EquippedItem> = {}, rank = '1st'): EquippedItem => {
    const name = `Scroll of ${rank}-rank Spell`;
    return { id: gear(name).id, instanceId: `s-${spellName}`, name, bulk: 0, quantity: 1, scroll: { spellId: spell(spellName).id }, ...extra } as EquippedItem;
};
const wand = (spellName: string): EquippedItem => {
    const item = getGear().find(g => g.name.startsWith('Magic Wand (1st'))!;
    return { id: item.id, instanceId: 'wand', name: item.name, bulk: 0, quantity: 1, wand: { spellId: spell(spellName).id } } as EquippedItem;
};
const druid = (...equipment: EquippedItem[]): Character =>
    recalculateCharacter(initializeSpellcastingForClass({ ...createEmptyCharacter(), classId: getClassIdByName('Druid')!, level: 5, equipment } as Character));
const fighter = (...equipment: EquippedItem[]): Character => ({ ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level: 5, equipment } as Character);
/** Ladro con Ingannare un Oggetto Magico (fixture BP3), non incantatore */
const rogue = (...equipment: EquippedItem[]): Character => ({ ...migrateCharacter(JSON.parse(readFileSync('scripts/qa/fixtures/BP3-ladro-ingannare-oggetti-L5.json', 'utf8'))), equipment });

const summon = async (c: Character, source: SummonExtraSource) => {
    const [entry] = getSourceCandidates(source, index);
    return summonCharacterFromChoice(c, { entry, slug: source.sourceId, spellName: source.spell?.name ?? source.name, rank: source.castRank, source });
};

const staffItem = (): EquippedItem => {
    const found = [...getGear(), ...getWeapons()].find(i => getStaffDefinition(i.id)?.spells.some(s => s.spell.name === 'Summon Animal'))!;
    return { id: found.id, instanceId: 'staff', name: found.name, bulk: 0, quantity: 1, wielded: { hands: 1 } } as EquippedItem;
};

describe('pergamena di un incantesimo di evocazione', () => {
    it('la riga rimanda al selettore, che la offre col nome dell\'incantesimo nelle due lingue e non come incantesimo libero', () => {
        const c = druid(scroll('Summon Animal'), scroll('Summon Plant or Fungus'));
        expect(getItemGrantedSpellEntries(c).map(e => e.useFromSummonPicker)).toEqual([true, true]);
        expect(getSummonSpellSources(c)).toEqual([]);
        const item = getContentNameIt('equipment', 'Scroll of 1st-rank Spell');
        expect(getActiveExtraSummonSources(c).map(s => [s.name, s.nameIt])).toEqual([
            ['Scroll of 1st-rank Spell (Summon Animal)', `${item} (${getContentNameIt('spell', 'Summon Animal')})`],
            ['Scroll of 1st-rank Spell (Summon Plant or Fungus)', `${item} (${getContentNameIt('spell', 'Summon Plant or Fungus')})`],
        ]);
    });

    it('«Evoca» ne consuma una, con il successo di Ingannare e la modifica armata: la seconda copia vuole una prova sua', async () => {
        const c: Character = { ...rogue(scroll('Summon Animal', { quantity: 2, trick: { ready: true } } as Partial<EquippedItem>)), armedSpellshape: 'qualsiasi' };
        const [source] = getActiveExtraSummonSources(c);
        const after = await summon(c, source);
        expect(after.equipment.map(e => [e.quantity, e.trick?.ready])).toEqual([[1, undefined]]);
        expect(after.armedSpellshape).toBeUndefined();
        expect(getSummons(after).map(p => [p.data.sourceKind, p.data.sourceId, p.data.castRank])).toEqual([['spell', 'summon-animal', 1]]);
        expect(getActiveExtraSummonSources(after)).toEqual([]);
        // la pergamena non c'è più al momento del clic: niente creatura
        await expect(summon({ ...c, equipment: [] }, source)).rejects.toThrow();
    });

    it('chi non può leggerla non la trova nel selettore', () => {
        expect(getActiveExtraSummonSources(fighter(scroll('Summon Animal')))).toEqual([]);
        expect(getSummonSpellSources(fighter(scroll('Summon Animal')))).toEqual([]);
        expect(getActiveExtraSummonSources(rogue(scroll('Summon Animal')))).toEqual([]);
    });

    it('anche i Frammenti consumano la modifica armata', async () => {
        const c: Character = { ...fighter(fragment()), armedSpellshape: 'qualsiasi' };
        const after = await summon(c, getActiveExtraSummonSources(c)[0]);
        expect(after.armedSpellshape).toBeUndefined();
        expect(after.equipment).toEqual([]);
    });
});

const fragment = (): EquippedItem => ({ id: gear('Elemental Fragment').id, instanceId: 'f', name: 'Elemental Fragment', bulk: 0, quantity: 1, spellGrant: { selectedChoice: 'fire' } }) as EquippedItem;

describe('inventario salvato senza instanceId', () => {
    it('due Frammenti di elementi diversi: la scheda li distingue al caricamento, e «Evoca» toglie quello scelto', async () => {
        const saved = (element: string): EquippedItem => {
            const { instanceId: _none, ...legacy } = fragment();
            return { ...legacy, spellGrant: { selectedChoice: element } } as EquippedItem;
        };
        for (const [picked, left] of [['fire', 'air'], ['air', 'fire']]) {
            const c = prepareStoredCharacter(fighter(saved('air'), saved('fire')));
            const sources = getActiveExtraSummonSources(c);
            expect(new Set(sources.map(s => s.consumes?.instanceId)).size).toBe(2);
            const after = await summon(c, sources.find(s => s.spell?.element === picked)!);
            expect([picked, after.equipment.map(e => e.spellGrant?.selectedChoice)]).toEqual([picked, [left]]);
        }
    });
});

describe('scheda Compagni', () => {
    it('c\'è per chi evoca solo da un oggetto (la riga manda lì), non per chi dall\'oggetto non può lanciare', () => {
        const wizard = (...equipment: EquippedItem[]) =>
            recalculateCharacter(initializeSpellcastingForClass({ ...createEmptyCharacter(), classId: getClassIdByName('Wizard')!, level: 5, equipment } as Character));
        const tab = [fighter(), fighter(fragment()), fighter(scroll('Summon Animal')), fighter(wand('Summon Animal')), wizard(), wizard(scroll('Summon Animal')), wizard(wand('Summon Animal')),
            rogue(scroll('Summon Animal')), rogue(scroll('Summon Animal', { trick: { ready: true } } as Partial<EquippedItem>))].map(c => hasCompanionSource(c));
        expect(tab).toEqual([false, true, false, false, false, true, true, false, true]);
    });

    it('anche l\'altro rimando dei Frammenti ha la sua linguetta: Forma c\'è per un guerriero', () => {
        expect(getItemGrantedSpellEntries(fighter(fragment())).some(e => e.useFromFormTab)).toBe(true);
        expect([fighter(), fighter(fragment())].map(c => hasBattleFormTab(c))).toEqual([false, true]);
    });
});

describe('bacchetta di un incantesimo di evocazione: l\'uso si spende dalla riga, il selettore resta utilizzabile', () => {
    it('prima «Lancia» e poi la creatura, o al contrario', () => {
        const c = druid(wand('Summon Animal'));
        const ranks = (x: Character) => getSummonSpellSources(x).map(s => [s.slug, s.origin, s.ranks]);
        expect(ranks(c)).toEqual([['summon-animal', 'item', [1]]]);
        const [row] = getItemGrantedSpellEntries(c);
        expect(row.useFromSummonPicker).toBeUndefined();
        const cast = spendItemGrantedSpell(c, row.castItemKey!, row.spellId);
        expect(getItemGrantedSpellEntries(cast)[0].castsLeft).toBe(0);
        expect(ranks(cast)).toEqual(ranks(c));
    });

    it('chi non può lanciarla non evoca dal selettore', () => {
        expect(getSummonSpellSources(fighter(wand('Summon Animal')))).toEqual([]);
    });

    it('sovraccaricata: la creatura di quel lancio si aggiunge anche dopo la prova registrata, fino al riposo', () => {
        const c = druid(wand('Summon Animal'));
        const [row] = getItemGrantedSpellEntries(c);
        const over = overchargeWand(spendItemGrantedSpell(c, row.castItemKey!, row.spellId), row.castItemKey!).character;
        for (const outcome of ['success', 'failure'] as const) {
            const after = recordWandFlatCheck(over, row.castItemKey!, outcome);
            expect([outcome, getItemGrantedSpellEntries(after).length, getSummonSpellSources(after).map(s => s.slug)]).toEqual([outcome, 0, ['summon-animal']]);
            expect(getSummonSpellSources(resetItemGrantedSpellsOnRest(after))).toEqual([]);
        }
    });
});

describe('pergamena come «Fonte»: note ed elemento dell\'incantesimo restano', () => {
    const picker = (c: Character, fixedElement?: 'fire') => {
        vi.stubGlobal('localStorage', { getItem: () => 'it', setItem: () => undefined });
        return renderToStaticMarkup(<LanguageProvider><SummonPickerContent fixedElement={fixedElement}
            entries={index} spellSources={[]} extraSources={getActiveExtraSummonSources(c)} onConfirm={() => undefined} onClose={() => undefined} />
        </LanguageProvider>);
    };
    const count = (html: string) => Number(/Creature: (\d+)/.exec(html)![1]);

    it('l\'elemento scelto filtra l\'elenco della pergamena', () => {
        // `fixedElement` è l'unico modo di partire con l'elemento già scelto in un rendering statico
        const c = druid(scroll('Summon Elemental', {}, '2nd'));
        expect(count(picker(c, 'fire'))).toBeGreaterThan(0);
        expect(count(picker(c, 'fire'))).toBeLessThan(count(picker(c)));
    });

    it('Evoca Immondo ha la nota sulla divinità, Evoca Elementale la scelta dell\'elemento', () => {
        const cleric = recalculateCharacter(initializeSpellcastingForClass({ ...createEmptyCharacter(), classId: getClassIdByName('Cleric')!, level: 9, equipment: [scroll('Summon Fiend', {}, '5th')] } as Character));
        expect(picker(cleric)).toContain('La tua divinità può limitare i tipi di creatura ammessi');
        expect(picker(druid(scroll('Summon Elemental', {}, '2nd')))).toContain('<span>Elemento</span>');
        // i Frammenti hanno l'elemento fisso: nessun menu
        expect(picker(fighter(fragment()))).not.toContain('<span>Elemento</span>');
    });
});

describe('l\'oggetto sparisce mentre la creatura si carica', () => {
    it('niente creatura, e il selettore dice che l\'oggetto non c\'è più, non che la creatura non si carica', async () => {
        const c = druid(scroll('Summon Animal'));
        const [source] = getActiveExtraSummonSources(c);
        const error = await summon({ ...c, equipment: [] }, source).then(() => undefined, (e: unknown) => e);
        expect([summonConfirmFailure(error), summonConfirmFailure(new Error('network'))]).toEqual(['item-gone', true]);
        const footer = (language: 'it' | 'en') => {
            vi.stubGlobal('localStorage', { getItem: () => language, setItem: () => undefined });
            return renderToStaticMarkup(<LanguageProvider><SummonPickerContent entries={index} confirmFailed="item-gone" onConfirm={() => undefined} onClose={() => undefined} /></LanguageProvider>);
        };
        expect(footer('it')).toContain('role="alert">L&#x27;oggetto non è più disponibile.</span>');
        expect(footer('en')).toContain('role="alert">The item is no longer available.</span>');
    });

    it('anche la Freccia Vipera, che non ha una riga: quella scelta tolta nel frattempo non dà la creatura', async () => {
        const arrow = (instanceId: string): EquippedItem => ({ id: 'ilB279mxqXnlaSFj', instanceId, name: 'Viper Arrow', bulk: 0, quantity: 1 });
        const c = fighter(arrow('v'), arrow('w'));
        const [source] = getActiveExtraSummonSources(c);
        // la freccia scelta non c'è più, l'altra sì: niente creatura, e l'altra resta
        const error = await summon({ ...c, equipment: [arrow('w')] }, source).then(() => undefined, (e: unknown) => e);
        expect(summonConfirmFailure(error)).toBe('item-gone');
        const after = await summon(c, source);
        expect([getSummons(after).length, after.equipment.map(e => e.instanceId)]).toEqual([1, ['w']]);
    });
});

describe('la fonte da oggetto sparisce mentre la creatura si carica: ogni tipo di fonte', () => {
    /** Clic su «Evoca» con `before`; quando la creatura arriva il personaggio è `after`. Dà le creature evocate, o il motivo del rifiuto */
    const arrive = (before: Character, after: Character, choice: SummonPickChoice, rowStillThere?: (c: Character) => boolean) => {
        let current = before;
        const pending = summonOntoCurrentCharacter(() => current, choice, rowStillThere);
        current = after;
        return pending.then(c => getSummons(c).length, summonConfirmFailure);
    };
    const held = (name: string, extra: Partial<EquippedItem> = {}): EquippedItem =>
        ({ id: gear(name).id, instanceId: 'x', name, bulk: 0, quantity: 1, ...extra }) as EquippedItem;
    const sword = () => held('Longsword', { instanceId: 'host', wielded: { hands: 1 } } as Partial<EquippedItem>);
    const caster = (className: 'Wizard' | 'Druid', level: number, ...equipment: EquippedItem[]): Character =>
        recalculateCharacter(initializeSpellcastingForClass({ ...createEmptyCharacter(), classId: getClassIdByName(className)!, level, equipment } as Character));
    /** Tolto tutto tranne l'arma che fa da ospite */
    const gone = (c: Character): Character => recalculateCharacter({ ...c, equipment: c.equipment.filter(e => e.instanceId === 'host') });
    const fromSource = (source: SummonExtraSource): SummonPickChoice =>
        ({ entry: getSourceCandidates(source, index)[0], slug: source.sourceId, spellName: source.spell?.name ?? source.name, rank: source.castRank, source });
    const fromSpells = (slug: string, rank: number, element?: 'earth'): SummonPickChoice =>
        ({ entry: filterSummonCandidates(index, slug, rank, element ? { element } : {})[0], slug, spellName: slug, rank });
    const animal = () => spell('Summon Animal').id;
    const custom = (): EquippedItem => ({ ...createCustomEquippedItem({ ...emptyCustomItemForm(), name: 'Collana', grantedSpells: [{ spellId: animal(), rank: 3, frequency: 'once-per-day' }] }), worn: true });

    it.each<[string, () => Character]>([
        ['Bacchetta del Burattino di Cenere', () => caster('Wizard', 14, held('Wand of the Ash Puppet'))],
        ['Sigillo del Signore delle Bestie', () => caster('Druid', 5, sword(), held("Beastmaster's Sigil", { affixedTo: 'host' } as Partial<EquippedItem>))],
        ['Artiglio di Wyrm', () => caster('Wizard', 14, sword(), held('Wyrm Claw (Greater)', { affixedTo: 'host' } as Partial<EquippedItem>))],
        ['Sacco di Gatti', () => caster('Druid', 9, held('Bag of Cats'))],
        ['Stella Vuota', () => caster('Druid', 9, held('The Hollow Star'))],
        ['Gemma Elementale', () => caster('Druid', 10, held('Elemental Gem'))],
        ['Frammento Elementale', () => fighter(fragment())],
        ['Bulbo Spiritico', () => fighter(held('Spirit Bulb'))],
        ['pergamena', () => druid(scroll('Summon Animal'))],
    ])('%s: tolto l\'oggetto non arriva la creatura', async (_name, build) => {
        const c = build();
        const sources = getActiveExtraSummonSources(c);
        expect(sources).toHaveLength(1);
        const choice = fromSource(sources[0]);
        expect([await arrive(c, c, choice), await arrive(c, gone(c), choice)]).toEqual([1, 'item-gone']);
    });

    it.each<[string, () => Character, () => SummonPickChoice]>([
        ['bacchetta magica', () => druid(wand('Summon Animal')), () => fromSpells('summon-animal', 1)],
        ['oggetto con incantesimi (Artifex Telluria)', () => caster('Wizard', 20, held('Artifex Telluria (Lesser)')), () => fromSpells('summon-elemental', 7, 'earth')],
        ['oggetto personalizzato', () => druid(custom()), () => fromSpells('summon-animal', 3)],
    ])('tra gli «Incantesimi», %s: tolto l\'oggetto non arriva la creatura', async (_name, build, pick) => {
        const c = build();
        expect(getSummonSpellSources(c)).toHaveLength(1);
        expect([await arrive(c, c, pick()), await arrive(c, gone(c), pick())]).toEqual([1, 'item-gone']);
    });

    it('il Sigillo spostato sull\'armatura non dà più il lupo dell\'arma', async () => {
        const armor = getArmor().find(a => a.name === 'Leather Armor')!;
        const wear = (c: Character): Character => ({ ...c, equippedArmor: armor.id, equippedArmorInstanceId: 'worn' });
        const sigil = (affixedTo: string) => held("Beastmaster's Sigil", { affixedTo } as Partial<EquippedItem>);
        const c = wear(caster('Druid', 5, sword(), { id: armor.id, instanceId: 'worn', name: armor.name, bulk: 1, quantity: 1 } as EquippedItem, sigil('host')));
        const moved = { ...c, equipment: c.equipment.map(e => (e.instanceId === 'x' ? sigil('worn') : e)) };
        expect(await arrive(c, moved, fromSource(getActiveExtraSummonSources(c)[0]))).toBe('item-gone');
    });

    it('non si blocca ciò che c\'è ancora: un altro oggetto tolto, l\'uso speso nel frattempo, la bacchetta rotta dal sovraccarico', async () => {
        const c = caster('Wizard', 14, sword(), held('Wand of the Ash Puppet'), wand('Summon Animal'));
        const without = (id: string) => ({ ...c, equipment: c.equipment.filter(e => e.instanceId !== id) });
        const use = (x: Character, key: string) => {
            const row = getItemGrantedSpellEntries(x).find(e => e.castItemKey === key)!;
            return spendItemGrantedSpell(x, key, row.spellId);
        };
        const ashChoice = fromSource(getActiveExtraSummonSources(c)[0]);
        for (const [source, choice] of [['x', ashChoice], ['wand', fromSpells('summon-animal', 1)]] as const) {
            const spent = use(c, source);
            const overcharged = recordWandFlatCheck(overchargeWand(spent, source).character, source, 'failure');
            expect([source, await arrive(c, without('host'), choice), await arrive(c, spent, choice), await arrive(c, overcharged, choice)]).toEqual([source, 1, 1, 1]);
        }
    });

    it('un incantesimo di classe non è un oggetto: né con la bacchetta tolta, né con lo slot speso nel frattempo', async () => {
        const base = druid(wand('Summon Animal'));
        const prepare = (c: Character, expended = false): Character =>
            ({ ...c, spellcasting: { ...c.spellcasting!, preparedSlots: { 1: [{ spellId: animal(), expended }] } } });
        const c = prepare(base);
        const choice = fromSpells('summon-animal', 1);
        expect(await arrive(c, { ...c, equipment: [] }, choice)).toBe(1);
        const own = prepare(druid());
        expect(await arrive(own, prepare(own, true), choice)).toBe(1);
    });

    it('né il talento Famiglio Spaventoso né un innato proprio sono oggetti: non si bloccano', async () => {
        const familiar = { ...fighter(), level: 12, feats: [{ featId: 'fearsome-familiar', level: 12, source: 'class', slotType: 'class' }] } as Character;
        const [feat] = getActiveExtraSummonSources(familiar);
        const base = druid();
        const own = { spellId: animal(), uses: 1, maxUses: 1, source: 'Ancestry', heightenedRank: 3 };
        const innate = { ...base, spellcasting: { ...base.spellcasting!, innateSpells: [own] } } as Character;
        expect([
            await arrive(familiar, { ...familiar, feats: [] }, fromSource(feat)),
            await arrive(innate, base, fromSpells('summon-animal', 3)),
        ]).toEqual([1, 1]);
    });

    it('dalla riga di un bastone conta quel bastone, non un\'altra fonte dello stesso incantesimo', async () => {
        const c = prepareStaff(druid(staffItem(), wand('Summon Animal')), 'staff');
        const row = getStaffViews(c)[0].rows.find(r => r.spell.name === 'Summon Animal' && r.rank === 1)!;
        const stillThere = staffRowStillThere('staff', row.spellId, row.rank);
        const choice = fromSpells('summon-animal', 1);
        const drop = (id: string) => ({ ...c, equipment: c.equipment.filter(e => e.instanceId !== id) });
        expect([
            await arrive(c, drop('staff'), choice, stillThere),
            await arrive(c, drop('wand'), choice, stillThere),
            await arrive(c, spendStaffCast(c, 'staff', row.spellId, row.rank), choice, stillThere),
        ]).toEqual(['item-gone', 1, 1]);
    });

    it('dalla riga innata di un oggetto personalizzato conta quell\'oggetto', async () => {
        const c = druid(custom(), wand('Summon Animal'));
        const [row] = c.spellcasting!.innateSpells!;
        const stillThere = customItemRowStillThere(row.itemGrantKey!);
        const choice = fromSpells('summon-animal', 3);
        const keep = (id: string) => recalculateCharacter({ ...c, equipment: c.equipment.filter(e => e.instanceId === id) });
        expect([await arrive(c, keep('wand'), choice, stillThere), await arrive(c, spendCustomItemSpell(c, row.itemGrantKey!), choice, stillThere)]).toEqual(['item-gone', 1]);
    });
});

describe('oggetti con creature proprie: servono gli stessi requisiti della riga', () => {
    const ash = (instanceId: string, extra: Partial<EquippedItem> = {}): EquippedItem =>
        ({ id: gear('Wand of the Ash Puppet').id, instanceId, name: 'Wand of the Ash Puppet', bulk: 0, quantity: 1, ...extra }) as EquippedItem;

    it('due Bacchette del Burattino di Cenere: chi ne inganna una evoca con quella', () => {
        const c = rogue(ash('a'), ash('b', { trick: { ready: true } } as Partial<EquippedItem>));
        expect(getActiveExtraSummonSources(c).map(s => s.key)).toEqual(['item:wand-of-the-ash-puppet:b']);
    });

    const wizard = (...equipment: EquippedItem[]) =>
        recalculateCharacter(initializeSpellcastingForClass({ ...createEmptyCharacter(), classId: getClassIdByName('Wizard')!, level: 14, equipment } as Character));
    const keys = (c: Character) => getActiveExtraSummonSources(c).map(s => s.key);

    it('Bacchetta rotta o distrutta (senza il sovraccarico di oggi): non evoca nessuno, e la copia sana non le presta la riga', () => {
        for (const state of [{ broken: true }, { destroyed: true }]) {
            const broken = ash('a', { wand: state });
            expect([keys(wizard(broken)), keys(fighter(broken)), hasCompanionSource(fighter(broken))]).toEqual([[], [], false]);
            expect(keys(wizard(broken, ash('b')))).toEqual(['item:wand-of-the-ash-puppet:b']);
        }
    });

    it('Bacchetta rotta dal sovraccarico: la creatura di quel lancio fino al riposo, per chi può lanciarla', () => {
        const c = wizard(ash('a'));
        const [row] = getItemGrantedSpellEntries(c);
        const over = overchargeWand(spendItemGrantedSpell(c, 'a', row.spellId), 'a').character;
        for (const outcome of ['success', 'failure'] as const) {
            const after = recordWandFlatCheck(over, 'a', outcome);
            expect([outcome, keys(after)]).toEqual([outcome, ['item:wand-of-the-ash-puppet:a']]);
            expect([outcome, keys(resetItemGrantedSpellsOnRest(after))]).toEqual([outcome, []]);
        }
        const spent = { wand: { overcharged: true, broken: true } };
        // il ladro la usa solo finché dura il successo di Ingannare
        expect(keys(rogue(ash('a', { ...spent, trick: { ready: true } } as Partial<EquippedItem>)))).toEqual(['item:wand-of-the-ash-puppet:a']);
        expect([keys(rogue(ash('a', spent))), keys(fighter(ash('a', spent)))]).toEqual([[], []]);
    });

    it('due Sigilli (arma e armatura): per chi non è incantatore nemmeno il secondo, che non ha righe sue', () => {
        const sword = { id: gear('Longsword').id, instanceId: 'host', name: 'Longsword', bulk: 1, quantity: 1, wielded: { hands: 1 } } as EquippedItem;
        const armor = getArmor().find(a => a.name === 'Leather Armor')!;
        const worn = { id: armor.id, instanceId: 'worn', name: armor.name, bulk: 1, quantity: 1 } as EquippedItem;
        const sigil = (instanceId: string, affixedTo: string) =>
            ({ id: gear("Beastmaster's Sigil").id, instanceId, name: "Beastmaster's Sigil", bulk: 0, quantity: 1, affixedTo }) as EquippedItem;
        const items = [sword, worn, sigil('s1', 'host'), sigil('s2', 'worn')];
        const wear = (c: Character): Character => ({ ...c, equippedArmor: armor.id, equippedArmorInstanceId: 'worn' });
        expect(getActiveExtraSummonSources(wear(druid(...items)))).toHaveLength(2);
        expect(getActiveExtraSummonSources(wear(fighter(...items)))).toEqual([]);
    });

    it('il Sigillo del Signore delle Bestie non evoca per chi non è incantatore', () => {
        const sword = { id: gear('Longsword').id, instanceId: 'host', name: 'Longsword', bulk: 1, quantity: 1, wielded: { hands: 1 } } as EquippedItem;
        const sigil = { id: gear("Beastmaster's Sigil").id, instanceId: 'sigil', name: "Beastmaster's Sigil", bulk: 0, quantity: 1, affixedTo: 'host' } as EquippedItem;
        expect(getActiveExtraSummonSources(druid(sword, sigil))).toHaveLength(1);
        expect(getActiveExtraSummonSources(fighter(sword, sigil))).toEqual([]);
    });
});

describe('Artiglio di Wyrm e un Evoca Drago che si ha già da sé', () => {
    const withClaw = (className: 'Wizard' | 'Sorcerer'): Character => {
        const sword = { id: gear('Longsword').id, instanceId: 'host', name: 'Longsword', bulk: 1, quantity: 1, wielded: { hands: 1 } } as EquippedItem;
        const claw = { id: gear('Wyrm Claw').id, instanceId: 'claw', name: 'Wyrm Claw', bulk: 0, quantity: 1, affixedTo: 'host' } as EquippedItem;
        const c = recalculateCharacter(initializeSpellcastingForClass({ ...createEmptyCharacter(), classId: getClassIdByName(className)!, level: 9, equipment: [sword, claw] } as Character));
        const id = spell('Summon Dragon').id;
        const casting = c.spellcasting!;
        return recalculateCharacter({ ...c, spellcasting: { ...casting, knownSpells: [...casting.knownSpells, id], preparedSlots: className === 'Wizard' ? { 5: [{ spellId: id }] } : casting.preparedSlots } });
    };

    it.each([['Wizard', 'prepared'], ['Sorcerer', 'repertoire']] as const)('%s: l\'oggetto restringe solo il suo lancio, l\'incantesimo di classe resta tra gli «Incantesimi»', (className, origin) => {
        // due ricalcoli: l'oggetto non deve segnarsi come suo l'incantesimo di classe
        const c = recalculateCharacter(withClaw(className));
        expect(getSummonSpellSources(c).map(s => [s.slug, s.origin, s.ranks])).toEqual([['summon-dragon', origin, [5]]]);
        expect(getActiveExtraSummonSources(c).map(s => s.name)).toEqual(['Wyrm Claw']);
        vi.stubGlobal('localStorage', { getItem: () => 'en', setItem: () => undefined });
        const html = renderToStaticMarkup(<LanguageProvider><SummonPickerContent entries={index} spellSources={getSummonSpellSources(c)}
            extraSources={getActiveExtraSummonSources(c)} onConfirm={() => undefined} onClose={() => undefined} /></LanguageProvider>);
        expect(html).toContain('<option value="" selected="">Spells</option>');
        expect(html).toContain('<option value="summon-dragon" selected="">Summon Dragon</option>');
        expect(Number(/Creatures: (\d+)/.exec(html)![1])).toBeGreaterThan(0);
    });
});

describe('bastone con un incantesimo di evocazione', () => {
    const markup = (c: Character) => {
        vi.stubGlobal('localStorage', { getItem: () => 'it', setItem: () => undefined });
        return renderToStaticMarkup(<LanguageProvider><DiceRollerProvider>
            <StaffSection character={c} onCharacterUpdate={() => undefined} keyMod={0} variantActions={{}} onVariantActionsChange={() => undefined}
                getHeightenedDisplay={s => s} spellDamageDisplay={() => ''} spellNeedsRoll={() => false} onViewSpellDetails={() => undefined} openDiceBoxForSpellAs={() => undefined} />
        </DiceRollerProvider></LanguageProvider>);
    };

    it('«Evoca…» resta anche a cariche finite; chi non può lanciare dal bastone non l\'ha', () => {
        // non preparato non lo lancia nessuno
        expect(markup(druid(staffItem()))).not.toContain('data-testid="staff-summon"');
        const prepared = prepareStaff(druid(staffItem()), 'staff');
        expect(markup(prepared)).toContain('data-testid="staff-summon"');
        let spent = prepared;
        for (let i = 0; i < 10; i++) {
            const row = getStaffViews(spent)[0].rows.find(r => r.spell.name === 'Summon Animal' && r.canCast);
            if (row) spent = spendStaffCast(spent, 'staff', row.spellId, row.rank);
        }
        expect(markup(spent)).toContain('data-testid="staff-summon"');
        expect(markup(fighter(staffItem()))).not.toContain('data-testid="staff-summon"');
    });
});
