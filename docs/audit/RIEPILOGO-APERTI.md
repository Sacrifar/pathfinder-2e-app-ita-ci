# Riepilogo aperti dell'audit per classe

Documento per chi riparte da zero dopo aver archiviato le sessioni. Stato: branch `integrazione/fix-classi`, HEAD `dc4234f2` + modifiche NON committate (lotti archetipi E2..E20 e QA v7, 2026-11-09; vedi `docs/HANDOFF.md` e `docs/ux-reports/qa-archetipi-verifica-v7-*.md`). Nessun push. Le tabelle per classe qui sotto risalgono al 2026-11-08 e non includono i lotti archetipi.

Fonti: `docs/audit/<classe>.md` e `docs/audit/overrides/<classe>.json` (verificati a mano), `docs/audit/STATO-FIX.md` (branch principale, non committato in questo branch), `git log`. I conteggi vengono da `docs/audit/INDEX.md`, rigenerato con `node scripts/audit-class.mjs --index`.

Legenda: A = calcolata, B = solo testo, C = solo UI/toggle, D = assente, P = parziale. Priorità H/M/L. «D+P prima → dopo»: all'audit iniziale e ora. Direttiva di progetto: l'app è una scheda cartacea avanzata per un tavolo fisico con miniature, senza mappa, griglia, token o distanze; un effetto che dipende da bersaglio, alleato, terreno, aura o posizione si risolve con un toggle/modificatore opzionale manuale o con un promemoria.

<!-- aperti-lunghi:start -->
## M/H aperti da più di un ciclo (generato)

Generato da `node scripts/audit-class.mjs --index`: non modificare a mano. Bug di `docs/BUG-REGISTRO.md` con Fix `aperto` che un audit aveva visto (Audit `visto`) o di classe `testo-non-regole`, scoperti prima di almeno 2 fasi chiuse in `docs/handoff/INDICE.md` (un ciclo = una fase; una fase dello stesso giorno della scoperta non conta). Pri eff. = priorità della riga di audit alzata ad almeno M, perché il difetto è confermato e ancora aperto.

Nessun bug aperto da più di un ciclo.
<!-- aperti-lunghi:end -->

## (a) Stato per classe

Sono 29 classi con audit completo. «Commit di fix» = commit `feat(<classe>)`/`fix(<classe>)` non di merge sul branch (primi hash), più il merge di integrazione. Stato: chiuso / parziale / poco fatto (giudizio basato sui conteggi e sulle note di STATO-FIX).

| Classe | D+P prima → dopo | D / P ora | Commit di fix (n; primi) | Merge | Stato | Nota |
|---|---|---|---|---|---|---|
| alchemist | 18 → 15 | 6 / 9 | 2; f108549d, 30659439 | 3ba6e524 | poco fatto | Fermo dopo pochi fix; riguardare D/P del report. |
| animist | 15 → 4 | 0 / 0 | 4; 00d3c470, 581222c8, 992338e9 | cfd6b8de | parziale | D chiuso (Forest's Heart come stance in STANCE_STRIKES, Wind Seeker già con toggle); Grudge Strike chiuso con DamageAlteration (toggle bersaglio non morto); restano 4 P da tavolo, verificate sul manuale War of Immortals e non modellabili senza bersagli/forme/DamageAlteration (Apparition Attunement, Supreme Incarnation, Blazing Spirit, Monstrous Inclinations). |
| barbarian | 27 → 11 | 2 / 7 | 5; 6f1a625f, a7ab14cc, 43c61f68 + 2 su claude/fix-barbarian-2-320ba5 | 57c5499c | quasi chiuso | Animal Instinct, Brutality, Animal Skin, Elemental Evolution, azioni di furia e toggle dei talenti fatti; Fury (talento bonus) e Giant (Goffo 1) fatti; Dragon (soffio), Elemental Explosion e Spirit's Wrath nel modale; restano da tavolo Giant's Lunge e Dragon Transformation. |
| bard | 24 → 0 | 0 / 0 | 2; 2c54b156, d359deaa | 4fdc3da5 | chiuso | fix-bard: Assured Knowledge, Inspirational Focus, Studious Capacity; talenti-azione sulle composizioni chiusi come azioni di tavolo. |
| champion | 26 → 0 | 0 / 0 | 4; e829be38, 0d91434f, 690f2fa4 | 5dc45af3 | parziale | Residui nel report. |
| cleric | 51 → 30 | 0 / 11 | branch claude/fix-cleric-2-c855bf (b659b216, c1de4e50, 24d611d2) | - | parziale | D 37 → 15 (tutte L): Battle Creed/Battle Harbinger (credo, slot, battle font Bane/Bless, Reactive Strike), Deadly Simplicity collegato (clericSimpleFeats.ts morto rimosso), Expanded/Advanced Domain con scelta e bug dello spell avanzato corretto, Maker of Miracles, Magic Hands (Trattare Ferite d10 + livello), toggle Shield of Faith / Deity's Protection / Raise Symbol / Divine Weapon / Sanctify Armament. Voci su alleati/bersagli (Divine Castigation, Divine Infusion, Inviolable, Replenishment of War, Divine Apex) passate a B con motivo. Tocca file condivisi: preparedSlots, types/character, i18n, ClericModal, WeaponsPanel, RestModal, featSupplementRules, classProgressions, classSpecializations, SpellsPanel, recalcAbilitiesSkills, weaponFamiliarity, featChoiceParsing, featChoiceOptions. |
| commander | 15 → 11 | 0 / 11 | 4; ce563fa5, 5093ca88, d99af659 | c8c2b9bf | parziale | Residui P (fix isCommander, Shield Block, Military Expertise, Medicina Int, Deceptive Tactics promemoria). |
| druid | 41 → 31 | 0 / 0 | 3; 9c113423, d7e1c3b5, e5b455a4 | 572a3481 | chiuso | D 28 → 0, P 3 → 0 (voci prima D ora P con motivo; Order Explorer, Leshy Familiar e Plant Shape chiuse). Shield Block e Voice of Nature concessi, Primal Focus/Hierophant's Power/Primal Aegis, Verdant Weapon (arma-seme in equipaggiamento), Order Explorer, Leshy Familiar (Secrets), forme di Untamed Form reali con attiva/termina e durate corrette, plasmaggi armabili, promemoria dei talenti su terreno/bersagli. Tocca file condivisi: characterRecalculator, classSpellExtras, RestModal, SpellsPanel, petStats, featurePlanChoices, types/character, i18n. |
| exemplar | 42 → 0 | 0 / 0 | 4; 6f3a13f1, f962741e, 60e521f7 | 67944123 | chiuso | P=0; effetti su bersaglio/alleati, split e portata gestiti al tavolo. |
| fighter | 18 → 13 | 5 / 8 | 11; cbc6c93f, 93d7f820, 0531fe78 | 942298cf | chiuso | Chiuso dalla sessione. |
| guardian | 21 → 11 | 3 / 8 | 9; 52fe3877, 601cea92, 2d88e6eb | 54e1bef0 | chiuso | Shield Bash come arma custom da confermare; tocca `situationalEffects.ts`/`situationalToggles.ts`. |
| gunslinger | 10 → 14 | 1 / 13 | 2; 68f8f9f1, d5b57cb4 | bbfcc999 | parziale | P salito (voci spostate da D); `recalcModifiers.ts` toccato. |
| inventor | 39 → 1 | 0 / 1 (L) | 13; b796330b, cc73190e, 608029c7, db42a3d1, 0b735688, 14506794 | — | chiuso | D 0. Chiuse Heavy Construction, Light Mortar Innovation, Gadget Specialist, Ubiquitous Gadgets. Chiuse anche Explode/azioni instabili e crit spec arma innovazione; Offensive Boost su armatura e mortaio. Solo Gigavolt (P, L) aperta; restano solo voci B (regole non lette, gestite al tavolo o con promemoria) (M) da modello, vedi sotto. |
| investigator | 27 → 22 | 8 / 14 | 9; 15508567, 0359f7d3, 60a2be95 | 8a3139f5 | parziale | Aperti: fiale/formulario e voci con toggle. |
| kineticist | 24 → 3 | 0 / 3 | 3; 77fa7031, 2c9ee4dd, 26b7ab96 | f2a4a555 | chiuso (M) | Residue solo 3 P a priorita bassa; Gate/junction/soglie e talenti di tavolo con promemoria in KineticistModal. |
| magus | 27 → 27 | 5 / 21 | fix-magus-3 (branch claude/fix-magus-3-00f382) | - | parziale | Supreme/Overwhelming Spellstrike (promemoria sul tiro), bottoni di ricarica Spellstrike, Volatile Spark a distanza + Reloading Cascade + nota concussive, Twisting Tree (Staff 1H/2H), Unfurling Brocade (Bladed Scarf), Resurgent Maelstrom (casella arma improvvisata), tratto arcano in stance. Talenti dello Spellstrike (Devastating, Meteoric, Unsheathing, Cascading Ray, Distracting, Lunging: numeri calcolati nella riga; Shattering e Surface Tension: modificatori di danno). Residui: movimento/copertura/bersagli al tavolo, rune trasferite alle improvvisate/tessuto. |
| monk | 62 → 53 | 0 / 39 | 6 + fix posture (branch claude/fix-monk-3-8f0c46); 1aa971df, 720f6afd, f64df608 | b97e5b3b | parziale | D 40 → 9: effetti delle posture (resistenze, bonus TS/Velocità/taglia) via featSupplementRules + toggle `stance:<slug>`. Perfected Form (al tavolo), One-Inch Punch e Tiger Slash risultavano già implementati come modificatori opzionali (audit vecchio). Qi Spells, Sense Ki, Elemental Fist ed Entwined Energy Ki (selettore tipo di danno) chiusi (A); Tangled Forest ed Enduring Quickness gestite al tavolo (P). Immortal Techniques (D→P): pulsante +20 PF temporanei, flag usato/round e rimozione manuale nel MonkModal. Le ultime 6 voci D (Peafowl, Whirling Blade, Fuse, Vitality-Manipulating, Student of Water, Overwhelming Breath) dipendono da bersagli/posizioni: gestite al tavolo (P). Monk chiuso.|
| necromancer | 48 → 31 | 0 / 0 | 3; f8d58cfa, 6413ff25, 6413a614 | 13d56e6f | completo | Completo. |
| oracle | 35 → 33 | 0 / 0 | 4; eb2e68c0, 983b11e2, 19573ce2 | c70679c0 | chiuso | Il -10 Velocità di Ashes/Tempest non vale al volo. |
| psychic | 46 → 0 | 0 / 0 | 7; 1d51bbf5, f536582a, 6a382bc7, 4b8ed0ef | - | chiuso | Strumenti: Conservation of Energy, buff Mental Balm/Detect Magic/Inertial Barrier (resistenza), Parallel Breakthrough, Constant Levitation, tiri Psi Burst/Strikes e danni amp. Gestite al tavolo su decisione utente: Warp Space, Homing Beacon, Remove Presence, Whispering Steps, Shatter Space, Target of Psychic Ire, blast ad area, azioni su alleati, passivi dei cantrip, Thoughtform Summoning, Deep Roots, Autonomic, Unlimited Potential, Thoughtsense, Infinite Mind. |
| ranger | 32 → 21 | 10 / 11 | 6; d9414d92, 3def9ab5, 05bd461f | 661e40a0 | parziale | Vindicator ora P (edge Vindication); residui senza modello (alleati/terreno). |
| rogue | 32 → 20 | 11 / 9 | 10; cf003275, 445b50a1, 367dcd3c | ff972b74 | chiuso (quasi) | Surprise Attack resta P. |
| runesmith | 15 → 8 | 0 / 8 | 7 (branch claude/fix-runesmith-2-04b557) | - | parziale | D 7 → 0: Writing On the Wall, Maze of Runes e Backup Runic Enhancement come incantesimi innati (tradizione a scelta); Glyph Familiar / Enhanced (limite abilità, abilità fisse, PF Tough); Shield Block e Magical Crafting concessi dalle class feature; Living Lexicon (runa di qualsiasi livello); valori di cura/danni/CD di Chain of Words, composti e Orbiting Runestone nel modal; toggle Song of Glorious Invocation, stato invocato del Runic Tattoo. Elenco manuale delle rune tracciate con risultato di Invoke e danni calcolati; formule di Runic Crafter (fondamentali automatiche, slot di proprietà). Restano P: creazione/downtime, Forge New Word (runa da incantesimo), scambio di Living Lexicon, limite livello 9 di Expanded Glossary. |
| sorcerer | 41 → 41 | 0 / 4 | 3 + sessione audit 2 + lacune minori | claude/fix-sorcerer-2-325e69 | chiuso salvo P | Blood Magic opzionale, slot Divine/Primal Evolution, Bloodline Perfection, Greater Mental Evolution, Crossblooded + Greater Crossblooded (modello secondo lignaggio nel planner), Bloodline Mutation/Echoing Spell da tavolo, Blessed Blood, Soulsight, Ancestral Mage, Diverting Vortex, risorse Greater Vital/Physical e Conduit, Majestic Will (saveDegreeAdjust.ts, generico per Oracle); D=0, restano 10 P giustificate in docs/audit/sorcerer.md. |
| summoner | 40 → 39 | 0 / 0 | 1; d8f64380 | c664eb2a | chiuso | Solo 1 commit di fix. |
| swashbuckler | 25 → 16 | 0 / 16 | 5; 23f4efcb, 60aae0f2, 192417f1 | ac48feaa | chiuso | D=0; restano 16 P. |
| thaumaturge | 56 → 53 | 0 / 33 | 9; e24421f7, 99e2da43, 63b0e171 | 09465cf0 | parziale | D 14 (benefici adepto/paragone) chiuse come B su decisione dell'utente: gestite al tavolo. |
| witch | 26 → 23 | 0 / 23 | 4; 1ddda2df, 27919f8b, 4bed4e4f | a80e26f1 | parziale | D=0; restano 23 P. |
| wizard | 47 → 50 → 37 → 31 → 12 → 11 | 0 / 1 | integrato in 835ba269 (branch claude/fix-wizard-2-21fad7, d4601aa0) | - | chiuso salvo P | D 10 chiuse come B su decisione dell'utente (fuori ambito, al tavolo): Runelord/peccati/Thassilonian/War Magic fuori ambito (decisione utente); P 1 = Spell Combination (risoluzione combinata al tavolo). D/P 50 → 37. Il «peggioramento» 47 → 50 era la verifica a mano (stime E → V): non nuovi buchi. |

Le voci «verificate a mano» sono quasi tutte (INDEX: colonna Verificate); fanno eccezione alchemist (130/131), investigator (85/86) e summoner (129/130), dove poche voci sono ancora stime automatiche.

## (b) Voci ancora D e P per classe non chiusa

Solo voci con priorità H o M (le L sono solo contate). Estratte da `docs/audit/<classe>.md`; le note sono troncate: per il dettaglio aprire il report. La riga «Basse» indica le voci D/P con priorità L o senza priorità, omesse.

### alchemist (parziale, D 0 / P 15)
- Advanced Alchemy (P, M): selettore nel modale con controllo formula/livello/consumabile e tetto slot, applicati anche dal CraftingPanel per l'Alchimista
- Alchemy (P, H): Alchemical Crafting gia' concesso; il Formulario vuoto si aggiunge con un pulsante esplicito nel modale
- Perpetual Infusions / Potency / Perfection / Breadth: LEGACY (Core Rulebook, assenti dal Player Core 2 Remaster, verificato su Nethys e nel manuale); tab Perpetue e codice relativo rimossi
- Mutant Physique (P, M): tre toggle (Bestiale, Juggernaut, Argento Vivo) con qualita' a scelta; bonus/malus dei mutageni e extra della feat applicati; all'attivazione: PF temporanei del Juggernaut (5/10/30/45, non cumulabili) e perdita PF dell'Argento Vivo (2 x livello, prima dai temporanei); gradi Tempra del Juggernaut superiore/maggiore; bonus agli attacchi Des dell'Argento Vivo (selettore dex-attack). A mano: recupero PF temporanei a PF massimi, PF dell'Argento Vivo non recuperabili, durata
- Uncanny Bombs (P, L): gittata 60 ft applicata; copertura e prova piatta da tavolo
- Powerful Alchemy / Abundant Vials (C, M): promemoria nel modale; CD oggetto infuso e azione extra non tracciate
- Versatile Vials / Quick Alchemy (P, M): pulsanti nel modale per spendere 1-2 fiale e recuperare 2-3 ogni 10 min sulla risorsa del pannello Risorse; pulsante Crea mette l'oggetto in inventario (flag quickAlchemy, scarto manuale); pulsante Fiala Rapida (gratis, solo bomba, scarto a fine turno)
- Alchemical Familiar (P, L): abilita' inventate rimosse (Costrutto + mod. Int)
- Formula Book (P, M): contatore e tetto di classe nel modale; nessun blocco/auto-grant
- Research Field (P, M): le 2 formule comuni di 1° livello del tipo del campo si scelgono nel modale (Overview, tetto 2, salvate in alchemistFieldFormulas e rispecchiate in formulas); GrantItem delle class feature non applicato
- Verifica visiva (browser, Mutagenist liv 8): modale, selettore qualita' e toggle Bestiale funzionano (bonus/malus, Artiglio e Fauci tra le armi), nessun errore console. Rilevatori feat: corretti 73 _id Foundry sbagliati (alchemist bombs, bard, monk) e ~60 slug scritti senza apostrofi/virgole (es. eidolon's-wrath); test featIdDetectors. Sense Ki (monaco 12) ora aggiunge percezione della vita imprecisa 30 ft ai sensi; Focused Shot resta azione da tavolo (rimosso il rilevatore duplicato morto). Rimosso il rilevatore morto hasVersatileChannel (feat inesistente nei dati); eidolons-opportunity e trample-summoner sono alias di vecchi nomi, funzionanti

### animist (chiuso salvo voci da tavolo, D 0 / P 4)
- Apparition Attunement (P, H): senza regole; AnimistModal lega 2/3/4 apparizioni e la primaria; recalculateCharacter ora applica: Lore delle apparizioni (addestrato, es...
- Supreme Incarnation (P, M): senza regole; slot di apparizione di 10o rango (liv 19) calcolato in apparitionEntry; il lancio di Avatar con la forma della primaria res...
- Blazing Spirit (P, M): RollOption toggleable 'blazing-spirit' + Resistance all-damage = livello applicati dal toggle situazionale generico (activeRules/recalcDe...
- Monstrous Inclinations (P, M): senza regole; Monstrosity Form aggiunto al repertorio; requisito Forest/Ocean Lore e opzioni speciali di darkened forest/devouring dark n...
Basse (L/-) omesse: 0.

### barbarian (chiuso salvo voci da tavolo, D 2 / P 7)
- Instinct (P, M): scelte per Raging Resistance nel modale Barbaro; nessun residuo di modello aperto
Da tavolo (B/-): Giant's Lunge (portata) e Dragon Transformation (forma). Basse (L/-) omesse: Giant Instinct (arma Large gratuita di Titan Mauler, da aggiungere a mano; Goffo 1 derivato in furia), Bloodrager (danno Furia agli incantesimi, Dedication), Superstition (recupero PF, Frightened), Mighty Rage, Devastator, Revitalizing Rage, Animalistic Brutality.

### bard (chiuso)
Nessuna voce aperta. Chiuse nella sessione fix-bard: tutte le D/P; Versatile Performance, Eternal Composition e Discordant Voice documentate come giocate al tavolo (B/L).

### champion (D 0 / P 0)
Chiuse in questa sessione: Armor Expertise (test), Blessed Armament (arma+runa+crit spec), Blessed Shield (Reinforcing per livello), Blessing of the Devoted / Second Blessing, Radiant Armament / Armament Paragon, Deity (skill divina, ActorTraits), Celestial / Fiendish Form (tratti), Sacred Defender (resistenze 5/10 + toggle), Faithful Steed (compagno cavalcatura); Shield of Reckoning / Shield of Grace / Divine Reflexes / Swift Paragon con testi corretti (promemoria). 122/122 verificate.
- Champion's Reaction / Cause: ora A (contatore usi per round nella tab Reazione, toggle danno extra e Selfish Shield; il GrantItem di Cause concede la causa specifica, gia' registrata). Resistenza agli alleati e Strike della reazione restano promemoria di tavolo.
- Sacrifice Armor: ora A (livello armatura da base+rune, riduzione 2 x livello, tasto Usa/Ripara); PF dell'armatura e penalita' Broken non modellati
- Instrument of Slaughter / Instrument of Zeal: ora A (dadi extra solo sul critico come modificatori opzionali del tiro danno)
Basse (L/-) omesse: le altre.

### cleric (parziale, D 0 / P 11)
- Cloistered Cleric / Fourth Doctrine (Cloistered) / Third Doctrine (Warpriest) (P, M): manca la specializzazione critica dell'arma preferita (dipende dal colpo) e la CD incantesimi al posto della CD di classe.
- Deity / Deity (Cleric): ora A (abilita' divina addestrata via applyClericDivineSkill, sanctification dal BiographyPanel); Syncretism A (seconda divinita': dominio per Cloistered, arma preferita per le altre dottrine).
- Doctrine / Warpriest (P, H): proficienze e talenti concessi a posto; la CD incantesimi al posto della CD di classe (e la CD di classe delle battle aura) e' un promemoria in ClericModal.
- Divine Font (P, M): font heal/harm e battle font a posto; Healing/Harming Hands ora applicano d10 a Heal/Harm negli slot preparati (SpellsPanel).
- Lesser Creed / Major Creed (P, M): crit spec dell'arma preferita e successo->critico sulla Tempra come promemoria al tavolo.
- Resolute Faith / Fifth Doctrine (Warpriest) (P, M): successo->critico sui TS Volonta'/Tempra solo come promemoria (saveDegreeUpgrades).
- Raise Symbol (P, M): +2 ai TS con toggle; successo->critico contro vitalita'/vuoto al tavolo.
- Domain Focus, Emblazon Energy (toggle per tipo) e Miraculous Possibility (slot jolly) ora A. Channeling Block, Sacred Ground, Void Siphon e le spellshape su alleato (Cast Down, Martyr, Heroic/Defensive Recovery, Remediate), Eternal Bane/Blessing, Resurrectionist, Dance of Intercession passate a B con promemoria in ClericModal (effetto su bersagli, alleati o area). Nessuna D rimasta.

### commander (parziale, D 0 / P 11)
- Commander's Banner (P, H): calcolato: +1 status ai TS Volonta' contro paura come modificatore opzionale sul tiro (condizione item:trait:fear), solo con l'interrutto...
- Tactics (P, H): folio: 5 al liv 1, +2 ai liv 7/15/19 e +2 per Tactical Expansion (getTacticsFolioSize); preparate 3/4/5/6 +1 con Efficient Preparation (g...
- Commander's Companion (P, M): tipo scelto dal giocatore nella scheda Compagno, stadi da Battle-Tested/Battle-Hardened; Peerless Mascot, stendardo sul compagno e squadmate non modellati.
- Plant Banner (P, M): numeri (PF temporanei, Durezza, area) nel tab stendardo; applicazione agli alleati al tavolo.
- Drilled Reactions (P, M): contatore manuale per round in CommanderModal.
- Deceptive Tactics (P, M): Lengthy Diversion concesso, promemoria Warfare Lore; il tiro non e' sostituito.
- Officer's Medical Training (P, M): Int per Medicina e Battle Medicine concessi; manca la regola 'gia' addestrato'.
- Tactical Expansion (P, M): +2 tattiche nel folio per ogni acquisto (getTacticsFolioSize); la scheda mostra la scelta tattiche al livello in cui si prende il talento...
- Officer's Education (P, M): due Abilita' addestrate e una esperta via ChoiceSet skills + ActiveEffectLike generici (featChoiceParsing/featSkillEffects); lingua extra...
- Glorious Banner (P, M): con l'interruttore stendardo acceso: +1 status a CA/Tempra/Riflessi e +2 status ai TS Volonta' contro paura (modificatore opzionale), sup...
- Pennant of Victory (P, M): senza regole; interruttore 'self:effect:pennant-of-victory': +4 status ad attacco e danni, +10 ft Velocita' (featSupplementRules). 40 PF ...
Basse (L/-) omesse: 1.

### druid (chiuso, D 0 / P 0)
Fire Lung, Untamed Form e Insect Shape chiuse come B su decisione dell'utente (gestite al tavolo).
### exemplar (chiuso, D 0 / P 0)

### fighter (chiuso, D 5 / P 8)
- Fighter Weapon Mastery (P, M): rango maestro nel gruppo scelto (character.fighterWeaponGroup, classProficiency.ts; il ChoiceSet Foundry non e' usato); critical speciali...
Basse (L/-) omesse: 12.

### guardian (chiuso, D 3 / P 8)
- Guardian's Techniques (D, H): nessun codice: Ever Ready (reazione extra al tiro iniziativa solo per reazioni da guardiano) non tracciata; GrantItem Intercept Attack ig...
- Shield Block (P, M): GrantItem del talento generale non gestito per classe; la scheda ha scudo, alzare lo scudo (shieldState.raised, toggle self:effect:raise-...
- Punishing Shove (D, M): danno da Spintone (For + rango Atletica) non calcolato: regola Note, nessun codice
- Perfect Protection (D, M): EphemeralEffect: prova DC 14/12/10 sui colpi critici subiti non gestita
Basse (L/-) omesse: 7.

### gunslinger (parziale, D 1 / P 13)
- Gunslinger's Way (P, H): scelta della Via in classSpecializations.ts con 5 Vie (Drifter, Pistolero, Sniper, Vanguard, Triggerbrand; manca Spellshot); abilita' del...
- Slinger's Precision (P, H): FlatModifier +2 (+3 con legend) precisione balestre e 1d4 (1d6 con legend) precisione armi da fuoco, non a ripetizione: calcolati in guns...
- Way of the Drifter (P, M): scelta salvata; Acrobazia addestrata; deed reali mostrati in GunslingerModal; non calcolati: Reloading Strike, Into the Fray, Finish the ...
- Way of the Pistolero (P, H): scelta salvata; deed reali mostrati; non calcolati: scelta abilita' Inganno/Intimidire, Ten Paces (+2 iniziativa), Raconteur's Reload
- Way of the Sniper (P, H): scelta salvata; Furtivita' addestrata; deed reali mostrati; non calcolati: One Shot One Kill (dadi precisione), Vital Shot, Covered Reload
- Way of the Spellshot (D, M): nessun codice: classe-archetipo (Int come CD di classe, Spellshot Dedication obbligatoria, Thoughtful Reload, Energy Shot, incantesimi); ...
- Way of the Triggerbrand (P, M): ora selezionabile nel builder; Rapina (Thievery) addestrata; deed reali mostrati; non calcolati: Touch and Go, Spring the Trap, Wind Them...
- Way of the Vanguard (P, M): ora selezionabile nel builder; Atletica addestrata; deed reali mostrati; non calcolati: Clear a Path, Living Fortification, Spinning Crus...
- Gunslinger Weapon Mastery (P, M): competenze L5 calcolate in classProgressions (armi da fuoco/balestre semplici+marziali maestro, avanzate esperto, semplici/marziali/senz'...
- Shootist's Edge (P, M): CD di classe maestra a L17 calcolata (classProgressions); ignorare la penalita' di incremento con armi di rango maestro+ (RollOption igno...
- Munitions Crafter (P, M): Artigianato addestrato via ActiveEffectLike (featSkillEffects); non calcolati: GrantItem Alchemical Crafting, CraftingAbility alchimia av...
- Sniper's Aim (P, M): toggle snipers-aim: +2 circostanza agli attacchi a distanza come buff ranged-attack mentre il toggle e' attivo; Note concealed e AdjustMo...
Basse (L/-) omesse: 2.

### inventor (chiuso, D 0 / P 1 di priorità L)
Nessuna voce P/D di priorità H o M.
Nota: Explode e azioni instabili ora modellati (CD prova piatta, danno da fallimento critico, toggle innovazione guasta; inventorUnstable.ts). Inventor Weapon Expertise applica la specializzazione critica all'arma innovazione. Armor Innovation chiusa (tabella = oggetti Power/Subterfuge Suit). Distracting Explosion: solo promemoria nel modale.

### investigator (chiuso, nessuna P/D di priorità H o M)
Nota: fiale versatili tracciate (Character.investigatorVials, ripristino al riposo lungo, Quick Tincture dal modale); formulario con filtro (solo elisir/strumenti alchemici comuni, prime 2 di 1° livello, tetto 2 + 1 per livello) nel modale; Alchemical Sciences e Alchemical Discoveries chiuse. Aperte: voci narrative/testo (priorita' L). Chiuse anche Quick Tincture (crea l'oggetto giornaliero e consuma la fiala) e Takedown Expert (nota opzionale non letale); Strategic Repose e Just One More Thing ora sono modificatori opzionali per tiro. Le voci residue (Share Tincture, Predictive Purchase, Just the Facts, Strategic Bypass, Eliminate Red Herrings, Deductive Improvisation, metodologie, Devise a Stratagem, Investigator Expertise, On the Case) sono gestite al tavolo con toggle/promemoria manuale e portate a priorità L.

### kineticist (chiuso al tavolo, D 0 / P 3 basse)
Basse (L/-) omesse: 3.

### magus (parziale, D 5 / P 21)
- Aloof Firmament (P, M): Cascade 4/6/8 dopo salto/volo con toggle; Cat Fall, Quick Jump e movimento senza reazioni sono movimento/terreno (tavolo)
- Spellstrike (P, M): incantesimo, slot, ricarica (casella e bottoni di ricarica dei talenti), Volatile Spark a distanza; MAP dopo lo Spellstrike e ricarica automatica gestite al tavolo per scelta; mancano gli effetti non di danno
- Recharging Flurry (P, M): MAP ridotta come modificatore opzionale + bottone di ricarica; i due Strike restano al tavolo
- Twisting Tree, Unfurling Brocade, Resurgent Maelstrom, Volatile Spark, Starlit Span (P, L): implementati sulle armi (Staff 1H/2H, Bladed Scarf, casella arma improvvisata, firearm); residui: rune trasferite, copertura, gittata
Basse (L/-) omesse: 19.

### monk (parziale, D 0 / P 39)
- Monastic Weaponry (P, M): calcolato: MartialProficiency armi monk semplici/marziali = rango unarmed fino a maestro (weaponFamiliarity); non calcolato: specializzaz...
- Qi Spells (P, M): senza regole; conta come fonte del pool focus (focusCalculator FOCUS_FEAT_NAMES); la scelta dell'incantesimo qi (qi blast, qi form, inner...
- Advanced Qi Spells (D, M): senza regole; scelta dell'incantesimo qi di rango alto non modellata (commento in archetypeSpellFeats.ts); nessun punto focus aggiunto
- Tangled Forest Stance (D, M): senza regole; postura senza Strike ne' effetti nel motore (non e' in STANCE_STRIKES): Strike lashing branch e reazione ai movimenti nemic...
- Master Qi Spells (D, M): senza regole; scelta dell'incantesimo qi di rango alto non modellata (commento in archetypeSpellFeats.ts); nessun punto focus aggiunto
- Grandmaster Qi Spells (D, M): senza regole; scelta dell'incantesimo qi di rango alto non modellata (commento in archetypeSpellFeats.ts); nessun punto focus aggiunto
- Enduring Quickness (D, M): GrantItem Quickened permanente non letto
Basse (L/-) omesse: 34.

### necromancer (completo, D 0 / P 0)
- Tutte le voci chiuse. Gradi di successo dei TS (Mental Wards, Unnatural Fortitude, Undying Resilience) e effetti su miniature/terreno/bersagli sono gestiti al tavolo con promemoria o numeri nel modale, motivati nell'override.

### oracle (chiuso, D 0 / P 0)
- Chiuso. Per decisione dell'utente (2026-11-07) le 52 voci ex P/B/D restanti sono marcate A «gestita al tavolo» senza strumento aggiuntivo (maledizioni/misteri con parti non calcolate, Spiritual Sense, Read Disaster, Water Walker, Nudging Whisper, Mysterious Repertoire, Oracular Clarity, Spell Repertoire...); il testo originale del limite resta nella nota di ogni voce di oracle.md.
- Implementati con strumento in questa sessione: Gifted Power, Oracular Providence, Revelation's Focus, Divine Effusion (risorsa), Mysterious Resolve / Greater Mysterious Resolve (note di grado), Divine Access, Diverse Mystery, Paradoxical Mystery (scelte in OracleModal).

### psychic (chiuso, D 0 / P 0)
- Nessuna voce aperta. Le voci "gestito al tavolo" sono segnate A con nota (decisione utente), vedi docs/audit/psychic.md.
Basse (L/-) omesse: 9.

### ranger (parziale, D 8 / P 14)
- Hunt Prey (P, M): toggle self:effect:hunt-prey (situationalToggles) pilota Precision/Flurry/Outwit; +2 circostanza Percezione (Seek) e Sopravvivenza (Track...
- Vindicator (P, M): edge Vindication implementato (Religione, incantesimi divini, Vindicator's Mark, +1/+2 spell attack opzionale); mancano scelta divinita'/arma preferita e obbligo della dedizione
- Unimpeded Journey (D, M): ActiveEffectLike movement.terrain.difficult.ignored non letto, nessun tracciamento del terreno; nessun rif.
- Double Prey (P, M): due prede nel RangerModal (getMaxPrey con slug/_id reali); gli effetti dell'edge valgono per qualunque preda (nessun modello di bersaglio)
- Shared Prey (D, M): condivisione di Hunt Prey con alleato non modellata
- Superior Sight (P, M): +2 circostanza Percezione applicato; visione crepuscolare, o scurovisione se la si ha gia' da un'altra fonte (recalcMovementSenses, test)...
- Hunt Prey (P, M): toggle self:effect:hunt-prey (situationalToggles) pilota Precision/Flurry/Outwit; +2 circostanza Percezione (Seek) e Sopravvivenza (Track...
Basse (L/-) omesse: 14.

### rogue (chiuso (quasi), D 11 / P 9)
- Avenger (D, M): racket Avenger assente da classSpecializations (solo 5 rackets) e da rogueRacket.ts: nessun codice per dedizione Avenger, divinita', arma...
- Sneak Attack (P, M): regole: ActiveEffectLike+RollOption+ItemAlteration+DamageDice; tick opzionale per arma (getSneakAttackStrikeModifiers): dadi d6 da classA...
- Surprise Attack (P, M): regole: EphemeralEffect; calcolato: Inganno/Furtivita' come abilita' d'iniziativa (initiativeSkill.ts). Non calcolato: bersagli che non h...
- Minor Magic (D, M): senza regole; nessun riferimento nel codice oltre al detector rogueSimpleFeats: niente cantrip, tradizione, Cast a Spell, addestramento a...
Basse (L/-) omesse: 16.

### runesmith (parziale, D 0 / P 8; A 29, B 30, C 5)
Branch `claude/fix-runesmith-2-04b557`. Le voci D sono tutte chiuse; restano le voci seguenti, ciascuna con cosa c'è, cosa manca e perché.

**Aperte (P)**
- **Runes** (CF, liv 1, M): il RunesmithModal gestisce repertorio (dimensione da `runesmith-repertoire-size`, più bonus dei talenti), rune incise (massimo da progressione, la più vecchia svanisce), diacritici (uno per runa incisa, senza slot) e blocco dei diacritici unici invocati, più i numeri dei talenti di invocazione (cura, danni, CD, pietra runica). Mancano: l'effetto passivo e l'effetto di invocazione di ogni singola runa (nel codice c'è solo un riassunto testuale in `data/runesmithRunes.ts`), l'effetto sul bersaglio di Invoke Rune. Trace Rune e Invoke sono gestite come elenco manuale delle rune tracciate (`runesmithTrace.ts`) con numeri di invocazione e danni calcolati; bersagli e posizioni non sono tracciati (direttiva di progetto), gli effetti li applica il giocatore al tavolo.
- **Runic Crafter** (CF, liv 2, L): concesso Magical Crafting come voce bonus di livello 2 (senza prerequisiti, non duplicato se già scelto). Mancano le formule: quelle delle rune fondamentali (potency, resilient, reinforcing, striking) per livello e una runa di proprietà scelta al livello 4 e ogni 2 livelli. Non esiste un modello di dati per formule o libro formule (né per altre classi), quindi non l'ho inventato.
- **Assured Runic Crafter** (CF, liv 9, L): l'AdjustDegreeOfSuccess (un grado meglio sulle prove di Creare per rune permanenti in downtime) non ha dove applicarsi: l'app non ha un sistema di downtime né di prove di Creazione. Resta una regola da ricordare al tavolo.
- **Forge New Word** (T, liv 20, L): +1 runa nel repertorio già calcolata. Manca la creazione della runa unica a partire da un incantesimo di rango 4 o inferiore (1 o 2 azioni, tratto unico e tradizione scelta), il cui effetto d'invocazione è quello dell'incantesimo. Servirebbe un campo `forgedRune` con incantesimo, numero di azioni e tradizione più un selettore nel modal; non fatto per non creare un modello non verificato dall'utente. Il nome libero della runa si può già inserire come runa personalizzata.
- **Living Lexicon** (T, liv 18, L): la runa extra di qualsiasi livello è gestita in `addRepertoireRune` (la prima sopra il livello del personaggio usa lo slot extra). Lo scambio giornaliero di una runa con un'altra dello stesso livello non è modellato: si ottiene rimuovendo e riaggiungendo nel modal.
- **Expanded Glossary** (T, liv 12, L): le 2 rune extra sono contate nel repertorio. Il limite «rune di livello 9 o inferiore» non è imposto: il repertorio non distingue quali rune occupano gli slot extra.
- **Smithing Weapons** (T, liv 1, L): toggle `target-bears-rune` e +1 al danno come modificatore opzionale sull'arma (martello, coltello, piccone). Il tipo di danno fuoco non è separato nel tiro; incidere senza kit è solo testo.
- **Seek the Hidden Glyphs** (T, liv 1, L): toggle con +1 circostanza a Percezione. Il resto (trappole magiche, Artigianato al posto di Furtività/Ladrocinio) è solo testo.

**Solo UI/promemoria (C)**
- **Rune-Singer, Prodigal Rune-Singer, Generational Rune-Singer**: la frequenza del Trace cantato (1/10 min, 1/round, a volontà) è mostrata nel modal; Performance al posto di Artigianato per le prove sulle rune e il Trace con la sola voce non sono calcolati.
- **Distant Invocation**: portata di Invoke +30 piedi mostrata nel modal, ma nessuna azione Invoke la applica.
- **Unbounded Invocations**: numero di rune invocabili illimitato mostrato nel modal, nessuna azione lo applica.

**Solo testo (B, 30)**: azioni abbinate a Strike/Raise a Shield/Stride + Trace Rune (Engraving Strike, Fortifying Knock, Pattern Flight, Artist's Attendance, Engraving Maneuver, Swiping Trace, Dance of Bloody Ink, Unerring Runic Attraction, Remote Detonation, Edifying Trace…), azioni a frequenza (Define the Canvas, Henge Gate, Stone Forge of the First, By Your Name), capacità narrative (Invisible Ink, Runic Correspondence, Overloaded Ammunition, Ghostly Resonance, Runesight, Elemental Revision, Transpose Etching, Shades of Meaning, Diacritic Fluency, Tracing Trance, Terrifying Invocation, Words Fly Free, Drawn In Vital Ink, Runic Reprisal). Dipendono da bersagli, posizioni o scelte di tavolo; nessun dato mancante.

**Chiuse in questa sessione (A)**: Writing On the Wall, Maze of Runes, Backup Runic Enhancement (incantesimi innati con tradizione a scelta e rango a metà livello); Glyph Familiar ed Enhanced (limite di abilità, abilità fisse, PF Tough); Shield Block e Runic Crafter (talenti concessi); Song of Glorious Invocation (toggle contro la paura); Vital, Annihilating, Clashing, Astral Compound Invocation, Chain of Words, Orbiting Runestone (numeri nel modal); Runic Tattoo (stato invocato); Rune Ward.

### sorcerer (chiuso, D 0 / P 4)
- Bloodline: Elemental (P, M): Elemental Fury come tick opzionale sul danno; resta l'effetto sul bersaglio (regole ItemAlteration/DamageAlteration) come testo.
- Bloodline: Hag (P, M): Blood Magic = reazione al primo danno subito (4 danni mentali per rango o PF temporanei) che dipende da chi infligge il danno: resta nel testo del modale.
- Bloodline: Harrow (P, M): Blood Magic = occultamento 1 round contro gli attaccanti, nessuna prova piatta in app: resta nel testo del modale.
- Bloodline Paragon (P, L): slot di 10 rango e incantesimi noti presenti, uso limitato a quegli incantesimi non vincolato.
- Chiuse nell'ultima sessione (A): Sorcerous Potency (anche cure, non per innati/oggetti), Entreat with Forebears (TS e abilita' sociali), Arcane/Occult Evolution (incantesimo del giorno), Signature Spell Expansion (rango base max 3), Bloodline Focus (Refocus solo con il talento).
Basse (L/-) omesse: 1.

### summoner (chiuso, D 0 / P 0)
- Nessuna voce D/P. Restano a livello B (solo testo, priorita' L, non modellabili da tavolo): Steed Form, Blood Frenzy, Boost Summons, Miniaturize, Pushing Attack, Weighty Impact, Flexible/True Transmogrification, Grasping Limbs, Guiding Retort, Eternal Boost, Twin Eidolon, Unlimited Signature Spells.

### swashbuckler (chiuso, D 0 / P 16)
- Confident Finisher (P, M): dadi precisione del finisher come modificatore opzionale (Precise Strike); costo azione da classFeatureAction; effetto sul fallimento (me...
- Gymnast (P, M): Atletica addestrata (specializationSkills); bonus Exemplary Finisher (2 x dadi arma vs Grabbed/Restrained/Prone) non applicato (gymnast n...
- Panache (P, M): toggle self:effect:panache (CLASS_STATE_TOGGLES in situationalToggles + modale Swashbuckler) pilota Precise Strike, Stylish Combatant, Vi...
- Stylish Tricks (P, M): senza regole; talenti abilita' extra ai liv 3/7/15 gia' presenti in classProgressions (skillFeats 3,7,15); aumento abilita' extra (solo A...
- Eternal Confidence (P, M): CD di classe maestro al liv 19 (classProgressions); effetto di fallimento sui finisher/Opportune Riposte (RollOption eternal-confidence) ...
- Confident Finisher (P, M): dadi precisione del finisher come modificatore opzionale (Precise Strike); costo azione da classFeatureAction; effetto sul fallimento (me...
Basse (L/-) omesse: 10.

### thaumaturge (parziale, D 14 / P 33)
- Exploit Vulnerability (P, M): regole: GrantItem; classFeatureChoices: Antitesi Personale (2 + meta livello) come danno piatto ai Colpi con toggle situ
- Initiate Benefit (Lantern) (P, M): regole: RollOption+ActiveEffectLike+TokenLight+Aura; +1 status a Percezione e a Ricordare Conoscenze con toggle manuale 
- Initiate Benefit (Regalia) (P, M): regole: FlatModifier+Aura; getChosenClassFeatures: ogni implemento posseduto porta il suo Initiate Benefit; +1 circostan
- Initiate Benefit (Tome) (P, M): regole: FlatModifier+RollOption+ActiveEffectLike; +1 circostanza a Ricordare Conoscenze offerto come modificatore opzion
- Adept Benefit (Amulet) (D, M): regole: ActiveEffectLike+ItemAlteration; scelta dell'implemento adepto ora salvata e applicata; effetto = azione/reazion
- Adept Benefit (Bell) (D, M): regole: ActiveEffectLike+ItemAlteration; scelta dell'implemento adepto ora salvata e applicata; effetto = azione/reazion
- Adept Benefit (Censer) (D, M): regole: ActiveEffectLike; scelta dell'implemento adepto ora salvata e applicata; effetto = azione/reazione/attivita' (ti
- Adept Benefit (Chalice) (D, M): regole: ActiveEffectLike+Note+ItemAlteration; scelta dell'implemento adepto ora salvata e applicata; effetto = azione/re
- Adept Benefit (Lantern) (D, M): regole: ActiveEffectLike; scelta dell'implemento adepto ora salvata e applicata; effetto = azione/reazione/attivita' (ti
- Adept Benefit (Mirror) (D, M): regole: ActiveEffectLike; scelta dell'implemento adepto ora salvata e applicata; effetto = azione/reazione/attivita' (ti
- Adept Benefit (Regalia) (P, M): regole: ActiveEffectLike+AdjustModifier+Aura; classFeatureChoices: +2/+3/+4 di status ai danni dei Colpi (livello 11/17)
- Adept Benefit (Shield) (P, M): regole: ActiveEffectLike+FlatModifier; classFeatureChoices: bonus di status ai TS contro magia = bonus CA dello scudo eq
- Adept Benefit (Tome) (P, M): regole: ActiveEffectLike; toggle self:effect:tome-adept (Tomo impugnato): +1 circostanza ai tiri per colpire; competenze
- Adept Benefit (Wand) (D, M): regole: ActiveEffectLike+ChoiceSet+ItemAlteration; scelta dell'implemento adepto ora salvata e applicata; effetto = azio
- Adept Benefit (Weapon) (D, M): regole: ActiveEffectLike+Note; scelta dell'implemento adepto ora salvata e applicata; effetto = azione/reazione/attivita
- Paragon Benefit (Bell) (D, M): regole: ItemAlteration; scelta dell'implemento paragon ora salvata (hasParagonBenefit la usa); effetto su altre creature
- Paragon Benefit (Lantern) (D, M): regole: ActiveEffectLike; scelta dell'implemento paragon ora salvata (hasParagonBenefit la usa); effetto su altre creatu
- Paragon Benefit (Mirror) (D, M): regole: ItemAlteration; scelta dell'implemento paragon ora salvata (hasParagonBenefit la usa); effetto su altre creature
- Paragon Benefit (Regalia) (D, M): regole: AdjustDegreeOfSuccess+Aura; scelta salvata; non modellato: critico->fallimento su Coerce/Make an Impression/Requ
- Paragon Benefit (Shield) (D, M): regole: Aura; scelta dell'implemento paragon ora salvata (hasParagonBenefit la usa); effetto su altre creature/azioni/au
- Paragon Benefit (Tome) (P, M): regole: RollOption+FlatModifier+AdjustModifier; initiativeSkill.ts usa ora l'implemento paragon scelto (hasParagonBenefi
- Paragon Benefit (Wand) (D, M): regole: ItemAlteration; scelta dell'implemento paragon ora salvata (hasParagonBenefit la usa); effetto su altre creature
- Talisman Esoterica (P, M): regole: CraftingAbility; numero talismani giornalieri (2) e livello massimo calcolati (craftingSlots, test) e mostrati i
- Scroll Esoterica (P, M): senza regole; slot e rango pergamene calcolati in getDailyScrollSlots/getScrollEsotericaRank e mostrati in modale; nessu
- Elaborate Talisman Esoterica (P, M): regole: ActiveEffectLike; slot 4/6 calcolati via ActiveEffectLike su crafting entry (test craftingSlots); nessuna creazi
- Elaborate Scroll Esoterica (P, M): senza regole; rango 3/4/5 mostrato in modale da tabelle scritte a mano; non crea nulla; rif: ThaumaturgeModal, thaumatur
- Grand Scroll Esoterica (P, M): senza regole; rango 6/7 mostrato in modale; non crea nulla; rif: ThaumaturgeModal, thaumaturgeSimpleFeats
- Exploit Vulnerability (P, M): senza regole; classFeatureChoices: Antitesi Personale (2 + meta livello) come danno piatto ai Colpi con toggle situazion
Basse (L) omesse: 19. Chiusi: Second/Third Implement, Intense Implement, Shield Block, Thaumaturgic Expertise/Mastery (aumento abilita'), Weapon Expertise, Adept Regalia; CD di classe visibile per Scroll Thaumaturgy/Intensify Investiture. Le D/P rimaste sono marcate 'gestito al tavolo' (bersagli, alleati, aure, trigger).

### witch (parziale, D 0 / P 23)
- Baba Yaga (P, M): patrono scelto via classSpecializationId (WITCH_PATRONS, tabella verificata contro Foundry): tradizione, abilita' addestrata (specializat...
- Choir Politic (P, M): patrono scelto via classSpecializationId (WITCH_PATRONS, tabella verificata contro Foundry): tradizione, abilita' addestrata (specializat...
- Cobyslarni (P, M): patrono scelto via classSpecializationId (WITCH_PATRONS, tabella verificata contro Foundry): tradizione, abilita' addestrata (specializat...
- Devourer of Decay (P, M): patrono scelto via classSpecializationId (WITCH_PATRONS, tabella verificata contro Foundry): tradizione, abilita' addestrata (specializat...
- Faith's Flamekeeper (P, M): patrono scelto via classSpecializationId (WITCH_PATRONS, tabella verificata contro Foundry): tradizione, abilita' addestrata (specializat...
- Familiar (Witch) (P, M): il familiare si crea a mano in PetsPanel (createFamiliar, generico); non calcolati: abilita' extra del Witch (una unica del patrono sempr...
- Hex Spells (P, M): senza regole; scelta Patron's Puppet/Phase Familiar (featurePlanChoices -> witchHexSpell) aggiunta ai focus spell in classSpellExtras; ri...
- Mosquito Witch (P, M): patrono scelto via classSpecializationId (WITCH_PATRONS, tabella verificata contro Foundry): tradizione, abilita' addestrata (specializat...
- Paradox of Opposites (P, M): patrono scelto via classSpecializationId (WITCH_PATRONS, tabella verificata contro Foundry): tradizione, abilita' addestrata (specializat...
- Patron (P, M): scelta del patrono in classSpecializations (witch_patrons) propagata a tradizione, abilita', prima lezione, cantrip hex, incantesimo del ...
- Ripple in the Deep (P, M): patrono scelto via classSpecializationId (WITCH_PATRONS, tabella verificata contro Foundry): tradizione, abilita' addestrata (specializat...
- Seneschal (P, M): tradizione/abilita'/cantrip Manifest Will presenti in WITCH_PATRONS, ma familiarSpell 'any-1st' non risolvibile (nessun incantesimo conce...
- Silence in Snow (P, M): patrono scelto via classSpecializationId (WITCH_PATRONS, tabella verificata contro Foundry): tradizione, abilita' addestrata (specializat...
- Spinner of Threads (P, M): patrono scelto via classSpecializationId (WITCH_PATRONS, tabella verificata contro Foundry): tradizione, abilita' addestrata (specializat...
- Starless Shadow (P, M): patrono scelto via classSpecializationId (WITCH_PATRONS, tabella verificata contro Foundry): tradizione, abilita' addestrata (specializat...
- The Inscribed One (P, M): patrono scelto via classSpecializationId (WITCH_PATRONS, tabella verificata contro Foundry): tradizione, abilita' addestrata (specializat...
- The Resentment (P, M): patrono scelto via classSpecializationId (WITCH_PATRONS, tabella verificata contro Foundry): tradizione, abilita' addestrata (specializat...
- The Unseen Broker (P, M): patrono scelto via classSpecializationId (WITCH_PATRONS, tabella verificata contro Foundry): tradizione, abilita' addestrata (specializat...
- Whisper of Wings (P, M): patrono scelto via classSpecializationId (WITCH_PATRONS, tabella verificata contro Foundry): tradizione, abilita' addestrata (specializat...
- Wilding Steward (P, M): patrono scelto via classSpecializationId (WITCH_PATRONS, tabella verificata contro Foundry): tradizione, abilita' addestrata (specializat...
- Will of the Pupil (P, M): Volonta' maestra al 17 (classProgressions will [17,3]); NON applicato il successo che diventa critico nei TS Volonta' (AdjustDegreeOfSucc...
- Wild Witch's Armaments (P, M): aculei (quills) 1d4 perforanti, 15 ft, dart, solo con Living Hair (grantedUnarmedStrikes); unghie: modificatore opzionale sul danno (mezz...
Basse (L/-) omesse: 1.

### wizard (parziale, D 10 / P 2)
D/P 50 → 37 → 31 → 12. Le 10 D residue sono tutte fuori ambito per decisione dell'utente (Runelord e peccati, Scuola Thassilonian, War Magic). Il 47 → 50 precedente non era una regressione: la verifica a mano (96/96) ha riclassificato voci prima stimate A/B.
Chiuse: Arcane Bond + Drain Bonded Item (risorsa giornaliera, 1 +1 Superior Bond, uno per rango con Teoria Magica Unificata, pulsante nel modale Mago), Linked Focus (rigenera 1 PF), Superior Bond, Bonded Focus (Refocus riempie la riserva in RestModal), Infinite Possibilities e Scroll Adept (risorse), Spell Protection Array (toggle +1 status ai TS), Scuola della Saggezza Radicata con i 5 rami secondari (scelta nel tab Scuola, curriculum aggiuntivo letto dal JSON e aggiunto allo spellbook). Il 10° rango (Archwizard's Might) era gia' a posto.
- Chiuse nel secondo passaggio: Bond Conservation (avviso dell'uso extra dopo un Drain), Spell Substitution (coperta dalla preparazione libera per slot), Spell Blending (scambi di slot guidati nel tab Tesi, trucchetti extra inclusi), Staff Nexus (contatore delle cariche con scadenza 24 h), Experimental Spellshaping (talento di 1o livello nel piano e talento giornaliero attivo nella barra Plasmaggio), Teoria Magica Unificata (talento e incantesimo extra nel piano), Forcible Energy / Dizzying Spell / Secondary Detonation Array / Knockback Spell / Explosive Arrival (promemoria al lancio nella barra Plasmaggio), Irresistible Magic (riga fissa)
- Chiuse nel terzo passaggio: slot di curriculum delle scuole (l'ultimo slot libero di ogni rango 1-9 accetta solo incantesimi di curriculum, avviso se manca; 18 scuole + Arcane Thesis), Improved Familiar Attunement (talento Familiar concesso)
- Arcane School (chiuso): Elemental School modellata (scelta elemento nel piano, curriculum per tratto, focus elementali come incantesimi di scuola).
- Split Slot (chiuso) / Spell Combination (P, M): secondo incantesimo nello slot preparato (campo opzionale `altSpellId`/`combined`, solo Mago con il talento); la risoluzione combinata dei due effetti e' da tavolo
- Runelord, Scuola Thassilonian, 7 peccati (Envy, Gluttony, Greed, Lust, Pride, Sloth, Wrath), War Magic (D, M): variante di classe non prevista, fuori ambito (decisione utente), nessun codice
- Energy Ablation / Elemental Defense (chiusi): barra Plasmaggio nella tab Incantesimi, la resistenza e' calcolata dal Lancia sull'incantesimo effettivamente lanciato (rango e tratti); durata a mano
- Knowledge is Power (B, L): effetto sul bersaglio, nessun modello di bersaglio al tavolo fisico
Basse (L/-) omesse: 17.

## (c) Archetipi

Audit completo di 254/254 archetipi sul branch `claude/audit-archetypes-2-c240c3` (11 commit; `claude/audit-archetypes-485871` è la parte iniziale, INDEX non rigenerato). **Nessun fix applicato.** Il dettaglio per archetipo sta su quei branch, non in questo; `docs/audit/archetype.md` qui è un altro audit (effetti, harness `src/audit`). Un eventuale fix va proposto all'utente prima di partire.

## (d) Elementi non verificati

- Nessuna UI nuova è stata provata nel browser (modali, pannelli, toggle aggiunti dai fix).
- 4 test di `src/services/gmSession.test.ts` falliscono nella suite completa ma passano in isolamento, sia sul base sia sull'integrato: probabile interferenza dovuta a `isolate: false`, non confermato.
- `npm run test:isolated` va in watch perché manca `--run` nello script.
- I conteggi D/P sono quelli degli override verificati a mano; la resa a schermo e i numeri nei dati hand-written non sono stati riletti contro i manuali.
- Alcuni fix furono validati dalle sessioni sul proprio branch (suite verde riportata), non sull'integrato fino alla suite finale: vedere HANDOFF.
- Fix da confermare: Guardian Shield Bash come arma custom; Ranger `rangerHuntersEdge.ts`/`rangerHuntPrey.ts` e `RANGER_EDGES` avevano dati inventati (da controllare se corretti), progressione `hunt-prey-precision` da confermare.

## (e) Branch duplicati da ripulire (solo con OK dell'utente)

Branch creati da riavvii, quasi vuoti, da non usare: `claude/fix-inventor-a5f4d1`, `claude/fix-investigator-5dffff`, `claude/fix-monk-364976`, `claude/fix-necromancer-f06340`, `claude/fix-rogue-177d33`, `claude/fix-summoner-9b582a`, `claude/fix-exemplar-90e0ae` (quest'ultimo è la parte precedente di exemplar-2, già inclusa). Non eliminare senza conferma.

## (f) Prossimi passi consigliati

1. Provare nel browser le UI nuove, una sessione alla volta (Playwright), partendo da Guardian, Fighter, Rogue, Inventor, Psychic.
2. Sistemare lo script `test:isolated` (`--run`) e indagare i 4 test `gmSession` con `isolate: false`.
3. Classi poco fatte, dal branch di integrazione: Cleric (37 D), Summoner (24 D), Wizard (24 D), Sorcerer, Runesmith, Alchemist.
4. Chiudere le voci nominate: Inventor (Heavy Construction, Light Mortar Innovation, Gadget Specialist, Ubiquitous Gadgets), Investigator (fiale/formulario, voci con toggle), Ranger (Vindicator), Psychic (Conservation of Energy), Magus (punti rimandati), Oracle (-10 Velocità Ashes/Tempest), Barbarian (Animal Instinct), Exemplar (toggle `rejoin-in-flight`), Rogue (Surprise Attack), Thaumaturge (D=21).
5. Dopo ogni gruppo di fix: rigenerare l'indice con `node scripts/audit-class.mjs --index` e aggiornare HANDOFF.
6. Proporre all'utente se avviare i fix degli archetipi.
7. Con OK utente, cancellare i branch duplicati.
