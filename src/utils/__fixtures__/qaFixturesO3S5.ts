/** Fixture QA per le ricette dell'ondata 3, area S5 (riti, scheda Incantesimi, rarita'). Numeri `no` da 600 a 649. */
import { expect } from 'vitest';
import type { QaSpec } from './qaFixtureBuilder';
import { qaSpellId } from './qaFixtureBuilder';
import type { Character } from '../../types/character';
import { getFeats, getSpells } from '../../data/pf2e-loader';
import { getLanguageInfo } from '../../data/languages';
import { backgrounds } from '../../data';
import { getLoreNameIt } from '../../data/translations';
import { adjustedBudgets, encounterTotal, hazardXp, visibleThreats } from '../encounterBudget';
import { localizeTrait } from '../traitLabel';
import { it as itDict } from '../../i18n/it';
import { addBrowserSpellTo } from '../spellsPanelState';
import { getRitualList } from '../spellListData';
import { hasRitualsTab } from '../sheetTabs';
import { ritualFacts } from '../rituals';
import { localizeCastTime, localizeRankBadge, localizeSpellDuration, localizeSpellRange } from '../spellText';

/**
 * Il rito delle ricette FA2 e FA3: titolo lungo (41 caratteri in italiano). Dati del JSON Foundry (`spells/rituals/confound-the-eye-and-confuse-the-mind.json`):
 * rango 1, tempo di lancio 1 hour, prova primaria «Occultism (trained)», 1 incantatore secondario con «Deception, Performance, Occultism, or Thievery»,
 * costo «costumes, props, and reagents, plus cloth worth a total value of 10 gp x the target's level».
 */
const RITO = 'Confound the Eye and Confuse the Mind';
const NOME_IT = 'Confondere l\'Occhio e Confondere la Mente';
const spellOf = (id: string) => getSpells().find(s => s.id === id);
const resolve = (slug: string) => spellOf(slug);
const t = (key: string) => itDict[key] ?? key;
/** Contesto del browser quando si e' sulla sotto-scheda Rituali di Incantesimi (nessuno slot in preparazione) */
const CTX_RITI = { activeSubTab: 'rituals', browserTarget: 'class' as const, browserArchetypeSlug: null, slotMode: false, browserMiraculous: false, browserSlotRank: null, browserSlotIndex: null, browserSlotAlt: false, altMode: null };

/** Quello che la riga del rito scrive in italiano: rango, tempo di lancio e le tre voci Primario / Secondario / Costo (le stesse funzioni di RitualsTab) */
const rigaRito = (spell: NonNullable<ReturnType<typeof spellOf>>) => ({
    rango: spell.rank,
    tempoDiLancio: localizeCastTime(spell.castTime, 'it'),
    voci: ritualFacts(spell, 'it', t).map(f => `${f.label}: ${f.value}`),
});
/** I valori attesi, uguali nella riga di Incantesimi > Rituali e nei riquadri del browser (RitualFacts usa la stessa `ritualFacts`) */
const ATTESO_RITO = {
    rango: 1,
    tempoDiLancio: '1 ora',
    voci: [
        'Primario: Occultismo (addestrato)',
        'Secondario: Inganno, Intrattenere, Occultismo o Furto ×1',
        'Costo: costumi, oggetti di scena e reagenti, più stoffa per un valore totale di 10 mo × il livello del bersaglio',
    ],
};

/** Il dettaglio del rito nel browser (SpellBrowserModal): titolo, distintivo del rango e riquadri Gittata / Durata, con le stesse funzioni di localizzazione */
const dettaglioRito = (spell: NonNullable<ReturnType<typeof spellOf>>) => ({
    titolo: spell.nameIt,
    distintivo: localizeRankBadge(spell.rank, 'it'),
    gittata: localizeSpellRange(spell.range, 'it'),
    area: spell.area,
    durata: localizeSpellDuration(spell.duration, 'it'),
    tradizioni: spell.traditions,
});
const ATTESO_DETTAGLIO = { titolo: NOME_IT, distintivo: 'Rango 1', gittata: '3 m', area: null, durata: '1 giorno', tradizioni: [] as string[] };

export const QA_SPECS_O3S5: QaSpec[] = [
    {
        file: 'O3S5-mago-senza-riti-L5', no: 600, name: 'QA3 Mago senza riti L5', cls: 'Wizard', level: 5, classKey: 'int',
        note: 'FA2 e FA3: Incantesimi > Rituali vuoto, «Aggiungi rito» apre il browser; il rito «Confondere l\'Occhio e Confondere la Mente» ha il titolo lungo',
        check: (c: Character) => {
            // Partenza: nessun rito imparato, ma la sotto-scheda Rituali c'e' (la scheda Incantesimi del Mago esiste sempre)
            expect(c.spellcasting?.rituals ?? []).toEqual([]);
            expect(getRitualList(c, resolve)).toEqual([]);
            const spell = spellOf(qaSpellId(RITO))!;
            expect(spell.isRitual).toBe(true);
            expect(spell.nameIt).toBe(NOME_IT);
            // Dopo «Impara rito» nel browser (la stessa funzione di SpellsPanel: addBrowserSpellTo con la sotto-scheda Rituali)
            const dopo = addBrowserSpellTo(c, spell, CTX_RITI);
            expect(dopo.spellcasting?.rituals).toEqual([spell.id]);
            expect(getRitualList(dopo, resolve).map(s => s.id)).toEqual([spell.id]);
            expect(hasRitualsTab(dopo)).toBe(true);
            // I numeri che la riga e il dettaglio devono scrivere
            expect(rigaRito(spell)).toEqual(ATTESO_RITO);
            expect(dettaglioRito(spell)).toEqual(ATTESO_DETTAGLIO);
        },
    },
    {
        file: 'O3S5-mago-un-rito-L5', no: 601, name: 'QA3 Mago con un rito L5', cls: 'Wizard', level: 5, classKey: 'int',
        note: 'FA2: Incantesimi > Rituali con un rito gia\' imparato (rango, tempo di lancio, Primario / Secondario / Costo, ✕ «Rimuovi rito»)',
        patch: c => ({ spellcasting: addBrowserSpellTo(c, spellOf(qaSpellId(RITO))!, CTX_RITI).spellcasting }),
        check: (c: Character) => {
            const spell = spellOf(qaSpellId(RITO))!;
            expect(c.spellcasting?.rituals).toEqual([spell.id]);
            const elenco = getRitualList(c, resolve);
            expect(elenco.map(s => s.nameIt)).toEqual([NOME_IT]);
            expect(rigaRito(elenco[0])).toEqual(ATTESO_RITO);
            // Dopo ✕ «Rimuovi rito» (SpellsPanel.handleRemoveRitual: toglie l'id dai riti conosciuti): lista vuota
            const senza = { ...c, spellcasting: { ...c.spellcasting!, rituals: (c.spellcasting!.rituals ?? []).filter(id => id !== spell.id && resolve(id)?.id !== spell.id) } };
            expect(getRitualList(senza, resolve)).toEqual([]);
        },
    },
    {
        file: 'O3S5-guerriero-rarita-L3', no: 602, name: 'QA3 Guerriero rarita L3', cls: 'Fighter', level: 3,
        note: 'FA4: scheda Talenti > Sfoglia talenti (rarita\' «Non comune», «Raro»), selettore lingue («non comune»); nessun talento e\' «Unico»',
        check: (c: Character) => {
            // Partenza: nessun talento scelto (il catalogo di Sfoglia talenti elenca comunque tutti i talenti, 100 alla volta)
            expect(c.feats.filter(f => f.slotType !== undefined && f.source !== 'bonus' && f.grantedBy === undefined)).toHaveLength(0);
            const feat = (name: string) => getFeats().find(f => f.name === name)!;
            const tr = (rarita: string) => localizeTrait(rarita, 'it', t);
            // Scheda Talenti (FeatsPanel: `.feat-item-rarity` e `.detail-rarity` scrivono localizeTrait(rarita')) e selettore del livello (FeatBrowser: t('label.' + rarita'))
            const uncommon = feat('Adaptive Vision'), rare = feat('Exemplar Dedication');
            expect([uncommon.rarity, uncommon.nameIt, uncommon.level, uncommon.category]).toEqual(['uncommon', 'Visione Adattiva', 1, 'ancestry']);
            expect([rare.rarity, rare.nameIt, rare.level, rare.category]).toEqual(['rare', 'Dedizione dell\'Esemplare', 2, 'class']);
            expect([tr('uncommon'), tr('rare'), tr('unique')]).toEqual(['Non comune', 'Raro', 'Unico']);
            expect([t('label.uncommon'), t('label.rare'), t('label.unique')]).toEqual(['Non comune', 'Raro', 'Unico']);
            // «Unico»: nessun talento dei dati ha rarita' unique (le regole CSS esistono ma non c'e' un talento su cui vederle)
            expect(getFeats().filter(f => f.rarity === 'unique').map(f => f.name)).toEqual([]);
            // Selettore lingue: `.item-rarity` scrive t('languagePicker.rarity.<r>.one') in minuscolo, la maiuscola iniziale la mette il CSS (::first-letter)
            expect(getLanguageInfo('aklo')?.rarity).toBe('uncommon');
            expect(getLanguageInfo('aklo')?.nameIt).toBe('Aklo');
            expect(getLanguageInfo('akitonian')?.rarity).toBe('rare');
            expect([t('languagePicker.rarity.uncommon.one'), t('languagePicker.rarity.rare.one')]).toEqual(['non comune', 'rara']);
        },
    },
    {
        file: 'O3S5-guerriero-gm-L5', no: 603, name: 'QA3 Guerriero per il GM L5', cls: 'Fighter', level: 5,
        note: 'FA7 e 3C3 (GM > Difficolta\'): PG di livello 5 che puo\' entrare in sessione; il check calcola budget, scala e avvisi della ricetta con le funzioni del riquadro',
        check: (c: Character) => {
            expect(c.level).toBe(5);
            // La ricetta scrive a mano «Livello del gruppo» = 5 e «Numero di PG» = 4 (3C3) oppure 1 (FA7): le stesse funzioni di GMEncounterDifficulty
            const nomi = (size: number) => visibleThreats(size).map(threat => `${t(`gm.encounter.threat.${threat}`)} ${adjustedBudgets(size)[threat]}`);
            // 3C3: con 4 PG la scala ha cinque gradini (GM Core, «Encounter Budget»: 40, 60, 80, 120, 160)
            expect(nomi(4)).toEqual(['Banale 40', 'Basso 60', 'Moderato 80', 'Grave 120', 'Estremo 160']);
            // Un pericolo semplice di livello 5 per un gruppo di livello 5 vale 8 PE (GM Core, «Hazard XP»): fascia Banale
            expect(hazardXp(5, 5, false)).toBe(8);
            const unPericolo = encounterTotal(5, 4, [], [{ level: 5, complex: false, name: 'QA3 trappola' }]);
            expect([unPericolo.xp, unPericolo.threat, unPericolo.issues]).toEqual([8, 'trivial', []]);
            expect(t('gm.encounter.summary').replace('{threat}', t('gm.encounter.threat.trivial')).replace('{xp}', '8')).toBe('Banale (8 PE)');
            expect(t('gm.encounter.budgets').replace('{size}', '4')).toBe('Budget per 4 personaggi');
            // FA7: con 1 PG le fasce che si sovrappongono si saltano («Basso» ha budget 0): quattro gradini e il testo al singolare
            expect(nomi(1)).toEqual(['Banale 10', 'Moderato 20', 'Grave 30', 'Estremo 40']);
            expect(t('gm.encounter.budgetsOne')).toBe('Budget per 1 personaggio');
            expect(t('gm.encounter.mergedTiers')).toBe('Con pochi personaggi alcune fasce si sovrappongono, quindi vengono saltate.');
            // I due pericoli fuori fascia della ricetta (livello 30 e livello -1 contro un gruppo di livello 5): non danno PE e si segnalano senza genere
            const fuori = encounterTotal(5, 1, [], [{ level: 30, complex: false, name: 'QA3 trappola alta' }, { level: -1, complex: false, name: 'QA3 trappola bassa' }]);
            expect([fuori.xp, fuori.threat]).toEqual([0, 'trivial']);
            expect(fuori.issues.map(i => [i.kind, i.name, i.level, i.status])).toEqual([['hazard', 'QA3 trappola alta', 30, 'too-strong'], ['hazard', 'QA3 trappola bassa', -1, 'too-weak']]);
            const chiavi = { 'too-strong': 'gm.encounter.tooStrong', 'too-weak': 'gm.encounter.tooWeak', invalid: 'gm.encounter.invalidLevel' } as const;
            expect(fuori.issues.map(i => t(chiavi[i.status]).replace('{name}', i.name ?? '?').replace('{level}', String(i.level)))).toEqual([
                'QA3 trappola alta (livello 30) è più di 4 livelli sopra il gruppo: troppo forte, le regole non danno PE. Non entra nel conteggio.',
                'QA3 trappola bassa (livello -1) è più di 4 livelli sotto il gruppo: non dà PE. Non entra nel conteggio.',
            ]);
        },
    },
    {
        file: 'O3S5-guerriero-background-L1', no: 604, name: 'QA3 Esploratore delle Terre desolate L1', cls: 'Fighter', level: 1, background: 'Badlands Scout',
        note: '3E5: Sfoglia > Background; il background «Esploratore delle Terre desolate» e i nomi italiani approvati nella 3E (Via Sussurrante, Distese del Mana, tempo parziale)',
        check: (c: Character) => {
            // La scheda ha davvero quel background (il costruttore lo controlla anche per nome)
            expect(backgrounds.find(b => b.id === c.backgroundId)?.name).toBe('Badlands Scout');
            const bg = (name: string) => backgrounds.find(b => b.name === name)!;
            // `descriptionIt` del caricatore e' testo semplice con a capo (la pagina lo scrive in un paragrafo: gli a capo diventano spazi)
            const plain = (s: string | undefined) => (s ?? '').replace(/\s+/g, ' ');
            // Quello che la pagina Sfoglia > Background scrive: nome italiano, nome originale sotto, prima abilita' addestrata, descrizione italiana
            const riga = (name: string) => ({ nome: bg(name).nameIt, originale: bg(name).name, abilita: bg(name).trainedSkills[0] });
            expect(riga('Badlands Scout')).toEqual({ nome: 'Esploratore delle Terre desolate', originale: 'Badlands Scout', abilita: 'survival' });
            expect(riga('Harbor Guard Moonlighter')).toEqual({ nome: 'Guardia Portuale a tempo parziale', originale: 'Harbor Guard Moonlighter', abilita: 'athletics' });
            expect(riga('Whispering Way Scion')).toEqual({ nome: 'Rampollo della Via Sussurrante', originale: 'Whispering Way Scion', abilita: 'religion' });
            expect(riga('Mana Wastes Refugee')).toEqual({ nome: 'Profugo delle Distese del Mana', originale: 'Mana Wastes Refugee', abilita: 'arcana' });
            expect(riga('Gold Falls Regular')).toEqual({ nome: 'Frequentatore di Gold Falls', originale: 'Gold Falls Regular', abilita: 'performance' });
            // Il tag della Conoscenza nel dettaglio (BrowsePage: getLoreNameIt(trainedLore))
            expect([bg('Badlands Scout').trainedLore, getLoreNameIt(bg('Badlands Scout').trainedLore)]).toEqual(['Badlands Lore', 'Conoscenza (Terre desolate)']);
            expect([bg('Whispering Way Scion').trainedLore, getLoreNameIt(bg('Whispering Way Scion').trainedLore)]).toEqual(['Undead Lore', 'Conoscenza (Non Morti)']);
            expect(plain(bg('Badlands Scout').descriptionIt)).toContain('Sei addestrato nell\'abilità Sopravvivenza e nella Conoscenza (Terre desolate).');
            expect(plain(bg('Whispering Way Scion').descriptionIt)).toContain('Prerequisito Regione - Occhio del Terrore');
            expect(plain(bg('Whispering Way Scion').descriptionIt)).toContain('nota come Via Sussurrante');
            expect(plain(bg('Circuit Judge').descriptionIt)).toContain('nelle Distese del Mana');
            expect(plain(bg('Waste Walker').descriptionIt)).toContain('nelle Distese del Mana');
            expect(plain(bg('Mana Wastes Refugee').descriptionIt)).toContain('energie delle Distese del Mana');
        },
    },
];
