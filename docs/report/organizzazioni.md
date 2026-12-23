# Organizzazioni: elenco unico (inglese → italiano)

Branch `claude/organizzazioni` da `origin/lavoro/migliorie-6` (fe17be59b).

**Decisione dell'utente** (2026-12-06, riferita dal coordinatore): «le organizzazioni se sono traducibili fallo». Sostituisce la regola delle tranche 2: «PNG, organizzazioni e divinità in originale» (glossario, righe 173-205 e 254).

**Regola**
- Un'organizzazione, una banda, un culto, un ordine o un clan si traduce se il nome è fatto di parole comuni: Triade Scarlatta, Nona Armata, Mano di Rame.
- Resta in originale la parte che è un nome proprio di persona, di famiglia o di luogo: «Consorzio **Aspis**», «Spazzini di **Diobel**», «Cento di **Hana**». I luoghi seguono la loro regola (riga 11 del glossario), qui non cambia nulla.
- Le rese già in uso nell'app vincono: «Cavalieri Infernali», «Società dei Pathfinder», «Consorzio Aspis», «Legione Pura», «Maghi del Sole-Tempesta», «Lama del Leone», «Cavaliere Aquila», «Lega Aurea», «Artiglio del Crepuscolo», «Giardinieri Grigi», «Vergine Grigia».
- Il nome del programma di gioco organizzato resta: «la campagna organizzata Pathfinder Society» è il nome del prodotto, non l'organizzazione dentro il mondo di gioco.

**Come è stato fatto l'inventario.** Script nello scratchpad (`org/frasi.cjs`, `org/conta.cjs`, `org/nomiLotti.cjs`) su:
- i testi delle creature: coppie `en`/`it`, con le frasi inglesi rimaste uguali nell'italiano;
- tutti i `*.it.json` (solo i valori, senza i bersagli `@UUID`);
- le tabelle dei nomi dei sei branch `claude/nomi-creature-1..6`;
- il glossario.

Il contesto di ogni voce dubbia viene dalla frase inglese e dai manuali txt.

## Elenco
Colonne: inglese, resa italiana con l'articolo, membro, dove compare. Nella colonna «Dove compare»: T = testi delle creature, B = background, F = talenti, E = equipaggiamento, S = incantesimi, A = azioni, N = tabelle dei nomi dei lotti 1-6 (secondo passo).

| Inglese | Italiano | Membro | Dove compare | Note |
|---|---|---|---|---|
| Scarlet Triad | la **Triade Scarlatta** | agente della Triade Scarlatta | T l25-l27, N | già nel lotto 5 |
| Onyx Alliance | l'**Alleanza d'Onice** | esploratore dell'Alleanza d'Onice | T l67, l75; N | già nel lotto 5 |
| Ninth Army | la **Nona Armata** | soldato della Nona Armata | T l69, N | già nei lotti 1, 4, 5 |
| Silver Devils | i **Diavoli d'Argento** | teppista dei Diavoli d'Argento | T l76, N | banda |
| Copper Hand | la **Mano di Rame** | ladro della Mano di Rame | T l30, N | |
| Bloody Barbers | i **Barbieri Sanguinari** | scagnozzo dei Barbieri Sanguinari | T l31, l75; N | già nel lotto 5 |
| Diobel Sweepers | gli **Spazzini di Diobel** | duro degli Spazzini di Diobel | T l31, F, N | Diobel è un luogo; resa già in un talento |
| Washboard Dogs | i **Cani dell'Asse da Bucato** | duro dei Cani dell'Asse da Bucato | T l31, F, N | la banda usa assi da bucato come scudi |
| Whispering Way | la **Via Sussurrante** | — | T l69 | culto |
| Pure Legion | la **Legione Pura** | legionario della Legione Pura | T l73, F, N | resa già in uso (Esecutore della Legione Pura) |
| Aspis Consortium | il **Consorzio Aspis** | agente dell'Aspis | T lotto-2, B, F, N | Aspis da solo resta: è il nome proprio del consorzio |
| Cult of the Screaming Grub / Screaming Grub | il **culto della Larva Urlante** | cultista della Larva Urlante | T l74, N | già nel lotto 5 |
| Blue Streaks | le **Strisce Blu** | imboscatore delle Strisce Blu | T l66, N | cospirazione numeriana di recuperatori, dal colore dei capelli (Lost Omens Legends) |
| Hungry Blade | la **Lama Affamata** | apprendista della Lama Affamata | T l66, N | |
| Raptor Guard | la **Guardia dei Rapaci** | wight della Guardia dei Rapaci | T l30, N | |
| Dark Talon (clan) | il clan **Artiglio Oscuro** | coboldo dell'Artiglio Oscuro | T l60, N | |
| Blacknoon (Thieves' Guild) | il **Mezzogiorno Nero** | apprendista del Mezzogiorno Nero | T l47, N | il Blacknoon è l'ora di Highhelm da cui la gilda prende il nome (Lost Omens Highhelm) |
| Roseguard | la **Guardia della Rosa** | — | T l33, B | |
| Conference Z | la **Conferenza Z** | — | T l72 | |
| Skinsaw (cult, Men) | gli **Scuoiatori** | assassino scuoiatore; culto degli Scuoiatori; Padre Scuoiatore | T l30, l52, lotto-1/2; A; E; N | «Padre Scuoiatore» è già nel lotto 1 |
| Hana's Hundreds | i **Cento di Hana** | — | T l35, N | Hana è un nome di persona |
| Iron Ring | l'**Anello di Ferro** | pirata dell'Anello di Ferro | N | già nel lotto 5 |
| Dispatch Disciples | i **Discepoli del Colpo di Grazia** | novizio dei Discepoli del Colpo di Grazia | N | «dispatch» = uccidere (ambiente Red Mantis); decisione del coordinatore dopo la revisione di #539; le tabelle dei lotti 5 e 6 hanno ancora «Dispaccio» (secondo passo) |
| Sleepless Suns | i **Soli Insonni** | — | B, N | |
| Daughters of Cocytus | le **Figlie del Cocito** | esecutrice delle Figlie del Cocito | T l68, N | Cocito come nei manuali italiani di mitologia |
| Tempest-Sun Mages | i **Maghi del Sole-Tempesta** | mago del Sole-Tempesta | N | resa già in uso |
| Pathfinder Society | la **Società dei Pathfinder** | agente Pathfinder | B, E | resa già in uso; «Pathfinder» da solo (membro) resta |
| Hellknights | i **Cavalieri Infernali** | paravicario dei Cavalieri Infernali | A, F, E, N | resa già in uso |
| Celestial Menagerie | il **Serraglio Celeste** | — | B, summon | |
| Firebrands | gli **Incendiari** | un Incendiario | B, E, F, S, T l44 | come l'archetipo «Smargiasso Incendiario»; vedi «Nomi DA DIRE» |
| Lion Blades | le **Lame del Leone** | — | E | resa già in uso (Dedizione della Lama del Leone) |
| Eagle Knights | i **Cavalieri Aquila** | — | F | resa già in uso |
| Gray Maidens | le **Vergini Grigie** | — | E | resa già in uso (Piastra della Vergine Grigia) |
| Bellflower Network | la **Rete della Campanula** | agente della Campanula | B, E | resa già in uso per il Coltivatore di Campanule |
| Grand Lodge | la **Gran Loggia** | — | B | sede della Società dei Pathfinder |
| Golden League | la **Lega Aurea** | — | B | resa già in uso |
| Shining Crusade | la **Crociata Splendente** | — | B | |
| Bright Lions | i **Leoni Splendenti** | il Leone Splendente (anche il background) | B | prima «Leoni Luminosi»; coerente con «Dedizione del Leone Splendente» e con `spellText.ts` |
| Twilight Talon | l'**Artiglio del Crepuscolo** | — | E, F | resa già in uso |
| Gray Gardener | i **Giardinieri Grigi** | — | E | resa già in uso |
| Steel Falcons | i **Falchi d'Acciaio** | archetipo Falco d'Acciaio | F | spie di Andoran, accanto ai Cavalieri Aquila; nessuna resa nei dati |
| Gilded Gunners | i **Pistoleri Dorati** | il Pistolero Dorato | T l41, N | banda, non un PNG (revisione di #539) |
| Powderkeg Punks | i **Teppisti della Polveriera** | il Teppista della Polveriera | T l41, N | banda (revisione di #539) |
| Bloody Blades | le **Lame Insanguinate** | il mercenario delle Lame Insanguinate | T l25, N | banda mercenaria (revisione di #539) |
| Oaksteward | i **Custodi della Quercia** | il Custode della Quercia | T lotto-1, N | prima in originale |
| Rustsworn | i **Giurati della Ruggine** | l'iniziato dei Giurati della Ruggine | T l63, N | prima in originale |
| Bloodshot Eye | l'**Occhio Iniettato di Sangue** | la Sorella dell'Occhio Iniettato di Sangue | N | solo nella tabella dei nomi; nessun testo da cambiare |
| Scorched Earth | la **Terra Bruciata** | il tagliatore della Terra Bruciata | T l67, N | come «Orco della Terra Bruciata» |
| Ghostknife | i **Lamafantasma** | il giardiniere Lamafantasma | T l72, N | come «Infiltrato Lamafantasma» |
| Shadow Lodge | la **Loggia delle Ombre** | Disertore della Loggia delle Ombre | B | come «Gran Loggia», «Loggia della Lanterna» |
| Wildwood Lodge | la **Loggia del Bosco Selvaggio** | — | B | |
| Sedeq Lodge | la **Loggia di Sedeq** | — | B | Sedeq è un luogo |
| Verduran Lodge | la **Loggia di Verduran** | — | B | Verduran è un luogo («Foresta Verduran») |
| Woodsedge Lodge | la **Loggia di Woodsedge** | — | B, E | resa già in uso nel glossario (l67-l69) |
| Post Guard | la **Guardia Postale** | — | B | resa già nel nome del background «Guardia Postale Tuttofare» |
| Lotus Guard | la **Guardia del Loto** | le Guardie del Loto | B | già nel nome «Guardia del Loto Sotto Copertura» |
| Learned Guard | la **Guardia Erudita** | le Guardie Erudite | B | già nel nome «Prodigio della Guardia Erudita» |
| Sally Guard | la **Guardia Sally** | — | B | già nel nome «Neofita della Guardia Sally» (Sally resta, nome proprio) |
| Token Guard | la **Guardia del Gettone** | i Guardiani del Gettone | B | già nel nome «Ex Detenuto Guardiano del Gettone» |
| First Guard | la **Prima Guardia** | — | B | l'esercito di Absalom |
| Wave Riders | i **Cavalcaonde** | — | B | unità di Absalom, accanto a Prima Guardia e Varlokkur (nome proprio, resta) |
| Town Watch | la **Guardia Cittadina** | — | B | Sandpoint |
| Sandpoint Militia | la **Milizia di Sandpoint** | — | B | |
| Bunyip Club | il **Club Bunyip** | — | B | forma già usata in un'altra frase dello stesso background |
| Export Guild | la **Gilda dell'Esportazione** | — | B | Geb |
| Tax Collectors Union | l'**Unione degli Esattori** | — | B | Geb |
| Sandpoint Mercantile Guild | la **Gilda Mercantile di Sandpoint** | — | B | |
| Scarnetti Consortium | il **Consorzio Scarnetti** | — | B | Scarnetti è una famiglia |
| Bountiful Venture Company | la **Compagnia dell'Impresa Prospera** | — | B | resa incerta (vedi Nomi DA DIRE) |
| Erinyes Company | la **Compagnia delle Erinni** | l'agente della Compagnia delle Erinni | T l63 | |
| Sisterhood of the Golden Erinyes | la **Sorellanza dell'Erinni d'Oro** | la Sorella dell'Erinni d'Oro | B | resa già in uso nei talenti e negli oggetti |
| Circle of Open Hands | il **Circolo delle Mani Aperte** | — | B | Nuova Thassilon |
| Envoy's Alliance | l'**Alleanza dell'Inviato** | — | B | fazione della Società dei Pathfinder |
| Ironfang Legion | la **Legione Zannaferro** | — | B | |
| Umbral Court | la **Corte Umbrale** | — | B | |
| Blue Warders | i **Custodi Blu** | un Custode Blu | B | Tar-Kazmukh, Highhelm; resa incerta |

## Restano in originale (non organizzazioni, o nomi propri)
- **Nomi propri dentro le organizzazioni:** Aspis, Diobel, Hana, Magaambya (accademia, nome proprio), Mzali (città e divinità), Kelorbeyan (famiglia).
- **Titoli e soprannomi di PNG**, non organizzazioni: Lonely Warrior, Stag Lord, Horned Hunter, King of Biting Ants, Mosquito Witch, Blue Viper. Seguono la regola dei PNG, che questo lotto non cambia.
- **Eventi e creature uniche:** Missing Moment (un evento), Claws of Time (una creatura unica).
- **Il programma di gioco organizzato:** «campagna organizzata Pathfinder Society», nei background delle stagioni.
- **Titoli di pubblicazioni:** Gamemastery Guide, GM Core.

## Parte 1: cosa è cambiato
- **Testi delle creature:** `creatures-tranche-texts` l25, l26, l27, l30, l31, l33, l35, l44, l47, l52, l60, l66-l69, l72-l76; `creatures-bestiary-texts` lotto-1 e lotto-2. Cambiano solo i valori italiani (`it` e i valori di `names`); `en`, `name` e `creatures` sono intatti.
- **Background** (`backgrounds.it.json`): Società dei Pathfinder (circa 30 frasi), Consorzio Aspis, Gran Loggia, Lega Aurea, Leoni Luminosi, Serraglio Celeste, Crociata Splendente, Soli Insonni, Guardia della Rosa, Incendiari. Restano le note «campagna organizzata Pathfinder Society» e «organized play della Pathfinder Society» (nome del prodotto).
- **Talenti, equipaggiamento, azioni, incantesimi:** `feats.it.json`, `equipment.it.json`, `equipment-combat.it.json`, `actions.it.json`, `spells.it.json`, con le rese della tabella.
- **Privilegi:** `classFeatureDescriptionsIt/wizard.ts` (Scuola di Ars Grammatica): «della Società dei Pathfinder». «School of Spells» resta in inglese, come le altre istituzioni delle scuole del mago (eccezione già motivata in `WIZARD_TEST_EXCEPTIONS`).
- **Conoscenze dei background** (`loreSubtypeTranslations` in `translations.ts`): Firebrand = **Incendiari**, Roseguard = **Guardia della Rosa**. Il test `backgroundLoreNames.test.ts` le toglie dai nomi propri ammessi (la decisione del 2026-11-26 su Firebrand è superata) e controlla i due background.
- **Glossario** (`docs/GLOSSARIO-IT.md`): nuova riga 12 con la regola e le rese; riga 11 e riga «Nomi propri» senza le organizzazioni; le righe delle tranche 2 che dicevano «organizzazioni in originale» ora rimandano alla riga 12; rese dentro le righe allineate (esecutore della Triade Scarlatta, ladro della Mano di Rame, assassino / cucitore scuoiatore…); nota del fix QA E1-4 su Conoscenza (Firebrand) aggiornata.
- **Guardia:** voce `org-organizzazioni-in-inglese` in `glossario-vietati.json` (forme inglesi della tabella, con l'eccezione del nome del prodotto). Legge solo i `*.it.json`, `it.ts` e i moduli dei privilegi: le tabelle `creature-names/lotto-N.json` e `creatures-summon.json` non sono `*.it.json`, quindi l'unione dei branch `nomi-creature-1..6` (che toccano solo quelle tabelle, verificato con `git diff --name-only`) non la fa diventare rossa.

## Nomi DA DIRE (parte 1)
Nomi di voci che si vedono nell'elenco, cambiati con questo lotto:
- Firebrand Follower (background) = **Seguace degli Incendiari** (era «Seguace del Tizzone»)
- Bellflower Agent (background) = **Agente della Campanula** (era «Agente Bellflower»)
- Sleepless Suns Star (background) = **Stella dei Soli Insonni** (era «Stella dei Sleepless Suns»)
- Skinsaw Mask (oggetto) = **Maschera dello Scuoiatore** (era «Maschera di Skinsaw»)
- Skinsaw Eye / Skinsaw Strike (capacità del bestiario) = **Occhio dello Scuoiatore** / **Colpo dello Scuoiatore**
- Firebrands = **Incendiari** (Conoscenza (Incendiari), «un Incendiario»); scelta consigliata, coerente con l'archetipo «Smargiasso Incendiario» già in uso
- Steel Falcon (archetipo citato in un talento) = **Falco d'Acciaio**
- Pure Legion Enforcer (etichetta di un collegamento) = **Esecutore della Legione Pura**
- Hellknight Signifer Preferment citato nel testo = **Favore del Signifer dei Cavalieri Infernali** (nome già in uso del talento)
- paravicar = **paravicari** (plurale, come «paravicario» dei testi delle creature)
- «Gli Omicidi di Skinsaw» (esempio di caso nell'azione dell'Investigatore) = «Gli Omicidi dello Scuoiatore»

- Dispatch Disciples = **Discepoli del Colpo di Grazia** (membro: «Discepolo del Colpo di Grazia»): «dispatch» è uccidere (ambiente Red Mantis), resa decisa dal coordinatore dopo la revisione di #539; nei testi non compare, solo nelle tabelle dei lotti 5-6 (secondo passo). Le altre sei rese del lotto 5 (Nona Armata, Triade Scarlatta, Anello di Ferro, Alleanza d'Onice, Larva Urlante, Barbieri Sanguinari) coincidono con questo lotto.

## Ricette (parte 1)
1. Scheda in italiano, Background → Firebrand Follower. Atteso: nome nell'elenco «Seguace degli Incendiari» (era «Seguace del Tizzone»); descrizione «…liberato da una situazione senza speranza da un gruppo di Incendiari, e da allora aspiri a diventare un Incendiario…», «Conoscenza (Incendiari)»; tra le abilità della scheda «Conoscenza (Incendiari)».
2. Background → Ruin Delver. Atteso: «…in cui la Guardia della Rosa uccise uno stregone malvagio…», «Conoscenza (Guardia della Rosa)» nella descrizione e nella scheda.
3. Background → Bellflower Agent. Atteso nell'elenco: «Agente della Campanula».
4. Background → Shadow War Survivor («Sopravvissuto alla Guerra delle Ombre»). Atteso: «…questi gruppi hanno operato attraverso la Società dei Pathfinder…»; nota finale «…della Stagione 1 della campagna organizzata Pathfinder Society.» invariata. Background → Early Explorer («Esploratore Precoce»): «…nella Conoscenza (Società dei Pathfinder).», nota finale «…organized play della Pathfinder Society.» invariata.
5. Equipaggiamento → Skinsaw Mask. Atteso: nome «Maschera dello Scuoiatore», descrizione «…forma una *maschera dello Scuoiatore*…».
6. GM, bestiario → Delaraius Solzakarr (Curtain Call 3), capacità Skinsaw Eye. Atteso: «Occhio dello Scuoiatore».
7. Talenti → Dedizione Esecutore della Legione Pura. Atteso: «…dedicando un periodo di tempo appropriato a rededicarti alla Legione Pura…» e collegamento finale «Esecutore della Legione Pura».
8. Incantesimo Stendardo di Raccolta (Rallying Banner). Atteso: «…un movimento sociale o un'organizzazione come gli Incendiari…».

## Parte 2: testi delle creature allineati ai nomi dei lotti 1-6
Fonti: `fuori-lista-prossimo-lotto.md` del coordinatore e le sezioni «testi da cambiare» dei sei report `nomi-creature-1..6.md` sui branch `claude/nomi-creature-1..6`. Le rese sono quelle delle tabelle `creature-names/lotto-N.json` **dopo le revisioni** (lette dai branch, non modificate). Solo valori italiani cambiati: `en`, `name` e `creatures` sono intatti (controllato con uno script che confronta ogni file con il commit della parte 1: 0 chiavi cambiate).

File toccati (28): `creatures-bestiary-texts` lotto-1 e lotto-2; `creatures-extra-texts` x04; `creatures-tranche-texts` l01, l05, l06, l12, l14, l25, l28, l30, l31, l32, l33, l37, l38, l40, l41, l42, l50, l54, l55, l64, l66, l69, l70, l71, l74. Le rese sono nella riga del glossario «Testi delle creature allineati ai nomi dei lotti 1-6».

Cambiano anche articolo, genere e accordi: carrozza della morte (femminile), spora mu, matassa di incantesimi, scheggia di melma, ala birbante, ieracosfinge, corona infernale; articoli davanti a vocale o s impura (l'esecutore, lo sbranatore, l'avvizzitore di graniglia, lo spaventasarcofago, un frantumino, al cucipelle). Dopo la lista sono stati ricontrollati i pronomi vicini («su di lei», «adiacente a lei», «le infligge», «piatta», «ripiegata»).

**Lasciati come sono, di proposito**
- «Veleno del Quetz Couatl» (lotto-1): Quetz Couatl non ha voce nelle tabelle.
- «nodo di oozeshardling» (x04) e «Generare Nodo di Oozeshardling»: Oozeshardling non ha voce nelle tabelle dei sei lotti.
- Tomb Raider resta «predatore di tombe» (l71, Ambush Raider).
- Mother Venom resta in originale (lotto 6). Una voce «Figlio del Veleno» non compare nei testi né nel glossario: non ho trovato dove applicare la nota.
- Le tabelle dei nomi (`creature-names/lotto-N.json`) non sono toccate: secondo passo.

**Nomi DA DIRE (parte 2)**
- Vault Keeper (Rage of Elements, un costrutto guardiano di caveau) = **Custode della Cripta**, resa della tabella del lotto 4, in contrasto con «vault = cripta solo per le Abomination Vaults» (glossario). Scelta consigliata: eccezione scritta nel glossario (riga delle Abomination Vaults). Alternativa: «Custode del Caveau».
- Phantasmal Minion = **Servitore Fantasmatico** resta un'eccezione a «minion = Tirapiedi», perché è il nome dell'incantesimo (come il vecchio Unseen Servant): scritto nella riga 58.
- Wereant generico nei testi (non solo il Discepolo) = **formica mannara**, come nel glossario («-were = Mannaro/a»).
- Grave Robber = **profanatore di tombe** (tabella lotto 5); Tomb Raider resta «predatore di tombe».
- Vengeant Thorn = **la spina vendicativa**, minuscolo con articolo (tipo comune, revisione #531 B2).
- Il glossario parla di «teppista della banda» e «bruto della banda»: in tutti i testi ora è **duro della banda**.
- Clan nei testi, allineati alle tabelle dei lotti: Scorched Earth = **Terra Bruciata** («il tagliatore / l'esploratore / il tiratore scelto della Terra Bruciata», l67, come «Orco della Terra Bruciata»); Ghostknife = **Lamafantasma** («il giardiniere Lamafantasma», l72, come «Infiltrato Lamafantasma»).
- Oaksteward, Rustsworn e Bloodshot Eye non restano più in originale: tradotti nella revisione di #539 (Custodi della Quercia, Giurati della Ruggine, Occhio Iniettato di Sangue); le tabelle dei nomi si allineano nel secondo passo.
- Altri allineamenti trovati dalla scansione larga: l'azione «Siegebreaker» (`actions.it.json`) da «Spezzaassedio» a **Spezzassedio**; «Mistress Dusklight» nei tre background del circo = **la Signora Dusklight** («Serraglio Celeste della Signora Dusklight»); «god caller sarkoriani» (equipaggiamento) = **invocatori di dei sarkoriani**; «Quando lo si incontra» → **«la si incontra»** nelle due schede della scheggia di melma (x04, con uno spazio mancante rimesso: «di melma ha»).

**Ricette (parte 2)**
1. GM → bestiario, Death Coach (Bestiary): capacità Aura di Rovina. Atteso: «…immune all'aura di rovina di questa carrozza della morte per 1 minuto.»; la reazione «Raccogliere l'Anima» scrive «la carrozza della morte tenta di raccogliere l'anima…», «all'interno della carrozza della morte» e «Una carrozza della morte può scegliere di non dissolvere…».
2. GM → Hieracosphinx (l01/l05). Atteso: «Un'ieracosfinge possiede una difesa magica innata…», «su di lei Velocità», «L'ieracosfinge emette uno strillo…», «quell'ieracosfinge».
3. Spellskein (Bestiary 3): capacità di forma. Atteso: «La matassa di incantesimi può accasciarsi piatta al suolo…», «La matassa di incantesimi è ripiegata nella sua forma di rana».
4. Mu Spore (l01): «La spora mu percepisce le vibrazioni…», «Una spora mu è una creatura immensa…», «adiacente a lei».
5. Oozeshard e Divine Oozeshard (Gorum, x04): «la scheggia di melma ha una forma di melma grumosa…», «la scheggia di melma divina torna alla sua forma di melma», e «nodo di oozeshardling» invariato.
6. Tidehawk (l06): «Un falco delle maree può auto-resuscitarsi solo una volta al giorno»; Gritblight (l50): «L'avvizzitore di graniglia può Scavare…»; The Caretaker (l74): «il Custode ritorna dopo 1 ora».
7. Mistress Dusklight (l28): «…Effetto La Signora Dusklight ripete il tiro salvezza…» e «Affascinata dalla Signora Dusklight».
8. Death Coach in elenco nomi: «Colpo della Carrozza della Morte» nel glossario (riga 168).

## Conflitti attesi e controlli non eseguiti
- **Conflitto con Uniformazioni D (#532, non unita):** tocca gli stessi file. Righe in comune attese: `backgrounds.it.json` 831, `equipment.it.json` 7459, `spells.it.json` 3252. Rebase da fare dopo la sua unione.
- **Non eseguiti in locale (regola dei controlli pesanti):** `tsc -b`, lint, `test:isolated` (orphan tests e `monsterRowsItScan` compresi), `audit:effects`, suite completa. Al loro posto: i test pertinenti (`glossarioVietati`, `classFeatureDescriptionsIt`, `backgroundLoreNames`, `luoghiGolarion`, `creatureChunks`, `creatureTextEffettiIt`), `test:guardie` prima del push e lo script che confronta le chiavi (`en`, `name`, `creatures`): 0 chiavi cambiate.

## Fuori dai testi di questo passo
- Starwatch e Tiderunners compaiono solo in `creatures-summon.json`, una tabella di nomi: vanno al secondo passo, con le tabelle dei lotti. Nella stessa tabella: Pure Legionnaire = «Legionario della Pure Legion» → «Legionario della Legione Pura» (secondo passo).
- **Istituzioni delle scuole del mago** (School of Spells, Academy of Applied Magic, College of Dimensional Studies, Fleshforges of Nex) restano in inglese per l'eccezione già scritta in `wizard.ts`: da decidere se rientrano nella regola.
- **Altre organizzazioni nei background:** tradotte tutte in questa PR (logge, guardie, gilde e compagnie, Circolo delle Mani Aperte, Sorellanza dell'Erinni d'Oro, ecc.): tabella «Elenco» sopra. Non sono organizzazioni e restano com'erano: **Kraken's Guard** (nome di uno scudo, dentro un `@Check`), **Lonely Army** (un talento: nella descrizione è ora «Esercito Solitario», come il nome del talento), **Varlokkur** (nome proprio), **Warden of the Wild** (titolo di una creatura).
- **Secondo passo, fatto:** le tabelle dei nomi sono allineate (sezione «Secondo passo: tabelle dei nomi»). Grim Rictus = **Ghigno Torvo** (banda di PFS #4-02; «Guardia del Ponte del Ghigno Torvo», lotto 3, come «Rapinatore del Ghigno Torvo»); «Coboldo dell'Artiglio Oscuro» (lotto 4) e «Sgherra delle Figlie del Cocito» (lotto 3, al femminile come Esecutrice e Dura). Le rese sono quelle dell'elenco.

## Secondo passo: tabelle dei nomi
Cambiano solo le rese italiane (le chiavi inglesi non si toccano). Test: `creatureNameLots` (nomi senza resa per `NOMI_LOTTO` 1-6: 0 in ogni lotto), `creatureNames.unique`, `creatureChunks`, `glossarioVietati` verdi. Nuovo controllo in `creatureNameLots.test.ts`: nessuna resa delle tabelle (lotti e `creatures-summon.json`) contiene un'organizzazione in inglese (stessa regex `org-organizzazioni-in-inglese`), perché la guardia dei vietati legge solo i `*.it.json`.

| Lotto | Inglese | Resa nuova (era) |
|---|---|---|
| 1 | Blue Streak Sentry | Sentinella delle Strisce Blu (Sentinella Blue Streak) |
| 1 | Gilded Gunner Safecracker | Scassinatore dei Pistoleri Dorati |
| 1 | Ninth Army Soldier | Soldato della Nona Armata |
| 1 | Onyx Alliance Scout / Veteran … | Esploratore (Veterano) dell'Alleanza d'Onice |
| 1 | Scarlet Triad Sneak / Sniper | Ladruncolo / Cecchino della Triade Scarlatta |
| 1 | Skinsaw Seamer | Cucitore Scuoiatore (Cucitore Skinsaw) |
| 2 | Blacknoon Apprentice | Apprendista del Mezzogiorno Nero |
| 2 | Bloody Barber Ambusher | Imboscatore dei Barbieri Sanguinari |
| 2 | Blue Streak Ambushers / Burglar | Imboscatori / Scassinatore delle Strisce Blu |
| 2 | Diobel Sweeper Chemist | Chimico degli Spazzini di Diobel |
| 2 | Dispatch Disciple Captain | Capitano dei Discepoli del Colpo di Grazia |
| 2 | Gilded Gunner Assassin | Assassino dei Pistoleri Dorati |
| 2 | Hungry Blade Apprentice | Apprendista della Lama Affamata |
| 2 | Ninth Army Bodyguard / Burglar | Guardia del Corpo / Scassinatore della Nona Armata |
| 2 | Onyx Alliance Agent / Commander | Agente / Comandante dell'Alleanza d'Onice |
| 2 | Powderkeg Punk Bombardier | Bombardiere dei Teppisti della Polveriera |
| 2 | Scarlet Triad Agent / Boss / Bruiser | Agente / Capo / Picchiatore della Triade Scarlatta |
| 2 | Screaming Grub Cultist | Cultista della Larva Urlante |
| 3 | Bloody Barber Goon | Scagnozzo dei Barbieri Sanguinari |
| 3 | Daughter of Cocytus Enforcer / Grunt | Esecutrice / Sgherra delle Figlie del Cocito |
| 3 | Ghostknife Gardener (e Tough) | Giardiniere Lamafantasma (Robusto) |
| 3 | Gilded Gunner Goon | Scagnozzo dei Pistoleri Dorati |
| 3 | Ninth Army Fence / Guard | Ricettatore / Guardia della Nona Armata |
| 3 | Oaksteward Enforcer | Esecutore dei Custodi della Quercia |
| 3 | Powderkeg Punk Gunner | Pistolero dei Teppisti della Polveriera |
| 3 | Scarlet Triad Enforcer | Esecutore della Triade Scarlatta |
| 3 | Silver Devil Delinquent | Delinquente dei Diavoli d'Argento |
| 3 | Sister of the Bloodshot Eye | Sorella dell'Occhio Iniettato di Sangue |
| 3 | Veteran Onyx Alliance Enforcer | Esecutore Veterano dell'Alleanza d'Onice |
| 4 | Bloody Barber Gang Leader / Leader | Capobanda / Capo dei Barbieri Sanguinari |
| 4 | Blue Streak Mage | Mago delle Strisce Blu |
| 4 | Copper Hand Illusionist | Illusionista della Mano di Rame |
| 4 | Dark Talon Kobold | Coboldo dell'Artiglio Oscuro |
| 4 | Rustsworn Initiate | Iniziato dei Giurati della Ruggine |
| 4 | Scarlet Triad Mage | Mago della Triade Scarlatta |
| 4 | Skinsaw Murderer | Assassino Scuoiatore |
| 4 | Veteran Pure Legionnaire | Legionario Veterano della Legione Pura |
| 4 | Hana's Hundreds | **Cento di Hana** (tolto da `original.names`, ora in `names`) |
| 5 | Bloody Barber Ruffian | Teppista dei Barbieri Sanguinari |
| 5 | Dispatch Disciple Novice | Novizio dei Discepoli del Colpo di Grazia |
| 5 | Hungry Blade Recruit | Recluta della Lama Affamata |
| 5 | Ninth Army Operative / Ruffian | Agente / Teppista della Nona Armata |
| 5 | Onyx Alliance Officer | Ufficiale dell'Alleanza d'Onice |
| 5 | Scarlet Triad Poisoner | Avvelenatore della Triade Scarlatta |
| 5 | Screaming Grub Necromancer / Priest | Necromante / Sacerdote della Larva Urlante |
| 6 | Bloody Barber Thief | Ladro dei Barbieri Sanguinari |
| 6 | Daughter of Cocytus Tough | Dura delle Figlie del Cocito |
| 6 | Diobel Sweeper Tough | Duro degli Spazzini di Diobel |
| 6 | Raptor Guard Wight | Wight della Guardia dei Rapaci |
| 6 | Scarlet Triad Thug | Scagnozzo della Triade Scarlatta |
| 6 | Skinsaw Trophy | Trofeo dello Scuoiatore |
| 6 | Sleepless Sun Veteran | Veterano dei Soli Insonni |
| 6 | Washboard Dog Tough | Duro dei Cani dell'Asse da Bucato |
| summon | Bloody Blade Mercenary | Mercenario delle Lame Insanguinate |
| summon | Celestial Menagerie Bruiser | Picchiatore del Serraglio Celeste |
| summon | Copper Hand Rogue | Ladro della Mano di Rame |
| summon | Firebrand Bastion | Bastione degli Incendiari |
| summon | Onyx Alliance Enforcer | Esecutore dell'Alleanza d'Onice |
| summon | Pure Legionnaire | Legionario della Legione Pura |
| summon | Silver Devil Hooligan | Facinoroso dei Diavoli d'Argento |

**Ricetta (tabelle):** GM → bestiario, cercare «Triade Scarlatta»: Scarlet Triad Boss si chiama «Capo della Triade Scarlatta», Scarlet Triad Mage «Mago della Triade Scarlatta»; «Cento di Hana» per Hana's Hundreds; in un'evocazione Pure Legionnaire = «Legionario della Legione Pura».

## Nomi DA DIRE (revisione #539)
Rese nuove, tutte da approvare in blocco. Le prime tre sono decise dalla revisione; le altre sono scelte consigliate.

| Inglese | Resa | Note |
|---|---|---|
| Gilded Gunners | **Pistoleri Dorati** | decisa dalla revisione (M1) |
| Powderkeg Punks | **Teppisti della Polveriera** | decisa dalla revisione (M1) |
| Bloody Blades | **Lame Insanguinate** | decisa dalla revisione (M1) |
| Bright Lions / Bright Lion (background) | **Leoni Splendenti** / **Leone Splendente** | decisa dalla revisione (M2) |
| Dispatch Disciples | **Discepoli del Colpo di Grazia** | deciso dal coordinatore |
| Sisterhood of the Golden Erinyes | **Sorellanza dell'Erinni d'Oro** | già in uso |
| Sandpoint Mercantile Guild | **Gilda Mercantile di Sandpoint** | indicata dalla revisione |
| Scarnetti Consortium | **Consorzio Scarnetti** | indicata dalla revisione |
| Oaksteward / Rustsworn / Bloodshot Eye | **Custodi della Quercia** / **Giurati della Ruggine** / **Occhio Iniettato di Sangue** | consigliata |
| Scorched Earth / Ghostknife | **Terra Bruciata** / **Lamafantasma** | già nelle tabelle |
| Shadow / Wildwood / Sedeq / Verduran / Woodsedge Lodge | **Loggia delle Ombre** / **del Bosco Selvaggio** / **di Sedeq** / **di Verduran** / **di Woodsedge** | consigliata |
| Post / Lotus / Learned / Sally / Token Guard | **Guardia Postale** / **del Loto** / **Erudita** / **Sally** / **del Gettone** | già nei nomi dei background |
| First Guard / Wave Riders / Town Watch / Sandpoint Militia | **Prima Guardia** / **Cavalcaonde** / **Guardia Cittadina** / **Milizia di Sandpoint** | consigliata |
| Export Guild / Tax Collectors Union | **Gilda dell'Esportazione** / **Unione degli Esattori** | consigliata |
| Bountiful Venture Company | **Compagnia dell'Impresa Prospera** | **incerta**: «bountiful» = abbondante, alternativa «Compagnia dell'Impresa Fruttuosa» |
| Erinyes Company | **Compagnia delle Erinni** | consigliata |
| Circle of Open Hands / Envoy's Alliance | **Circolo delle Mani Aperte** / **Alleanza dell'Inviato** | consigliata |
| Ironfang Legion | **Legione Zannaferro** | consigliata (come «Lamafantasma») |
| Umbral Court / Blue Warders | **Corte Umbrale** / **Custodi Blu** | Custodi Blu **incerta**: alternativa «Guardiani Blu» |
| Bunyip Club | **Club Bunyip** | già usata nello stesso background |

**Ricette (revisione #539)**
1. Background → Bright Lion. Atteso: nome «Leone Splendente» e testo «Sei un membro dei Leoni Splendenti…»; un talento che richiede il background mostra «background Leone Splendente».
2. Background → Post Guard of All Trades («Guardia Postale Tuttofare»). Atteso: «…la generosa politica di ferie della Guardia Postale…» e «membri della Guardia Postale».
3. Background → Sandpoint (Militia Member, «Membro della Milizia»). Atteso: «la Milizia di Sandpoint», «presso la Guardia Cittadina», «Club Bunyip».
4. Background → Curious Apprentice / Scarnetti-Connected: «il Consorzio Scarnetti», «la Gilda Mercantile di Sandpoint».
5. GM, bestiario → Powderkeg Punk e Gilded Gunner (l41), reazioni: «Il Teppista della Polveriera subisce danni da fuoco», «Il Pistolero Dorato effettua un Colpo a distanza». Bloody Blade Mercenary (l25): «Il mercenario delle Lame Insanguinate designa come preda…».
6. Equipaggiamento → Emergency Disguise (travestimento d'emergenza, in inglese nell'elenco). Atteso nella descrizione: «Nella Loggia di Woodsedge, questo sottile nastro rosso…».
