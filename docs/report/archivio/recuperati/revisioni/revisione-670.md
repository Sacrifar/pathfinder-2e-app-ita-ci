# Revisione #670: Riflessi Evasivi, nomi unici, testi del Ladro, condizioni ripetute (claude/fix-riflessi-evasivi)

Base b21625187 (merge-base con `origin/lavoro/migliorie-6`), punta 7e877dcef, 14 commit, 54 file. Report del delegato: `docs/report/fix-riflessi-evasivi.md`.

**Verdetto: da correggere. 0 alte, 0 medie, 1 bassa (B1, refuso di formattazione).** La regola di `formatRollAtoms` è sicura e i nomi sono coerenti.

## Regola di `formatRollAtoms` (condizione uguale al nome)
Il codice (`rollAtomLabel.ts:198-211`) toglie un'etichetta di condizione solo se valgono tutte e quattro queste cose:
1. il contesto ha `shownName`;
2. l'atomo **non ha prefisso** (`!atom.includes(':')`);
3. il testo reso, senza maiuscole e con gli spazi normalizzati, è identico al nome della riga;
4. la condizione non è un'alternativa di un `or` con più voci (in quel caso non si toglie nulla).

`conditions`, `critical` e i dati non cambiano: è solo resa del testo.

**Lettori.** I chiamanti del formattatore sono quattro, e in ognuno il nome confrontato è davvero scritto sulla stessa riga:
- `OptionalModifierTicks`: `shownName` è il nome mostrato (`sourceIt` o `localizeSourceName`); vale anche per il `title`.
- `SituationalEffectsPanel`: nelle righe «non risolte» si confronta con `from`, che è scritto nella stessa `<em>`; nelle spunte con lo stesso `shownName` scritto lì.
- `PersistentStrikeButtons`: confronta con `source`, che compare nel testo del pulsante («… - <fonte>»). Il `title` senza la condizione ripetuta resta accanto a un pulsante che mostra la fonte.
- `BattleFormTab`: nessun `sourceName`, quindi niente `shownName`, nessun cambiamento.
- Il valore predefinito del hook (`localizeSourceName(sourceName)`) vale per chi non passa `shownName`; oggi tutti i chiamanti con una fonte lo passano.

**Può nascondere una condizione che serve?** Una condizione semplice che si legge identica al nome della riga non aggiunge informazione: chi legge vedrebbe due volte la stessa parola.
- Il caso guida, Scarecrow (Bellflower Tiller), ha il predicato `bellflower-scarecrow`, reso «Spaventapasseri». La condizione vera del testo («il bersaglio è adiacente ad almeno due membri del tuo raccolto») non era scritta né prima né dopo.
- Le condizioni che dicono di più restano, e i test lo fissano:
  - quelle con prefisso: `spell-effect:` (Parola Verace) e `target:` (Attrezzi da Ladro occultabili);
  - quelle con un testo diverso: «Bersaglio marcato: …», «Azione: …», «Magia del Sangue attiva»;
  - le alternative di un `or`.
- Le spunte restano opzionali e manuali: perdere «(solo se: X)» quando X è il nome stesso non fa applicare nulla da solo.

Conclusione: la regola non nasconde condizioni con contenuto proprio.

## Nomi: coerenza fra le tabelle
- La guardia nuova `nomiPrivilegiTalentiParita.test.ts` (in `test:guardie`) confronta `classFeatureNamesIt`, le sei tabelle dei talenti di `translations.ts`, `ancestryFeatureTranslations` e i nomi di `feats.it.json`. Fissa i 63 nomi decisi, con `DA_DECIDERE` vuoto. Una nuova divergenza la fa diventare rossa.
- Ho cercato nel codice, fuori dai test, tutte le **forme scartate** dei 62 nomi più «Attacco furtivo», «Bonus ladro» e «Arma avvelenata». Ne restano solo omonimi legittimi:
  - «Gracidio» per le rane e per un oggetto (Gracidio di Gogunta, Gracidio Rinfrancante);
  - «Reindirizzamento del Portale» (capacità di una creatura);
  - «Numero Straordinario della Calaca» ed «Ecco Com'è Morire», che sono i nomi decisi.
- Glossario: righe 260-262 con le decisioni del 2026-12-10; Sneak Attack alla riga 97 (maiuscole anche nel testo corrente); Racket alla riga 103 («Racket», come la nuova etichetta del piano). Warden = Custode è coerente con «incantesimi del Custode» (riga 469), quindi «Dono del Custode» va bene.
- Regole nuove in `glossario-vietati.json`: `riflessi-elusivi` e `attacco-furtivo-minuscolo`, con i loro test.
- «Lifeblood's Call» = «Richiamo del Sangue Vitale»: tenuta la forma approvata dall'utente (proposte-nomi-fix D11), non la proposta del delegato. È corretto.
- «Greater» per i privilegi resta «Maggiore» per decisione del coordinatore, nonostante il glossario dica Greater = Superiore per rune e Credo. È dichiarato nel report e nel glossario.

## Testi del Ladro e registro dei tiri
- **FL4**: `classSpecializations.ts` del Ladro passa da `nameIt: 'Specializzazione'` a `'Racket'`. Il piano scrive «Racket — scelta», come la finestra.
- **FL-B2**: tolto «(solo colpo critico)» / «(critical hit only)» dal testo della Debilitazione Critica. Il marcatore lo aggiunge già `onlyCritical`, sia sulla spunta sia nella finestra.
- **FL-B3**: «Attacco Furtivo» e «Bonus Ladro» con le maiuscole, in tutte le 35 occorrenze; c'è la regola nel glossario.
- **Liberarsi**: la condizione `Escape (Break Free)` ora si legge «Fuggire» / «Escape», perché il nome della riga dice già «Liberarsi». La chiave la usa solo `exemplarImmanence.ts:383`, quindi nessun altro lettore cambia.
- **Registro dei tiri**: aggiunto `nameIt` a Specializzazione critica, Crudeltà Sgargiante e Arma Avvelenata, che prima uscivano in inglese nel registro.
- **Arma Avvelenata**: la condizione `injury-poison` ha le chiavi «veleno da ferita» / «injury poison» (tratto Injury = «Da ferita»).

## Rilievi

### B1 (bassa): manca lo spazio dopo la virgola in `rogueDebilitations.ts:48`
Riscrivendo la riga, la PR ha messo `… Paralizzato',feat: { slug: 'critical-debilitation', … }`. Le altre voci della tabella hanno `', feat:`, e nella base il refuso non c'era. eslint non lo segnala.

Rimedio: `'… Paralizzato', feat: …`.

## Note (non bloccanti)
- Spaventapasseri: dopo il fix la spunta non dice più nessuna condizione, ma la condizione vera (bersaglio adiacente a due membri del raccolto) non c'era nemmeno prima. Volendo, si può aggiungere la chiave `situational.situation.bellflower-scarecrow` con il testo vero; non riguarda questa PR.
- `test:guardie` non è stato rifatto dopo l'ultima modifica del formattatore comune (il delegato lo dichiara): l'ultimo verde è su 1c18d6046. Va ripetuto prima dell'unione, insieme agli audit che leggono il formattatore (`testoIt*`, `k10Lib`, `k16OccorrenzeLib`).
- Candidato strumento del delegato: una guardia sulle copie `{ name, nameIt }` scritte a mano nelle finestre di classe. I refusi corretti qui erano doppi proprio per quelle copie.

## Comandi eseguiti
- `git fetch origin claude/fix-riflessi-evasivi lavoro/migliorie-6`, `git merge-base`, `git log`, `git diff b21625187 7e877dcef` (rollAtomLabel, useRollAtomFormatter, OptionalModifierTicks, PersistentStrikeButtons, SituationalEffectsPanel, classSpecializations, rogueDebilitations, rogueManualTicks, i18n, glossario-vietati), `git show` del report, di `spunteNomeComeCondizione.test.tsx`, di `PersistentStrikeButtons.tsx` e `SituationalEffectsPanel.tsx` (contenuto delle righe).
- `git grep`: chiamanti del formattatore; tutte le forme scartate dei nomi in `src` fuori dai test; `Escape (Break Free)`; glossario (warden, Racket, Sneak Attack, decisioni del 2026-12-10).
- JSON: `feats/archetype/bellflower-tiller/level-8/scarecrow.json` (predicato e description).
- Nessun test lanciato (solo lettura).

## Da ricontrollare nel browser
| Dove | Passi | Atteso |
|---|---|---|
| 1440 e 375, IT ed EN | Guerriero + Ladro (Classe Doppia) → piano, riga del racket | «Racket — scelta» / «Racket — choice» |
| 1440 IT ed EN | Ladro 12° con Debilitazione Critica → spunta sull'arma; finestra del Ladro, elenco debilitazioni | «… Paralizzato [Solo sul colpo critico]», una sola volta |
| 1440 e 375 IT | finestra del Ladro: linguetta, titolo, blocco bonus | «Attacco Furtivo», «Bonus Ladro», «Danno Attacco Furtivo»; «Arma Avvelenata: veleni rimasti» |
| 1024 e 375, IT ed EN | Ladro con Arma Avvelenata applicata → spunta, poi tiro del danno | «+1d4 Arma Avvelenata (1d4 veleno) (solo se: veleno da ferita)» / «(only if: injury poison)»; registro «(+1d4 Arma Avvelenata (1d4 veleno))» |
| 1440 IT | archetipo Bellflower Tiller con Scarecrow → spunta sull'arma | «+N Spaventapasseri», senza «(solo se: …)» vuoto |
| 1440 IT | Parola Verace e Attrezzi da Ladro (Occultabili) | la condizione resta scritta (il nome compare due volte) |
| 1440 IT | Esemplare con l'ikon Fasce di Prigionia → spunta di Liberarsi | «Liberarsi (Fasce di Prigionia) (solo se: Fuggire)» |
| 1440 IT | pannello situazionale e tasti dei danni persistenti con una fonte la cui condizione coincide col nome | condizione non ripetuta; il nome della fonte resta visibile nel pulsante |
| 1440 IT | fixture `Q19b-investigatore-L9`, `Q21b-taumaturgo-L17`, Guerriero con Mobile Shot Stance | «È Strano», «Punta del Bisturi», «Occhio dell'Empirista», «Falli Sudare», «Tutti Sono Sospettati»; «Investitura del Taumaturgo», «Dominio del Taumaturgo», «Dominio Illimitato»; «Posizione del Tiro Mobile» |
