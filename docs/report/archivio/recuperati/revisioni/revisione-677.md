# Revisione #677: prerequisiti dell'Allievo della Perfezione e frasi lette male (claude/fix-prereq-allievo-perfezione)

Base 67a631288 (merge-base con `origin/lavoro/migliorie-6`), punta e45a65f61, 4 commit, 4 file. Report del delegato: `docs/report/fix-prereq-allievo-perfezione.md`.

**Verdetto: da correggere. 0 alte, 1 media (M1), 0 basse.**

## Talenti diventati più severi: controllati sul manuale e sul JSON
| Talento | Prerequisito (fonte) | Lettura nuova | Esito |
|---|---|---|---|
| Marshal Dedication | Player Core 2 ~12402: «trained in martial weapons and either Diplomacy or Intimidation» | armi marziali **e** una delle due abilità | giusto |
| Pactbinder Dedication | Dark Archive (Remastered) ~12929: «trained in Diplomacy as well as either Arcana, Nature, Occultism, or Religion» (nel JSON manca la virgola dopo Nature, e il codice la rimette) | Diplomazia **e** una delle quattro | giusto |
| Drake Rider Dedication | Lost Omens Draconic Codex ~13364: «trained in Nature, Charisma +1» | Natura **e** Carisma +1 | giusto |
| Adventurous Outfitter | JSON (Hell's Destiny, non fra i manuali): «master in Crafting, Quick Repair» | Artigianato maestro **e** il talento Quick Repair | giusto |
| Loremaster Dedication | JSON (APG): «trained in at least one skill to Decipher Writing» | Arcano, Occultismo, Religione o Società (Player Core, Decipher Writing) | giusto |
| Animal Skin, Animal Rage, Predator's Pounce… | Player Core 2 (JSON: «Animal Instinct») | l'ordine animale del Druido non vale più come istinto | giusto in sé, ma vedi M1 |
| «patron's / eidolon's tradition» senza incantesimi | Expert/Master Witch e Summoner Spellcasting | senza tradizione blocca | giusto: queste richiedono comunque la dedizione, che dà gli incantesimi |

## Talenti sbloccati o resi più larghi
Allievo della Perfezione (Lost Omens World Guide ~5664; Monk Dedication di Player Core 2 ~11015, che dà Pugno Possente):
- le alternative miste («X or expert in…», «… or ability to cast…»);
- i tiri salvezza scritti come frase;
- le abilità di Richiamare Conoscenze e di Decifrare;
- Halcyon (due gradi in qualunque ordine);
- le armi da fuoco per categoria o per mani, e l'elenco di Staff Acrobat;
- «light, medium, or heavy armor»;
- misteri e innovazioni scritti una volta sola;
- i privilegi di classe posseduti, tolti dalla baseline.

Ho letto le espressioni regolari una per una:
- `mixed` scatta solo se il lato destro comincia con un grado + `in/at/with`, oppure con «ability to cast».
- La divisione generica restituisce un risultato solo per istinti/ordini o per misteri/innovazioni; negli altri casi torna `null` e lascia il controllo alle regole di prima.
- `extra` (la virgola che separa un secondo requisito) scatta solo se dopo la virgola c'è un valore di caratteristica o un talento esistente. Nessuna abilità ha il nome di un talento, quindi gli elenchi di abilità non vengono presi per errore.
- Il caso «nessun nome di abilità» nel controllo del grado passa da blocco ad avviso. Prima quella strada bloccava **tutti**, quindi nessun personaggio che era bloccato a ragione ora passa.

## M1 (media): l'istinto scelto con la Dedizione del Barbaro non viene letto
Player Core 2 ~10856, Barbarian Dedication: «Choose an instinct as you would if you were a barbarian. You have that instinct for all purposes».

**Il problema.** Il validatore legge l'istinto solo da `classSpecializationId`, la specializzazione della classe principale. Non legge la scelta salvata sulla voce della dedizione: `computeClassGrantedPrerequisite` salta i GrantItem che dipendono da una scelta («Choice-dependent grants belong to their saved feat entries»), e quella voce poi non la guarda nessuno.

**La regressione.** La PR aggiunge `order` ai «tipi diversi» per l'istinto. Ora un **Druido dell'ordine animale con la Dedizione del Barbaro e l'istinto animale** è bloccato su Animal Skin, Animal Rage, Predator's Pounce e gli altri talenti con «animal instinct». Prima li prendeva (per il motivo sbagliato, ma con l'esito giusto). Si arriva a questi talenti con Basic/Advanced Fury, quindi la scelta è legittima e prima era possibile.

**Già presente prima, stessa causa:**
- gli altri incantatori con una specializzazione (Stregone, Bardo, Oracolo…) più la Dedizione del Barbaro erano già bloccati;
- un Druido dell'ordine animale con un istinto **diverso** passava a torto. Questo la PR lo corregge.

**Rimedio.** Quando il prerequisito è «<x> instinct», prima del controllo su `classSpecializationId` va letta `getDedicationInstinct(character)`, che esiste già in `barbarianRage.ts:36` e rispetta il livello: se coincide, il prerequisito è soddisfatto. Serve un test con Druido animale + Dedizione del Barbaro animale (passa) e con istinto della furia (bloccato). Lo stesso rimedio sistema anche i casi già presenti prima.

## Le due voci nuove della baseline
- **«expert in at least one of your order's favored weapons»** (Hell's Armaments, LO Hellfire Dispatches ~1596, tabella a p. 23). La dedizione del Cavaliere Infernale nel JSON non ha una scelta dell'ordine, e la scheda non la salva. Per verificarlo servirebbero una scelta nuova e una tabella scritta a mano: è fuori dall'ambito della PR. Prima la frase bloccava **tutti** (nessun nome di abilità), ora avvisa, come vuole la decisione dell'utente del 2026-11-08. Non nasconde un difetto correggibile qui.
- **«a feat granting access to all weapons with an ancestry trait»** (Ancestral Weaponry, Monaco 2, APG, legacy). Ora avvisa sempre. Si potrebbe verificare in parte con i talenti «… Weapon Familiarity» posseduti, che danno accesso alle armi con il tratto dell'ascendenza: quello sarebbe un passaggio pulito, altrimenti resterebbe l'avviso. È un miglioramento possibile, non un difetto: il talento è legacy e l'avviso non blocca nessuno.

## Note
- «patron's/eidolon's tradition» accetta qualsiasi tradizione del personaggio, ed è dichiarato. Un Chierico con la Dedizione della Strega (patrono occulto) passa Expert Witch Spellcasting con Religione esperta. Si può restringere leggendo il patrono da `witchPatron.ts`. È un allargamento, non un blocco.
- `test:guardie` non è ancora stato lanciato (aspetta il via del coordinatore). Gli audit `prerequisites`, `sceltaTalenti` e `archetype` sono verdi dopo la baseline.

## Comandi eseguiti
- `git fetch`, `git merge-base`, `git log`, `git diff` di `prereqValidator.ts` e di `prerequisites.baseline.json`, `git show` del report e di `prereqValidator.ts:285-335, 375-470, 905-1060`, `barbarianRage.ts:30-60`.
- JSON: `prerequisites.value` e description di adventurous-outfitter, loremaster-dedication, animal-skin, ancestral-weaponry, hells-armaments; regole di barbarian-dedication e hellknight-dedication.
- Manuali (grep e lettura parziale): Player Core 2 (Barbarian Dedication ~10855, Marshal Dedication ~12400), Dark Archive Remastered (Pactbinder ~12926), LO Draconic Codex (Drake Rider ~13361), LO Hellfire Dispatches (favored weapons ~1596).
- Nessun test lanciato (solo lettura).

## Da ricontrollare nel browser
| Dove | Passi | Atteso |
|---|---|---|
| 1440 e 375 IT | Monaco 2°, Guerriero 2° → talenti d'archetipo | Dedizione dell'Allievo della Perfezione sceglibile |
| 1440 IT | Mago 2° | bloccata, «Manca: Pugno Possente o esperto negli attacchi senz'armi» |
| 1440 IT | Guerriero senza Diplomazia né Intimidire → Dedizione del Maresciallo | bloccata; con Intimidire addestrato, sceglibile |
| 1440 IT | Druido animale + Dedizione del Barbaro (istinto animale) → Advanced Fury → Animal Skin | dopo M1: sceglibile; con istinto della furia: bloccato |
| 1440 IT | Cavaliere Infernale 12° → Hell's Armaments | sceglibile con l'avviso, non bloccato |

## Delta e45a65f61..f57d4ef9f

**Verdetto: approvata. 0 alte, 0 medie, 0 basse.** M1 è chiuso.

4 commit, 10 file: `prereqValidator.ts`, `hellknightOrders.ts` (nuovo), `featSupplementRules.ts`, `featPlanChoices.ts`, `featChoiceLabels.ts`, `translations.ts`, `en.ts`, `it.ts`, test e report.

### M1: istinto della Dedizione del Barbaro
- **Come funziona ora:** «<x> instinct» legge prima `getDedicationInstinct()` (`checkProficiencySentencePrereq`), che viene chiamata prima del controllo su `classSpecializationId`. Con l'istinto scelto la risposta è netta: passa se è lo stesso, è bloccato se è diverso. Senza la dedizione si torna al controllo di prima.
- **Casi controllati:**
  - Druido animale con istinto animale: passa;
  - Druido animale con istinto della furia: bloccato;
  - Stregone, Bardo e Oracolo con la dedizione: ora passano;
  - «animal instinct or untamed order»: ogni ramo dà una risposta netta.
- **Test:** compreso l'istinto salvato con il `_id`.

### Ancestral Weaponry
Passa senza avviso con una «…-weapon-familiarity» la cui description dice «access to … all uncommon weapons with the X trait» o «all uncommon X weapons» (20 talenti, elencati nel test). Con le altre Familiarità (armi nominate) o senza, resta l'avviso. È la lettura giusta del prerequisito.

### Patrono ed eidolon
- **Patrono:** Strega, anche come seconda classe (`classViewOf`), oppure Dedizione della Strega (patrono letto per id o per nome). Se il patrono non è ancora scelto c'è un avviso; senza patrono è bloccato. Expert Witch Spellcasting richiede comunque la dedizione, quindi il blocco vale solo per chi non la ha. Il Chierico con la Dedizione della Strega ora conta solo il patrono.
- **Eidolon:** il Convocatore usa la sua tradizione. La Dedizione del Convocatore non fa scegliere l'eidolon (B3 già noto), quindi lì c'è un avviso.

### Scelta dell'ordine dei Cavalieri Infernali (manuale e salvataggio)
- **Manuale**, LO Hellfire Dispatches (`PF2e_LO 22 Hellfire Dispatches.txt`):
  - i sette ordini maggiori alla riga ~1246;
  - la tabella «Hellknight Order Favored Weapons» alle righe ~1288-1310: Catena = flail o spiked chain; Cancello = dagger; Artiglio Divino = morningstar; Chiodo = halberd o lance; Pira = glaive; Cavalletto = longsword o whip; Flagello = mace, scourge (Battlecry!) o whip.
  
  `HELLKNIGHT_ORDER_WEAPONS` coincide voce per voce. Gli slug passano dalla stessa `weaponSlug` (nome in minuscolo con i trattini) usata dal validatore.
- **Dedizione** (~1384): «You've likely officially joined one of the many Hellknight orders». La scelta facoltativa è coerente: un armigero può ancora non avere un ordine. Order Cross-Training (~1620) dà il beneficio minore di **un altro** ordine e non l'appartenenza, quindi «Order of the X» con un altro ordine e Cross-Training dà un avviso. È prudente e corretto.
- **Salvataggio:** il ChoiceSet è aggiunto **in coda** alle regole Foundry (`withSupplementRules`). Le regole Foundry della dedizione non hanno altri ChoiceSet (solo GrantItem di Additional Lore, che sta sulla voce del talento concesso). La scelta va in `choiceMap.hellknightOrder` / `choices[0]`, e `pickedOn` legge l'una e l'altra.
- **Migrazione:** non serve. La scelta è `optional: true`, quindi i personaggi già salvati non si ritrovano una scelta mancante (c'è un test), e senza ordine i prerequisiti danno un avviso, come prima.
- **Testi:** etichette in IT ed EN (`translations.ts`, `featChoiceLabels.ts`), titolo della scelta in `en.ts`/`it.ts` e nel piano. I nomi italiani sono quelli già usati (`spellText.ts`, `classFeatureNamesIt`).
- Gli ordini minori (Pike, Torrent) non sono fra le scelte: i loro talenti non hanno prerequisiti, ed è giusto.

### Note
- I benefici d'ordine non seguono ancora la scelta (Order Training aggiunge solo il posto). Il delegato lo segnala come lavoro a parte, ed è una funzione mancante da assegnare.
- `test:guardie` non è stato rilanciato sulla punta nuova. Il delegato ha fatto `check:delegato` (verde) e gli audit dei prerequisiti (verdi; la baseline non cambia).

### Comandi eseguiti (delta)
- `git fetch`, `git log`/`git diff --stat`/`git diff e45a65f61 f57d4ef9f` (codice e report).
- `git show` di `featSupplementRules.ts:596-611` e di `prereqAlternative.test.ts:295-330`.
- `git grep`: `hellknightOrder`, `optional`, talenti d'ordine nel JSON.
- Manuale Hellfire Dispatches, righe ~1246, 1280-1312, 1384-1400, 1615-1630.

### Da ricontrollare nel browser (delta)
| Dove | Passi | Atteso |
|---|---|---|
| 1440 IT e 375 EN | Guerriero 12° → Dedizione del Cavaliere Infernale | scelta facoltativa «Ordine dei Cavalieri Infernali» / «Hellknight order» con 7 ordini; senza scelta nessun segnale di scelta mancante |
| 1440 IT | ordine del Chiodo, esperto nelle armi marziali → Armamenti Infernali | sceglibile senza avviso; ordine del Cancello con le armi semplici solo addestrate: bloccato |
| 1440 IT | ordine della Catena → talento dell'Ordine del Cancello | bloccato; con Order Cross-Training: sceglibile con l'avviso |
| 1440 IT | personaggio salvato prima, con la Dedizione del Cavaliere Infernale | si apre senza errori; Armamenti Infernali con l'avviso |
| 1440 IT | Druido animale + Dedizione del Barbaro (animale / furia) → Animal Skin | sceglibile / bloccato |
| 1440 IT | Monaco con Elven Weapon Familiarity → Ancestral Weaponry | sceglibile senza l'avviso sulla familiarità |
