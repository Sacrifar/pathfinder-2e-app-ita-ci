# Revisione #497: tranche 2, lotti l16-l18 dei testi delle creature (claude/tranche2-l16-l18)

HEAD `9e789a2c4`. Il diff contro `origin/lavoro/migliorie-6` tocca solo:
- 3 JSON nuovi (`creatures-tranche-texts/l16-l18.it.json`, 365 voci, Draconic Codex e Monsters of Myth);
- il report.

Nessun file di codice cambia.

La revisione è in sola lettura: `git show`, `git grep` e node sui JSON estratti in `r497/`, nello scratchpad. Per il dubbio 1 ho letto anche il manuale (`PF 2e - Lost Omens 21 - Draconic Codex.txt`).

- **Campione di fedeltà: 63 voci,** una ogni 6 per lotto: l16 24, l17 19, l18 18, più l16 #65 e l17 #58.
- **Glossario: tutte le 365 voci,** con `r493/pat.mjs`. Ho aggiunto Fiamma Stregata, Naniti, coboldo, Shield Block ed Esibizione/Intimidazione.
- **Effetti: tutte le 365 voci,** con `r496/eff.mjs`, contro gli 8.359 nomi delle capacità già in app.

## Esito: 0 alte, 1 media, 1 bassa

## Rilievi

### M1: l16 #65, Soffio di Valanga dell'arcidrago adamantino: Foundry ha scambiato area e CD
- **Foundry e la PR:** «17d8 bludgeoning damage in a **44-foot** cone (basic reflex save **DC 50**)». La PR lo rende alla lettera: «cono di 13,2 m … CD 50».
- **Manuale** (Draconic Codex, riga 2082-2084 del .txt, scheda dell'Adamantine Archdragon): «deals 17d8 bludgeoning damage in a **50-foot** cone (**DC 44** basic Reflex save)».

Non è solo un refuso di 40 per 44: i due numeri sono **scambiati**. La CD 44 è coerente con il resto della scheda:
- Adamantine Weight ha CD 44 anche in Foundry (l16 #64 e #69);
- Presenza Spaventosa ha CD 41.

Una CD 50 sarebbe fuori scala per la creatura. 13,2 m, poi, non è un multiplo del quadretto.

Al tavolo il GM applicherebbe un'area più piccola e una CD di 6 punti più alta: è un numero di regole sbagliato, per questo è media.

**Correzione:** «in un cono di **15 m** (tiro salvezza base su Riflessi **CD 44**)». La voce vale per la versione normale e per quella Spellcaster.
- **Fuori lotto, facoltativo:** il testo inglese e il dato Foundry restano sbagliati. Se si vuole, una voce in `errataSystem.ts` per l'Avalanche Breath dell'Adamantine Archdragon.

### B1: «Intimidazione» ed «Esibizione» al posto di «Intimidire» e «Intrattenere» (3 voci)
- l16 #43 (Temteki, Imposing Mien): «può usare Intimidazione per Costringere o Demoralizzare … prove di Intimidazione … prove di Intimidazione per Demoralizzare» (3 volte).
- l17 #58 e #61 (Graceless Domain): «una prova di Atletica, Acrobazia o Esibizione».

È la stessa regola della #496 B2:
- il glossario (`GLOSSARIO-IT.md:109-110`) e i nomi delle abilità sulla scheda dicono Intimidire e Intrattenere;
- la scansione del report del delegato non cercava queste due forme.

**Correzione:** «Intimidire» nelle 3 occorrenze di #43 e «Intrattenere» in #58 e #61.

## Regole recenti: rispettate
- **Fiamma Stregata, Naniti, bestia dei ninnoli, coboldo:** non compaiono nei lotti.
- **Shield Block:** non compare nei tre lotti, né come «Blocco» né come «Parata».
- **Terreno difficile maggiore:** nessun «superiore».
- **Danni persistenti:** sempre nella forma «danni persistenti da acido / fuoco / veleno / sanguinamento» (19 righe controllate).
  - l16 #42 rende «bleed» senza «persistent» con «danni persistenti da sanguinamento» (dubbio 6), come la #496.
  - l16 #1 scrive invece «danni da sanguinamento». È una forma già usata 53 volte nei testi delle creature, quindi non è un rilievo.
- **Prosciugato/Infiacchito:** accordati («è Infiacchita 2», l16 #97), niente forme vecchie.
- **Script, altre righe:** solo le conversioni in metri.

## Effetti
- **7 «Effetto: X» coincidono** con il nome della capacità.
- **Due il parser non li conosce,** e il testo usa il nome della capacità:
  - l18 #7 «Nutrito dal Metallo»;
  - l17 #12 «Prosciugare la Vita», che coincide con `'Drain Life'` in `effectNamesIt.ts:214` (decisione dell'utente: Drain Life resta «Prosciugare la Vita»).
- Anche «Comando dell'Artefice» e «Prosciugare il Vigore» sono i nomi delle capacità.
- Non serve nessuna voce nuova.

## Nomi: rese consigliate

| Dubbio | Resa consigliata | Perché |
|---|---|---|
| **Sea Dragon** | **«drago del mare»** (arcidrago del mare) | È già la resa della tabella che compone i nomi dei draghi nell'Archivio: `creatures-summon.json:1177`, `dragonKinds` «Sea»: «del Mare». La usano anche e06, e09, `spells.it.json` e `sorcerer.ts`. Da allineare «drago marino» in `lotto-2` (3 volte), `backgrounds.it.json`, `thaumaturge.ts` e `classSpecializationDescriptionsIt.ts` (1 volta ciascuno). |
| **Wish Dragon** | **«drago del desiderio»** | Anche qui c'è la tabella `dragonKinds` («Wish»: «del Desiderio»), poi e08, e10 e i lotti nuovi (12 volte); in `dragonDisciple.ts`, nameIt «Desiderio». Da allineare «drago dei desideri» in `lotto-1` (1 voce). |
| drago runico / delle rune | **«drago runico»** | `dragonKinds` «Rune»: «Runico». |
| drago di salamoia / della salamoia | **«drago di salamoia»** | `dragonKinds` «Brine»: «di Salamoia». |
| Oath Dragon, Time Dragon | **«drago del giuramento», «drago del tempo»** | Non sono in `dragonKinds`. Se l'Archivio deve comporne il nome, vanno aggiunte le voci «Oath»: «del Giuramento» e «Time»: «del Tempo» (fuori lotto). |
| Elder Wyrmwraith | **«wyrmwraith anziano»** | Elder = Anziano (glossario); wraith resta in originale. |
| Pearl Dragonet | **«draghetto di perla»** | Dragonet = draghetto, già in uso. |
| BT = «SR» (dubbio 5) | **«Soglia di Rottura» per esteso** | Nella prosa è più chiaro al tavolo, ed è la forma della #496 (l11 #162). Non lo conto come rilievo. |
| «non subisce effetti», «che ha attivato l'innesco», Intermezzo, Fiuto, Incapacitazione | **le forme dei lotti nuovi** | Sono quelle del glossario e dei lotti l01-l15. L'allineamento dei file vecchi è un giro a parte. |

Gli altri aggettivi dei draghi seguono `dragonKinds`: palude, nuvole, gioia, foresta, brina, requiem, resurrezione, esecutore, visir, umbrale, vorpal, gemente.

## Campione: fedeltà
Le 63 voci sono fedeli. Niente omissioni; dadi e CD giusti; aree e distanze convertite bene (75 piedi = 22,5 m, 200 = 60 m, 90 = 27 m).

Sono corretti anche:
- tiri salvezza «su …» e minuscola dopo gli esiti;
- condizioni maiuscole e accordate: Maldestra, Spaventate, Afferrata, Abbagliata, Rallentata, Stupefatta, Morente, Priva di Sensi, Assordata, Paralizzata, Confusa, Controllata;
- tratti e «prova semplice».

I refusi dell'inglese sono resi fedelmente e il report li dichiara: «adult rime dragon» nell'arcidrago (l17 #98), «young wailing dragon» (l18 #70).

## Ricontrollo (d42327db9, delta da 9e789a2c4): 0 alte, 0 medie, 0 basse
- **M1:** l16 #65 dice «cono di 15 m (tiro salvezza base su Riflessi CD 44)», come il manuale.
- **B1:**
  - l16 #43 dice «Intimidire» 3 volte;
  - in l17 #58, #61 e nelle altre 4 voci di Graceless Domain c'è «Intrattenere», 6 sostituzioni in tutto;
  - nei tre lotti restano 0 «Esibizione» e 0 «Intimidazione».
- **Drago del mare:** `lotto-2` (3 voci), `backgrounds.it.json` («Il Drago del Mare (Costituzione)», segno zodiacale), `thaumaturge.ts` e `classSpecializationDescriptionsIt.ts` («al drago del mare»). In `src` non resta nessun «drago marino».
- **Drago del desiderio:** `lotto-1` (2 occorrenze nella voce). Le altre «dei desideri» in `src` non riguardano il drago: Lama e Coltello dei Desideri, Mercato dei Desideri, «la sensazione dei desideri».
- **`dragonKinds`:** sono state aggiunte «Oath»: «del Giuramento» e «Time»: «del Tempo», in ordine alfabetico. Il JSON è valido e le voci sono 50.
- **Regressioni nei file fuori lotto:** nessuna. Le modifiche in backgrounds, thaumaturge, classSpecializationDescriptionsIt e creatures-summon toccano solo le parole indicate, e i tag HTML e `@UUID` restano intatti.
- **Unione:**
  - con la #496 (`3e9659d21`) `git merge-tree` dà 0 conflitti;
  - **con la #495 (`tranche2-l13-l15`) c'è 1 conflitto, in `docs/GLOSSARIO-IT.md:171`.** Le due PR aggiungono ciascuna la propria riga «Tranche 2 …» nello stesso punto. Si risolve tenendo **tutte e due le righe**, prima l13-l15 e poi l16-l18. Nessun conflitto nel codice.

## Ricontrollo R2 (4385e1d46): rango degli incantesimi, nessun altro «livello»
- l16 #15 dice «Consacrare intensificato almeno al 6° rango».
- l16 #24 dice «incantesimo di rango pari o inferiore / superiore».
- Nei tre lotti, tutti gli incantesimi dicono «rango»: l16 #84 e #88, l17 #77 e #106, l18 #0, #2, #5, #73 e #80.
- L'unico «livello» vicino a un incantesimo è l18 #84, «Calmare intensificato alla metà del livello del drago». Lì «livello» è il livello della creatura, che determina il rango, quindi è corretto.

## Non verificato
- Guardie e `test:guardie` non li ho eseguiti: il report del delegato li dà verdi (472 s).
- Nessuna prova nel browser.
- Le circa 300 voci fuori dal campione le ho controllate solo con i pattern e con lo script degli effetti.
