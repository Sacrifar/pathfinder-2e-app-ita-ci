import { beforeAll, describe, expect, it } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character, CharacterFeat } from '../types/character';
import { ancestries, backgrounds } from '../data';
import { loadContentTranslations } from '../data/i18n';
import { getBackgrounds, getFeatById, getHeritages } from '../data/pf2e-loader';
import { recalculateCharacter } from './characterRecalculator';
import { prepareStoredCharacter } from './prepareStoredCharacter';
import { applyAncestrySelection, applyBackgroundSelection } from './characterSelections';
import { getOriginChoices } from './originGrants';
import { isRepeatableFeat } from './featAvailability';
import { hasOnlyGrantedCopies, withoutRemovedFeat } from './backgroundItemFeats';
import { listOptionalRollModifiers } from './situationalEffects';
import { applyArmedModifiers, clearArmedModifiers, setArmedModifier } from './optionalRollStore';
import { getLanguageChoices } from './recalcMovementSenses';
import { buildLevelSections } from '../components/desktop/levelSections';

/* QA E1-4, M: un Dendrologo restava senza «Esperienza del Terreno» se il talento c'era già da un'altra fonte. Il talento è ripetibile
 * («più volte, con un terreno diverso»): ogni fonte dà la sua copia, e cambiando una fonte se ne va solo la sua. */
beforeAll(async () => { await loadContentTranslations(); }, 60000);

const ancestry = (name: string) => ancestries.find(a => a.name === name)!.id;
const backgroundId = (name: string) => backgrounds.find(b => b.name === name)!.id;
const sheet = (name = 'Human', extra: Partial<Character> = {}) => recalculateCharacter({ ...createEmptyCharacter(), level: 1, ancestryId: ancestry(name), ...extra } as Character);
/** Come la pagina della scheda (handleSelectHeritage) */
const heritage = (character: Character, name: string) => recalculateCharacter({
    ...character, heritageId: getHeritages().find(h => h.name === name)!.id, heritageSkillChoice: undefined, heritageGrantPicks: undefined, heritageChoices: undefined,
});
const background = (character: Character, name: string) => applyBackgroundSelection(character, backgroundId(name), undefined, undefined)!;
const slugOf = (f: CharacterFeat) => getFeatById(f.featId)?.id ?? f.featId;
/** Le copie di un talento come «scelta@fonte», in ordine alfabetico */
const copies = (character: Character, featId: string) => character.feats.filter(f => slugOf(f) === featId)
    .map(f => `${f.choices?.[0] ?? '-'}@${f.grantedBy ? f.grantedBy.split(':')[0] : f.source}`).sort();
const terrains = (character: Character) => copies(character, 'terrain-expertise');

describe('la sequenza del QA: Dendrologo, Orco delle Profondità, Pagliaccio', () => {
    const a = () => background(sheet('Dwarf'), 'Dendrologist');
    const b = () => heritage(applyAncestrySelection(a(), ancestry('Orc')), 'Deep Orc');
    const c1 = () => background(b(), 'Clown');
    const c2 = () => background(c1(), 'Dendrologist');
    const c3 = () => applyAncestrySelection(c2(), ancestry('Dwarf'));

    it.each([
        ['A: Nano Dendrologo', a, ['forest@bonus']],
        ['B: Orco delle Profondità', b, ['forest@bonus', 'underground@heritage-grant']],
        ['C1: Pagliaccio', c1, ['underground@heritage-grant']],
        ['C2: di nuovo Dendrologo', c2, ['forest@bonus', 'underground@heritage-grant']],
        ['C3: di nuovo Nano', c3, ['forest@bonus']],
    ] as const)('%s', (_step, build, expected) => {
        const character = build();
        expect(terrains(character)).toEqual(expected);
        expect(terrains(recalculateCharacter(character))).toEqual(expected);
    });

    it.each([['C2', ['underground@heritage-grant'], ['forest@bonus', 'underground@heritage-grant']], ['C3', [], ['forest@bonus']]] as const)(
        'una scheda già salvata nello stato %s si ripara al caricamento', (step, broken, repaired) => {
            const good = step === 'C2' ? c2() : c3();
            const saved = JSON.parse(JSON.stringify({ ...good, feats: good.feats.filter(f => !(slugOf(f) === 'terrain-expertise' && !f.grantedBy)) })) as Character;
            expect(terrains(saved)).toEqual(broken);
            expect(terrains(prepareStoredCharacter(saved))).toEqual(repaired);
        });
});

describe('talento ripetibile dato dal background quando c’è già', () => {
    it.each([['Driver', 'assurance'], ['Printer', 'multilingual'], ['Miner', 'terrain-expertise']])('%s: %s si aggiunge a quello preso in un posto di talento', (name, featId) => {
        const taken: CharacterFeat = { featId, level: 2, source: 'class', slotType: 'skill' };
        const character = background(sheet('Human', { level: 2, feats: [taken] }), name);
        expect(character.feats.filter(f => slugOf(f) === featId).map(f => `${f.level}@${f.source}`).sort()).toEqual(['1@bonus', '2@class']);
        expect(recalculateCharacter(character).feats.filter(f => slugOf(f) === featId)).toHaveLength(2);
    });

    it('due origini che fissano lo stesso terreno: restano due voci, una per fonte', () => {
        const delver = backgroundId('Dedicated Delver');
        const survival = getOriginChoices('background', delver).find(c => c.flag === 'dedicatedDiver')!.options.find(o => o.value.includes('"survival"'))!.value;
        const character = recalculateCharacter({ ...heritage(background(sheet('Orc'), 'Dedicated Delver'), 'Deep Orc'), backgroundChoices: { dedicatedDiver: survival } });
        expect(terrains(character)).toEqual(['underground@background-grant', 'underground@heritage-grant']);
        // sul percorso del tiro, con tutte le righe spuntate il bonus di circostanza vale una volta sola
        const rows = listOptionalRollModifiers(character, {}).filter(m => m.conditions.includes('terrain:underground'));
        expect(rows).toHaveLength(2);
        clearArmedModifiers();
        rows.forEach(row => setArmedModifier(row, true));
        expect(applyArmedModifiers('skill-survival', 5).modifier).toBe(6);
        clearArmedModifiers();
    });

    it('Multilinguismo due volte (dal background e da un posto di talento): le lingue in più si contano due volte', () => {
        const slots = (character: Character) => getLanguageChoices(character, character.level).totalSlots;
        const none = sheet('Human', { level: 2 });
        const one = background(none, 'Printer');
        const two = recalculateCharacter({ ...one, feats: [...one.feats, { featId: 'multilingual', level: 2, source: 'class', slotType: 'skill' } as CharacterFeat] });
        expect(slots(one) - slots(none)).toBeGreaterThan(0);
        expect(slots(two) - slots(one)).toBe(slots(one) - slots(none));
    });

    // Lotto 1J: la copia del giocatore copre la concessione solo se e' gia' attiva al 1° livello, il livello del background.
    // Attesa rovesciata (prima: preso al 2° bloccava il background): docs/report/fix-1j-concessioni.md, «Decisione che cambia M»
    it('un talento non ripetibile già posseduto al 1° non si raddoppia, e torna quando l’altra copia se ne va', () => {
        const taken: CharacterFeat = { featId: 'quick-coercion', level: 1, source: 'class', slotType: 'skill' };
        const character = background(sheet('Human', { level: 2, feats: [taken] }), 'Guard');
        expect(copies(character, 'quick-coercion')).toEqual(['-@class']);
        const without = recalculateCharacter({ ...character, feats: character.feats.filter(f => f.source !== 'class') });
        expect(copies(without, 'quick-coercion')).toEqual(['-@bonus']);
    });

    it('preso più in alto non blocca il background: la copia del giocatore resta accanto a quella del 1°', () => {
        const taken: CharacterFeat = { featId: 'quick-coercion', level: 2, source: 'class', slotType: 'skill' };
        const character = background(sheet('Human', { level: 2, feats: [taken] }), 'Guard');
        expect(copies(character, 'quick-coercion')).toEqual(['-@bonus', '-@class']);
    });

    it('cambiando background non si tocca la copia concessa da un’altra fonte', () => {
        const miner = background(sheet(), 'Miner');
        const other: CharacterFeat = { featId: 'terrain-expertise', level: 1, source: 'bonus', slotType: 'skill', grantedBy: 'kineticist-junction-1', choices: ['desert'], choiceMap: { terrain: 'desert' } };
        const changed = background({ ...miner, feats: [...miner.feats, other] }, 'Farmhand');
        expect(changed.feats.filter(f => slugOf(f) === 'terrain-expertise')).toEqual([other]);
    });

    it('la scelta fatta dal giocatore sul talento del background resta, anche cambiando stirpe e retaggio', () => {
        const miner = background(sheet('Dwarf'), 'Miner');
        const picked = recalculateCharacter({ ...miner, feats: miner.feats.map(f => ({ ...f, choices: ['mountain'], choiceMap: { terrain: 'mountain' } })) });
        const orc = heritage(applyAncestrySelection(picked, ancestry('Orc')), 'Deep Orc');
        expect(terrains(orc)).toEqual(['mountain@bonus', 'underground@heritage-grant']);
        expect(terrains(applyAncestrySelection(orc, ancestry('Dwarf')))).toEqual(['mountain@bonus']);
    });

    it('Returned: la Conoscenza Aggiuntiva del background parte dalla sua Conoscenza', () => {
        const returned = backgrounds.find(b => b.name === 'Returned')!;
        const entry = background(sheet(), 'Returned').feats.find(f => slugOf(f) === 'additional-lore')!;
        expect(entry.choices).toEqual([returned.loreOptions![0]]);
    });

    it('guardia: nessun talento ripetibile è concesso in base all’abilità scelta (quella concessione salta se il talento c’è già)', () => {
        const repeatable = getBackgrounds().flatMap(b => Object.values(b.skillFeatGrants ?? {}).filter(f => { const feat = getFeatById(f); return !!feat && isRepeatableFeat(feat); }).map(f => `${b.name}: ${f}`));
        expect(repeatable).toEqual([]);
    });
});

describe('«Rimuovi» con più copie dello stesso talento', () => {
    const feat = (id: string) => getFeatById(id)!;
    const slot: CharacterFeat = { featId: 'terrain-expertise', level: 2, source: 'class', slotType: 'skill', choices: ['desert'], choiceMap: { terrain: 'desert' } };
    const miner = () => {
        const own = background(sheet('Human', { level: 2 }), 'Miner');
        return recalculateCharacter({ ...own, feats: own.feats.map(f => ({ ...f, choices: ['mountain'], choiceMap: { terrain: 'mountain' } })) });
    };
    const both = () => recalculateCharacter({ ...miner(), feats: [...miner().feats, slot] });

    it('si offre solo se c’è una copia presa dal giocatore', () => {
        expect(hasOnlyGrantedCopies(miner(), feat('terrain-expertise'))).toBe(true);
        expect(hasOnlyGrantedCopies(both(), feat('terrain-expertise'))).toBe(false);
        expect(hasOnlyGrantedCopies(heritage(sheet('Orc'), 'Deep Orc'), feat('terrain-expertise'))).toBe(true);
        // concessa dalle regole del background e dall'abilità scelta nel background: tornano anche queste
        expect(hasOnlyGrantedCopies(background(sheet(), 'Farmhand'), feat('assurance'))).toBe(true);
        expect(hasOnlyGrantedCopies(background(sheet(), 'Martial Disciple'), feat('cat-fall'))).toBe(false); // nessuna copia: nessuna abilità scelta
        const disciple = recalculateCharacter({ ...background(sheet(), 'Martial Disciple'), backgroundSkillChoice: 'acrobatics' });
        expect(hasOnlyGrantedCopies(disciple, feat('cat-fall'))).toBe(true);
        expect(hasOnlyGrantedCopies(sheet(), feat('terrain-expertise'))).toBe(false);
    });

    it.each([['dal posto di talento', 'slot'], ['senza un posto', 'none']])('rimosso %s: se ne va la copia del giocatore, quella del background resta con la sua scelta', (_where, from) => {
        const character = both();
        const index = from === 'slot' ? character.feats.findIndex(f => f.source === 'class' && slugOf(f) === 'terrain-expertise') : -1;
        const removed = recalculateCharacter({ ...character, feats: withoutRemovedFeat(character, 'terrain-expertise', feat('terrain-expertise'), index) });
        expect(terrains(removed)).toEqual(['mountain@bonus']);
    });
});

describe('piano dei livelli: ogni concessione ha la sua riga', () => {
    const rows = (character: Character) => buildLevelSections({
        character, t: (key: string) => key, language: 'en', getName: (entity: { name: string }) => entity.name, choiceSummary: () => '',
        ancestryName: '', className: '', secondaryClassName: null, backgroundName: '', heritageName: '',
        selectedAncestry: ancestries.find(a => a.id === character.ancestryId), selectedBackground: backgrounds.find(b => b.id === character.backgroundId),
        selectedClass: undefined, onOpenSelection: () => {}, openChoiceModal: () => {},
    }).find(s => s.level === 1)!.choices;
    const terrainRows = (character: Character) => rows(character).filter(r => {
        const entry = r.featEntryIndex === undefined ? undefined : character.feats[r.featEntryIndex];
        return !!entry && slugOf(entry) === 'terrain-expertise';
    });

    it('Orco delle Profondità + Dendrologo: due righe, una per copia, con id diversi', () => {
        const character = heritage(background(sheet('Orc'), 'Dendrologist'), 'Deep Orc');
        const found = terrainRows(character);
        expect(found.map(r => character.feats[r.featEntryIndex!].choices?.[0]).sort()).toEqual(['forest', 'underground']);
        expect(new Set(rows(character).map(r => r.id)).size).toBe(rows(character).length);
    });

    it('Orco delle Profondità + Nobile Brevico che ottiene Esperienza del Terreno: due concessioni, id diversi', () => {
        const noble = backgroundId('Brevic Noble');
        const withTerrain = getOriginChoices('background', noble).flatMap(choice => choice.options.map(o => ({ [choice.flag]: o.value })))
            .map(picks => recalculateCharacter({ ...heritage(background(sheet('Orc'), 'Brevic Noble'), 'Deep Orc'), backgroundChoices: picks }))
            .find(c => c.feats.filter(f => slugOf(f) === 'terrain-expertise').length === 2)!;
        expect(withTerrain, 'una scelta del Nobile Brevico dà Esperienza del Terreno').toBeTruthy();
        expect(terrainRows(withTerrain)).toHaveLength(2);
        expect(new Set(rows(withTerrain).map(r => r.id)).size).toBe(rows(withTerrain).length);
    });
});
