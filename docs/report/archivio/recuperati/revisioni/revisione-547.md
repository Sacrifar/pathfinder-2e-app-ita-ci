# Revisione #547: testi allineati ai nomi (claude/testi-allineati)

Commit `ca8c6c80a`, un solo commit sopra `lavoro/migliorie-6`. 6 file:
- `creatures-summon.json`, con due Colpi «di Colpo Potente»;
- `feats.it.json`, con l'etichetta del collegamento in Cavalcatura Apocalittica;
- `glossario-vietati.json`, con la regola nuova `testi-allineati-ai-nomi`;
- `creatureNameLots.test.ts`, con la guardia dei Colpi;
- il glossario (riga 13);
- il report `testi-allineati.md`.

La revisione è in sola lettura. Ho usato:
- il diff;
- `r535/oldforms.cjs`, che cerca le forme vecchie del brief solo nei valori italiani di tutti i file `src/data/i18n/**` (esclusi i file `n…` dei lotti dei testi), più `translations.ts`, `deityTranslations.ts`, `classFeatureNamesIt.ts` e `src/i18n/it.ts`;
- `git grep` delle rese delle tabelle e dei Colpi.

## Esito: 0 alte, 1 media, 2 basse

## Verifica dei punti del brief

Ho controllato a grep tutte le righe del report. Le forme vecchie non restano nei valori italiani:

| Forma vecchia | Resa attuale | Esito |
|---|---|---|
| contemplativo mentore | mentore contemplativo | 0 residui |
| imitatore noppera-bo | impersonatore noppera-bo | 0 residui |
| cumulo shanrigol (per il **Mound**) | tumulo shanrigol | 0 residui. L'unico «Cumulo Shanrigol» è la tabella di **Shanrigol Heap**, che è giusto: vedi M1 |
| mauler | sbranatore | 0 residui |
| teppista / bruto della banda | duro della banda (tabella lotto 6: «Duro della Banda») | 0 residui |
| guerriero drow (Drow Warrior) | combattente drow (lotto 6: «Combattente Drow», l64) | i 3 «guerriero drow» rimasti sono del **Drow Fighter** (summon e l01), giusti |
| tidehawk, vengeant thorn, demontangle, gray death, gritblight | rese italiane | l'unico «Gray Death» è in una nota `_comment` di `x04` e nel campo `creatures`, non nel testo |
| hieracosphinx, hellcrown, wereant, sicario shobhad, il Guardiano, god caller | rese italiane | 0 residui |
| Xiuh Couatl, Onyx Alliance | xiuh coatl, Alleanza d'Onice | 0 residui |
| hound echo, Fungal Amalgamite, Death Coach | eco di segugio, amalgamite, carrozza della morte (lotto 2: «Carrozza della Morte») | 0 residui |
| Grave Robber, Rigger, necrohusk, oozeshard, putrifer | rese italiane | «oozeshard» resta solo nella nota `_comment` di `x04`; «oozeshardling», vedi B2 |
| Apocalypse Rider | Cavaliere dell'Apocalisse | resta solo la chiave `'Apocalypse Riders'` di `deityTranslations` (inglese, giusto) |

Gli altri punti:
- **«di Colpo Potente» nelle tabelle dei Colpi:** Bastone +1 / Lancia Sacra corretti. Nessun nome con «Colpo Potente» senza «di» in `creature-names`, `creatures-summon`, `bestiary` / `tranche` / `mc-texts`. La guardia nuova di `creatureNameLots.test.ts` copre le tabelle `strikes`.
  - La scelta di lasciare la prosa con «+1 colpo potente», senza «di», segue la guardia `formeTestiIt` del 2026-12-04, ed è coerente.
  - Il report la mette in «Decisione da confermare»: è una decisione del coordinatore, non un rilievo.
- **Eccezioni nel glossario:** ci sono.
  - Vault Keeper = Custode della Cripta (riga 190, tabella lotto 4);
  - Phantasmal Minion = Servitore Fantasmatico (riga 59);
  - Mother Venom in originale (riga 13).
- **Guardia:** la regola `testi-allineati-ai-nomi` c'è e copre le forme del brief, ma ha i problemi di M1 e B1.

## Rilievi

### M1: la guardia vieta «cumulo shanrigol», che è il nome giusto di un'altra creatura
- **Dove:** `src/i18n/glossario-vietati.json`, regola `testi-allineati-ai-nomi`, alternativa `cumulo shanrigol`.
- **Perché:**
  - In `creature-names/lotto-4.json:178` c'è `"Shanrigol Heap": "Cumulo Shanrigol"`, e alla riga 179 `"Shanrigol Mound": "Tumulo Shanrigol"`. Il rilievo di `nomi-creature-4.md:85` era solo che il testo del **Mound** diceva «cumulo».
  - Con la guardia, ogni testo futuro che nomina lo **Heap** nella sua resa giusta («il cumulo shanrigol») diventa rosso. Lo Heap ha testi in `bestiary-texts/lotto-2` (Undulating Step), e la sua descrizione arriverà in un sotto-lotto.
  - Il traduttore sarebbe spinto verso «tumulo», cioè la creatura sbagliata.
- **Correzione:** togliere `cumulo shanrigol` dal pattern. Il residuo del Mound è già corretto, e la regola non può distinguere le due creature.

### B1: alternative della regola troppo larghe o inutili
- **`l'amalgama\b`** vieta anche il nome comune italiano: «l'amalgama di metalli», «l'amalgama di carne». In un testo di creatura che lo usa in senso proprio la guardia diventa rossa. Il residuo da fermare era l'abbreviazione dell'Amalgamite. Correzione:
  - togliere l'alternativa;
  - oppure restringerla a «l'amalgama fungin\w*».
- **`il Guardiano (?:Caretaker|The Caretaker)`** scatta solo se dopo «il Guardiano» c'è la parola inglese, una forma che nei testi non esiste. Correzione:
  - toglierla, perché il residuo è corretto;
  - oppure, se serve davvero, scrivere «il Guardiano» limitato al testo dell'l74, cosa che però la regola globale non sa fare.

### B2: due forme vecchie fuori dal brief
- **`creatures-bestiary-texts/lotto-1.it.json:2630`:** «Quetz Couatl Venom» → «Veleno del Quetz Couatl». Con Xiuh Couatl → xiuh coatl e Mix Couatl → Mix Coatl (glossario riga 156) il nome Remaster è **Quetz Coatl**, come la descrizione in 1c.
  - Correzione: «Veleno del Quetz Coatl»;
  - aggiungere `couatl` alla regola, eccetto `creatures-original.json`, che contiene i nomi originali.
- **`creatures-bestiary-texts/lotto-1.it.json`** e **`creatures-extra-texts/x04.it.json`:** «Generare Nodo di Oozeshardling», «un nodo di oozeshardling». Oozeshard è diventato «scheggia di melma» (lotto 5), ma la creatura minore oozeshardling non ha resa.
  - Va bene lasciarla in originale finché non c'è una voce in tabella. Volendo, «schegge di melma minori».
  - Lo segnalo solo perché il brief metteva oozeshard fra le forme da allineare.

## Comandi eseguiti
Leggono soltanto:
- `gh pr view 547`, `git log`, `git diff --stat` e il diff dei file di codice e dati;
- `node r535/oldforms.cjs <repo> ca8c6c80a`;
- `git grep` delle rese di tabella (Drow Warrior, Gang Tough, Death Coach, Vault Keeper, Shanrigol Heap/Mound), dei Colpi «Colpo Potente» e del glossario.

## Non verificato
- Nessun test eseguito: il delegato riporta verdi `glossarioVietati`, `creatureNameLots` e `formeTestiIt`. Il caso «Shanrigol Heap» di M1 oggi non fa rosso perché non c'è ancora una descrizione dello Heap tradotta.
- Le forme vecchie le ho cercate solo nei file `src/data/i18n/**` e nei TS di traduzione indicati, non nei componenti.
- Nessuna prova nel browser.
