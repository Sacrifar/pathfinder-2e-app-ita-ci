import { beforeAll, describe, expect, it } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character, CharacterFeat } from '../types/character';
import { ancestries, backgrounds } from '../data';
import { loadContentTranslations } from '../data/i18n';
import { getFeatById, getFeats, getHeritages } from '../data/pf2e-loader';
import { it as italian } from '../i18n/it';
import { recalculateCharacter } from './characterRecalculator';
import { applyBackgroundSelection } from './characterSelections';
import { getFeatPlanChoices } from './featPlanChoices';
import { getFeatPlanChoicesCached } from './featPlanCache';
import { parseFeatChoices } from './featChoiceParsing';
import { isRepeatableFeat } from './featAvailability';
import { SAME_VALUE_ALLOWED } from './repeatableChoiceCopies';
import { buildLevelSections } from '../components/desktop/levelSections';

/* Revisione di #323, B1: «ogni volta scegli un terreno diverso». La copia scelta a mano non offre i valori che le altre copie dello
 * stesso talento ripetibile hanno già; un doppione già salvato si segnala «già scelto» e non si cancella. */
beforeAll(async () => { await loadContentTranslations(); }, 60000);

const t = (key: string) => (italian as Record<string, string>)[key] || key;
const getName = (entity: { name: string; nameIt?: string }) => entity.nameIt || entity.name;
const labels = { language: 'it' as const, t, getName };
const ancestry = (name: string) => ancestries.find(a => a.name === name)!.id;
const sheet = (name = 'Human', extra: Partial<Character> = {}) => recalculateCharacter({ ...createEmptyCharacter(), level: 8, ancestryId: ancestry(name), ...extra } as Character);
const background = (character: Character, name: string) => applyBackgroundSelection(character, backgrounds.find(b => b.name === name)!.id, undefined, undefined)!;
const hand = (featId: string, level = 2, extra: Partial<CharacterFeat> = {}): CharacterFeat => ({ featId, level, source: 'class', slotType: 'skill', ...extra });
const take = (character: Character, ...entries: CharacterFeat[]) => recalculateCharacter({ ...character, feats: [...character.feats, ...entries] });
const slugOf = (f: CharacterFeat) => getFeatById(f.featId)?.id ?? f.featId;
const indexOf = (character: Character, featId: string, level: number) => character.feats.findIndex(f => slugOf(f) === featId && f.level === level);
/** La riga del piano della copia presa al livello `level` */
const slot = (character: Character, featId: string, level = 2, which = 0) =>
    getFeatPlanChoices(character, labels).filter(s => s.parentId === `feat-${indexOf(character, featId, level)}`)[which]!;
const values = (s: ReturnType<typeof slot>) => s.options.map(o => o.value);
const choose = (character: Character, featId: string, level: number, value: string, which = 0) => slot(character, featId, level, which).select(character, value);
const terrainsOf = (character: Character) => character.feats.filter(f => slugOf(f) === 'terrain-expertise').map(f => f.choices?.[0] ?? '-').sort();
/** Le righe del piano (computer e telefono leggono le stesse) */
const planRow = (character: Character, id: string) => buildLevelSections({
    character, t, language: 'it', getName, choiceSummary: () => '',
    ancestryName: '', className: '', secondaryClassName: null, backgroundName: '', heritageName: '',
    selectedAncestry: ancestries.find(a => a.id === character.ancestryId), selectedBackground: backgrounds.find(b => b.id === character.backgroundId),
    selectedClass: undefined, onOpenSelection: () => {}, openChoiceModal: () => {},
}).flatMap(s => s.choices).find(c => c.id === id)!;

describe('prima il background, poi il talento', () => {
    it('Dendrologo (Foresta fissa): la copia scelta a mano non offre la Foresta', () => {
        const character = take(background(sheet(), 'Dendrologist'), hand('terrain-expertise'));
        const mine = slot(character, 'terrain-expertise');
        expect(values(mine)).not.toContain('forest');
        expect(values(mine)).toHaveLength(8);
        expect(mine.duplicate).toBeFalsy();
    });

    it('retaggio Orco delle Profondità (Sotterraneo fisso): la copia a mano non offre il Sotterraneo', () => {
        const orc = recalculateCharacter({ ...sheet('Orc'), heritageId: getHeritages().find(h => h.name === 'Deep Orc')!.id });
        const mine = slot(take(orc, hand('terrain-expertise')), 'terrain-expertise');
        expect(values(mine)).not.toContain('underground');
        expect(values(mine)).toHaveLength(8);
    });

    it('Minatore (terreno a scelta): ciò che si sceglie sulla copia del background sparisce dall’altra, e viceversa', () => {
        let character = take(background(sheet(), 'Miner'), hand('terrain-expertise'));
        character = choose(character, 'terrain-expertise', 1, 'desert');
        expect(values(slot(character, 'terrain-expertise'))).not.toContain('desert');
        character = choose(character, 'terrain-expertise', 2, 'arctic');
        const own = slot(character, 'terrain-expertise', 1);
        expect(values(own)).not.toContain('arctic');
        expect(values(own)).toContain('desert');
        expect(own.duplicate).toBeFalsy();
    });

    it('cancello del Legno (la Foresta non è scritta sulla voce): la copia a mano non la offre', () => {
        const junction = hand('terrain-expertise', 5, { source: 'bonus', grantedBy: 'kineticist-junction-5' });
        const character = take(sheet('Human', { kineticistJunctions: { 5: { choice: 'expand_the_portal', gateId: '8X8db58vKx21L0Dr' } } }), hand('terrain-expertise'), junction);
        expect(values(slot(character, 'terrain-expertise'))).not.toContain('forest');
        expect(values(slot(character, 'terrain-expertise'))).toHaveLength(8);
    });
});

describe('prima il talento, poi il background: il doppione salvato resta e si segnala', () => {
    const before = () => choose(take(sheet(), hand('terrain-expertise')), 'terrain-expertise', 2, 'forest');

    it('il piano in memoria si aggiorna quando arriva il Dendrologo', () => {
        const first = before();
        const id = slot(first, 'terrain-expertise').id;
        expect(getFeatPlanChoicesCached(first, labels).find(s => s.id === id)!.duplicate).toBeFalsy();
        const after = background(first, 'Dendrologist');
        const mine = getFeatPlanChoicesCached(after, labels).find(s => s.parentId === `feat-${indexOf(after, 'terrain-expertise', 2)}`)!;
        expect(mine.duplicate).toBe(true);
        // il valore salvato resta, ed è ancora tra le opzioni della sua riga
        expect(mine.value).toBe('forest');
        expect(values(mine)).toContain('forest');
        expect(terrainsOf(after)).toEqual(['forest', 'forest']);
        expect(terrainsOf(recalculateCharacter(after))).toEqual(['forest', 'forest']);
        expect(planRow(after, mine.id).staleNote).toBe(italian['featChoice.alreadyChosen']);
    });

    it('scegliendo un altro terreno l’avviso sparisce', () => {
        const changed = choose(background(before(), 'Dendrologist'), 'terrain-expertise', 2, 'swamp');
        const mine = slot(changed, 'terrain-expertise');
        expect(mine.duplicate).toBeFalsy();
        expect(values(mine)).not.toContain('forest');
        expect(terrainsOf(changed)).toEqual(['forest', 'swamp']);
        expect(planRow(changed, mine.id).staleNote).toBeUndefined();
    });

    it('scheda vecchia con due copie scelte a mano uguali: l’avviso è su tutte e due le righe, i valori restano', () => {
        const same = { choices: ['desert'], choiceMap: { terrain: 'desert' } };
        const character = take(sheet(), hand('terrain-expertise', 2, same), hand('terrain-expertise', 4, same));
        for (const level of [2, 4]) {
            expect(slot(character, 'terrain-expertise', level).duplicate).toBe(true);
            expect(slot(character, 'terrain-expertise', level).value).toBe('desert');
        }
        expect(terrainsOf(character)).toEqual(['desert', 'desert']);
    });

    it('una sola copia non si segnala mai', () => {
        expect(slot(before(), 'terrain-expertise').duplicate).toBeFalsy();
    });
});

describe('la stessa regola per gli altri talenti ripetibili', () => {
    it('Assicurazione: l’abilità di una copia non si offre all’altra', () => {
        let character = take(background(sheet(), 'Acolyte'), hand('assurance', 2), hand('assurance', 4));
        const pick = values(slot(character, 'assurance', 2))[0];
        character = choose(character, 'assurance', 2, pick);
        expect(values(slot(character, 'assurance', 4))).not.toContain(pick);
    });

    it('«Conoscenza» tra le abilità è una famiglia: due copie di Addestramento nelle Abilità possono sceglierla tutte e due', () => {
        let character = take(sheet(), hand('skill-training', 2), hand('skill-training', 4));
        character = choose(character, 'skill-training', 2, 'Lore');
        expect(values(slot(character, 'skill-training', 4))).toContain('Lore');
        character = choose(character, 'skill-training', 4, 'Lore');
        for (const level of [2, 4]) expect(slot(character, 'skill-training', level).duplicate).toBeFalsy();
        // un'abilità vera e propria invece no
        character = choose(character, 'skill-training', 2, 'Stealth');
        expect(values(slot(character, 'skill-training', 4))).not.toContain('Stealth');
    });

    it('Mutazione Versatile (la stessa scelta ripetuta nella stessa copia): tre tipi di energia diversi in tutto', () => {
        let character = take(sheet('Human', { level: 16 }), hand('versatile-mutation', 8), hand('versatile-mutation', 16));
        character = choose(character, 'versatile-mutation', 8, 'acid');
        expect(slot(character, 'versatile-mutation', 8).duplicate).toBeFalsy();
        for (const which of [0, 1]) expect(values(slot(character, 'versatile-mutation', 16, which))).not.toContain('acid');
        character = choose(character, 'versatile-mutation', 16, 'cold', 0);
        expect(values(slot(character, 'versatile-mutation', 16, 1))).not.toContain('cold');
        character = choose(character, 'versatile-mutation', 16, 'fire', 1);
        for (const which of [0, 1]) expect(slot(character, 'versatile-mutation', 16, which).duplicate).toBeFalsy();
        expect(slot(character, 'versatile-mutation', 8).duplicate).toBeFalsy();
    });

    it('Conoscenza Aggiuntiva (testo libero): la stessa Conoscenza scritta in un altro modo si segnala', () => {
        const character = take(sheet(), hand('additional-lore', 2, { choices: ['Warfare'] }), hand('additional-lore', 4, { choices: ['warfare Lore'] }));
        expect(slot(character, 'additional-lore', 2).duplicate).toBe(true);
        expect(slot(character, 'additional-lore', 4).duplicate).toBe(true);
        expect(slot(character, 'additional-lore', 4).value).toBe('warfare Lore');
    });

    it('scelta di un talento («un talento diverso ogni volta»): Addestramento Generale', () => {
        let character = take(sheet(), hand('general-training', 1, { source: 'ancestry', slotType: 'ancestry' }), hand('general-training', 5, { source: 'ancestry', slotType: 'ancestry' }));
        const pick = values(slot(character, 'general-training', 1)).find(id => !isRepeatableFeat(getFeatById(id)!))!;
        const repeatable = values(slot(character, 'general-training', 1)).find(id => isRepeatableFeat(getFeatById(id)!))!;
        character = choose(character, 'general-training', 1, repeatable);
        expect(values(slot(character, 'general-training', 5))).not.toContain(repeatable);
        expect(values(slot(character, 'general-training', 5))).toContain(pick);
    });

    it('Corno da Combattimento: la seconda copia non offre i tratti presi dalla prima, in nessuna delle due righe', () => {
        const character = take(sheet(), hand('fighting-horn', 5, { choices: ['trip', 'shove'], choiceMap: { traitOne: 'trip', traitTwo: 'shove' } }), hand('fighting-horn', 7));
        for (const which of [0, 1]) {
            const offered = values(slot(character, 'fighting-horn', 7, which));
            expect(offered).not.toContain('trip');
            expect(offered).not.toContain('shove');
            expect(offered).toContain('grapple');
        }
        expect(slot(character, 'fighting-horn', 5, 0).duplicate).toBeFalsy();
    });

    it('incantesimo a scelta di un talento innato («un secondo incantesimo dall’elenco»): Supplica del Reclamante', () => {
        const entry = (extra: Partial<CharacterFeat> = {}) => [hand('reclaimant-plea', 2, extra), hand('reclaimant-plea', 8)];
        const first = values(slot(take(sheet(), ...entry()), 'reclaimant-plea', 2));
        const picked = take(sheet(), ...entry({ choiceMap: { spell1: first[0] } }));
        const second = slot(picked, 'reclaimant-plea', 8);
        expect(values(second)).not.toContain(first[0]);
        expect(values(second).length).toBeGreaterThan(0);
        const both = second.select(picked, first[0]);
        expect(slot(both, 'reclaimant-plea', 2).duplicate).toBe(true);
        expect(slot(both, 'reclaimant-plea', 8).duplicate).toBe(true);
    });

    it('eccezione dal testo: il colore della Luminescenza di Cristallo si può ripetere', () => {
        const color = values(slot(take(sheet(), hand('crystal-luminescence', 1)), 'crystal-luminescence', 1))[0];
        const character = take(sheet(), hand('crystal-luminescence', 1, { choices: [color], choiceMap: { color } }), hand('crystal-luminescence', 5));
        expect(values(slot(character, 'crystal-luminescence', 5))).toContain(color);
        expect(slot(character, 'crystal-luminescence', 1).duplicate).toBeFalsy();
    });
});

describe('guardia: ogni talento ripetibile con una scelta ha una regola decisa dal suo testo', () => {
    // Il testo dopo «Special» dice che ogni volta si prende qualcosa di diverso
    const SAYS_DIFFERENT = /\b(different|another|other|new|next|didn.t)\b/i;
    /** Letti uno per uno: il testo non usa quelle parole, ma due copie uguali non darebbero niente in più */
    const READ_BY_HAND = [
        // Darkvision, then greater darkvision: the same value twice gives nothing
        'eyes-of-night-midnight-illusionist',
        // Skill training and rank increases «each time»: the same skill at the same step twice gives nothing
        "officer's-education", 'skill-mastery',
        // «Two additional energy types» / «you become trained in an advanced weapon» each time
        'versatile-mutation', 'weapon-proficiency',
    ];

    it('testo, elenco letto a mano o eccezione', () => {
        const undecided: string[] = [];
        let checked = 0;
        for (const feat of getFeats().filter(isRepeatableFeat)) {
            if (parseFeatChoices(feat).length === 0) continue;
            checked++;
            const text = (feat.rawDescription || feat.description || '').replace(/<[^>]+>/g, ' ');
            const special = text.slice(Math.max(0, text.search(/\bSpecial\b/)));
            if (text.search(/\bSpecial\b/) >= 0 && SAYS_DIFFERENT.test(special)) continue;
            if (READ_BY_HAND.includes(feat.id) || feat.id in SAME_VALUE_ALLOWED) continue;
            undecided.push(feat.id);
        }
        expect(undecided.sort()).toEqual([]);
        expect(checked).toBeGreaterThan(80);
    });

    it('le eccezioni e i nomi letti a mano esistono ancora tra i talenti ripetibili con una scelta', () => {
        for (const id of [...READ_BY_HAND, ...Object.keys(SAME_VALUE_ALLOWED)]) {
            const feat = getFeatById(id);
            expect(feat && isRepeatableFeat(feat) && parseFeatChoices(feat).length > 0, id).toBe(true);
        }
    });
});
