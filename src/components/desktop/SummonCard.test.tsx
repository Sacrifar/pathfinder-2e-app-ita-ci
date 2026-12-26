import type React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { loadCreature } from '../../data/creatureIndex';
import { loadContentTranslations } from '../../data/i18n';
import { DiceRollerProvider } from '../../hooks/useDiceRoller';
import { LanguageProvider } from '../../hooks/useLanguage';
import { createEmptyCharacter, type Character, type Pet } from '../../types/character';
import { foundryCreatureToGMMonster } from '../../utils/foundryCreatureToGMMonster';
import {
    addSummon, applySummonDamage, applySummonHealing, commitDraftNumber, createSummonedPet, getSummons, removeSummon, setSummonHp,
    countSummonRounds, tickSummons, toggleSummonSustained, updateSummon, type SummonPet,
} from '../../utils/summonedCreatures';
import { en } from '../../i18n/en';
import { it as itStrings } from '../../i18n/it';
import { PetsPanel } from './PetsPanel';
import { SummonCard } from './SummonCard';
import { confirmSummonIfOpen, summonOntoCurrentCharacter, type SummonPickChoice } from './summonPickerLogic';

const context = { language: 'en' as 'en' | 'it' };
const render = (node: React.ReactElement) => {
    vi.stubGlobal('localStorage', { getItem: () => context.language, setItem: () => undefined });
    return renderToStaticMarkup(<LanguageProvider><DiceRollerProvider>{node}</DiceRollerProvider></LanguageProvider>);
};
afterEach(() => { context.language = 'en'; vi.unstubAllGlobals(); });

let rat: SummonPet;
beforeAll(async () => {
    await loadContentTranslations();
    const creature = await loadCreature('giant-rat');
    const monster = foundryCreatureToGMMonster(creature!, { id: 'db:giant-rat' });
    rat = createSummonedPet(monster, {
        creatureId: 'giant-rat', sourceKind: 'spell', sourceId: 'summon-animal', sourceName: 'Summon Animal', castRank: 1, now: 1, id: 's1',
    });
}, 60_000);

const noop = () => undefined;
const card = (pet: SummonPet) => render(<SummonCard pet={pet} onChange={noop} onDismiss={noop} />);
const base = (): Character => ({ ...createEmptyCharacter(), pets: [] as Pet[] });

describe('SummonCard: Giant Rat evocato al grado 1', () => {
    it('mostra nome, livello, fonte e grado, PF propri modificabili, round rimasti, Mantieni, Interrompi e lo statblock', () => {
        const html = card(rat);
        expect(html).toContain('Giant Rat');
        expect(html).toContain('Level -1');
        expect(html).toContain('Summon Animal · rank 1');
        expect(html).toMatch(/id="summon-hp-s1"[^>]*value="8"/);
        expect(html).toContain('/ 8');
        expect(html).toMatch(/id="summon-temp-s1"[^>]*value="0"/);
        expect(html).toContain('Rounds left: 10');
        expect(html).toContain('Actions: 2 · Reactions: 0');
        expect(html).toContain('Commanded this turn');
        expect(html).toMatch(/summon-card-sustain[^>]*aria-pressed="true"[^>]*>Sustain</);
        expect(html).toContain('Dismiss');
        expect(html).toContain('minion');
        // statblock completo del bestiario: CA 15 e PF 8 del Giant Rat
        expect(html).toContain('<details class="summon-card-statblock" open="">');
        expect(html).toContain('Giant Rat');
        expect(html).toContain('15');
        expect(html).not.toContain('summon-card-alert');
    });
    it('in italiano: etichette tradotte, «Mantieni», metri; nessuna chiave grezza', () => {
        context.language = 'it';
        const html = card(rat);
        expect(html).toContain('Livello -1');
        // il nome dell'incantesimo si risolve a schermo da sourceId (non dal nome inglese salvato nel Pet)
        expect(html).toContain('Evoca Animale · grado 1');
        expect(html).not.toContain('Summon Animal');
        expect(html).toContain('Azioni: 2 · Reazioni: 0');
        expect(html).toContain('Round rimasti: 10');
        expect(html).toContain('Mantieni');
        expect(html).toContain('Comandata in questo turno');
        expect(html).toContain('servitore');
        expect(html).toContain('Interrompi');
        expect(html).not.toMatch(/summon\.(card|active|status)\./);
    });
    it('in italiano: nome della creatura e Colpi in italiano (Ratto Gigante, Fauci); in inglese invariati', () => {
        context.language = 'it';
        const it = card(rat);
        expect(it).toContain('Ratto Gigante');
        expect(it).not.toContain('Giant Rat');
        expect(it).toContain('Fauci');
        expect(it).not.toContain('Jaws');
        context.language = 'en';
        const en = card(rat);
        expect(en).toContain('Giant Rat');
        expect(en).toContain('Jaws');
        expect(en).not.toContain('Ratto Gigante');
    });
    it('sottotitolo: «Evoca Animale · grado 2» in italiano, «Summon Animal · rank 2» in inglese (stesso Pet)', () => {
        const rank2 = { ...rat, data: { ...rat.data, castRank: 2 } } as SummonPet;
        context.language = 'it';
        expect(card(rank2)).toContain('Evoca Animale · grado 2');
        context.language = 'en';
        expect(card(rank2)).toContain('Summon Animal · rank 2');
    });
    it('un Pet senza sourceId (inserito a mano) mostra il nome salvato', () => {
        const manual = { ...rat, data: { ...rat.data, sourceKind: 'manual', sourceId: undefined, sourceName: 'Pergamena' } } as SummonPet;
        expect(card(manual)).toContain('Pergamena · rank 1');
    });
    it('campi PF in bozza: da 12 scrivere 5 → 5; campo svuotato o non numerico → nessuna modifica (niente passaggio da 0)', () => {
        const twelve = setSummonHp({ ...rat, data: { ...rat.data, hp: { current: 8, max: 20 } } } as SummonPet, 12);
        expect(twelve.data.hp.current).toBe(12);
        const typed = commitDraftNumber('5');
        expect(typed).toBe(5);
        expect(setSummonHp(twelve, typed!).data.hp.current).toBe(5);
        expect(commitDraftNumber('')).toBeNull();
        expect(commitDraftNumber('   ')).toBeNull();
        expect(commitDraftNumber('abc')).toBeNull();
        expect(commitDraftNumber('0')).toBe(0);
        expect(commitDraftNumber(' 7 ')).toBe(7);
        // il campo mostra il valore corrente finche' non c'e' una bozza
        expect(card(twelve)).toMatch(/id="summon-hp-s1"[^>]*value="12"/);
    });
    it('PF a 0: «Bandita» e invito a congedarla; Mantieni disattivato', () => {
        const dead = applySummonDamage(rat, 99);
        const html = card(dead);
        expect(html).toContain('Banished.');
        expect(html).toContain('Dismiss it when you are done');
        expect(html).toMatch(/summon-card-sustain[^>]*disabled/);
    });
    it('non mantenuta a fine turno: avviso «Not sustained» ma la creatura resta; con Mantieni «Command» se la durata non e\' mantenuta', () => {
        const lapsed = tickSummons({ ...addSummon(base(), toggleSummonSustained(rat)), id: 'c' }).pets![0] as SummonPet;
        const html = card(lapsed);
        expect(html).toContain('Not sustained.');
        expect(html).toContain('Not commanded yet this turn');
        const free = createSummonedPet(rat.data.statblock, { creatureId: 'giant-rat', sourceKind: 'item', castRank: 1, requiresSustain: false, id: 'f1' });
        const freeHtml = card(free);
        expect(freeHtml).toContain('No time limit');
        expect(freeHtml).toMatch(/summon-card-sustain[^>]*>Command</);
    });
});

describe('azioni della scheda sul personaggio (come le applica PetsPanel)', () => {
    it('danno, cura, Mantieni e Interrompi passano da updateSummon/removeSummon e non toccano l\'originale', () => {
        const original = addSummon(base(), rat);
        const before = JSON.stringify(original);
        const hit = updateSummon(original, 's1', p => applySummonDamage(p, 3));
        expect(getSummons(hit)[0].data.hp.current).toBe(5);
        const healed = updateSummon(hit, 's1', p => applySummonHealing(p, 10));
        expect(getSummons(healed)[0].data.hp.current).toBe(8);
        const edited = updateSummon(healed, 's1', p => setSummonHp(p, 2));
        expect(getSummons(edited)[0].data.hp.current).toBe(2);
        const idle = updateSummon(edited, 's1', toggleSummonSustained);
        expect(getSummons(idle)[0].data.sustained).toBe(false);
        // Mantieni segna la comandata: a fine turno si rinnova senza «finita», il round cala al turno dopo
        const commanded = updateSummon(idle, 's1', toggleSummonSustained);
        const afterTurn = countSummonRounds(tickSummons(commanded));
        expect(getSummons(afterTurn)[0].data).toMatchObject({ roundsRemaining: 9, sustained: false });
        expect(getSummons(afterTurn)[0].data.lapsed).toBeUndefined();
        // senza Mantieni: finita
        expect(getSummons(tickSummons(idle))[0].data.lapsed).toBe(true);
        // Interrompi la toglie
        expect(getSummons(removeSummon(afterTurn, 's1'))).toHaveLength(0);
        expect(JSON.stringify(original)).toBe(before);
    });
    it('PetsPanel: ogni evocazione ha la propria scheda, famiglio e compagno restano nell\'elenco dei Pet', () => {
        const second = { ...rat, id: 's2', name: 'Giant Rat' } as SummonPet;
        const html = render(<PetsPanel character={{ ...createEmptyCharacter(), pets: [rat, second] }} onCharacterUpdate={noop} />);
        expect(html.match(/class="summon-card"/g)).toHaveLength(2);
        expect(html).toContain('id="summon-hp-s1"');
        expect(html).toContain('id="summon-hp-s2"');
        expect(html).toContain('Summoned creatures');
    });
});

describe('conferma: l\'evocazione va sul personaggio corrente, non su quello vecchio', () => {
    const choice = { entry: { id: 'giant-rat', name: 'Giant Rat' }, slug: 'summon-animal', spellName: 'Summon Animal', rank: 1 } as unknown as SummonPickChoice;
    it('se il personaggio cambia mentre la creatura si carica, il Pet si aggiunge alla versione nuova', async () => {
        let current: Character = { ...base(), hitPoints: { current: 40, max: 40, temporary: 0 } } as Character;
        const stale = current;
        const pending = summonOntoCurrentCharacter(() => current, choice);
        // nel frattempo: danni al PG e un'altra evocazione gia' presente
        current = addSummon({ ...current, hitPoints: { current: 12, max: 40, temporary: 0 } } as Character, { ...rat, id: 'other' });
        const result = await pending;
        expect(result.hitPoints.current).toBe(12);
        expect(getSummons(result).map(p => p.id)).toContain('other');
        expect(getSummons(result)).toHaveLength(2);
        expect(stale.pets).toHaveLength(0);
    });

    it('selettore chiuso prima della fine del caricamento: onCharacterUpdate non viene chiamato', async () => {
        let open = true;
        const onUpdate = vi.fn();
        const pending = confirmSummonIfOpen(() => base(), choice, () => open, onUpdate);
        open = false;
        expect(await pending).toBe(false);
        expect(onUpdate).not.toHaveBeenCalled();
    });

    it('selettore ancora aperto alla fine del caricamento: l\'evocazione viene aggiunta una volta', async () => {
        const onUpdate = vi.fn();
        expect(await confirmSummonIfOpen(() => base(), choice, () => true, onUpdate)).toBe(true);
        expect(onUpdate).toHaveBeenCalledTimes(1);
        expect(getSummons(onUpdate.mock.calls[0][0] as Character)).toHaveLength(1);
    });
});

describe('stringhe della scheda', () => {
    it('ogni chiave summon.card.* esiste in inglese e in italiano', () => {
        const enKeys = Object.keys(en).filter(k => k.startsWith('summon.card.'));
        expect(enKeys.length).toBeGreaterThan(10);
        for (const key of enKeys) expect(Object.keys(itStrings), key).toContain(key);
        for (const key of Object.keys(itStrings).filter(k => k.startsWith('summon.card.'))) expect(Object.keys(en), key).toContain(key);
    });
});
