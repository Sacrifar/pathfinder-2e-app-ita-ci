import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { getLoreNameIt } from '../data/translations';
import { flattenParentheses, knownNameIt, monsterAcNoteIt, monsterHpNoteIt, monsterSpellNoteIt, nameKey, unwrapWholeParentheses } from './monsterRowsIt';
import {
    monsterDamageTextIt, monsterDefenseTextIt, monsterLanguagesTextIt, monsterSaveNoteIt, monsterSensesTextIt, monsterSkillNameIt, monsterSkillsTextIt,
    monsterSpeedsTextIt,
} from './monsterTextIt';

/* Creature N4: frammenti inglesi delle righe composte (tabelle A, B, C di docs/report/creature-n4.md, approvate dall'utente 2026-12-03). */
describe('N4: nomi già tradotti, senza maiuscole e apostrofi', () => {
    it('ricerca dei nomi', () => {
        expect(nameKey("Shepherd's Touch")).toBe(nameKey('shepherds touch'));
        expect(knownNameIt('speak with plants', ['spell'])).toBe('Parlare con le Piante');
        expect(knownNameIt('command an animal', ['action'])).toBe('Comandare un Animale');
        expect(knownNameIt('heretics smite', ['ability'])).toBe("Percossa dell'Eretico");
        expect(knownNameIt('zzz nonexistent', ['ability', 'spell', 'action'])).toBeUndefined();
        // La capacità della stessa creatura vince
        expect(knownNameIt('web sense', ['ability'], [{ name: 'Web Sense', nameIt: 'Senso Proprio' }])).toBe('Senso Proprio');
    });

    it('sensi: capacità, ordine dei dettagli, bonus, tabella C2 e B2', () => {
        expect(monsterSensesTextIt('darkvision; web sense')).toBe('scurovisione; percezione della ragnatela');
        expect(monsterSensesTextIt('darkvision; entropy sense (imprecise) 30 feet')).toBe("scurovisione; percezione dell'entropia (impreciso) 9 m");
        expect(monsterSensesTextIt('darkvision, scent 60 ft (imprecise); (+25 to Sense Motive)')).toBe('scurovisione, fiuto 18 m (impreciso); (+25 a Intuire le Intenzioni)');
        expect(monsterSensesTextIt('low light vision; hungersense (imprecise) 30 feet')).toBe('visione crepuscolare; senso della fame (impreciso) 9 m');
        // smell magic = «fiuto della magia», come l'intestazione «Fiuto della Magia» (nome approvato dall'utente, revisione di T5)
        expect(monsterSensesTextIt('darkvision; smell magic (imprecise) 60 feet')).toBe('scurovisione; fiuto della magia (impreciso) 18 m');
        expect(monsterSensesTextIt('darkvision; (–2 to hear things)')).toBe('scurovisione; (–2 per udire)');
        expect(monsterSensesTextIt('plantsense 60 feet; soulsense (imprecise) 30 feet')).toBe('senso delle piante 18 m; senso delle anime (impreciso) 9 m');
        expect(monsterSensesTextIt('tremorsense (imprecise) within their entire bound granary or storeroom'))
            .toBe('percezione tellurica (impreciso) in tutto il granaio o la dispensa a cui è vincolato');
        expect(monsterSensesTextIt('tremorsense (imprecise) within their entire bound home')).toBe('percezione tellurica (impreciso) in tutta la casa a cui è vincolato');
        expect(monsterSensesTextIt('darkvision; zzz sense')).toBe('scurovisione; zzz sense');
    });

    it('velocità: capacità, incantesimi e tabella B3', () => {
        expect(monsterSpeedsTextIt('25 ft, burrow 25 ft (earth glide)')).toBe('25 ft, scavo 25 ft (scivolare nella terra)');
        expect(monsterSpeedsTextIt('25 ft, Air Walk 25 ft')).toBe("25 ft, Camminare nell'Aria 25 ft");
        expect(monsterSpeedsTextIt('25 ft, climb 25 ft (climb on stone only)')).toBe('25 ft, scalata 25 ft (scalata solo sulla pietra)');
        expect(monsterSpeedsTextIt('30 ft, swim 30 ft (15 while waterlogged)')).toBe("30 ft, nuoto 30 ft (15 ft quando è zuppo d'acqua)");
    });

    it('difese: «X effects», capacità, tratti, materiali, tabella B4', () => {
        expect(monsterDefenseTextIt('disease, sleep, visual')).toBe('malattia, effetti di sonno, effetti visivi');
        expect(monsterDefenseTextIt('precision, swarm mind')).toBe('precisione, mente di sciame');
        expect(monsterDefenseTextIt('blinded, light')).toBe('Accecato, luce');
        expect(monsterDefenseTextIt('spells 10 (except cold, earth, water)')).toBe('incantesimi 10 (eccetto freddo, terra, acqua)');
        expect(monsterDefenseTextIt('physical 15 (except adamantine, orichalcum)')).toBe('fisico 15 (eccetto adamantio, oricalco)');
        expect(monsterDefenseTextIt('area damage 5, salt 5, peachwood 5')).toBe('danni ad area 5, sale 5, legno di pesco 5');
        expect(monsterDefenseTextIt('fortune effects, misfortune effects')).toBe('effetti di fortuna, effetti di sfortuna');
    });

    it('difese: una voce ripetuta compare una volta sola (Banshee salvata prima del fix: «paralyzed» due volte)', () => {
        expect(monsterDefenseTextIt('bleed, paralyzed, paralyzed, poison')).toBe('sanguinamento, Paralizzato, veleno');
        // QA n253: note degli incantesimi, rango e senso dell'ecolocalizzazione
        expect(monsterSpellNoteIt('3rd')).toBe('3° rango');
        expect(monsterSpellNoteIt('Constant 3rd')).toBe('costante, 3° rango');
        expect(monsterSpellNoteIt('All Alignments')).toBe('tutti gli allineamenti');
        expect(monsterSpellNoteIt('Bludgeoning, Water')).toBe('contundente, acqua');
        expect(monsterSensesTextIt('echolocation 40 ft')).toBe('ecolocalizzazione 12 m');
        expect(monsterDefenseTextIt('fire 5, fire 5, cold 5')).toBe('fuoco 5, freddo 5');
    });

    it('TS: tradizioni, senza tipo, tabella B7, tutto o niente', () => {
        expect(monsterSaveNoteIt('+2 status to all saves vs. divine')).toBe('+2 di stato a tutti i tiri salvezza contro la magia divina');
        expect(monsterSaveNoteIt('+2 status to all saves vs primal')).toBe('+2 di stato a tutti i tiri salvezza contro la magia primordiale');
        expect(monsterSaveNoteIt('+2 to will saves vs. emotion')).toBe('+2 ai tiri salvezza su Volontà contro gli effetti di emozione');
        expect(monsterSaveNoteIt('+1 status to all saves vs. evil')).toBe('+1 di stato a tutti i tiri salvezza contro gli effetti del male');
        expect(monsterSaveNoteIt('+12 to fortitude saves vs. Grapple, Reposition, or Shove'))
            .toBe('+12 ai tiri salvezza su Tempra contro Afferrare, Riposizionare o Spingere');
        expect(monsterSaveNoteIt('+2 status to all saves vs. magic, iron mind')).toBe('+2 di stato a tutti i tiri salvezza contro la magia, mente di ferro');
        expect(monsterSaveNoteIt('hidden mind')).toBe('mente nascosta');
    });

    it('linguaggi: telepatia minuscola, incantesimi, tabella B8', () => {
        expect(monsterLanguagesTextIt('Common, Daemonic (telepathy 100 feet)')).toBe('Comune, Demoniaco (telepatia 30 m)');
        expect(monsterLanguagesTextIt('Arboreal, Common, Fey (Speak with Plants)')).toBe('Arboreo, Comune, Fatato (Parlare con le Piante)');
        expect(monsterLanguagesTextIt('Common ((can\'t speak any language))')).toBe('Comune (non può parlare alcuna lingua)');
        expect(monsterLanguagesTextIt('Sussuran (cant speak any language, Telepathy 100, Truespeech)')).toBe('Sussurrante (non può parlare alcuna lingua, Telepatia 100, Parola Verace)');
        expect(monsterLanguagesTextIt('(One Spoken by its Creator (typically Common))')).toBe('(una parlata dal suo creatore, di solito il Comune)');
        expect(monsterLanguagesTextIt('Common, Fey (Speak with Plants (Fungi Only))')).toBe('Comune, Fatato (Parlare con le Piante: solo funghi)');
        expect(monsterLanguagesTextIt('Chthonian (Telepathy (Touch Only))')).toBe('Ctonio (Telepatia: solo contatto)');
        expect(monsterLanguagesTextIt('Common, Draconic (All common languages, 5 additional languages)')).toBe('Comune, Draconico (tutte le lingue comuni, altre 5 lingue)');
        expect(monsterLanguagesTextIt('Diabolic (Can\'t speak any language, Fiendish telepathy 100 feet)')).toBe('Diabolico (non può parlare alcuna lingua, telepatia immonda 30 m)');
    });

    it('abilità: azioni, tabella B1, due bonus, Conoscenze', () => {
        expect(monsterSkillsTextIt('Athletics +8 (+10 to Disarm or Grapple)')).toBe('Atletica +8 (+10 a Disarmare o Afferrare)');
        expect(monsterSkillsTextIt('Stealth +7 (+11 in water)')).toBe('Furtività +7 (+11 in acqua)');
        expect(monsterSkillsTextIt('Stealth +7 (+9 in icy areas, +11 in snowy areas)')).toBe('Furtività +7 (+9 in zone ghiacciate, +11 in zone innevate)');
        expect(monsterSkillsTextIt('Stealth +7 (+11 zzz unknown)')).toBe('Furtività +7 (+11 zzz unknown)');
        expect(monsterSkillNameIt('Lore (any one subcategory)')).toBe('Conoscenza (una sottocategoria a scelta)');
        expect(monsterSkillNameIt('Dwelling Lore (applies only to the dungeon they live in)')).toBe('Conoscenza (Dimora) (solo il dungeon in cui vive)');
        expect(getLoreNameIt('Torture Lore')).toBe('Conoscenza (Tortura)');
        expect(getLoreNameIt('Sinspawn Lore')).toBe('Conoscenza (Progenie del Peccato)');
        expect(getLoreNameIt('Abaddon Lore')).toBe('Conoscenza (Abaddon)');
    });

    it('Colpi: suffisso della capacità, condizione con durata, tabella C3', () => {
        const own = [{ name: 'Drink Blood', nameIt: 'Bere Sangue' }];
        expect(monsterDamageTextIt('1d10+8 piercing plus vampire nosferatu drink blood', own)).toBe('1d10+8 perforante più Bere Sangue');
        expect(monsterDamageTextIt('1d6 piercing plus off-Guard for 1 round')).toBe('1d6 perforante più impreparato per 1 round');
        expect(monsterDamageTextIt('1d6 piercing plus lethargy poison')).toBe('1d6 perforante più Veleno di Letargia');
        expect(monsterDamageTextIt('2d8 bludgeoning plus mutilating bite')).toBe('2d8 contundente più Morso Mutilante');
    });
});

describe('N4: note di CA, PF e incantesimi', () => {
    it('CA (tabella B5)', () => {
        expect(monsterAcNoteIt('(13 when broken); construct armor')).toBe('(13 quando è Rotto); armatura del costrutto');
        expect(monsterAcNoteIt('37 with shield raised, all-around vision')).toBe('37 con lo scudo alzato, visione totale');
        expect(monsterAcNoteIt('(22 against prey; see Spirit Hunter)')).toBe('22 contro la preda; vedi Cacciatore di Spiriti');
        expect(monsterAcNoteIt('+1 status vs. unholy creatures')).toBe('+1 di stato contro le creature empie');
        expect(monsterAcNoteIt('zzz unknown')).toBe('zzz unknown');
    });

    it('CA «N while X» (QA n240 FL2): lo stato si traduce in generale, uno stato ignoto resta invariato', () => {
        expect(monsterAcNoteIt('(24 while Dug In)')).toBe('24 mentre ha Rafforzato la Posizione');
        expect(monsterAcNoteIt('(24 while in armored apotheosis form)')).toBe('24 mentre è in forma di Apoteosi Corazzata');
        expect(monsterAcNoteIt('(19 while withdrawn into its shell)')).toBe('19 mentre è ritirato nel guscio');
        expect(monsterAcNoteIt('15 while waterlogged')).toBe("15 mentre è zuppo d'acqua");
        expect(monsterAcNoteIt('while Touching Metal')).toBe('mentre tocca il metallo');
        expect(monsterAcNoteIt('(21 while inhabiting a body)')).toBe('21 mentre Abita un Corpo');
        // vermlek-centaur-3-4 e yoh-souran: il nome del mezzo resta in originale
        expect(monsterAcNoteIt('(23 while Inhabiting a Centaur Body)')).toBe('23 mentre abita un corpo di centauro');
        expect(monsterAcNoteIt('42 while piloting Solar Jian II')).toBe('42 mentre pilota Solar Jian II');
        expect(monsterAcNoteIt('42 while zzz unknown')).toBe('42 while zzz unknown');
    });

    it('PF (tabella B6 e regole delle capacità)', () => {
        expect(monsterHpNoteIt('(4 segments); Thresholds 60 (3 segments), 30 (2 segments)')).toBe('(4 segmenti); Soglie 60 (3 segmenti), 30 (2 segmenti)');
        expect(monsterHpNoteIt('regeneration 30 (deactivated by acid or fire)')).toBe('rigenerazione 30 (disattivata da acido o fuoco)');
        expect(monsterHpNoteIt('coffin restoration, fast healing 7, void healing')).toBe('ripristino della bara, guarigione rapida 7, guarigione del vuoto');
        expect(monsterHpNoteIt('(fast healing 5)')).toBe('(guarigione rapida 5)');
        expect(monsterHpNoteIt('planar fast healing 5')).toBe('guarigione rapida planare 5');
    });

    it('incantesimi (tabella B9)', () => {
        expect(monsterSpellNoteIt('Self Only')).toBe('solo su sé stesso');
        expect(monsterSpellNoteIt('Phistophilus Only')).toBe('solo Phistophilus'); // nome lasciato in originale (N2)
        expect(monsterSpellNoteIt('See Dominate')).toBe('vedi Dominare');
        expect(monsterSpellNoteIt('to Astral Plane, Elemental Planes, or the Universe only')).toBe("solo verso il Piano Astrale, i Piani Elementali o l'Universo");
        expect(monsterSpellNoteIt('self only, to or from the Netherworld only')).toBe("solo su sé stesso, solo da o verso l'Oltretomba");
        expect(monsterSpellNoteIt("Doesn't Require Secondary Casters")).toBe('non richiede incantatori secondari');
        expect(monsterSpellNoteIt('target is transformed into rusty iron, not stone')).toBe('il bersaglio diventa ferro arrugginito, non pietra');
        expect(monsterSpellNoteIt('DC 23')).toBe('CD 23');
        // QA n249: Eumenide e Bhuta di Tanglebriar (note intere e «X Only» con piante e funghi)
        expect(monsterSpellNoteIt('Self Only, no Planar Key Required for Amneros and the Plane the Quarry is on'))
            .toBe('solo su sé stesso, non serve una chiave planare per Amneros e per il piano in cui si trova la preda');
        expect(monsterSpellNoteIt("Only While Within the Tar Root's Cursed Domain")).toBe('solo mentre è nel Dominio Maledetto del Tar Root');
        expect(monsterSpellNoteIt('Plants and Fungi Only')).toBe('solo piante e funghi');
        expect(monsterSpellNoteIt('Within Cursed Domain Only')).toBe('solo nel Dominio Maledetto');
        expect(monsterSpellNoteIt('zzz unknown')).toBe('zzz unknown');
    });

    it('residui creature 2026-12-06: miglia, etichette dei TS, lingue, Conoscenze e note dei sensi', () => {
        // Miglia → chilometri (1 mile = 1,5 km), anche nelle parentesi dei dettagli
        expect(monsterSensesTextIt('low light vision; dander scent (1 mile, imprecise)')).toContain('(1,5 km');
        expect(monsterSensesTextIt('darkvision, scent 2 miles (imprecise)')).toBe('scurovisione, fiuto 3 km (impreciso)');
        // Etichetta del TS davanti al dettaglio e forme libere di «vs.»
        expect(monsterSaveNoteIt('Will: (+1 status to all saves vs. magic)')).toBe('Volontà: (+1 di stato a tutti i tiri salvezza contro la magia)');
        expect(monsterSaveNoteIt('Reflex: (+10 vs. traps)')).toBe('Riflessi: (+10 ai tiri salvezza contro le trappole)');
        expect(monsterSaveNoteIt('+1 status on all saves vs. poison')).toBe('+1 di stato a tutti i tiri salvezza contro il veleno');
        expect(monsterSaveNoteIt('+2 circumstance vs. fear')).toBe('+2 di circostanza ai tiri salvezza contro la paura');
        // Lingue: Muan (Ambush Copse), numeri e aggettivi, nomi pre-Remaster in minuscolo
        expect(monsterLanguagesTextIt("Common, Fey (Muan cant speak any language)")).toBe('Comune, Fatato (Muan, non può parlare alcuna lingua)');
        expect(monsterLanguagesTextIt('Common (plus five additional languages)')).toContain('più altre cinque lingue');
        expect(monsterLanguagesTextIt('Common (up to 3 additional languages)')).toContain('fino a 3 altre lingue');
        expect(monsterLanguagesTextIt('Common (one planar language)')).toContain('una lingua planare');
        expect(monsterLanguagesTextIt('Common (one elemental language (aquan auran ignan or terran))')).not.toMatch(/aquan|auran|ignan|terran/);
        expect(monsterLanguagesTextIt('Taldane, arcadian')).not.toMatch(/Taldane|arcadian/);
        // Articolo davanti al nome della lingua: «l'» davanti a vocale
        expect(monsterLanguagesTextIt('Common (typically elven)')).toContain("di solito l'Elfico");
        expect(monsterLanguagesTextIt('Common (typically common)')).toContain('di solito il Comune');
        // Conoscenze con la nota dei PNG
        expect(monsterSkillsTextIt('Settlement Lore (one settlement the dragon controls) +38')).toBe('Conoscenza (Insediamento) (un insediamento controllato dal drago) +38');
        expect(monsterSkillsTextIt('Woodland Lore (Applies Only to the Woodland the Waldgeist is Bonded To) +21')).toBe('Conoscenza (Bosco) (solo il bosco a cui il waldgeist è legato) +21');
        expect(monsterSkillsTextIt('Lore about a magical creature type +16')).toBe('Conoscenza (un tipo di creatura magica) +16');
        // Note dei sensi senza parentesi
        expect(monsterSensesTextIt('darkvision; +10 to find traps')).toBe('scurovisione; +10 per trovare trappole');
    });

    it('QA n252: «treat as», «only» nei linguaggi e nei sensi, «vs.» nella CA e nei TS, parentesi doppie', () => {
        // Uomo-Ape di Bellis: ogni parte della nota con virgole va in italiano
        expect(monsterSpellNoteIt('Bee Swarms Only, Treat as Wasp Swarms')).toBe("solo sciami d'api, trattali come sciami di vespe");
        expect(monsterLanguagesTextIt('Common, Wildsong (speak with animals (insects only))')).toBe('Comune, Canto Selvaggio (parlare con gli animali: solo insetti)');
        expect(monsterLanguagesTextIt('Common, Fey (speak with plants (weeds only))')).toBe('Comune, Fatato (parlare con le piante: solo erbacce)');
        // Scassinatori della Nona Armata e delle Strisce Blu
        expect(monsterAcNoteIt('22 vs. traps')).toBe('22 contro le trappole');
        expect(monsterAcNoteIt('(22 vs. traps)')).toBe('22 contro le trappole');
        expect(monsterAcNoteIt('or 36 vs. non-magical')).toBe('o 36 contro gli attacchi non magici');
        expect(flattenParentheses('(darkvision; (+11 per trovare trappole))')).toBe('(darkvision; +11 per trovare trappole)');
        expect(flattenParentheses('Aklo ((non può parlare), telepatia 30 m)')).toBe('Aklo (non può parlare, telepatia 30 m)');
        expect(flattenParentheses('Comune (un\'altra lingua (di solito il Kholo))')).toBe("Comune (un'altra lingua, di solito il Kholo)");
        expect(flattenParentheses('(a (b)')).toBe('(a (b)');
        expect(monsterLanguagesTextIt("Aklo ((can't speak any language), telepathy 100 feet)")).toBe('Aklo (non può parlare alcuna lingua, telepatia 30 m)');
        expect(monsterSensesTextIt('darkvision; detect alignment (good only)')).toBe("scurovisione; individuazione dell'allineamento (solo buono)");
        expect(monsterSaveNoteIt('Reflex: (+11 vs. traps); (+11 Reflex vs. traps)')).toBe('Riflessi: (+11 ai tiri salvezza contro le trappole); (+11 ai tiri salvezza su Riflessi contro le trappole)');
        expect(flattenParentheses('(scurovisione, fiuto (impreciso) 9 m)')).toBe('(scurovisione, fiuto (impreciso) 9 m)');
        expect(flattenParentheses('(scurovisione; (+11 per trovare trappole), fiuto (vago))')).toBe('(scurovisione; +11 per trovare trappole, fiuto (vago))');
        expect(monsterLanguagesTextIt('Common, Jotun, Necril (telepathy (with its creator only) 100 feet)')).toBe('Comune, Jotun, Necril (telepatia 30 m: solo con il suo creatore)');
        expect(monsterSaveNoteIt('Will: (or +2 vs. higher-ranking members of the cult)')).toBe('Volontà: (o +2 ai tiri salvezza contro i membri di rango superiore del culto)');
    });

    it('QA n252 (ricontrollo): la nota di CA o di TS avvolta tutta in una parentesi si mostra senza, le parentesi che servono restano', () => {
        // Scassinatori delle Strisce Blu e della Nona Armata: stessa forma
        expect(monsterAcNoteIt('(22 vs. traps)')).toBe(monsterAcNoteIt('22 vs. traps'));
        expect(monsterAcNoteIt('(22 vs. traps)')).toBe('22 contro le trappole');
        expect(monsterAcNoteIt('(22 against traps)')).toBe('22 contro le trappole');
        expect(monsterAcNoteIt('(42 vs. reactions and ranged weapon attacks)')).toBe('42 contro le reazioni e gli attacchi a distanza con armi');
        expect(monsterAcNoteIt('(15 with shield raised)')).toBe('15 con lo scudo alzato');
        // Due parti: la parentesi della prima serve a separarla dalla seconda
        expect(monsterAcNoteIt('(13 when broken); construct armor')).toBe('(13 quando è Rotto); armatura del costrutto');
        // TS: nota intera avvolta o etichettata
        expect(monsterSaveNoteIt('(Reflex +16 against damaging effects)')).toBe(monsterSaveNoteIt('Reflex +16 against damaging effects'));
        expect(monsterSaveNoteIt('(Reflex +16 against damaging effects)')).toBe('Riflessi +16 contro gli effetti dannosi');
        expect(monsterSaveNoteIt('Reflex: (+10 vs. traps)')).toBe('Riflessi: (+10 ai tiri salvezza contro le trappole)');
        // Revisione #573 (B1): elenchi «X, Y, and Z» con le condizioni del glossario, bonus senza «vs.»
        expect(monsterSaveNoteIt('+2 status to all saves vs. bleed, death effects, disease, doomed, fatigued, paralyzed, poison, and sickened'))
            .toBe('+2 di stato a tutti i tiri salvezza contro il sanguinamento, gli effetti di morte, le malattie, Condannato, Affaticato, Paralizzato, il veleno e Nauseato');
        expect(monsterSaveNoteIt('+1 circumstance to all saves vs. disease, poison, and radiation')).toBe('+1 di circostanza a tutti i tiri salvezza contro le malattie, il veleno e le radiazioni');
        expect(monsterSaveNoteIt('+1 status to all saves vs. spells (+4 status vs. earth)')).toBe('+1 di stato a tutti i tiri salvezza contro gli incantesimi (+4 di stato ai tiri salvezza contro gli effetti di terra)');
        expect(monsterSaveNoteIt('+1 to all saves vs. magic, +2 item to saves vs. fear and effects that render him clumsy, doomed, drained, enfeebled, or fatigued'))
            .toBe('+1 a tutti i tiri salvezza contro la magia, +2 di oggetto ai tiri salvezza contro la paura, gli effetti che lo rendono Maldestro, Condannato, Prosciugato, Infiacchito o Affaticato');
        expect(monsterSaveNoteIt('+2 to Grab an Edge')).toBe('+2 ad Aggrapparsi a un Bordo');
        expect(monsterSaveNoteIt('+2 status to all saves vs. magic, -2 to all saves (if heartstone is lost)'))
            .toBe('+2 di stato a tutti i tiri salvezza contro la magia, -2 a tutti i tiri salvezza (se la pietracuore va perduta)');
        expect(monsterSaveNoteIt("+2 status to all saves vs. magic, -2 to all saves if Skarja doesn't have her heartstone"))
            .toBe('+2 di stato a tutti i tiri salvezza contro la magia, -2 a tutti i tiri salvezza se Skarja non ha la sua pietracuore');
        expect(monsterSaveNoteIt('+2 status to all non-primal emotion effects')).toBe('+2 di stato a tutti i tiri salvezza contro gli effetti di emozione non primordiali');
        expect(monsterSaveNoteIt('+1 status to all saves vs. disease (critical failures become failures against diseases)'))
            .toBe('+1 di stato a tutti i tiri salvezza contro le malattie (i fallimenti critici contro le malattie diventano fallimenti)');
        // Testo dell'abilità passiva del Dreshkan: stessa forma della nota dei TS, condizioni maiuscole (glossario)
        const bestiary = readFileSync(resolve(__dirname, '../data/i18n/creatures-bestiary-texts/lotto-2.it.json'), 'utf8');
        expect(bestiary).toContain('+2 di stato a tutti i tiri salvezza contro il sanguinamento, gli effetti di morte, le malattie, Condannato, Affaticato, Paralizzato, il veleno e Nauseato');
        expect(unwrapWholeParentheses('(a) (b)')).toBe('(a) (b)');
        expect(unwrapWholeParentheses('(a (b))')).toBe('a (b)');
        expect(unwrapWholeParentheses('(a')).toBe('(a');
    });

    it('QA n252 (ricontrollo): condizioni della CA e «mythic resilience» in italiano', () => {
        expect(monsterAcNoteIt('(14 without mage armor)')).toBe('14 senza Armatura Mistica');
        expect(monsterAcNoteIt('(with mage armor)')).toBe('con Armatura Mistica');
        expect(monsterAcNoteIt('16 with mage armor')).toBe('16 con Armatura Mistica');
        expect(monsterAcNoteIt('(15 when crumbling)')).toBe('15 quando si sgretola');
        expect(monsterAcNoteIt('(26 if rune is disabled)')).toBe('26 se la runa è disattivata');
        expect(monsterAcNoteIt('(27 in moonlight)')).toBe('27 alla luce della luna');
        expect(monsterAcNoteIt('(39 with shield)')).toBe('39 con lo scudo');
        expect(monsterAcNoteIt('(30 with shield raised, 32 behind cover)')).toBe('30 con lo scudo alzato, 32 dietro copertura');
        expect(monsterAcNoteIt('AC 13 when broken')).toBe('CA 13 quando è Rotto');
        expect(monsterAcNoteIt('(11 when broken); guardian construct armor')).toBe('(11 quando è Rotto); armatura del costrutto guardiano');
        expect(monsterAcNoteIt('(4 segments); Thresholds 80 (3 segments), 40 (2 segments)')).toBe('(4 segmenti); Soglie 80 (3 segmenti), 40 (2 segmenti)');
        expect(monsterSaveNoteIt('mythic resilience (Fort and Ref)')).toBe('Resilienza Mitica (Tempra e Riflessi)');
        expect(monsterSaveNoteIt('mythic resilience (all saves)')).toBe('Resilienza Mitica (tutti i tiri salvezza)');
        expect(monsterSaveNoteIt('+2 status to all saves vs. emotion; mythic resilience (Will)')).toBe('+2 di stato a tutti i tiri salvezza contro gli effetti di emozione; Resilienza Mitica (Volontà)');
    });

    it('note degli incantesimi dell\'elenco QA n249: nessuna parola funzionale inglese', () => {
        const list = readFileSync(resolve(__dirname, '../../docs/report/note-incantesimi-inglesi-n249.txt'), 'utf8')
            .split(/\r?\n/).filter(line => /^\d+\t/.test(line) && line.split('\t').length >= 3);
        expect(list.length).toBeGreaterThanOrEqual(90);
        const english = /\b(the|only|of|to|and|or|with|from|into|instead|rather|than|who|are|be|is|can|must|any|when|each|while|within|in the)\b/i;
        const bad: string[] = [];
        for (const line of list) {
            const pieces = line.split('\t')[1].split(' | ');
            // La nota intera, con le voci unite da virgola come nei dati (elenchi di piani compresi)
            const whole = monsterSpellNoteIt(pieces.join(', '));
            if (english.test(whole.replace(/'/g, ' '))) bad.push(`${pieces.join(', ')} → ${whole}`);
        }
        expect(bad).toEqual([]);
    });
});
