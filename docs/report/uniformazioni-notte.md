# Uniformazioni della notte

Lotto «uniformazioni-notte». Branch `claude/uniformazioni-notte`, nato da `origin/lavoro/migliorie-6` (`8e2573ec0`, con la #491 unita). PR in bozza verso `lavoro/migliorie-6`.
Fonte: messaggio del coordinatore, punti 1-4. L'utente dorme e ha chiesto le scelte consigliate.

## Esito per punto

| # | Punto | Esito | Cosa è cambiato |
|---|---|---|---|
| 1 | Performance = «Intrattenere», Intimidation = «Intimidire» | fatto, con guardia | Le parole sono cambiate solo dove sono il nome dell'abilità: «prova di Intrattenere», «addestrato in Intimidire», «Acrobazia o Intrattenere», «Abilità: Intimidire, Occultismo». Dettagli sotto. |
| 2 | «Blocco Scudo» → «Blocco con lo Scudo» | fatto | `GuardianModal.tsx:655` (descrizione di Shield Salvation) e `ThaumaturgeModal.tsx:538` (etichetta). In tutto `src` non ci sono altri «Blocco Scudo». |
| 3 | Mosquito Witch = «Strega delle Zanzare» | fatto | `classFeatureNamesIt.ts`, la descrizione del patrono in `classFeatureDescriptionsIt/witch.ts` (3 volte) e `witchPatron.ts` (nome e descrizione). Il glossario ora dice «anche come patrono della strega, mai Strega Zanzara». Resta «Mosquito Witch» nei testi delle capacità del bestiario: è un PNG, per una decisione precedente del coordinatore. |
| 4 | «Conoscenza (Navigazione)» nei testi delle creature | fatto, con guardia ed elenco chiuso | «Conoscenza della Navigazione» → «Conoscenza (Navigazione)», 4 volte (evocazione e5, evocazioni lotto 1 ×3). «Conoscenza della Dimensione del Tempo» → «Conoscenza (Dimensione del Tempo)», 1 volta nel bestiario lotto 1. Restano 4 casi nei lotti tranche l05/l06, dove si fa solo la sostituzione del punto 1: sono nell'elenco chiuso della guardia. |

## Punto 1 nel dettaglio

**Testi delle creature (50 sostituzioni in 22 file):**

| Gruppo | File |
|---|---|
| bestiario | lotto-1, lotto-2 |
| evocazione | e01, e02, e03, e06, e09 |
| Monster Core | t01, t02, t03, t05, t06, t08, t09, t12, t14 |
| evocazioni | lotto-1, lotto-4 |

- Lotti tranche già uniti: solo i 5 casi di Intrattenere/Intimidire (l03 ×2, l04, l06, l09). Nient'altro è cambiato in `creatures-tranche-texts/`.
- In `creatures-extra-texts` non c'era niente da correggere.
- Restano i nomi propri delle capacità: «Esibizione Affascinante/Ispiratrice/Confusionaria/Raccapricciante/Nauseante/Stordente/Obbligata/Crudele/Stravagante», cioè le varie «… Display» e «… Performance». Quattro li aveva toccati un replace_all e li ho ripristinati.

**Fuori dai testi delle creature (circa 125 sostituzioni):**
- Dati `.ts`, 80 sostituzioni in 22 file. Comprendono:
  - privilegi di classe di bardo, druido, Exemplar, pistolero, inventore, ranger, ladro, stregone, evocatore, spadaccino, taumaturgo e concesse;
  - le specializzazioni di classe;
  - le eredità, parti 1-4;
  - compagni, benefici degli implementi e rune.
- Traduzioni JSON: talenti 18, equipaggiamento 4, incantesimi 1.
- Codice: le abilità del bestiario in `bestiaryFamilies.ts` («+2 a Intrattenere»), Voce dell'Autorità, prerequisiti, promemoria del chierico, racket del ladro, 2 stringhe di `it.ts`.
- Commenti e nomi dei test: `__reference__`, `adjustModifierRules`, `lottoG0CondizioniFatti`.
- Restano i nomi propri dei talenti (Esibizione Impressionante, Affascinante, Ingannevole, Seducente, Vibrante, Abbagliante, Minacciosa, Ipnotica, del Drago Tossente, dei Sette Mutamenti) e delle attivazioni (Esibizione Ammaliante, Esibizione di Comando). Resta anche il nome comune minuscolo («la tua esibizione», «l'intimidazione»).
- Casi riscritti, da ricontrollare:
  - Versatile Performance e Bamboozling Performance: «un'Esibizione recitata» → «Intrattenere (recitazione)»;
  - Bullhorn: «prove di Esibizione uditiva» → «prove uditive di Intrattenere».

## Guardia

**`src/i18n/creatureSkillNamesItScan.test.ts`**, aggiunta a `test:guardie` (circa 2 s). Scansiona tutti i JSON `creatures-*` (solo i testi italiani) e vieta:
- «Esibizione» come abilità; restano liberi i nomi propri seguiti da una maiuscola e il nome comune minuscolo;
- «Intimidazione» con la maiuscola;
- «Conoscenza della/del/dei… X» nel testo, con un elenco chiuso a cricchetto per i 4 casi di l05/l06. Restano liberi i nomi di capacità che sono un valore intero («Conoscenza della Tomba»).

C'è anche un autocontrollo su forme giuste e sbagliate.

## Revisione della PR (2 basse e 3 preesistenti)

- B1: nel bestiario lotto 2, la capacità Versatile Performance del ciarlatano: «una Intrattenere recitata» → «Intrattenere (recitazione)», come nel talento.
- B2: `it.ts` `skillAct.viaPerformance`: «tramite esibizione» → «tramite Intrattenere».
- Preesistenti:
  - `feats.it.json`, Narrare Storie: «non è una Intrattenere» → «non è un'azione di Intrattenere»;
  - `backgrounds.it.json`, background Clown: «Virtuoso dell'Intrattenere (Commedia)» → «Esecutore Virtuoso (Commedia)». È il nome del talento Virtuosic Performer in `feats.it.json`;
  - `equipment.it.json`, mezza armatura a piastre con teste di leone: «+3 all'Intimidire» → «+3 alle prove di Intimidire».
- Guardia: il nuovo caso `ARTICLE_SKILL` vieta un articolo davanti a Intrattenere o Intimidire («una/un/un'/all'/dell'/nell'/l'»). Controlla tutti i JSON di `src/data/i18n` e `it.ts`; oggi non trova nessun caso e non dà falsi positivi.
- Da ricontrollare nel browser: GM → Bestiario, «ciarlatano», Versatile Performance. Atteso: «Può anche usare Intrattenere (recitazione) al posto di Inganno».

## Dopo l'unione dei lotti tranche (#495-#506)

Ho unito `origin/lavoro/migliorie-6` (`672cba07d`) senza conflitti. Poi la guardia ha segnalato **10 voci**, e le ho corrette tutte nei lotti tranche:

| File | Prima | Dopo |
|---|---|---|
| l05 (×3), l06 | Conoscenza della Dimensione del Tempo | Conoscenza (Dimensione del Tempo) |
| l13, l16, l23 | Conoscenza della Navigazione | Conoscenza (Navigazione) |
| l15 | Conoscenza della Guerra | Conoscenza (Guerra) |
| l15 | Conoscenza delle Montagne | Conoscenza (Montagne) |
| l26 | Conoscenza dell'Ingegneria | Conoscenza (Ingegneria) |

- Non c'erano casi di «Esibizione» come abilità, di «Intimidazione» né di articoli davanti a Intrattenere o Intimidire.
- `LORE_KNOWN` adesso è vuoto, perché anche i 4 casi di l05/l06 sono corretti.
- `test:guardie` è tutto verde in 526 s.
- Da ricontrollare nel browser: GM → Bestiario, «guerrafondaio» (Warmonger), capacità War Ready. Atteso: «può sempre tirare Conoscenza (Guerra) per l'iniziativa».

## Comandi eseguiti

- Guardia nuova: 3 verdi.
- Test della strega e dei nomi: `witchSpells`, `nomiModaliParita`, `descrizioniInglesiConNomeIt`, `lotto2iDettaglio`, 46 verdi.
- Subagente dei dati `.ts`: 14 file di test vicini ai moduli toccati, 1204 verdi.
- Subagente di JSON e utils: 15 file di test, 397 verdi, compreso `prerequisitesT1It` con l'atteso aggiornato.
- Tutti i JSON toccati sono validi.
- `npx eslint` sui `.ts`/`.tsx` toccati: 0 errori.
- `npx tsc -p tsconfig.json --noEmit`: pulito.
- `npm run test:guardie`, con la guardia nuova nell'elenco: **tutto verde in 514 s**.

## Cosa NON è verificato

- Suite completa, `test:isolated`, build e audit: in CI o al coordinatore.
- I 4 «Conoscenza della Dimensione del Tempo» di l05/l06 restano da allineare quando i traduttori avranno chiuso quei lotti. Basta toglierli dall'elenco chiuso.

## Da ricontrollare nel browser

1. **Creatura con Intrattenere (IT)**
   - Passi: GM → Bestiario, «danzatore delle dune» (Monster Core), capacità della danza.
   - Atteso: «tenta una prova di Intrattenere contro la CD di Percezione». Nessuna «Esibizione».
2. **Creatura con Intimidire (IT)**
   - Passi: GM → Bestiario, «generale hobgoblin».
   - Atteso: «tenta una prova di Intimidire per Demoralizzare».
3. **Evocazione con Conoscenza (IT)**
   - Passi: evocazione di una tartaruga o di un ippopotamo (capacità sulle imbarcazioni).
   - Atteso: «nella CD di Conoscenza (Navigazione) del pilota».
4. **Guardiano**
   - Passi: scheda di un Guardiano → modale di classe → riquadro della salvezza dello scudo (Shield Salvation).
   - Atteso: «… invece di essere distrutto dal danno del Blocco con lo Scudo».
5. **Taumaturgo**
   - Passi: scheda di un Taumaturgo con implemento scudo → modale di classe.
   - Atteso: etichetta «Blocco con lo Scudo».
6. **Strega**
   - Passi: crea una Strega e scegli il patrono Mosquito Witch.
   - Atteso: «Strega delle Zanzare» nell'elenco e nella descrizione, mai «Strega Zanzara».
7. **Talento e stregone (IT)**
   - Passi: Sfoglia → Talenti, Versatile Performance; poi uno Stregone con la stirpe magica Elementale, modale di classe → Panoramica.
   - Atteso: «usare Intrattenere (recitazione) invece di Inganno»; nella Panoramica la riga «Abilità della stirpe: Intimidire, Natura».
   - Ricetta corretta dopo il QA n242 (KO 7b): la descrizione lunga della stirpe («Abilità della Stirpe Intimidire, Natura» nel testo) non si mostra; i suoi dati utili al tavolo (tradizione, abilità, incantesimi, Magia del Sangue) sono già nella Panoramica e nella scheda Incantesimi (lotto fix-qa-n242-codice).

## Decisioni richieste

Nessuna. Ho scelto io:
- «Intrattenere (recitazione)» per «acting Performance»;
- «e Intrattenere» (non «ed Intrattenere») negli elenchi che ho riscritto.
