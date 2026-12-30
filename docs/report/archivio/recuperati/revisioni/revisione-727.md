# Revisione #727: mutageni dell'Alchimista (claude/fix-mutageni, punta ff9e41a3c)

## Ricontrollo dei commit dopo ff9e41a3c (punta 59b4e4aed)

**Esito: 0 alte, 0 medie, 0 basse. Approvabile.** Resta una decisione di fonte (D1, sotto) da confermare. `merge-tree` con `origin/lavoro/migliorie-6` è pulito (6c00ff825). Ho letto il diff sul codice; non ho lanciato test.

1. **PF temporanei del Mutagenista.**
   - Testo (Player Core 2 ~3906 e JSON): «Intelligence modifier (minimum 0) plus half your level».
   - La formula ora è `max(0, Int) + metà livello`; prima il minimo 0 era applicato alla somma.
   - Bevendo, i PF temporanei salgono al valore se è più alto (non si sommano) e parte l'attesa di 1 minuto, «can't gain temporary HP from drinking a mutagen again for 1 minute». L'attesa cala a inizio turno, finisce col combattimento e si può sbloccare a mano.
   - Funziona anche come seconda classe (`classViewOf`).
2. **Fiale di campo, Scoperta di Campo, Fiale Avanzate.**
   - Fiala di campo: consuma una fiala versatile e sopprime gli svantaggi di quel mutageno, anche di un alleato. Il testo dice «one mutagen currently affecting you». Non compare se il Mutageno Perfetto li toglie già.
   - Fiale Avanzate (11°): «resistance to physical damage for the same duration … half your level». Vale finché c'è una fiala attiva su un mutageno acceso.
   - Scoperta di Campo (5°): «end the effect of the mutagen to reroll the save». Il pulsante tira di nuovo Tempra e chiude il mutageno.
3. **Rivitalizzante e Rigurgita.**
   - Rigurgita: «1d6 acid for every 2 levels you have, basic Reflex save against your class DC», più Infermo, e il mutageno finisce. Il codice usa `livello/2`d6 e la CD di classe dell'Alchimista con le condizioni. Giusto.
   - Rivitalizzante: vedi D1.
4. **Mutageno Ardente (8°).**
   - Testo: «your melee Strikes deal 1d4 additional persistent fire damage. When you drink the mutagen, you take 2d4 persistent fire … If your persistent fire damage ends, you no longer deal persistent fire damage».
   - È una spunta sul mutageno tuo. Accenderla tira i 2d4 persistenti su di sé.
   - Sui Colpi in mischia il danno è un tiro persistente a parte (1d4, raddoppia sul critico), mai sui Colpi a distanza.
   - Finisce con la dose. La fine anticipata, quando si spegne il fuoco persistente, la gestisce il giocatore togliendo la spunta.
5. **Estendere Elisir ed Elisir Eterno.**
   - Estendere Elisir: «duration is doubled». Il contatore raddoppia e la durata scritta pure, con una riga di promemoria.
   - Elisir Eterno: «make the elixir's duration indefinite … only if the elixir's level is half your level or lower. If you later … make it indefinite, the effect of the previous indefinite elixir ends».
     - È una spunta, che appare solo con il livello giusto.
     - Ne resta uno solo: accenderne un altro chiude il precedente.
     - Resta anche dopo il riposo.

     È esattamente la nota della mia prima revisione.
6. **Colosso doppio.**
   - Con la carta dello stesso mutageno accesa, l'interruttore del modale non mette i suoi svantaggi.
   - Il conteggio dei mutageni conta il Colosso una sola volta, quindi niente promemoria «due mutageni».
   - L'interruttore non «ribeve» (niente PF del Mutagenista una seconda volta).
   - Il −2 all'iniziativa del modale non viene più tolto due volte (`DERIVED_BUFF_SOURCE` riconosce `alchemist:physical-mutagen`).
   - I bonus di oggetto si sovrappongono e vale il più alto.

### Le tre scelte del report di T
- **Durata della fiala di campo.** Il Player Core 2 in txt (~3907) dice «until the beginning of your next turn»; il JSON di Foundry dice «for 1 minute». Vedi D1.
- **Scoperta di Campo col modificatore di prima.** È giusto. Il testo fa ripetere il TS («reroll the save»), cioè lo stesso tiro, ed è come lo fa Foundry. È anche l'unica lettura coerente: il mutageno finisce *per* ritirare, quindi i suoi effetti valevano sul tiro da ripetere.
- **Cura, acido e danni su di sé tirati, PF cambiati dal giocatore.** È coerente con la regola dell'app per le cure dei compagni (Nobiltà Rinvigorente) e per i danni tirati. L'acido va a un bersaglio, che la scheda non conosce. Va bene.

### D1: chiusa, vale il JSON
Regola nuova dell'utente (AGENTS.md): se un txt non coincide con il JSON, decide Archives of Nethys, che riporta le errata. Su AoN la fiala di campo dura 1 minuto e il Rivitalizzante tira 1d6 ogni 2 livelli del personaggio, come il codice di T. Il testo sotto resta come traccia.

### D1, decisione di fonte (testo originale)
Su due punti il Player Core 2 in txt e il JSON di Foundry dicono cose diverse, e T segue il JSON:

| punto | Player Core 2 (txt) | JSON Foundry (codice) |
|---|---|---|
| Fiala di campo | sopprime lo svantaggio «until the beginning of your next turn» (~3907) | «for 1 minute» |
| Mutageno Rivitalizzante | «1d6 Hit Points for every 2 **item levels of the required mutagen** (minimum 1d6)» (~4053) | «1d6 … for every 2 levels you have» (`floor(livello/2)`d6) |

- Per Rivitalizzante la differenza è grande. Al 10° livello con un mutageno moderato (3° livello) il txt dà 1d6, il codice 5d6.
- Non trovo l'errata nei txt. Di solito Foundry si scosta dal testo stampato solo per seguire un'errata, quindi è probabile che il JSON (pf2e 8.6.1, più recente del txt) rifletta un'errata del Player Core 2. Ma non posso verificarlo.
- **Opzione consigliata:** tenere il JSON, come fa T.
  - Le Fiale Avanzate («same duration») e il resto del codice sono coerenti con 1 minuto.
  - In entrambi i casi la differenza va scritta nel report o in MAPPA, così che un futuro controllo sul manuale non la scambi per un errore.
- Se invece si vuole il testo stampato: fiala fino all'inizio del tuo turno, cioè 1 round sul contatore, e Rivitalizzante con i dadi dal livello del mutageno.

### Note
- **Test rosso intermedio.** Il commit 51b3d7293 da solo ha un test rosso, corretto nel successivo, come dice il coordinatore. Sulla punta non ho lanciato i test.
- **Browser.** I pulsanti e le spunte sulla carta e nel modale, a 1440 e 375, restano al QA.

---

## Prima revisione

**Esito: 0 alte, 0 medie, 0 basse. Approvabile.**

Revisione in sola lettura del diff `e8bf4f268..ff9e41a3c`. Le regole le ho controllate su queste fonti:
- le description JSON di Perfect Mutagen, Persistent Mutagen, Greater Field Discovery (Mutagenist), Mutagenist ed Eternal Elixir;
- il Player Core 1 (cumulo delle penalità senza tipo, riga ~30824);
- i 20 mutageni della libreria, con uno script che elenca le regole tolte da Mutageno Perfetto.

Non ho lanciato test, `tsc` né lint.

## Unione
- **Con `origin/lavoro/migliorie-6`:** pulita (`merge-tree` → a85e59a6c).
- **Con la #726 (W, `d40dbbf95`):** un solo conflitto, in `docs/MAPPA-APP.md`, su righe vicine:
  - W modifica la riga «Quando cala una durata in round»;
  - T aggiunge sotto la riga «Mutageni».
  Si risolve tenendo entrambe. `RestModal.tsx`, `types/character.ts`, `en.ts` e `it.ts` si fondono da soli. Nel risultato `RestModal` ha `endTimedEffectsOnRest(endMutagensOnRest(updated))` dentro la catena di W, e `persistent` / `persistentMutagenUsed` stanno accanto ai campi di W.
- **Conflitto non dovuto a T:** `merge-tree` segnala anche `src/utils/turnEffects.ts`. Viene dalla #726 stessa, che è in conflitto con la punta attuale di `lavoro/migliorie-6` anche da sola: la lista dei tick, dove la base ha `tickRageMinuteLock`, `decreaseMutagenDuration` ed `endCompanionSupport`. Va risolto all'unione di W.

## Perfect Mutagen (20°)
- **Testo:** «When under the effect of a mutagen you crafted, you do not suffer its drawback».
- **Libreria:** con lo script ho confrontato, per ogni mutageno, le regole tolte con la frase «Drawback» della description. Tolte coincide con svantaggio in tutti i 20:

| mutageno | regole tolte | benefici che restano |
|---|---|---|
| Lingua d'Argento | -2 di oggetto ad Arcana/Artigianato/Sapere/Occultismo/Società e il fallimento → critico nel Ricordare | il bonus di oggetto e il critico → fallimento sulle abilità sociali |
| Corpo di Pietra | -2 Riflessi, -10 Velocità | resistenza |
| Colosso | -2 a Volontà/Percezione/iniziativa | bonus a Tempra, PF temporanei |
| Sereno | -1 al tiro per colpire, -1 per dado ai danni, CD degli incantesimi (regola e spunta) | i bonus |
| Teatrale | -1 Percezione/Volontà | bonus, competenza, +1,5 m |
| Energetico | le tre debolezze 5 | resistenza e danni |

  - Sanguigno e Sangue di Guerra non hanno svantaggi nelle regole: non perdono nulla.
  - Gli svantaggi solo di testo (Lingua d'Argento «diventi inesperto», Teatrale «impreparato», Sanguigno «sanguinamento») sono coperti dalla riga «Mutageno Perfetto: nessuno svantaggio».
- **Interruttori del modale:** sparisce ogni `penalty`, e tutte sono valori negativi, quindi svantaggi. Sparisce anche la perdita di PF dell'Argentovivo, che è il suo svantaggio.
- **Esclusioni:** i mutageni ricevuti da un alleato restano interi, perché non li hai fatti tu. È giusto.

## Persistent Mutagen (16°)
- **Testo:** «Once per day, when you consume an alchemical item with the infused and mutagen traits, you can extend its duration to last until the next time you make your daily preparations».
- **Spunta sulla carta:**
  - è facoltativa e si usa una volta al giorno;
  - se l'uso è andato, la spunta resta disabilitata sugli altri mutageni;
  - toglierla rimette il contatore e libera l'uso (correzione di uno sbaglio);
  - non compare sui mutageni di un alleato.
- **Durata:** la carta mostra «Fino alle prossime preparazioni giornaliere» e non ha `roundsRemaining`, quindi né il turno né la fine dello scontro la toccano.
- **Riposo lungo:** `endMutagensOnRest` chiude tutti i mutageni (il più lungo dura 1 ora) e ridà l'uso.
- **Tratto infuso:** la scheda non sa se l'oggetto è infuso, quindi vale per ogni mutageno acceso a mano. È dichiarato nel codice.
- **Termini:** «Mutageno Persistente» e «Mutageno Perfetto» sono i nomi di `feats.it.json`; «controbilanciare» è il termine del glossario per counteract.

## Greater Field Discovery (Mutagenist, 13°): due mutageni insieme
- **Testo:** «gain the benefits and the drawbacks of both mutagens at once». Con un terzo mutageno «you lose the benefit of one of the former mutagens of your choice, while retaining the drawbacks of all».
- **Promemoria:**
  - senza la scoperta, con 2 o più mutageni: «il nuovo tenta di controbilanciare il vecchio», come per i polimorfismi;
  - con la scoperta, con 3 o più mutageni: si perde un beneficio a scelta e restano gli svantaggi.

  Sono righe sulla carta e non tolgono nulla da sole. Il beneficio da perdere è a scelta del giocatore, quindi il promemoria è il comportamento giusto.
- **Condizione della scoperta:** `level >= 13 && mutagenist` corrisponde al privilegio.
- **Come si sommano due mutageni accesi:** ho controllato il cumulo centrale (`combineSelectedBuffs`), dove arrivano sia le regole della libreria sia i buff del modale.
  - **Bonus di oggetto:** non si sommano, vale il più alto, anche contro la runa (`Math.max(rune, best('item'))`). Per esempio Bestiale (attacco senz'armi) e Argentovivo (attacco di Destrezza) su un pugno accurato danno un solo bonus.
  - **Penalità con tipo:** per ogni tipo vale la peggiore (`aggregateTypedModifiers`). Le due -2 di oggetto di due Lingue d'Argento non fanno -4.
  - **Penalità senza tipo:** si sommano. Colosso (-2 Volontà) e Teatrale (-1 Volontà) danno -3. È la regola del Player Core («you always add all your untyped penalties together»), e «drawbacks of both» lo conferma.
  - **Bonus di stato:** vale il più alto.

## Censimento
Ho confrontato i 17 talenti e privilegi che nei dati citano i mutageni con la tabella di T.
- La tabella copre tutti quelli con un effetto sulla scheda.
- Mancano solo Natural Mutagen (yaoguai: produce la fiala, nessun effetto da scheda) e Perpetual Infusions/Potency/Perfection (creazione di oggetti). Restano giustamente fuori.

## Note, non rilievi
- **Elisir Eterno:** con questo talento il riposo lungo lascia accesi tutti i mutageni non persistenti, sia della libreria sia del modale.
  - Il testo ne rende indefinito uno solo («If you later consume a different elixir and make it indefinite, the effect of the previous indefinite elixir ends»), e solo se scelto e di livello pari o inferiore alla metà del tuo.
  - Prima della PR il riposo non chiudeva nessun mutageno, quindi non è un passo indietro. T lo dichiara («restano da togliere a mano»), e nel censimento l'Elisir Eterno è tra i «non fatti».
  - Seguito naturale: una spunta «Elisir Eterno» sulla carta, come quella di Persistente.
- **Colosso doppio:** il Colosso del modale e quello della libreria si possono accendere insieme, e il -2 si somma. È preesistente e T lo segnala.
- **Funzioni ancora mancanti dal censimento di T,** da assegnare secondo la regola «funzioni mancanti: subito»:
  - PF temporanei del Mutagenista quando beve (`getMutagenistTemporaryHP`, oggi codice morto);
  - fiale di campo;
  - Field Discovery (ritiro del TS);
  - Advanced Vials;
  - Revivifying e Regurgitate Mutagen (finire il mutageno);
  - Blazing Mutagen;
  - Extend Elixir ed Eternal Elixir.

## Non verificato
- **Controlli:** test, `tsc`, lint e guardie non li ho lanciati. T non ha lanciato `check:delegato` né `test:guardie`.
- **Browser:** la spunta sulla carta a 1440 e a 375 resta al QA.
