# Lotto V02-a «difese»: armatura Hellknight e resistenza doppia

## Esito

Fatto. Branch `claude/fix-v02-a`, base `origin/lavoro/migliorie-6` (`1804bec98`). Righe 17 (alta) e 18 (media) di [triage-3d-v02.md](triage-3d-v02.md), più un terzo punto collegato trovato cercando i lettori (i prerequisiti che nominano un'armatura).

## Regola (manuale e description)

- **Hellfire Dispatches, «Armiger's Protection»** (concorda con la description): si diventa addestrati nell'armatura leggera e nella corazza Hellknight (media); se si è già addestrati in leggera e media, nella mezza armatura e nell'armatura completa Hellknight. Segue il grado esperto o superiore che un privilegio di classe dà in un tipo di armatura; dal 13°, con difesa senz'armatura esperta da un privilegio, si è esperti.
- **Book of the Dead, «Ghostly Resistance»:** resistenza 1 a tutti i danni, 2 contro fonti non magiche; dal 10° 2 e 4.
- **Player Core 2, «Ancestral Form»:** resistenza 10, raddoppiata contro danni non magici o Colpi che includono danni di precisione.

## File e comportamento

### Armatura Hellknight

- **Nuovo `utils/armorItemProficiency.ts`:** il grado con **una** armatura, dalle regole `MartialProficiency` `kind: "defense"` (le sole nei dati sono le 2 di Armiger's Protection). Vale solo per le armature che la `definition` nomina: **le categorie di `armorProficiencies` non cambiano**. Quindi la corazza comune di un Mago resta non addestrata, i prerequisiti «trained in medium armor» e le opzioni della scelta del talento (`defense:medium:rank:0`) restano come prima. Il valore è la formula dei dati (`evaluateEffectValue`). Niente di nuovo nel salvataggio.
- **`recalcDefenses.ts`, `syncArmorClassProficiency`:** `armorClass.proficiency` è il migliore fra il grado già calcolato, quello della categoria e quello dell'armatura indossata. Da quel campo leggono la CA della scheda, la CA pubblicata al GM (`getAC`), la finestra dell'armatura, il pannello Difesa e la stampa. Sul mobile `DesktopCharacterLayout` passa a `MobileCharacterSheet` la stessa CA di `getAC` e lo stesso `DefensePanel`.
- **Altri lettori che guardavano la categoria,** passati al grado dell'armatura: Armored Stealth (`inventorArmor.ts`), il grado dell'aura Area Armor offerta agli alleati (`allyOffers.ts`) e il +2 alla CA di Cacciatore Magistrale (Astuzia), «master proficiency with your armor» (`classFeatureChoices.ts`, `wornArmorRank`). Quest'ultimo legge `armorClass.proficiency`: chiamare il modulo nuovo da lì farebbe un ciclo infinito, perché il modulo costruisce i fatti della scheda e quelli leggono questa regola.
- **Prerequisiti (`prereqValidator.ts`):** «trained in Hellknight plate», «trained in Hellknight breastplate» ed «expert in Hellknight half plate or Hellknight plate» risultavano **non soddisfatti per chiunque**, anche per un Guerriero. Ora un'armatura nominata si controlla col grado di quell'armatura.
- **Tabella delle competenze** (pannello Difesa e stampa): quando una regola dà a un'armatura un grado più alto di quello della sua categoria compare una riga col nome dell'armatura (per esempio «Corazza dei Cavalieri Infernali», addestrato). Chi ha già la categoria non vede righe in più. In **stampa** il riquadro è piccolo e quello che non ci sta diventa «+N»: la riga dell'armatura **indossata** va per prima. Per un Ranger in italiano con le due armature pesanti, quella non indossata finisce in «+1» (la misura del riquadro non l'ho toccata).
- **Heavy Construction** (privilegio, terzo caso della riga 17) resta in `inventorArmor.ts`: il lettore nuovo non legge i privilegi di classe.

### Resistenza doppia

- La voce conserva `doubleVs` (tipo `Resistance`); il numero **non cambia** e il doppio non si applica mai da solo.
- Pannello Difesa e stampa scrivono accanto: «(doppia contro non magico: 4)», «(doppia contro non magico, precisione: 20)»; in inglese «(double against non-magical: 4)». Testo unico in `defenseTypeLabel.ts` (`doubleVsText`).
- **«Vale la più alta»:** una resistenza a tutti i danni più bassa, ma che raddoppiata supera la più alta, ora **resta in elenco** (prima veniva scartata). Esempio: Ancestral Form 10 (20) insieme a Enduring Might 13. Quando il suo doppio non supera la più alta continua a sparire.
- La sessione GM non pubblica le resistenze del personaggio: niente da cambiare lì.

### Termini

Nessun nome di gioco nuovo. «Non magico» e «doppia contro non magico» sono già nell'app (`defense.custom.allNonMagicalDamage`, `animistApparitions.ts`), «Precisione» è `damage.precision`, i nomi delle armature sono i `nameIt` dei dati. Chiavi nuove: `defense.doubleVs`, `defense.custom.nonMagical`.

## Cambio di numeri (da dire al coordinatore)

Le schede salvate vengono ricalcolate all'apertura (`prepareStoredCharacter`); scelte e talenti non cambiano.

| Chi | Prima → dopo |
|---|---|
| Armiger's Protection, senza la categoria, con l'armatura Hellknight addosso | CA + livello + 2 (esperto: + livello + 4). Ranger 4 in armatura completa Hellknight: +6 |
| lo stesso, con Armored Stealth o con Area Armor | penalità a Furtività ridotta; grado dell'aura 2 se è maestro con quell'armatura |
| Ranger Astuzia dal 17°, maestro con quell'armatura | +2 invece di +1 alla CA contro la preda (Cacciatore Magistrale) |
| talenti Hellknight Preferment, Signifer Preferment, Mobility | il prerequisito sull'armatura non risulta più sempre mancante |
| Ghostly Resistance (sotto il 16°), Ancestral Form | stessi numeri, con la nota del doppio |

Il builder è invariato: sotto il livello del talento non vale, risalendo torna; togliendo il talento o senza scelta, non addestrato.

## Chiavi: prima → dopo (`src/audit`)

| File | Chiave | Prima → dopo |
|---|---|---|
| `ruleFields.known.ts`, `UNREAD_FIELDS` e `KNOWN_CASES` | `MartialProficiency.kind` | 3 casi → riga tolta (letto) |
| `ruleFields.known.ts`, `UNREAD_FIELDS` e `KNOWN_CASES` | `Resistance.doubleVs` | 2 casi → riga tolta (letto) |
| `ruleFields.known.ts`, `READ_PROOFS` | `MartialProficiency.maxRank`, `.predicate`, `.sameAs` | 3 prove → tolte: il testo del lettore nuovo basta, e l'audit lo chiede |
| `ruleCoverage.json` | `MartialProficiency.where` | aggiunto `utils/armorItemProficiency.ts` |

Nei `KNOWN_CASES` condivisi con 3D-2 ho tolto solo le mie due chiavi. **Probabile conflitto:** una delle mie righe modificate è accanto a quella di `RollOption.selection`, che toglie 3D-2: la seconda PR da unire deve rilanciare `ruleFields.audit.test.ts` sullo stato unito.

**Fotografie riscritte:** nessuna (fixture QA, `situationalNoChange`, `k16Occorrenze.baseline.json`, `__reference__`, `__snapshots__` invariate). Il pannello situazionale non è toccato.

## Altri lettori controllati

CA: `calculateACWithABP`, `getAC` (anche sessione GM), `getArmorClassBreakdown`, `DefensePanel`, `printSheet`. Grado per categoria: `inventorArmor`, `allyOffers` e `classFeatureChoices` (passati al grado dell'armatura), `prereqValidator` (armature nominate), `featPredicates` / `featChoiceOptions` / `formulaEvaluator` (leggono le categorie, invariate: è voluto), `acSuppression` (difesa senz'armatura: invariato), `armorSpecialization` (non dipende dal grado). `weaponFamiliarity` legge le `MartialProficiency` per le armi: quelle di difesa non riconoscono nessuna arma. Resistenze: `DefensePanel`, `printSheet`, `BarbarianModal` (solo i tipi dell'ira); in `utils` i lettori di `.resistances` filtrano per id (forme, egida, plasmaggio, maledizione dell'Oracolo). Nessuno di quelli guardati si aspetta una voce sola per tipo: già prima potevano essercene due, per le voci situazionali. `MAPPA-APP.md` aggiornata (§1.4 e §4).

**Elenchi noti e registro,** grep di hellknight, armiger e preferment: `sceltaTalenti.known.ts` nomina `hellknight-signifer-preferment` (invariato, audit verde); niente nei JSON di `docs/audit`; in BUG-REGISTRO solo B230, un altro prerequisito.

## Comandi eseguiti (con risultato)

- `npm run generate:pf2e-data`: ok, dati invariati.
- Test nuovi: 29. Prima stesura 22 rossi su 25 prima del fix; i 4 aggiunti dopo la revisione sono descritti sotto. Tutti verdi.
- `ruleFields.audit.test.ts` + `ruleCoverage.audit.test.ts`: prima corsa 3 rossi (le righe e le prove superate), dopo l'elenco 45 verdi.
- File di test dell'area, sullo stato finale (grep sui nomi toccati, 105 file, `maxForks=2`): 2091 passati, 3 saltati.
- test:guardie, sullo stato finale: verde (63 + 12 + 1 file).
- `npm run audit:effects` completo, sullo stato finale (`maxForks=2`, PC libero all'avvio): 64 file, 695 passati, 5 saltati.
- `check:delegato --base origin/lavoro/migliorie-6` senza `--audit`, sullo stato finale: **VERDE** (area, `tsc -b` 0 errori, eslint 0 problemi su 16 file, fixture QA, 10 file di test). In `--allow` anche `classFeatureChoices.ts` e `docs/MAPPA-APP.md`.
- `npm run lint`: 0 errori, 62 avvisi (il tetto), nessuno nei file toccati.
- Ogni comando pesante è partito solo a PC libero (script di attesa nello scratchpad): in coda dietro le altre sessioni per circa 3 ore in tutto.

## Checklist (DELEGA)

1. **Test rosso prima del fix:** sì, 22 su 25; i 3 già verdi sono protezioni (categoria non addestrata, nessuna scelta o talento tolto, Guerriero invariato).
2. **Stringhe in due lingue:** sì, 2 chiavi in `en.ts` e `it.ts`; righe provate in italiano e inglese.
3. **Nomi inglesi in italiano:** nessuno nelle righe nuove. Resta com'era in **stampa** l'elenco «eccetto» delle resistenze, che scrive gli slug inglesi (vedi sotto).
4. **Slug e `_id`:** sì, provati entrambi per il talento.
5. **Livello:** sì (sotto e sopra il livello del talento; 12°/13° per la difesa senz'armatura; 10°/11° per l'esperto di classe).
6. **Righe inerti nel pannello situazionale:** n.a.
7. **Dati calcolati salvati:** no: l'unico campo salvato è `armorClass.proficiency`, rifatto a ogni ricalcolo; `doubleVs` sta nelle voci derivate.
8. **Desktop e mobile:** stesso pannello e stessa CA, passati da `DesktopCharacterLayout` [codice]; da guardare nel browser.
9. **Doppia applicazione:** no: si prende il grado migliore, non si somma; Heavy Construction non passa dal lettore nuovo; il doppio non entra in nessun numero.
10. **Il report dice quello che fa il codice:** sì.
11. **Regola dal manuale:** sì, sopra; casi limite coperti da test (cumulo delle resistenze compreso).
12. **Advisor:** sì.
13. **Estensione ad altri oggetti:** i prerequisiti: nei dati controllati le armature nominate sono i tre talenti Hellknight, ciascuno con il suo test; il riconoscimento vale per qualunque nome di armatura.
14. **Test di tutta l'area:** sì (101 file).
15. **Tutte le strade del dato:** sì, elenco sopra.
16. **Collisioni e doppioni:** la riga dell'armatura ha per chiave il suo id; la voce doppia in più è una sola per tipo.

## Test visti rossi prima del fix

- `armorItemProficiency.test.ts` › «Wizard 4 in a Hellknight Breastplate…», «Ranger 4 with the plates…» (2), «the stored feat id as slug» e «…rawId», «builder…», «expert unarmored defense…», «expert in an armor type from the class…», «Armored Stealth…», «Area Armor…», i due «prerequisite…», «print: a row for the armor…».
- `resistanceDoubleVs.test.ts` › tutti e 7.
- `DefensePanelArmorItem.test.tsx` › i 2.

Aggiunti dopo la revisione:

- «Masterful Hunter (Outwit)…»: rosso prima del fix (1 invece di 2).
- «print in Italian: the row of the worn Hellknight Plate is not the one cut off»: rosso prima del fix. La variante con la mezza armatura era già verde.
- «Area Armor…»: nella prima corsa si fermava sull'asserzione del grado in CA. Rimesso per un momento `allyOffers.ts` com'era, è rossa anche la sua asserzione (1 invece di 2).
- «the pick as the picker stores it…» (chiave `<talento>_<scelta>_0` e casella del Build): verde alla prima corsa, è una protezione. L'app legge la scelta dall'array `choices`, che i due percorsi scrivono.

## Misure CSS

Nessun CSS toccato. La riga in più usa le classi della tabella esistente.

## Da ricontrollare nel browser

A 1440 e 375, in italiano. Nessuna voce di `lingua-layout-noti.json` che io sappia risolta.

- Scheda → Difesa, Mago di 4° con Protezione dell'Armigero (scelta: corazza) e la corazza addosso: CA con +6, riga «Corazza dei Cavalieri Infernali» nella tabella delle competenze. **Il nome è lungo:** controllare che la griglia non si rompa, soprattutto a 375.
- Ranger con la scelta «piastre»: due righe in più (mezza armatura e armatura completa).
- Stampa della stessa scheda: riquadro delle competenze (righe lunghe: controllare che non vengano tagliate in «+N»).
- Difesa, Guerriero di 10° con Resistenza Spettrale; Oracolo con Forma Ancestrale accesa: nota «(doppia contro …: N)» accanto alle eccezioni, leggibile a 375.
- Catalogo talenti: Hellknight Preferment per un Guerriero con la Dedica: il prerequisito sull'armatura non è più segnato come mancante.

## Non verificato

- Niente browser né comandi `qa:*`.
- `testoIt` completo non lanciato a parte (la corsa di `audit:effects` è quella di default).
- Armature personalizzate o del Custom Pack con il nome di un'armatura Hellknight.
- Il grado dell'aura Area Armor è provato solo sul caso «maestro» (Inventore di 19°).

## Decisioni richieste

1. **Ancestral Form, eccezioni:** Player Core 2 esclude forza, **spirito** e tocco spettrale; i dati e la description dell'app dicono solo forza e tocco spettrale (forse un'errata successiva alla stampa, non l'ho potuto verificare). Si aggiunge «spirito» con un'errata? Per ora resta come nei dati.

## Visti, non corretti (follow-up)

1. **Stampa, «eccetto» delle resistenze:** `resistLine` scrive gli slug inglesi (`force, vitality, ghost-touch`) senza «eccetto», anche in italiano. C'era già; toccarlo può rendere superata una riga di `testoIt`.

## Advisor

Due consultazioni.
1. Prima del codice: dare il grado all'armatura e mai alla categoria (da lì il test del Mago con la corazza comune), agganciarlo solo in `syncArmorClassProficiency`, passare al nuovo grado anche Armored Stealth, Area Armor e i prerequisiti, verificare «precisione» sul manuale.
2. A lavoro committato: ha fatto provare la forma della scelta salvata dal selettore, aprire `classFeatureChoices` (da lì Cacciatore Magistrale), correggere la frase sul mobile, aggiornare la mappa, controllare la stampa (da lì l'ordine delle righe), vedere rossa l'asserzione di Area Armor e completare il report.
