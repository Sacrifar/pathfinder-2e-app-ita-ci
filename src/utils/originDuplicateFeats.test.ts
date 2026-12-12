import { beforeAll, describe, expect, it } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character, CharacterFeat } from '../types/character';
import { ancestries, backgrounds, classes, heritages } from '../data';
import { loadContentTranslations } from '../data/i18n';
import { getFeatById, getHeritages } from '../data/pf2e-loader';
import { getClassIdByName } from '../data/classMetadata';
import { it as itDict } from '../i18n/it';
import { en as enDict } from '../i18n/en';
import { buildLevelSections } from '../components/desktop/levelSections';
import { recalculateCharacter } from './characterRecalculator';
import { applyBackgroundSelection } from './characterSelections';
import { getEffectiveFeats } from './featSlotUsage';
import { getActiveRules } from './activeRules';
import { getAdoptedAncestrySlugs } from './originGrants';
import { prepareStoredCharacter } from './prepareStoredCharacter';
import { getFeatsByLevel } from './printLevels';

/* Lotto 1J: un talento non ripetibile dato da piu' fonti. Regola (la stessa di ensureGrantedFeats): una copia presa dal giocatore
 * copre la concessione dell'origine solo se e' gia' attiva al 1° livello; presa piu' in alto resta, con l'avviso, e l'origine da'
 * il talento al 1°. Fra origini resta una voce sola, in qualsiasi ordine, e un effetto non si somma mai due volte. */
beforeAll(async () => { await loadContentTranslations(); }, 60000);

const ancestry = (name: string) => ancestries.find(a => a.name === name)!.id;
const heritageId = (name: string) => getHeritages().find(h => h.name === name)!.id;
const sheet = (ancestryName: string, level: number, feats: CharacterFeat[] = [], extra: Partial<Character> = {}) =>
    recalculateCharacter({ ...createEmptyCharacter(), level, classId: getClassIdByName('Fighter'), ancestryId: ancestry(ancestryName), feats, ...extra } as Character);
const withHeritage = (c: Character, name: string | undefined) => recalculateCharacter({ ...c, heritageId: name ? heritageId(name) : undefined, heritageChoices: undefined });
const withBackground = (c: Character, name: string, skill?: string) => applyBackgroundSelection(c, backgrounds.find(b => b.name === name)!.id, undefined, skill)!;
const localized = (e: { name: string; nameIt?: string } | undefined, language: 'it' | 'en') => (language === 'it' ? e?.nameIt || e?.name : e?.name) ?? '';
const idOf =(f: CharacterFeat) => getFeatById(f.featId)?.id ?? f.featId;
const where = (f: CharacterFeat) => `${f.level}@${f.grantedBy ? f.grantedBy.split(':')[0] : f.source}`;
const copies = (c: Character, featId: string) => c.feats.filter(f => idOf(f) === featId).map(where).sort();
const own = (featId: string, level: number, rawId = true): CharacterFeat => {
    const feat = getFeatById(featId)!;
    return { featId: rawId ? feat.rawId! : feat.id, level, source: 'general', slotType: 'general' } as CharacterFeat;
};

describe('copia presa dal giocatore e concessione dell’origine', () => {
    it.each([['rawId', true], ['slug', false]] as const)('sopra il 1° non blocca la concessione al 1° (retaggio, %s)', (_label, raw) => {
        const character = withHeritage(sheet('Human', 1, [own('fleet', 3, raw)]), 'Ambitious Human');
        expect(copies(character, 'fleet')).toEqual(['1@heritage-grant', '3@general']);
    });

    it('al 1° livello la copre: una voce sola', () => {
        const character = withHeritage(sheet('Human', 5, [own('fleet', 1)]), 'Ambitious Human');
        expect(copies(character, 'fleet')).toEqual(['1@general']);
    });

    it.each([['rawId', true], ['slug', false]] as const)('talento del background (%s): al 1° c’è anche con la copia al 2°', (_label, raw) => {
        const character = withBackground(sheet('Human', 1, [own('quick-coercion', 2, raw)]), 'Guard');
        expect(copies(character, 'quick-coercion')).toEqual(['1@bonus', '2@general']);
    });

    it('talento dato da una regola del background: la copia al 1° lo copre', () => {
        const character = withBackground(sheet('Human', 5, [own('toughness', 1)]), 'Shielded Fortune');
        expect(copies(character, 'toughness')).toEqual(['1@general']);
    });

    it.each([['rawId', true], ['slug', false]] as const)('talento dato dall’abilità del background (%s): la copia al 2° non lo blocca', (_label, raw) => {
        const character = withBackground(sheet('Human', 1, [own('cat-fall', 2, raw)]), 'Martial Disciple', 'acrobatics');
        expect(copies(character, 'cat-fall')).toEqual(['1@background-skill', '2@general']);
    });

    it('talento dato dall’abilità del background: la copia al 1° lo copre, anche salvata con l’_id', () => {
        const character = withBackground(sheet('Human', 5, [own('cat-fall', 1)]), 'Martial Disciple', 'acrobatics');
        expect(copies(character, 'cat-fall')).toEqual(['1@general']);
    });

    it('togliendo l’origine resta la copia del giocatore; rimettendola torna la concessione', () => {
        const doubled = withHeritage(sheet('Human', 5, [own('fleet', 3)]), 'Ambitious Human');
        const without = withHeritage(doubled, undefined);
        expect(copies(without, 'fleet')).toEqual(['3@general']);
        expect(copies(withHeritage(without, 'Ambitious Human'), 'fleet')).toEqual(['1@heritage-grant', '3@general']);
    });
});

describe('gli effetti non si sommano due volte', () => {
    it('Veloce (Fleet): la Velocità cresce una volta sola', () => {
        const once = withHeritage(sheet('Human', 5), 'Ambitious Human');
        const twice = withHeritage(sheet('Human', 5, [own('fleet', 3)]), 'Ambitious Human');
        expect(twice.speed).toEqual(once.speed);
        expect(twice.speed.land).toBe(30);
        expect(getEffectiveFeats(twice).filter(f => idOf(f) === 'fleet')).toHaveLength(1);
    });

    it('anche le regole lette a schermo (pannello, tiri) vedono una copia sola', () => {
        const twice = withHeritage(sheet('Human', 5, [own('fleet', 3)]), 'Ambitious Human');
        expect(getActiveRules(twice).filter(r => r.source.kind === 'feat' && r.source.name === 'Fleet'))
            .toHaveLength(getFeatById('fleet')!.rules!.length);
    });

    it('talento con una scelta (Stirpe Adottiva): conta una stirpe sola; sotto il livello della copia a mano vale quella dell’origine', () => {
        const manual = { ...own('adopted-ancestry', 3), choices: ['elf'], choiceMap: { ancestry: 'elf' } };
        const doubled = withHeritage(sheet('Anadi', 5, [manual]), 'Adaptive Anadi');
        expect(copies(doubled, 'adopted-ancestry')).toEqual(['1@heritage-grant', '3@general']);
        // l'origine non ha ancora una scelta: vale quella fatta dal giocatore
        expect(getAdoptedAncestrySlugs(doubled)).toEqual(['elf']);
        const both = recalculateCharacter({ ...doubled, feats: doubled.feats.map(f => f.grantedBy?.startsWith('heritage-grant:') && idOf(f) === 'adopted-ancestry'
            ? { ...f, choices: ['orc'], choiceMap: { ancestry: 'orc' } } : f) });
        expect(getAdoptedAncestrySlugs(both)).toEqual(['orc']);
        expect(getAdoptedAncestrySlugs(recalculateCharacter({ ...both, level: 2 }))).toEqual(['orc']);
        // la voce del giocatore e la sua scelta restano salvate
        expect(both.feats.find(f => f.source === 'general')?.choices).toEqual(['elf']);
    });

    it('Robustezza: i PF crescono una volta sola', () => {
        const once = withHeritage(sheet('Automaton', 5), 'Defensive Automaton');
        const twice = withHeritage(sheet('Automaton', 5, [own('toughness', 3)]), 'Defensive Automaton');
        expect(twice.hitPoints.max).toBe(once.hitPoints.max);
    });
});

describe('background ed eredità con lo stesso talento', () => {
    const backgroundFirst = () => withHeritage(withBackground(sheet('Human', 5, [], { ancestryId: ancestry('Android') }), 'Artisan'), 'Artisan Android');
    const heritageFirst = () => withBackground(withHeritage(sheet('Android', 5), 'Artisan Android'), 'Artisan');

    it('i due ordini di scelta danno la stessa lista, con una voce sola, stabile al ricalcolo', () => {
        const a = backgroundFirst();
        const b = heritageFirst();
        expect(copies(a, 'specialty-crafting')).toEqual(['1@heritage-grant']);
        expect(copies(b, 'specialty-crafting')).toEqual(['1@heritage-grant']);
        expect(recalculateCharacter(a).feats).toEqual(a.feats);
    });

    it('la scelta fatta sulla voce del background passa alla voce che resta', () => {
        const first = withBackground(sheet('Android', 5), 'Artisan');
        const picked = recalculateCharacter({ ...first, feats: first.feats.map(f => idOf(f) === 'specialty-crafting' ? { ...f, choices: ['woodworking'], choiceMap: { specialty: 'woodworking' } } : f) });
        const both = withHeritage(picked, 'Artisan Android');
        expect(both.feats.filter(f => idOf(f) === 'specialty-crafting').map(f => f.choices?.[0])).toEqual(['woodworking']);
    });

    it('togliendo l’eredità il background ridà la sua copia', () => {
        expect(copies(withHeritage(heritageFirst(), undefined), 'specialty-crafting')).toEqual(['1@bonus']);
    });

    it('Nano dell’Incudine: le sue due copie restano due, anche con l’Artigiano, in entrambi gli ordini', () => {
        const a = withHeritage(withBackground(sheet('Dwarf', 5), 'Artisan'), 'Anvil Dwarf');
        const b = withBackground(withHeritage(sheet('Dwarf', 5), 'Anvil Dwarf'), 'Artisan');
        expect(copies(a, 'specialty-crafting')).toEqual(['1@heritage-grant', '1@heritage-grant']);
        expect(copies(b, 'specialty-crafting')).toEqual(['1@heritage-grant', '1@heritage-grant']);
        expect(getEffectiveFeats(a).filter(f => idOf(f) === 'specialty-crafting')).toHaveLength(2);
    });
});

describe('che cosa non si scarta, quale copia resta, e il livello', () => {
    it('un talento ripetibile non si scarta mai: contano tutte le copie, anche quella dell’origine', () => {
        const lore = { ...own('additional-lore', 2), choices: ['Warfare'], choiceMap: { lore: 'Warfare' } };
        const terrain = { ...own('terrain-expertise', 2), choices: ['forest'], choiceMap: { terrain: 'forest' } };
        const character = withBackground(sheet('Human', 5, [terrain, lore]), 'Miner');
        expect(copies(character, 'terrain-expertise')).toHaveLength(2);
        expect(getEffectiveFeats(character).filter(f => idOf(f) === 'terrain-expertise')).toHaveLength(2);
    });

    it('due scelte diverse: resta quella di livello più basso (l’origine, al 1°); una sola scelta fatta vince sul livello', () => {
        const lower: CharacterFeat = { featId: 'specialty-crafting', level: 1, source: 'heritage', slotType: 'ancestry', grantedBy: 'heritage-grant:x', choices: ['pottery'] };
        const higher: CharacterFeat = { ...own('specialty-crafting', 3), choices: ['woodworking'] };
        const blank: CharacterFeat = { ...lower, choices: undefined };
        const kept = (feats: CharacterFeat[]) => getEffectiveFeats({ level: 5, variantRules: {}, feats } as never).map(f => f.choices?.[0]);
        expect(kept([higher, lower])).toEqual(['pottery']);
        expect(kept([blank, higher])).toEqual(['woodworking']);
    });

    it('sotto il livello della copia a mano vale quella dell’origine; risalendo non si perde niente', () => {
        const high = withHeritage(sheet('Human', 5, [own('fleet', 3)]), 'Ambitious Human');
        const low = recalculateCharacter({ ...high, level: 2 });
        expect(copies(low, 'fleet')).toEqual(['1@heritage-grant', '3@general']);
        expect(getEffectiveFeats(low).filter(f => idOf(f) === 'fleet').map(where)).toEqual(['1@heritage-grant']);
        expect(low.speed.land).toBe(30);
        const back = recalculateCharacter({ ...low, level: 5 });
        expect(back.feats).toEqual(high.feats);
        expect(back.speed.land).toBe(30);
    });

    it('il file salvato (export JSON) tiene tutte le voci', () => {
        const character = withHeritage(sheet('Human', 5, [own('fleet', 3)]), 'Ambitious Human');
        const reloaded = prepareStoredCharacter(JSON.parse(JSON.stringify(character)) as Character);
        expect(copies(reloaded, 'fleet')).toEqual(['1@heritage-grant', '3@general']);
        expect(reloaded.speed.land).toBe(30);
    });

    it('la stampa elenca tutte e due le copie', () => {
        const character = withHeritage(sheet('Human', 5, [own('fleet', 3)]), 'Ambitious Human');
        const printed = JSON.stringify(getFeatsByLevel(character, 'en'));
        expect(printed.match(/Fleet/g)).toHaveLength(2);
    });

    // I moduli di classe concedono DENTRO il ricalcolo, che non vede le copie scartate: l'elenco non deve crescere a ogni giro
    describe.each([
        ['Warrior of Legend', () => ({ classId: getClassIdByName('Fighter'), fighterWarriorOfLegend: 'piercing' as const }) as Partial<Character>],
        ['Guerriero', () => ({ classId: getClassIdByName('Fighter') })],
        ['Custode', () => ({ classId: getClassIdByName('Guardian') })],
        ['Esemplare con lo Scudo', () => ({ classId: getClassIdByName('Exemplar') })],
        ['Comandante', () => ({ classId: getClassIdByName('Commander') })],
        ['Druido', () => ({ classId: getClassIdByName('Druid') })],
        ['Taumaturgo', () => ({ classId: getClassIdByName('Thaumaturge') })],
    ])('%s con un’origine che dà lo stesso talento', (_label, extra) => {
        // `choiceMap` lo scrive il ricalcolo successivo dalle `choices` (la stessa scelta scritta due volte, come nell'audit)
        const entries = (c: Character) => c.feats.map(({ choiceMap: _same, ...entry }) => entry);
        const settled = (c: Character) => {
            const twice = recalculateCharacter(recalculateCharacter(c));
            expect(entries(twice)).toEqual(entries(c));
            expect(recalculateCharacter(twice).feats).toEqual(twice.feats);
        };
        it.each([['Catfolk', 'Nine Lives Catfolk'], ['Orc', 'Hold-Scarred Orc']])('%s: %s e il background Returned, nei due ordini', (anc, heritageName) => {
            const base = () => sheet(anc, 10, [own('diehard', 7), own('shield-block', 3)], extra());
            const a = withBackground(withHeritage(base(), heritageName), 'Returned');
            const b = withHeritage(withBackground(base(), 'Returned'), heritageName);
            settled(a);
            settled(b);
            expect(copies(a, 'diehard')).toEqual(copies(b, 'diehard'));
            expect(a.generalStats?.dyingMax).toBe(b.generalStats?.dyingMax);
            expect(copies(a, 'diehard').length).toBeLessThanOrEqual(3);
        });
    });

    // Limite dichiarato nel report: la concessione di un talento (non di un'origine) non si ferma, e le due voci restano
    it('talento dato da un altro talento prima dell’origine: due voci, l’effetto una volta sola', () => {
        const granted: CharacterFeat = { featId: 'battle-medicine', level: 2, source: 'bonus', slotType: 'skill', grantedBy: 'medic-dedication' };
        const medic = own('medic-dedication', 2);
        const character = withBackground(sheet('Human', 5, [medic, granted]), 'Field Medic');
        expect(copies(character, 'battle-medicine')).toEqual(['1@bonus', '2@medic-dedication']);
        expect(getEffectiveFeats(character).filter(f => idOf(f) === 'battle-medicine')).toHaveLength(1);
    });
});

describe('piano dei livelli: avviso sulla riga della copia del giocatore', () => {
    const notes = (character: Character, language: 'it' | 'en') => {
        const dict: Record<string, string> = language === 'it' ? itDict : enDict;
        const index = character.feats.findIndex(f => !f.grantedBy && f.source === 'general');
        return buildLevelSections({
            character, t: ((key: string) => dict[key] ?? key) as never, language,
            getName: ((e: { name: string; nameIt?: string }) => (language === 'it' ? e.nameIt || e.name : e.name)) as never,
            choiceSummary: (() => '') as never, ancestryName: '', className: '', secondaryClassName: null,
            // come la scheda: i nomi nella lingua scelta
            backgroundName: localized(backgrounds.find(b => b.id === character.backgroundId), language),
            heritageName: localized(heritages.find(h => h.id === character.heritageId), language),
            selectedAncestry: ancestries.find(a => a.id === character.ancestryId), selectedBackground: backgrounds.find(b => b.id === character.backgroundId),
            selectedClass: classes.find(c => c.id === character.classId), onOpenSelection: () => undefined, openChoiceModal: () => undefined,
        }).flatMap(s => s.choices).filter(r => r.featEntryIndex === index).map(r => r.staleNote ?? '');
    };
    const slot = (featId: string, level: number): CharacterFeat => ({ ...own(featId, level), source: 'general' });

    it('nome dell’eredità, in italiano e in inglese, una nota sola', () => {
        const character = withHeritage(sheet('Human', 5, [slot('fleet', 3)]), 'Ambitious Human');
        const heritage = heritages.find(h => h.name === 'Ambitious Human')!;
        expect(notes(character, 'it')).toEqual([`Già concesso da «${heritage.nameIt}»: qui puoi sceglierne un altro.`]);
        expect(notes(character, 'en')).toEqual(['Already granted by “Ambitious Human”: you can choose another here.']);
    });

    it('nome del background', () => {
        const character = withBackground(sheet('Human', 5, [slot('toughness', 3)]), 'Shielded Fortune');
        const background = backgrounds.find(b => b.name === 'Shielded Fortune')!;
        expect(notes(character, 'it')).toEqual([`Già concesso da «${background.nameIt}»: qui puoi sceglierne un altro.`]);
    });

    it('classe e retaggio danno lo stesso talento: sulla riga c’è una nota sola, quella del retaggio', () => {
        // Il Custode ha Duro a Morire al 3° (Tough To Kill); il Catfolk Nove Vite lo ha dal retaggio, al 1°
        const character = withHeritage(sheet('Catfolk', 7, [slot('diehard', 7)], { classId: getClassIdByName('Guardian') }), 'Nine Lives Catfolk');
        expect(copies(character, 'diehard')).toEqual(['1@heritage-grant', '7@general']);
        const heritage = heritages.find(h => h.name === 'Nine Lives Catfolk')!;
        expect(notes(character, 'it')).toEqual([`Già concesso da «${heritage.nameIt}»: qui puoi sceglierne un altro.`]);
    });

    it('solo la classe lo concede: resta la nota di classe', () => {
        expect(notes(sheet('Human', 5, [slot('shield-block', 3)]), 'it')).toEqual([itDict['featChoice.alreadyFromClass']]);
    });

    it('senza l’origine non c’è nessuna nota', () => {
        expect(notes(sheet('Human', 5, [slot('fleet', 3)]), 'it')).toEqual(['']);
    });
});
