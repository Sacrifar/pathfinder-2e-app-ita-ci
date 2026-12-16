# Seguiti in attesa (dopo il banco delle classi singole)

Spostati da HANDOFF il 2026-12-15 su richiesta dell'utente («fare ordine»). Testo invariato. Non si toccano finché il banco delle classi singole non è chiuso (ordine in HANDOFF, «Coda»). Qui finiscono anche i rilievi fuori ambito delle revisioni.

## Dalla coda di HANDOFF
- Dopo il deploy (utente 2026-12-14): lotto «guardie dai rilievi» delle ultime ~60 PR, una guardia per classe, provata rossa su un caso storico.
- Seguiti fino al 2026-12-07, da verificare: incantesimi minuscoli in equipment.it.json e flag di «Talenti concessi» (residui-ui-2.md); altezza delle finestre di classe; Special Rules del mazzo; nomi inglesi nel danno; errori di tipo in src/audit.
- In EN Sfoglia mostra i tratti come slug grezzi («entrench-ranged»): da decidere (prerequisiti a 5 voluti dopo T2, Occhio Onniveggente tradotto in R2).
- Seguiti E1 (C12/C13 nel lotto da fare): «Colpitore» → «Colpo Potente»; rune «Colpo Potente (Mitico)», «+4»; basi delle rune di proprietà diverse dal catalogo; armi salvano il nome composto nella lingua dell'interfaccia.
- Seguiti E1: 105 note delle armi da scrivere (weaponNotes.test.ts a cricchetto); 55 righe del pannello in inglese (situationalRowNames.test.ts, elenco d'attesa); Child of Notoriety dà sempre Genealogy Lore; 9 talenti con righe «solo se» a scelta non fatta.
- Seguiti E1: talento non ripetibile già posseduto dato dal background (avviso nel piano); Incantesimi del Qi esauriti ancora offerti; docs/audit/archetype-testmatrix.md indietro (l'audit lo rigenera); SpellsPanel.innateSummon timeout di resolveId sotto carico (2 volte).
- Revisione #361: descrizione di Grievous in weaponRunes.ts (~r.350) è pre-Remaster («persistent bleed…»), nel GM Core dà un beneficio alla specializzazione critica per gruppo; nota «Compra» spento senza classi, da vedere nel browser.
- Da 1D (#362) a un lotto dopo: N21 Qi Spells (talento offerto a opzioni finite, Ki Cutting Sight sì/no); Sprite's Spark con eredità versatile o non scelta resta «senza tipo»; Mortal Possibility mostra il bersaglio grezzo {item|…}.
- Da 1C (#363): Breath Control (1I/1J) ed Energized Spark restano aperti; 1K toglie Rogue|Avenger#2 ed Exemplar|Divine Spark and Ikons#0 da KNOWN_MISSING; il fix del limite del famiglio riconosca incredible-familiar-animist; Relinquish Control con interruttore in due posti.
- Da 1G (#366): forme fuori lista con dadi, tipi o tratti sbagliati (Coarti, Levaloch, Meladaemon, Vloriak, Aberrant/Ofalth; report fix-1g-forme.md); cave worm e sea serpent del vaso non controllano talento e apparizione; rangeRules.known.ts:118 «LACUNA VERA» forse superata.
- Da 1H/1I: Bone Magic con la scelta «occulto» resta primale (serve una casella sul talento, letta anche da Bone Caller e Bone Investiture; col Makari vince divino); morso del Kholo; nomi IT delle evoluzioni di Grande Metamorfosi (oggi slug); Talon delle creature evocate.
- Fuori lista QA ondata 1 (qa-ondata1.md FL-2…FL-6): nomi abilità spezzati a 375; Versatile-Force, Alchemical Crafting, Relinquish Control in inglese; Morente in stampa a 4 caselle con Tenace.
- Seguiti ondata 1 (report fix-1k, fix-avviso-primo-livello): Pistolero con le gesta di tutte le Vie (FL-1); Dedizione Esemplare senza Spostare l'Immanenza; passive «1 azione»; Breath Control, Energized Spark.
- Seguiti ondata 2: «incantesimo psico» in translations.ts:1086-1090 (forse «psichico»); Elementally Infused non assegna il trucchetto; editor mostri: tipo ignoto sparisce cambiando campo; «Tutto (eccetto mentale)» da verificare (PC p. 408); check:delegato non vede avvisi lint nuovi.
- Seguiti ondata 2: etichetta MAP su armi e impulsi; rituali (descrizioni vuote, costi); artigli e posture negli ikon; «Olfatto» dei compagni.
- Candidato hook (1F): avviso quando un Edit ha old_string che finisce con uno spazio (lezione in docs/lezioni/modificare-file.md).
- Layout: stampa a 375, `.ps-act-head` ad altezza fissa taglia 2 px (voce nota da #363, lotto di layout dell'ondata 3).
- Nota QA #310 (non dimostrata): GM a 375, Esc con la barra PF fuori schermo riporta la pagina in cima (closeField → barRef.focus()).

## Rilievi fuori ambito delle revisioni (dal 2026-12-15)
- Archetipo Gratuito (#801, D1): una copia storica di un talento concesso, senza `grantedBy`, con due concedenti allo stesso livello. Regola proposta in [analisi-801.md](analisi-801.md) §4: vince B, con il solo salvataggio come prova. Contraddice l'atteso R7e di featSelection.test.ts: da decidere con l'utente.
- Doppia Classe (#804, rilievo Codex 4): il Ladro come seconda classe usa sempre Destrezza. Manca una scelta propria della chiave (Forza col teppista, Intelligenza col genio criminale), indipendente dall'aumento della prima classe. Il correttivo 1 l'aveva fatta con un campo `secondaryRogueKey`, tolto perché fuori ambito (commit 51fb746ca, da riprendere).
- Pet (#805, rilievi 9, 11, 12): le capacità in più di Friend of the Sea (Scurovisione e Resistente fisse) e di Pirate's Pet (una terza capacità da una lista ampliata) non sono chieste. Il tipo di animale è testo libero, quindi non si controlla che un animale con una capacità naturale la scelga (gufo senza Volare). Movimento Rapido non registra quale Velocità aumenta.
- Secret Speech (#805, rilievo 16): due copie non possono scambiarsi la società direttamente (lo scambio è stato tolto perché apriva casi nuovi); serve svuotare una copia prima.
- Nightly 2026-12-15 rossa (run 49651875186): test `shell-pitfalls` del hook B6. Il caso «allow» della redirezione fuori dal repo (`C:/Users/u/Desktop/note.txt`, `cd /c/Users/u && echo x > a.md`) viene bloccato: il hook tratta come file del repo anche i percorsi fuori. Più un timeout di caricamento (`CombatantStatsEditor`, `gmSessionLogic.ts`) sotto carico.
