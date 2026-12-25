# Revisione #724: seguiti degli innati, settimo giro (claude/fix-innati-7, punta adf09d8a5)

**Esito: 0 alte, 0 medie, 0 basse. Approvabile.**

Revisione in sola lettura: diff del codice rispetto alla base 93a2261e8, description JSON di tutte le fonti toccate (lette con uno script), istantanea del danno. Non ho lanciato test né `tsc -b`.

**Unione:** `git merge-tree --write-tree origin/lavoro/migliorie-6 adf09d8a5` è pulito.

## Istantanea `strikeDamage.json`: solo aggiunte
- **Cosa cambia:** `--numstat` dà **584 righe aggiunte e 0 tolte**. Le chiavi nuove sono 15: le 14 fixture `DCP1`-`DCP14` più `I7a-kholo-evaso-L8`. Nessuna voce già presente cambia valore.
- **Da dove viene:** le 14 fixture DCP sono nella base (`scripts/qa/fixtures/`), arrivate con a975f8951 senza la loro voce nell'istantanea. La lettura di V torna: sulla base mancavano voci, e solo qui sono state aggiunte.
- **Nota:** il commit che aggiorna l'istantanea in questo ramo è caf693e61, non a975f8951. Quello è il commit della base che ha portato le fixture.
- **Attenzione per le unioni:** anche le DCP15-18 delle altre PR dei compagni (DCP18 è nella #721) avranno bisogno della loro voce, se non l'hanno già.

## Punto 3: bonus automatici, caso per caso
Ogni fonte è stata confrontata con la sua description. Sono automatiche solo se il testo non ha altra condizione che la statistica tirata.

| fonte | testo | regola | giudizio |
|---|---|---|---|
| Proximity Alert | «+2 circumstance bonus to Perception checks made as initiative rolls» | `perception`, circostanza +2 | automatico: giusto |
| Elven Instincts | come sopra, più il pareggio | `perception`, +2 | giusto |
| Ambush Awareness | «+2 circumstance … Perception checks attempted as initiative rolls» | `check:statistic:base:perception`, +2 | giusto; il predicato col prefisso è letto da `initiativeStatisticOfAtom` |
| Eye of Ozem | «+2 circumstance bonus to initiative rolls when using Perception» | `perception`, +2 | giusto; la parte sullo Scout non è toccata |
| Harmlessly Cute | «+1 circumstance … when you roll Deception for initiative» | `deception`, +1 | giusto |
| Ant Kholo | «+1 circumstance … initiative checks when you roll Deception for initiative» (le altre due parti restano situazionali) | `deception`, +1 | giusto |
| Escaped from Time | «You can always choose to roll Occultism for initiative; when you do so, you gain a +2 circumstance bonus» | `check:statistic:base:occultism`, +2 | giusto; l'opzione Occultismo senza nulla da confermare (`INITIATIVE_SOURCES_WITHOUT_REQUIREMENTS`) è giusta perché «always» |

Restano spunte, ed è giusto:
- **Battlefield Surveyor:** decisione dell'utente, B180.
- **The Trumpet:** il testo chiede un tiro basato sull'udito.
- **Operatic Adventurer:** serve un palco o una folla; la riga ora nomina le tre abilità.

**Selettori e cumulo:**
- Il bonus va sul selettore `initiative-<statistica>`, che solo `getInitiativeCheck` chiede per la statistica tirata. Così con Furtività non arriva niente, e il valore della Percezione normale non si alza.
- Due bonus di circostanza non si sommano: Ambush Awareness più il campo di sorveglianza fa 19, non 21 (I6a).
- Il livello è rispettato: un talento sopra il livello corrente non dà nulla (test).
- Non ci sono doppioni: `collectSituationalEffects` salta le fonti automatiche, quindi niente spunta in più.

## Gli altri punti
1. **Tipo di danno dalla linguetta Forma:** l'etichetta del tiro ora usa `weaponDamageLabelParts` con il tipo del Colpo, come per le armi. I dadi in più di un altro tipo, accesi o sempre presenti, sono nominati a parte, e la formula del tiro non cambia.
2. **Spunte legate a un'abilità:** lo stesso meccanismo del punto 3, con un predicato `or` fatto solo di statistiche (Operatic Adventurer), diventa un selettore per ciascuna statistica. La parte sulle statistiche non resta come «solo se» da confermare.
4. **Oggetti col bonus solo nel testo** (`GEAR_RULES_ONLY_IN_TEXT`, regole aggiunte nel caricamento; il JSON non è toccato):
   - Zerk, stadio 1: «+2 item bonus to Perception rolls for initiative», spunta Percezione e «zerk:stage-1». «extra 2 damage» con dipendenza, solo nel primo round, sui Colpi in mischia.
   - Cannocchiale della Vedetta: «+1 item bonus» al prossimo tiro d'iniziativa con la Percezione entro un'ora.

   Tutte partono spente, perché la scheda non sa se l'effetto è in corso. La Sciarpa Spettrale era già modellata: il +1 di oggetto alla Percezione contro le infestazioni vale anche per l'iniziativa, con una sola spunta.
5. **Test su posizione e arma versatile:** sono guardie. Il tipo spirituale passa già dal codice del giro precedente.

## Nota, non un rilievo
Il bonus automatico è scritto sempre come «circostanza» (`recalcModifiers.ts`) invece di leggere `rule.type`. Tutte e sette le fonti dell'elenco sono di circostanza, quindi oggi i numeri sono giusti. Una fonte aggiunta in futuro con un altro tipo andrebbe controllata.

## Non verificato
- **Controlli:** test, `tsc -b`, lint e guardie non li ho lanciati io.
- **Browser:** le ricette restano al QA.
