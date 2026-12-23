import type React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { getCreatureIndex, loadCreature, type CreatureIndexEntry } from '../../data/creatureIndex';
import { getSpells } from '../../data';
import { DiceRollerProvider } from '../../hooks/useDiceRoller';
import { LanguageProvider } from '../../hooks/useLanguage';
import { createEmptyCharacter, type Character, type Pet } from '../../types/character';
import { createGMMonster } from '../../data/gmMonsters';
import { createSummonedPet } from '../../utils/summonedCreatures';
import { creatureNameIt, localizeMonsterForDisplay, sortByShownName } from '../../utils/summonLocalization';
import { foundryCreatureToGMMonster } from '../../utils/foundryCreatureToGMMonster';
import { GMMonsterStatBlock } from './GMMonsterStatBlock';
import { defaultSummonRank, filterSummonCandidates as filterAllCandidates, getSummonRuleForSpell, hideBeginnerBoxTwins, SUMMON_SPELL_RULES, summonSpellSlug } from '../../utils/summonRules';

// Le righe del selettore sono i candidati senza le varianti «(BB)» che hanno la gemella senza suffisso (B509)
const filterSummonCandidates: typeof filterAllCandidates = (...args) => hideBeginnerBoxTwins(filterAllCandidates(...args));
import { SummonPickerContent, SummonPreviewStatBlock } from './SummonPickerModal';
import { confirmSummonIfOpen, summonCharacterFromChoice, summonConfirmLabelKey } from './summonPickerLogic';
import { PetsPanel } from './PetsPanel';
import { SpellRow, type SpellRowHandlers } from './SpellRow';

const context = { language: 'en' as 'en' | 'it' };
const render = (node: React.ReactElement) => {
    vi.stubGlobal('localStorage', { getItem: () => context.language, setItem: () => undefined });
    return renderToStaticMarkup(<LanguageProvider><DiceRollerProvider>{node}</DiceRollerProvider></LanguageProvider>);
};
afterEach(() => { context.language = 'en'; vi.unstubAllGlobals(); });

let index: readonly CreatureIndexEntry[];
beforeAll(async () => { index = await getCreatureIndex(); }, 60_000);

const content = (slug: string, rank: number, extra: Partial<React.ComponentProps<typeof SummonPickerContent>> = {}) =>
    render(<SummonPickerContent entries={index} initialSpellSlug={slug} initialRank={rank} onConfirm={() => undefined} onClose={() => undefined} {...extra} />);

/** Livelli mostrati nelle righe dell'elenco ("Lv -1" ... ): le righe sono i bottoni `summon-picker-item`. */
function rowLevels(html: string): number[] {
    return [...html.matchAll(/summon-picker-item[^>]*>.*?Lv (-?\d+)/g)].map(m => Number(m[1]));
}

describe('SummonPickerContent (selettore delle evocazioni)', () => {
    it('Summon Animal al rango 1: le righe sono i candidati dell\'archivio, nessuna di livello > -1', () => {
        const expected = filterSummonCandidates(index, 'summon-animal', 1, {});
        const levels = rowLevels(content('summon-animal', 1));
        expect(expected.length).toBeGreaterThan(0);
        expect(levels).toHaveLength(expected.length);
        expect(Math.max(...levels)).toBe(-1);
    });
    it('Summon Animal al rango 3: il livello massimo sale a 2 e l\'elenco cresce', () => {
        const rank1 = filterSummonCandidates(index, 'summon-animal', 1, {}).length;
        const html = content('summon-animal', 3);
        const levels = rowLevels(html);
        expect(levels).toHaveLength(filterSummonCandidates(index, 'summon-animal', 3, {}).length);
        expect(levels.length).toBeGreaterThan(rank1);
        expect(Math.max(...levels)).toBe(2);
        expect(html).toContain('max level 2');
    });
    it('un rango sotto il minimo dell\'incantesimo si porta al minimo (Summon Dragon: 5)', () => {
        const html = content('summon-dragon', 1);
        expect(html).toContain('max level 5');
        expect(rowLevels(html)).toHaveLength(filterSummonCandidates(index, 'summon-dragon', 5, {}).length);
    });
    it('la creatura scelta e\' valida solo se visibile: la ricerca che la nasconde disattiva «Evoca» e il contatore segue le righe visibili', () => {
        const rat = index.find(e => e.name === 'Giant Rat')!;
        const all = filterSummonCandidates(index, 'summon-animal', 1, {});
        expect(all.map(e => e.id)).toContain(rat.id);
        const base = { initialSelectedId: rat.id } as const;
        // senza ricerca (o con una ricerca che include il ratto) la conferma e' attiva
        expect(content('summon-animal', 1, base)).not.toMatch(/modal-btn-primary"[^>]*disabled/);
        expect(content('summon-animal', 1, { ...base, initialSearch: 'rat' })).not.toMatch(/modal-btn-primary"[^>]*disabled/);
        // ricerca che nasconde il ratto: conferma disattivata, righe e contatore = solo le visibili
        const hidden = content('summon-animal', 1, { ...base, initialSearch: 'wolf' });
        const wolves = all.filter(e => e.name.toLowerCase().includes('wolf'));
        expect(wolves.length).toBeGreaterThan(0);
        expect(hidden).toMatch(/modal-btn-primary"[^>]*disabled/);
        expect(rowLevels(hidden)).toHaveLength(wolves.length);
        expect(hidden).toContain(`Creatures: ${wolves.length} ·`);
    });
    it('i tratti nelle righe sono tradotti in italiano e restano in inglese (maiuscola) in inglese', () => {
        const entry = filterSummonCandidates(index, 'summon-animal', 1, {}).find(e => e.traits.includes('animal'))!;
        expect(entry).toBeDefined();
        expect(content('summon-animal', 1)).toContain('Animal');
        context.language = 'it';
        const html = content('summon-animal', 1);
        expect(html).toContain('Animale');
        expect(html).not.toMatch(/item-meta">[^<]*\banimal\b/);
    });
    it('in italiano le righe mostrano i nomi italiani (Giant Rat -> Ratto Gigante), in inglese restano inglesi', () => {
        expect(content('summon-animal', 1)).toContain('>Giant Rat<');
        context.language = 'it';
        const html = content('summon-animal', 1);
        expect(html).toContain('>Ratto Gigante<');
        expect(html).not.toContain('>Giant Rat<');
    });
    it("l'anteprima della creatura scelta (stesso statblock del selettore) mostra i Colpi in italiano e in inglese in EN", async () => {
        const creature = await loadCreature('giant-rat');
        const monster = foundryCreatureToGMMonster(creature!, { id: 'db:giant-rat' });
        context.language = 'it';
        const it = render(<GMMonsterStatBlock monster={localizeMonsterForDisplay(monster, 'it')} />);
        expect(it).toContain('Ratto Gigante');
        expect(it).toContain('Fauci');
        expect(it).not.toContain('Jaws');
        context.language = 'en';
        const en = render(<GMMonsterStatBlock monster={localizeMonsterForDisplay(monster, 'en')} />);
        expect(en).toContain('Jaws');
        expect(en).not.toContain('Fauci');
    });
    it("in italiano a parità di livello l'elenco segue il nome mostrato, non quello inglese", () => {
        context.language = 'it';
        const entries = filterSummonCandidates(index, 'summon-animal', 3, {});
        const shown = sortByShownName(entries, 'it').map(e => ({ level: e.level, name: creatureNameIt(e.name) }));
        for (let i = 1; i < shown.length; i++) {
            expect(shown[i - 1].level <= shown[i].level).toBe(true);
            if (shown[i - 1].level === shown[i].level) expect(new Intl.Collator('it').compare(shown[i - 1].name, shown[i].name)).toBeLessThanOrEqual(0);
        }
        // l'elenco mostrato dal selettore e' quello ordinato per nome italiano
        const html = content('summon-animal', 3);
        // renderToStaticMarkup scrive l'apostrofo come &#x27;: si confronta il testo vero (nomi come «Spirito d'Alce»)
        const decode = (text: string) => text
            .replace(/&#x([0-9a-f]+);/gi, (_m, hex: string) => String.fromCodePoint(parseInt(hex, 16)))
            .replace(/&#(\d+);/g, (_m, dec: string) => String.fromCodePoint(Number(dec)))
            .replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
        const rows = [...html.matchAll(/class="item-name">([^<]*)</g)].map(m => decode(m[1]));
        expect(rows).toEqual(shown.map(r => r.name));
        expect(sortByShownName(entries, 'en')).toBe(entries);
    });
    it('in italiano la ricerca trova sia il nome italiano sia quello inglese', () => {
        context.language = 'it';
        expect(content('summon-animal', 1, { initialSearch: 'ratto' })).toContain('>Ratto Gigante<');
        expect(content('summon-animal', 1, { initialSearch: 'giant rat' })).toContain('>Ratto Gigante<');
        expect(content('summon-animal', 1, { initialSearch: 'xyz-nessuno' })).not.toContain('>Ratto Gigante<');
    });
    it('da riga innata del Silfo (rango 5, elemento aria fissati): solo elementali dell\'aria fino al livello 5 e menu bloccati', () => {
        const html = content('summon-elemental', 5, { fixedElement: 'air', lockRank: true, lockSpell: true });
        const expected = filterSummonCandidates(index, 'summon-elemental', 5, { element: 'air' });
        expect(expected.length).toBeGreaterThan(0);
        expect(rowLevels(html)).toHaveLength(expected.length);
        expect(Math.max(...rowLevels(html))).toBeLessThanOrEqual(5);
        expect(html).toContain('max level 5');
        // spell, rank and element selects are all disabled; the element shown is Air
        expect(html.match(/<select[^>]*disabled/g)).toHaveLength(3);
        expect(html).toMatch(/<option value="air" selected/);
    });
    it('Summon Elemental mostra la scelta dell\'elemento, gli altri incantesimi no', () => {
        expect(content('summon-elemental', 2)).toContain('<span>Element</span>');
        expect(content('summon-animal', 1)).not.toContain('<span>Element</span>');
    });
    it('indice non ancora caricato: nessuna riga, messaggio di caricamento; conferma disabilitata', () => {
        const html = render(<SummonPickerContent entries={null} onConfirm={() => undefined} onClose={() => undefined} />);
        expect(rowLevels(html)).toHaveLength(0);
        expect(html).toContain('Loading');
        expect(html).toMatch(/modal-btn-primary"[^>]*disabled/);
    });
    it('in italiano usa le chiavi tradotte (nessuna chiave grezza)', () => {
        context.language = 'it';
        const html = content('summon-animal', 1);
        expect(html).toContain('Cerca per nome');
        expect(html).toContain('livello massimo -1');
        expect(html).not.toMatch(/summonPicker\./);
    });
});

describe('creature non evocabili oggi (in grigio, con il motivo)', () => {
    const sources = [{ key: 'k', slug: 'summon-animal', ranks: [1], origin: 'prepared' }] as unknown as React.ComponentProps<typeof SummonPickerContent>['spellSources'];

    it('al rango 1 le creature di rango superiore compaiono non selezionabili con «serve ... di rango N»', () => {
        const html = content('summon-animal', 1, { spellSources: sources });
        const lockedCount = (html.match(/summon-picker-locked/g) ?? []).length;
        expect(lockedCount).toBeGreaterThan(0);
        expect(html).toContain('aria-disabled="true"');
        expect(html).toMatch(/Unavailable: needs [^<]+ at rank 2/);
        // le righe selezionabili restano solo quelle del rango 1
        expect(rowLevels(html).every(l => l <= -1)).toBe(true);
    });
    it('le righe grigie arrivano al massimo 2 ranghi sopra il piu\' alto lanciabile (rango 1 → fino al 3)', () => {
        const html = content('summon-animal', 1, { spellSources: sources });
        const ranks = [...html.matchAll(/at rank (\d+)/g)].map(m => Number(m[1]));
        expect(ranks.length).toBeGreaterThan(0);
        expect(Math.max(...ranks)).toBeLessThanOrEqual(3);
        expect(html).not.toMatch(/at rank (?:[4-9]|10)\b/);
    });
    it('le righe grigie sono al massimo 12 e il resto e\' riassunto in una riga «and N more» (e «level is too high for this spell»)', () => {
        const html = content('summon-animal', 1, { spellSources: sources });
        expect((html.match(/summon-picker-locked"/g) ?? []).length).toBeLessThanOrEqual(12);
        expect(html).toMatch(/…and \d+ more creatures you cannot summon yet/);
        expect(html).toMatch(/level is too high for this spell/);
        // la ricerca filtra tutte le grigie (non solo le prime 12): nessun nome diverso da quello cercato
        const searched = content('summon-animal', 1, { spellSources: sources, initialSearch: 'zzzz-nessuna' });
        expect(searched).not.toContain('summon-picker-locked"');
    });
    it('in italiano il motivo e\' in italiano', () => {
        context.language = 'it';
        const html = content('summon-animal', 1, { spellSources: sources });
        expect(html).toMatch(/Non disponibile: serve [^<]+ di rango 2/);
    });
    it('senza limite di fonti (solo test) non compare nulla in grigio', () => {
        expect(content('summon-animal', 1)).not.toContain('summon-picker-locked');
    });
});

describe('conferma dell\'evocazione (summonCharacterFromChoice)', () => {
    it('restituisce un personaggio nuovo con il Pet summon (rango, incantesimo) e non tocca l\'originale', async () => {
        const rat = index.find(e => e.name === 'Giant Rat')!;
        const original = { ...createEmptyCharacter(), pets: [] as Pet[] };
        const before = JSON.stringify(original);
        const updated = await summonCharacterFromChoice(original, { entry: rat, slug: 'summon-animal', spellName: 'Summon Animal', rank: 3 });
        expect(updated).not.toBe(original);
        expect(JSON.stringify(original)).toBe(before);
        expect(original.pets).toHaveLength(0);
        const pets = updated.pets ?? [];
        expect(pets).toHaveLength(1);
        expect(pets[0]).toMatchObject({ type: 'summon', name: 'Giant Rat' });
        expect(pets[0].data).toMatchObject({ creatureId: rat.id, sourceKind: 'spell', sourceId: 'summon-animal', sourceName: 'Summon Animal', castRank: 3 });
    });
    it('una creatura che non si carica rifiuta senza produrre un personaggio', async () => {
        const ghost = { ...index[0], id: 'does-not-exist-xyz' };
        await expect(summonCharacterFromChoice(createEmptyCharacter(), { entry: ghost, slug: 'summon-animal', spellName: 'Summon Animal', rank: 1 })).rejects.toThrow();
    });
});

describe('«Evoca» mentre la creatura si carica', () => {
    it('etichetta: «Caricamento…» se occupato, «Evoca» altrimenti', () => {
        expect(summonConfirmLabelKey(true)).toBe('summonPicker.loading');
        expect(summonConfirmLabelKey(false)).toBe('summonPicker.confirm');
        expect(summonConfirmLabelKey(undefined)).toBe('summonPicker.confirm');
    });
    it('con la creatura scelta e il caricamento in corso il pulsante e\' spento e dice «Loading…»; a riposo dice «Summon»', () => {
        const rat = index.find(e => e.name === 'Giant Rat')!;
        const busyHtml = content('summon-animal', 1, { initialSelectedId: rat.id, busy: true });
        expect(busyHtml).toMatch(/modal-btn-primary"[^>]*disabled=""[^>]*>Loading…<\/button>/);
        expect(busyHtml).toContain('aria-busy="true"');
        const idleHtml = content('summon-animal', 1, { initialSelectedId: rat.id });
        expect(idleHtml).toMatch(/modal-btn-primary"[^>]*>Summon<\/button>/);
        expect(idleHtml).not.toMatch(/modal-btn-primary"[^>]*disabled/);
    });
});

describe('conferma con il personaggio cambiato durante il caricamento (confirmSummonIfOpen)', () => {
    const choiceOf = () => ({ entry: index.find(e => e.name === 'Giant Rat')!, slug: 'summon-animal', spellName: 'Summon Animal', rank: 1 });
    it('il risultato contiene la modifica fatta nell\'attesa E l\'evocazione', async () => {
        const base = { ...createEmptyCharacter(), pets: [] as Pet[], hitPoints: { current: 20, max: 20, temporary: 0 } } as Character;
        let current = base;
        const updates: Character[] = [];
        const done = confirmSummonIfOpen(() => current, choiceOf(), () => true, c => updates.push(c));
        // Prima che la creatura finisca di caricarsi il giocatore perde 7 PF (il clic era partito con `base`).
        current = { ...base, hitPoints: { ...base.hitPoints, current: 13 } };
        expect(await done).toBe(true);
        expect(updates).toHaveLength(1);
        expect(updates[0].hitPoints.current).toBe(13);
        expect(updates[0].pets).toHaveLength(1);
        expect(updates[0].pets?.[0]).toMatchObject({ type: 'summon', name: 'Giant Rat' });
    });
    it('selettore chiuso durante l\'attesa: non si aggiorna nulla', async () => {
        const base = { ...createEmptyCharacter(), pets: [] as Pet[] } as Character;
        const updates: Character[] = [];
        expect(await confirmSummonIfOpen(() => base, choiceOf(), () => false, c => updates.push(c))).toBe(false);
        expect(updates).toHaveLength(0);
    });
});

describe('defaultSummonRank', () => {
    it('il rango piu\' alto lanciabile, ma almeno il minimo dell\'incantesimo', () => {
        const c = { ...createEmptyCharacter(), spellcasting: { spellSlots: { 1: { max: 3, used: 0 }, 3: { max: 2, used: 0 } } } } as unknown as Character;
        expect(defaultSummonRank(c, 'summon-animal')).toBe(3);
        expect(defaultSummonRank(c, 'summon-dragon')).toBe(5);
        expect(defaultSummonRank(createEmptyCharacter(), 'summon-animal')).toBe(1);
    });
});

describe('pulsante «Evoca…» nella riga dell\'incantesimo', () => {
    const noop = () => undefined;
    const handlers = {
        handleViewSpellDetails: noop, handleOpenDiceBoxForSpell: noop, handleConsumeFocusPoint: noop, handleConsumeSpellSlot: noop,
        handleRemoveHeightenedVersion: noop, handleRemoveSpell: noop, handleToggleSignatureSpell: noop, handleAddHeightenedVersion: noop,
        getKnownHeightenedLevels: () => [], onCharacterUpdate: noop, setVariantActions: noop, setBrowserSlotRank: noop, setRankFilter: noop, setShowBrowser: noop,
    } as unknown as SpellRowHandlers;
    const row = (name: string) => {
        const spell = getSpells().find(s => s.name === name)!;
        const spellcasting = {
            spellcastingType: 'spontaneous', keyAbility: 'cha', tradition: 'primal', spellSlots: { 1: { max: 3, used: 0 }, 2: { max: 3, used: 0 }, 5: { max: 1, used: 0 } },
            knownSpells: [spell.id], focusPool: { current: 0, max: 0 },
        } as unknown as NonNullable<Character['spellcasting']>;
        return render(
            <SpellRow
                spell={spell} character={{ ...createEmptyCharacter(), level: 9, spellcasting }} spellcasting={spellcasting}
                focusSpells={[]} variantActions={{}} canMakeSignature={() => false} handlers={handlers}
            />,
        );
    };
    it('compare per Summon Animal e per Summon Anarch (legacy), non per Fireball né per Summon Instrument', () => {
        expect(row('Summon Animal')).toContain('spell-summon-btn');
        expect(row('Summon Anarch')).toContain('spell-summon-btn');
        expect(row('Fireball')).not.toContain('spell-summon-btn');
        expect(row('Summon Instrument')).not.toContain('spell-summon-btn');
    });
    it('ogni incantesimo col tratto summon che ha una regola ha il pulsante; ogni regola corrisponde a un incantesimo dei dati', () => {
        const withRule = getSpells().filter(s => getSummonRuleForSpell(s));
        expect(new Set(withRule.map(s => summonSpellSlug(s.name)))).toEqual(new Set(Object.keys(SUMMON_SPELL_RULES)));
    });
});

describe('elenco delle evocazioni nella tab Pet', () => {
    const rat = createSummonedPet(
        { ...createGMMonster(), id: 'db:giant-rat', name: 'Giant Rat', level: -1, hp: 8, ac: 15, traits: 'animal' },
        { creatureId: 'giant-rat', sourceKind: 'spell', sourceId: 'summon-animal', castRank: 1, now: 1, id: 's1', tempHp: 2 },
    );
    const withPets = (pets: Pet[]) => render(<PetsPanel character={{ ...createEmptyCharacter(), pets }} onCharacterUpdate={() => undefined} />);

    it('con sola un\'evocazione: la tab non e\' vuota (nome, PF, PF temporanei, round, Interrompi); senza fonti di evocazione niente «Aggiungi evocazione» (v. SummonPickerSources.test.tsx)', () => {
        const html = withPets([rat]);
        expect(html).toContain('Giant Rat');
        expect(html).toMatch(/id="summon-hp-s1"[^>]*value="8"/);
        expect(html).toMatch(/id="summon-temp-s1"[^>]*value="2"/);
        expect(html).toContain('Rounds left: 10');
        expect(html).toContain('Dismiss');
        expect(html).not.toContain('Add summon');
        expect(html).not.toContain('No pets or companions yet');
    });
    it('senza Pet: messaggio di elenco vuoto, nessuna lista di evocazioni', () => {
        const html = withPets([]);
        expect(html).toContain('No pets or companions yet');
        expect(html).not.toContain('summoned-cards');
    });
    it('evocazione a 0 PF: «Banished»', () => {
        const dead = { ...rat, data: { ...rat.data, hp: { current: 0, max: 8 } } };
        expect(withPets([dead])).toContain('Banished');
    });
});

describe('anteprima del selettore (SummonPreviewStatBlock)', () => {
    it('e\' una creatura del giocatore: nessun pulsante «Secret GM Roll» / «Tiro pubblico», in inglese e in italiano', async () => {
        const rat = index.find(e => e.name === 'Giant Rat')!;
        const monster = foundryCreatureToGMMonster((await loadCreature(rat.id))!, { id: `db:${rat.id}` });
        // controllo di sensibilita': lo stesso blocco senza ownerRoll il pulsante lo mostra
        expect(render(<GMMonsterStatBlock monster={monster} />)).toContain('gm-roll-mode');
        for (const lang of ['en', 'it'] as const) {
            context.language = lang;
            const html = render(<SummonPreviewStatBlock monster={monster} language={lang} />);
            expect(html).not.toContain('gm-roll-mode');
            expect(html).not.toContain('Secret GM Roll');
            expect(html).not.toContain('Public Roll');
        }
    });
});
