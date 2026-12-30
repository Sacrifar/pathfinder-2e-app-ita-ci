# Revisione PR #610: fix fuori lista QA n263 (testi)

Branch `claude/fix-qa-n263-testi`, head 68d6a53f5, base `origin/lavoro/migliorie-6` b32ddf4e9. Diff di 21 file. Report del delegato: `docs/report/fix-qa-n263-testi.md`.

## RIEPILOGO

**0 alte, 0 medie, 2 basse.** Nessun nome approvato è cambiato e l'inglese delle azioni e dei tratti è invariato. Le due basse sono le maiuscole di tre etichette di tratto e un cambio del testo inglese che il report del delegato non dichiara.

## Basse

### B1. Tre tratti di creatura o capacità in minuscolo, mentre nomi e testi già tradotti li hanno in maiuscolo

`src/utils/traitLabel.ts:146` e `:150`.

| Tratto | Etichetta nuova | Forma già in uso |
|---|---|---|
| `certain-kill` | «Uccisione certa» | «(Uccisione Certa)» in `creatures-tranche-texts/l36.it.json`, testi di Blue Viper e Ran-to |
| `sea-devil` | «Diavolo marino» | «Bruto Diavolo Marino», «Barone Diavolo Marino» nei nomi delle creature |
| `sporeborn` | «Nato dalle spore» | «Myceloid Nato dalle Spore», «Pecora Nata dalle Spore» |

I tratti di creatura in `TRAIT_IT` sono in maiuscolo («Cavaliere Tombale», «Uomo Serpente», «Liana dei Wraith», «Magia Pervasiva»). Il minuscolo resta solo per i tratti d'arma («Mira fatale», «Doppia canna»), quindi «Fusione critica», «Ferro freddo» e «Versatile fuoco» vanno bene così.

**Fix:** `'Uccisione Certa'`, `'Diavolo Marino'`, `'Nato dalle Spore'`. Stessa correzione nella riga del glossario, e aggiornare il test se le cita.

### B2. Il testo inglese cambia forma anche per le 6 menti coscienti dello Psichico e per gli altri Eidolon, e il report del delegato non lo dice

- **Psichico:** in `classSpecializations.ts:207`, `withBlocks = italian?.includes('\n')`. Anche le 6 menti coscienti dello Psichico hanno già `\n` nel testo italiano (`classSpecializationDescriptionsIt.ts`, `Psychic/The Distant Grasp` … `The Unbound Step`).
  - Per queste la descrizione inglese passa ora da `englishSpecDescription(…, true)` e diventa 27-33 blocchi separati da una riga vuota.
  - Le fonti non hanno `float:right`, quindi non escono titoli «(Nth)».
  - Il browser delle specializzazioni (`pre-line`) le mostra a paragrafi. La finestra dello Psichico non ha `pre-line` e le mostra come prima.
- **Altri Eidolon:** `SummonerModal.tsx:136/204` ora ha `white-space: pre-line` per tutti gli Eidolon.
  - Le fonti inglesi degli altri Eidolon contengono 11-14 `\n` tra i blocchi, e il pulitore non li comprime (`cleanAndParseDescription` trasforma i tag di blocco in spazi ma lascia gli a capo della fonte).
  - Nella finestra dell'Evocatore, in inglese, anche gli altri Eidolon vanno quindi a capo dove li mette la fonte. Prima era un paragrafo unico.
  - L'italiano degli altri Eidolon non ha `\n` e non cambia.

Probabilmente è un miglioramento, ed è coerente con il browser delle specializzazioni, che già usa `pre-line`. Però il report dice «solo il testo inglese dell'Eidolon cambia forma» (checklist 2 e 10), e non c'è nessuna riga nel browser per questi casi.

**Fix:** correggere il report. Aggiungere le righe 7 e 8 qui sotto, oppure limitare `withBlocks` alle voci volute.

## Verificato senza rilievi

- **Termini nuovi** (`TRAIT_IT`). Nessuna chiave era già presente in `TRAIT_IT` (tsc pulito, niente chiavi doppie) né come `traits.*` in `it.ts`, quindi nessuna traduzione esistente viene scavalcata.
  - **Tattica:** come «Ritirata Tattica», «Guida Tattica» e le tattiche del Comandante.
  - **Litania:** come «Litania …» in `monsterSpellNames.ts`.
  - **Araldo:** come «Araldo Vilderavn», «L'Araldo Finale».
  - **Caccia Selvaggia:** come i nomi «… della Caccia Selvaggia».
  - **Piaga:** come «Soffio della Piaga», «Corrotto dalla Piaga». «Blight» come privilegio di classe resta «Morbo» in `classFeatureNamesIt.ts:31`: è un'altra voce, nessun conflitto.
  - **Versatile fuoco:** come «tratto versatile fuoco» in `feats`, `spells` e `l53`.
  - **Adamantio, Ferro freddo, Argento:** come `monsterTextIt.ts`.
  - **grippli → Tripkee:** stesso schema di gnoll → Kholo e duergar → Hryngar. Tripkee in originale è già nel glossario (N3, riga 171).
- **Nomi approvati:** nessuno cambiato. Nessuna voce `names` dei JSON è cambiata. «Vortice Elementale» e «Scoppio Elementale» sono i nomi registrati (`actions.it.json:150-151`).
  - Le nuove voci del glossario sono segnate «da confermare dall'utente», come vuole la regola dei termini nuovi: l'approvazione spetta al coordinatore.
- **34 tratti lasciati come nomi propri** (`PROPER_NAMES` nel test).
  - Il controllo a campione sui nomi delle creature conferma che restano in originale anche lì: Drow, Formian, Morlock, Spriggan, Skulk, Talos, Shabti, Stheno, Skelm, Shoony, Seugathi.
  - Hryngar e Tripkee sono coerenti con le scelte N2 e N3. Aphorite e Ganzi sono già approvati (glossario, riga 171).
  - Restano da far approvare all'utente in blocco, come gli altri termini.
- **Mark for Death:** un solo nome, «Marchiare per la Morte» (`actions.it.json:280`).
  - Il testo dell'azione non ha più «Marchio di Morte».
  - Nel repo non c'è più nessun «Marchio di/della Morte» né «marchiat* a morte».
  - Le forme del participio, «marchiato/a per la morte», sono coerenti in talenti, `rollAtomWordsIt.ts` e testi delle creature.
  - L'unica forma con le maiuscole è l'etichetta «{Marchiato per la Morte}» di un rimando in `feats.it.json:4224`. Era già così e non pesa.
- **Articoli.** Ho controllato tutte le 25 sostituzioni.
  - Davanti ai rimandi senza etichetta, i nomi italiani di destinazione cominciano davvero con s impura: Scudo Difesa Magica, Strazio, Sgambettare, Scudo Indistruttibile, Strix Uccello Canoro, Spingere, Strumento Musicale.
  - Le forme davanti a «sh» e «x» sono corrette in italiano: degli Shadefields, degli Shackles, degli shoony, degli xulgath.
  - Sono corrette anche «Precisione dello sparatore», «uno Stregone della Linea Draconica», «gli gnomi», «le stirpi».
  - La guardia `articoliSImpura.test.ts` legge i testi come compaiono a schermo (rimandi risolti) e ha una lista di eccezioni stretta e motivata.
- **Eidolon Elementale.**
  - In italiano c'è un blocco per elemento.
  - Le lingue coincidono con `languages.ts`: Sussurrante, Pirico e Talassico sono tradotte, Petran, Talican e Muan restano come lì.
  - In inglese i titoli escono «Elemental Burst (7th)» e nessun «¶» è visibile (c'è un test).
- **Inglese delle azioni e dei tratti:** `localizeTrait` per `en` non legge `TRAIT_IT`. Gli altri due lettori di `TRAIT_IT` sono questi:
  - `bestiaryFamilies.traitsIt` traduce più famiglie di prima, ed è un miglioramento.
  - `localizedTextAst.englishRuleWordPattern` smette di segnalare «magus», «tandem», «golem» e «stamina» se presenti nei dati, ma sono uguali in italiano.

## Note (non rilievi)

- Il follow-up del delegato sugli altri Eidolon (paragrafo unico in italiano) e il refuso inglese «Language s» sono fuori ambito.
- I testi italiani degli altri Eidolon hanno ancora «Linguaggio: Chthonian» e simili, e «Formian Operaio» ha l'ordine inglese: è preesistente.

## Da ricontrollare nel browser

1. Sfoglia azioni, IT: una tattica del Comandante ha il tratto «Tattica»; in EN «Tactic».
2. Archivio creature, IT: un Colpo con il tratto «Brutale»; una creatura Sea Devil o Sporeborn con il tratto (dopo B1 «Diavolo Marino», «Nato dalle Spore»); Blue Viper (liv. 20) con «Uccisione Certa».
3. Sfoglia azioni, IT: «Marchiare per la Morte», con «Marchiare per la Morte» anche nel testo.
4. Talento «Scatto Infame» (o la finestra dello Spadaccino), IT: «Puoi tentare uno Sgambettare».
5. Finestra dell'Evocatore con l'Eidolon Elementale, Panoramica e scheda Eidolon, IT ed EN, a 1440 e 375: un blocco per elemento, nessun «¶», nessuno sbordo; in EN «Elemental Burst (7th)».
6. Scelta dell'Eidolon (browser delle specializzazioni), IT ed EN: stessi blocchi.
7. (B2) Finestra dell'Evocatore in EN con un altro Eidolon (Demon, Dragon): gli a capo della fonte non devono spezzare frasi a metà o lasciare righe vuote strane.
8. (B2) Browser delle specializzazioni, Psichico, EN: le menti coscienti a paragrafi leggibili (nessuna voce di lista ridotta a un frammento isolato).

## Comandi eseguiti

Solo letture: `git diff/show/grep` sulla head e uno script Node in sola lettura nello scratchpad, che conta gli a capo nelle fonti degli Eidolon. Nessun test lanciato e nessuna prova nel browser.
