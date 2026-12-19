/**
 * Fixture QA per le ricette dell'ondata 3, area S6 (creature e testi). Numeri `no` da 650 a 699.
 *
 * O3S6-mago-evocazioni-riti-L20: il Mago L20 di `Q10` (Evoca Animale preparato ai ranghi 1, 2, 3 e 5) con in più tre riti già imparati. Serve alle
 * righe CN1, CD1 (selettore delle evocazioni: Volpe Evanescente, Cammello, Bisonte, Cane da Guardia), CB2 (un'evocazione già fatta, da riaprire a
 * rete spenta) e ST1 (riti: riga della scheda «Rituali» e browser). I numeri del `check` vengono dalle regole (Player Core p. 360 per il livello
 * massimo della creatura per rango; dati Foundry dei riti) e da un conteggio indipendente sull'indice delle creature, non dall'output dell'app.
 */
import { expect } from 'vitest';
import type { QaSpec } from './qaFixtureBuilder';
import { qaSpellId } from './qaFixtureBuilder';
import { getSpells } from '../../data/pf2e-loader';
import { backgrounds } from '../../data';
import { getCreatureIndex } from '../../data/creatureIndex';
import { getSummonSourceRanks, getSummonSpellSources } from '../summonSources';
import { defaultSummonRank, filterSummonCandidates, hideBeginnerBoxTwins } from '../summonRules';
import { creatureNameIt } from '../creatureNames';
import { creatureNameMatches } from '../summonLocalization';
import { localizeTrait } from '../traitLabel';
import { localizeCastTime } from '../spellText';
import { ritualFacts } from '../rituals';
import { monsterSkillsTextIt } from '../monsterTextIt';
import { it as itDict } from '../../i18n/it';

const t = (key: string) => (itDict as Record<string, string>)[key] ?? key;
const RITI = ['Consecrate', 'Demonic Pact', 'Construct Mindscape'] as const;

/** Creature del selettore (Evoca Animale) al rango dato, come le elenca il selettore: stesso filtro e stessa scelta dei gemelli «(BB)» */
function elencoAlRango(index: Awaited<ReturnType<typeof getCreatureIndex>>, rango: number) {
    return hideBeginnerBoxTwins(filterSummonCandidates(index, 'summon-animal', rango));
}

export const QA_SPECS_O3S6: QaSpec[] = [
    {
        file: 'O3S6-mago-evocazioni-riti-L20', no: 650, name: 'QA3 Mago evocazioni e riti L20', cls: 'Wizard', level: 20,
        base: 'Q10-mago-maestria-evocazioni-L20.json',
        note: 'O3S6 (CN1, CD1, CB2, ST1): Mago L20 con Evoca Animale ai ranghi 1/2/3/5 (selettore: Volpe Evanescente, Cammello, Bisonte, Cane da Guardia) e i riti Consacrare, Patto Demoniaco, Costruire Paesaggio Mentale già imparati',
        patch: c => ({ spellcasting: { ...c.spellcasting!, rituals: RITI.map(qaSpellId) } }),
        check: async c => {
            // ---- riti: id imparati e testo italiano di riga e riquadri (stesse funzioni di RitualsTab / RitualFacts)
            expect(c.spellcasting?.rituals).toEqual(RITI.map(qaSpellId));
            const rito = (nome: string) => getSpells().find(s => s.name === nome)!;
            const fatti = (nome: string) => ritualFacts(rito(nome), 'it', t).map(f => `${f.label}: ${f.value}`);
            // Consacrare: Player Core, rito di rango 2, 3 giorni; prova primaria Religione, secondaria Artigianato e Intrattenere con 2 incantatori
            expect(rito('Consecrate').rank).toBe(2);
            expect(localizeCastTime(rito('Consecrate').castTime, 'it')).toBe('3 giorni');
            expect(fatti('Consecrate')).toEqual([
                'Primario: Religione',
                'Secondario: Artigianato, Intrattenere ×2',
                'Costo: incenso raro e offerte per un valore totale di 20 mo × il rango dell\'incantesimo',
            ]);
            // Patto Demoniaco: rango 1, 1 giorno; nessun incantatore secondario e nessun costo nei dati: solo il riquadro «Primario»
            expect(rito('Demonic Pact').rank).toBe(1);
            expect(localizeCastTime(rito('Demonic Pact').castTime, 'it')).toBe('1 giorno');
            expect(fatti('Demonic Pact')).toEqual(['Primario: Religione (esperto; devi essere un demone)']);
            // Costruire Paesaggio Mentale: rango 5, 1 giorno
            expect(rito('Construct Mindscape').rank).toBe(5);
            expect(localizeCastTime(rito('Construct Mindscape').castTime, 'it')).toBe('1 giorno');
            expect(fatti('Construct Mindscape')).toEqual([
                'Primario: Arcano o Occultismo (maestro)',
                'Secondario: Arcano o Occultismo, Artigianato ×2',
                'Costo: argilla, legno o altri materiali da modellazione preziosi per un valore di rango dell\'incantesimo × 20 mo',
            ]);

            // ---- selettore delle evocazioni: ranghi offerti = ranghi in cui Evoca Animale è preparato (1, 2, 3, 5)
            const fonti = getSummonSpellSources(c);
            expect(getSummonSourceRanks(fonti, 'summon-animal')).toEqual([1, 2, 3, 5]);
            // il rango di partenza chiesto è il più alto con slot (10: il Mago L20 ha uno slot di 10°), il selettore lo porta al più alto offerto sotto di esso
            expect(defaultSummonRank(c, 'summon-animal')).toBe(10);
            const indice = await getCreatureIndex();
            const nomiIt = (rango: number) => elencoAlRango(indice, rango).map(e => creatureNameIt(e.name));
            // livello massimo della creatura per rango (Player Core p. 360): rango 1 → −1, 2 → 1, 3 → 2, 5 → 5
            const volpe = indice.find(e => e.name === 'Fading Fox')!, cammello = indice.find(e => e.name === 'Camel')!, bisonte = indice.find(e => e.name === 'Bison')!, cane = indice.find(e => e.name === 'Guard Dog')!;
            expect([volpe.level, cammello.level, bisonte.level, cane.level]).toEqual([2, 1, 4, -1]);
            expect(nomiIt(5)).toEqual(expect.arrayContaining(['Volpe Evanescente', 'Cammello', 'Bisonte', 'Cane da Guardia']));
            expect(nomiIt(3)).toEqual(expect.arrayContaining(['Volpe Evanescente', 'Cammello', 'Cane da Guardia']));
            expect(nomiIt(3)).not.toContain('Bisonte');
            expect(nomiIt(2)).toEqual(expect.arrayContaining(['Cammello', 'Cane da Guardia']));
            expect(nomiIt(2)).not.toContain('Volpe Evanescente');
            expect(nomiIt(1)).toContain('Cane da Guardia');
            expect(nomiIt(1)).not.toContain('Cammello');
            // conteggio mostrato nell'intestazione («Creature: N · livello massimo L»), contato sull'indice a parte: comuni, non Weak/Elite, tratto animale,
            // livello <= massimo, un nome per creatura (Remaster preferita), senza i gemelli «(BB)»: rango 1 → 36, 2 → 112, 3 → 166, 5 → 281
            expect([1, 2, 3, 5].map(r => elencoAlRango(indice, r).length)).toEqual([36, 112, 166, 281]);
            // la ricerca «volpe evanescente» (nome italiano) trova una sola creatura; «volpe» ne trova di più (Angry Fox, Red Fox, Loyal Giant Fox, Fading Fox)
            expect(elencoAlRango(indice, 5).filter(e => creatureNameMatches(e.name, 'volpe evanescente')).map(e => e.name)).toEqual(['Fading Fox']);
            expect(elencoAlRango(indice, 5).filter(e => creatureNameMatches(e.name, 'volpe')).map(e => creatureNameIt(e.name)).sort()).toEqual(['Volpe Evanescente', 'Volpe Furiosa', 'Volpe Gigante Fedele', 'Volpe Rossa']);
            // nomi della tabella approvata (D1: Adepto, Furfante di Abberton, Bava Abissale; L0a: Anguilla Elettrica; lotto 1 dei nomi: Servitore Seugathi);
            // un nome che non è in nessuna tabella resta com'è (nome inventato: non cambia quando si uniscono i lotti dei nomi)
            expect([creatureNameIt('Adept'), creatureNameIt('Abberton Ruffian'), creatureNameIt('Abyssal Drool'), creatureNameIt('Electric Eel'), creatureNameIt('Seugathi Servant'), creatureNameIt('Qazzle Fixture Beast')])
                .toEqual(['Adepto', 'Furfante di Abberton', 'Bava Abissale', 'Anguilla Elettrica', 'Servitore Seugathi', 'Qazzle Fixture Beast']);
            // riga «Abilità» dello statblock: dati Foundry dell'Abberton Ruffian (Atletica 5, Inganno 3, Intimidire 3, Furto 3, Gambling Lore +1); «Gambling» = «Gioco d'Azzardo» (D1, approvato 2026-12-02)
            expect(monsterSkillsTextIt('Athletics +5, Deception +3, Intimidation +3, Thievery +3, Gambling Lore +1'))
                .toBe('Atletica +5, Inganno +3, Intimidire +3, Furto +3, Conoscenza (Gioco d\'Azzardo) +1');
            expect(monsterSkillsTextIt('Arcana +5, Diplomacy +3, Occultism +5, Society +5, Scribing Lore +5')).toBe('Arcano +5, Diplomazia +3, Occultismo +5, Società +5, Conoscenza (Scrittura) +5');
            // ---- ST3: prerequisiti «Regione - …» dei background (Sfoglia → Background legge `description` / `descriptionIt` del background): 10 regioni, 72 background
            const regioni: Array<[regioneEn: string, regioneIt: string, backgroundEn: string, backgroundIt: string]> = [
                ['Impossible Lands', 'Terre Impossibili', 'Alkenstar Tinker', 'Ramaio di Alkenstar'],
                ['High Seas', 'Alti Mari', 'Aspiring Free-Captain', 'Aspirante Capitano Libero'],
                ['Broken Lands', 'Terre Spezzate', 'Aspiring River Monarch', 'Aspirante Monarca del Fiume'],
                ['Old Cheliax', 'Vecchio Cheliax', 'Atteran Rancher', 'Allevatore Atteran'],
                ['Mwangi Expanse', 'Espansione Mwangi', 'Bekyar Restorer', 'Restauratore Bekyar'],
                ['Eye of Dread', 'Occhio del Terrore', 'Belkzen Slayer', 'Cacciatore Belkzen'],
                ['Golden Road', 'Strada d\'Oro', 'Black Market Smuggler', 'Contrabbandiere del Mercato Nero'],
                ['Absalom and Starstone Isle', 'Absalom e l\'Isola della Pietra Stellare', 'Child of the Puddles', 'Figlio delle Pozzanghere'],
                ['Shining Kingdoms', 'Regni Splendenti', 'Final Blade Survivor', 'Sopravvissuto della Lama Finale'],
                ['Saga Lands', 'Terre delle Saghe', 'Mammoth Speaker', 'Portavoce dei Mammut'],
            ];
            for (const [regioneEn, regioneIt, backgroundEn, backgroundIt] of regioni) {
                const bg = backgrounds.find(b => b.name === backgroundEn)!;
                expect(bg.nameIt, backgroundEn).toBe(backgroundIt);
                expect(bg.description, backgroundEn).toContain(`Region - ${regioneEn}`);
                expect(bg.descriptionIt, backgroundEn).toContain(`Prerequisito Regione - ${regioneIt}`);
                expect(bg.descriptionIt, backgroundEn).not.toContain('Region -');
            }
            const conRegione = backgrounds.filter(b => /\bRegion - /.test(b.description));
            expect(conRegione).toHaveLength(72);
            expect(conRegione.filter(b => /\bRegion - /.test(b.descriptionIt ?? ''))).toEqual([]);
            // «Esploratore delle Terre desolate» (Badlands Scout), che il QA ha aperto, non ha il prerequisito di regione
            expect(backgrounds.find(b => b.name === 'Badlands Scout')?.description).not.toContain('Region -');
            // riga del selettore: «Liv. N · Animale»
            expect(t('summonPicker.level').replace('{level}', String(volpe.level))).toBe('Liv. 2');
            expect(volpe.traits.filter(x => x !== 'summoned').slice(0, 3).map(x => localizeTrait(x, 'it', t, true)).join(', ')).toBe('Animale');
        },
    },
];
