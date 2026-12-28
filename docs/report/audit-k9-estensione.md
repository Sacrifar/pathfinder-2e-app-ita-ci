# Estensione di K9: gruppi G2, G3 e G4 del confronto audit↔bug

## Esito

Fatti i tre gruppi. **7 difetti: 3 medi, 4 bassi.** Il codice dell'app non è stato toccato. Branch `claude/audit-k9-estensione`, base `origin/lavoro/migliorie-6`. Le righe A e C sono quelle di `docs/report/confronto-audit-bug.md` (PR #350).

## Decisioni richieste

Nessuna aperta.

- **Spada esercitata dei Tengu** — voce: decisione del coordinatore 2026-11-28 (in your possession… until you practice with a different sword; Foundry item:id). L'audit la tiene per voce, come l'app, senza righe note. Testo (dati e Player Core 2, uguale): «During your daily preparations, you can practice with a weapon from the sword group that's in your possession. You gain familiarity with that weapon as well. This lasts until you practice with a different sword in the same way». Nei dati le regole del talento indicano la spada scelta con `item:id:{actor|flags.system.tenguFamiliarSword}`. Se diventasse «tipo»: si cambia `unit` della scelta in `k9InvariantsLib.ts` e il comportamento di oggi diventa una riga nota.

## Righe coperte

| riga | che cos'era | coperta | prova di rosso |
|---|---|---|---|
| A8 (B734) | tipo di danno scritto in italiano non riconosciuto al tiro | **sì**, tre dei quattro lettori | sì, uno per lettore; il quarto non è provabile (vedi sotto) |
| A10 (B736) | Potenziamento Offensivo perso con un nome salvato composto, vecchio o scelto a mano | **sì** | sì |
| A11 (B736) | tendina su «—» e nome inglese dopo una runa | **sì** | sì |
| A13 (B737) | il blocco riporta solo i primi 10 oggetti | **sì** | sì |
| A14 (B737) | ingombro «0.1» nel blocco | **sì**, su una coppia di guardia | sì |
| A15 (B738) | carte delle armi specifiche con le rune di serie | **sì** (carte; la stampa resta a K9 «carta↔stampa») | sì |
| A24 | due copie ricevevano tutte e due il Potenziamento | **sì** | sì |
| A25 | la tendina offriva armi che non ricevevano niente | **sì**, con due coppie (effetto e voci ammesse) | sì, rosse tutte e due |
| C15 | le armi salvano il nome composto nella lingua dell'interfaccia | **in parte** | è un difetto aperto: l'istanza che l'audit vede è in K9E-04 |

### C15, che cosa è coperto e che cosa no

- Coperto: dopo aver salvato i nomi in italiano, i numeri delle carte in inglese e in italiano restano quelli di prima (sette soggetti); le tre tendine montate, in inglese, non devono mostrare il nome italiano salvato. Quella dell'Armamento Benedetto lo mostra (4 dei casi di K9E-04).
- Non coperto: il nome salvato lo scrive l'audit con `getEquippedWeaponDisplayName`, quindi **le tre scritture di `WeaponsPanel`** («Riponi», salvataggio delle opzioni, acquisto di rune) non vengono eseguite. E si leggono solo quelle tre tendine: altre superfici che mostrassero `item.name` non le vede.

## Difetti trovati

| id | gravità | difetto | casi normale / completo |
|---|---|---|---|
| K9E-02 | media | **Esemplare:** l'arma legata a un ikon si salva come identificativo di catalogo (`exemplarIkons.weaponItems`). Con due Spade Lunghe la tendina ha due voci con lo stesso valore, tutte e due ricevono il danno spirituale e la spunta, e anche la copia aggiunta dopo. Un ikon è un oggetto solo. **La correzione deve tenere Stelle Gemelle** (Twin Stars: l'ikon si divide in due metà che hanno tutte e due la scintilla); nel soggetto dell'audit il talento non c'è | 3 / 3 |
| K9E-03 | media | **Campione, Armamento Benedetto:** l'arma si salva come identificativo di catalogo (`blessedArmament.itemId`). Con due Spade Lunghe tutte e due ricevono la specializzazione critica, anche la copia aggiunta dopo. L'audit ha visto solo il critico: che anche la runa del giorno vada a tutte e due viene dalla lettura del codice (stesso confronto per catalogo; la runa di prova non cambia i numeri). La regola dice «Select one weapon or handwraps of mighty blows» | 3 / 3 |
| K9E-07 | media | **Armi Aristocratiche:** familiarità e specializzazione critica solo sulla voce scelta, mentre il testo le dà al **tipo** («familiarity with either one martial weapon of your choice»): l'altra Spada Lunga, anche aggiunta dopo, non le riceve. **In contrasto con D8 del coordinatore, 2026-11-22; vale il manuale.** Familiarità vista sul Mago (l'attacco della scelta passa da +5 a +12, l'altra copia resta a +5), critico sul Guerriero | 6 / 6 |
| K9E-01 | bassa | **«Copia blocco statistiche»** non scrive la quantità delle pile: lo zaino mostra ×2 o ×3, il testo elenca l'oggetto una volta senza numero | 6 / 33 |
| K9E-04 | bassa | La tendina dell'**Armamento Benedetto** scrive il nome salvato sulla voce: in italiano «Longsword» (schede di prima), in inglese «+1 Colpitore Spada Lunga» (C15) | 8 / 8 |
| K9E-05 | bassa | La tendina «Arma legata agli ikon d'arma» dell'**Esemplare** scrive il nome inglese del catalogo anche in italiano, senza rune né nome scelto a mano | 5 / 5 |
| K9E-06 | bassa | La stessa tendina offre armi che l'ikon non ammette: il Margine del Tumulo è «melee weapon that deals slashing or piercing damage», ma si possono legare l'**Arco Corto** e la **Mazza**, che ricevono il +2 spirituale e la spunta «sotto metà PF» (visto con una sonda temporanea, poi cancellata) | 2 / 2 |

Le gravità di K9E-01…05 sono una mia proposta; K9E-06 e 07 con la gravità chiesta dalla revisione. Elenco in `src/audit/k9Ext.known.ts`, con lo stesso cricchetto di K9: differenza non coperta rossa, riga superata rossa, numero di casi per modalità confrontato con `!==`; `k9ParityLib.audit.test.ts` controlla anche che le chiavi di `EXT_KNOWN_CASES` siano quelle delle righe.

### Che cosa si è mosso dopo la revisione

| riga | prima → ora | perché |
|---|---|---|
| K9E-01, K9E-04 | invariate | |
| K9E-02, K9E-03 | 3 → 3 | stessi casi; cambiano i nomi di due coppie. Il riconoscitore delle voci ripetute ora accetta qualsiasi numero di voci con un solo valore doppio |
| K9E-05 | 4 → 5 | il soggetto dell'Esemplare ha una Mazza in più, un'altra voce con il nome inglese |
| K9E-06 | nuova, 2 | Arco Corto e Mazza offerti |
| K9E-07 | nuova, 6 | due soggetti × (due Spade Lunghe offerte + la copia aggiunta) |

## Cosa controlla

### G4, il tipo scritto a mano (`k9Typed.audit.test.ts`)

- Varianti in `k9Variants.ts` (`TYPED_DAMAGE_VARIANTS`): «tagliente», « Taglienti », il testo libero «energia arcana». Il valore atteso è **scritto a mano** nella variante. Ognuna aggiunge anche un danno extra piatto tagliente (+3).
- Non stanno in `STRIKE_VARIANTS`: le coppie dei Colpi traducono le parole italiane su tutti e due i lati, e quella lista alimenta i numeri già registrati di K9.
- Si controlla il **`damageType` grezzo** che il pannello consegna alla finestra dei dadi e quello del tiro, prima di qualsiasi normalizzazione.
- Carta ed etichetta si leggono **in inglese**: in italiano «tagliente» grezzo si scrive come quello giusto. Il testo deve dire il tipo atteso e non ripetere la parola scritta a mano.
- Schede: una per classe nello strato puro (tutte nel completo); pannello vero su una scheda con pistola e pugnale (tre schede nel completo).

| coppia | classe |
|---|---|
| damageType consegnato alla finestra dei dadi | discrimina |
| carta mostra il tipo atteso | discrimina |
| un extra dello stesso tipo sta nel totale | discrimina |
| damageType del tiro, etichetta del tiro | guardia |
| tipi della vista del tiro accanto al base | guardia, mai vista rossa |

**Il quarto lettore, `getWeaponDamageParts` (`pf2e-math.ts`), non è provabile con questi soggetti:** passandogli il testo grezzo l'audit resta verde. Lì il tipo serve solo a dividere i piatti **tipizzati di classe** e l'Ira fra «stesso tipo» e «altro tipo», e nessun soggetto ha un piatto di classe tagliente.

### G3, nomi ed elenchi (`k9Names.audit.test.ts`)

- **Oggetti: scheda ↔ blocco statistiche.** `GearPanel` montato con i contenitori aperti e le carte di `WeaponsPanel`, contro le righe del testo copiato: ogni oggetto dello zaino sta nel blocco, ogni riga del blocco sta sulla scheda, le armi impugnate ci sono, l'ingombro è scritto uguale, le pile dicono il numero. Un contenitore portato compare due volte sulla scheda (riga e intestazione): conta una volta.
- Schede: `Q08-cinetista-body-of-air-L14` (21 oggetti, un contenitore, 3 pile, oggetti di ingombro L) e la stessa con due armi impugnate. Nel completo anche le fixture con più di 8 oggetti: **sono dieci con lo stesso inventario** (33 casi di K9E-01 = 11 × 3), quindi aggiungono soggetti, non varietà.
- **Nome dell'arma: carta ↔ attivazioni ↔ blocco.** Una scheda per arma specifica con rune di serie e attivazioni (Spellcutter, Callooh Callay, Aerekostes; altre quattro nel completo), in tre stati: di serie, con una runa in più, col nome salvato da una versione di prima. Nessuna differenza.
- Classi: «ingombro riga↔blocco» e «attivazioni↔blocco» sono **guardie** (stessa funzione dai due lati: `formatBulk`, `getRecomposedItemName`). A14 è presa proprio da una guardia. Le altre discriminano.

### G2, scelte d'arma e trasformazioni (`k9Invariants.audit.test.ts`, `k9InvariantsLib.ts`)

La parità non vede due lati sbagliati allo stesso modo, quindi qui i confronti sono **differenziali**: la stessa scheda con e senza. L'«impronta» di una carta è tutto tranne i nomi: attacco con le penalità multiple, danno per tipo, tratti, distintivi, critico, portata, vista del tiro (e del lancio) con le spunte offerte. Le carte si confrontano per **voce dello zaino** (`instanceId`). Nessun risolutore delle scelte fa da oracolo.

**Due cose separate:** `saves` è ciò che l'app salva (voce o identificativo di catalogo) e serve solo ad abbinare una voce offerta alle voci dello zaino; `unit` è ciò che indica la **regola** (`voce` o `tipo`), con la frase del testo, e da lì soltanto viene l'atteso.

**Registro** (zaino di prova: Spada Lunga `a` e `b`, Pugnale `c`, Arco Corto `d`; l'Esemplare ha anche la Mazza `e`):

| scelta | unità | frase che la dice | ammesse (scritte a mano) | l'app salva | voci lette da |
|---|---|---|---|---|---|
| Inventore, Potenziamento Offensivo | voce | «your melee Strikes with one weapon you choose during daily preparations» | a, b, c (mischia) | voce | finestra montata |
| Arma Distintiva | voce | «Pick a weapon and give it a name… If your signature weapon is destroyed… saturating a new weapon» | nessun vincolo | voce | `getChoiceOptions` |
| Armi Aristocratiche, prima arma (Guerriero: critico) | **tipo** | «You have familiarity with either one martial weapon of your choice» | a, b, d (marziali, senza casata) | voce | `getChoiceOptions` |
| Armi Aristocratiche, prima arma (Mago: familiarità) | **tipo** | come sopra | a, b, d | voce | `getChoiceOptions` |
| Spada esercitata dei Tengu | voce: decisione del coordinatore 2026-11-28 (in your possession… until you practice with a different sword; Foundry item:id) | «practice with a weapon from the sword group that's in your possession… until you practice with a different sword» | a, b (gruppo spade) | voce | `listFeatDailyPicks` |
| Esemplare, arma dell'ikon (Margine del Tumulo) | voce | «Ikons are items or bodily features intrinsically linked to you» | a, b, c (mischia, tagliente o perforante) | catalogo | finestra montata |
| Campione, Armamento Benedetto | voce | «Select one weapon or handwraps of mighty blows… change the spirit to inhabit a different armament» | nessun vincolo fra le armi | catalogo | finestra montata |

- Fonti delle frasi: la description completa nei dati. Sui manuali .txt: la spada dei Tengu è in Player Core 2, il Potenziamento Offensivo in Guns & Gears; **Armi Aristocratiche non l'ho trovata nei .txt**, vale la description.
- Per ogni scelta, su ogni voce offerta: le voci sono distinte; sono **ammesse** (solo dove c'è un vincolo; il test fallisce se lo zaino di prova non ha un'arma non ammessa); l'effetto arriva davvero; l'effetto sta **dove dice la regola** (una voce sola, oppure tutte e sole le armi del tipo scelto).
- Per i **talenti** il registro è controllato da un test: le scelte che il codice legge come «un oggetto dello zaino» sono Arma Distintiva e le due di Armi Aristocratiche (la seconda non ha una riga sua: stesso meccanismo, voci che dipendono dalla prima). I campi che non vengono da un talento **non si possono contare così**: vengono dalla lettura del codice.
- Fuori, col motivo (`NOT_AN_OBJECT`): le scelte `ownedWeapons` e i gruppi o tipi d'arma, l'innovazione d'arma (è un segno sulla voce).
- Per l'Esemplare il confronto di partenza è l'ikon legato a un'arma che non c'è: senza legame l'app offre le spunte dell'ikon su ogni Colpo.
- **Trasformazioni**, con la scelta fatta, ognuna dopo salvataggio, rilettura (`migrateCharacter`) e ricalcolo: nome salvato in italiano, nome di una versione di prima, nome scelto a mano, runa di proprietà senza effetti sui numeri (col nome riscritto), seconda copia riposta, seconda copia impugnata, lingua. L'audit controlla che la trasformazione ci sia davvero e che l'Ingombrato non cambi. La **copia aggiunta** riceve la scelta solo se la regola lo dice: per un tipo deve essere come la voce scelta, per una voce come una copia su una scheda senza scelta.
- **Tendine:** quelle montate dicono il nome italiano; quella dell'Inventore tiene la scelta dopo una runa; in inglese nessuna mostra il nome italiano salvato.

## Prove di rosso

Ogni difetto reintrodotto con una modifica temporanea dell'app (Edit), un lancio del file che lo deve vedere, poi annullata. Dopo l'ultima: `git status` vuoto.

| riga | modifica temporanea | rosso | su |
|---|---|---|---|
| A8, pannello | `WeaponsPanel`: `damageType` con il testo grezzo | 12: consegnato 4, tiro 4, etichetta 4 | `50b9bc8d5` |
| A8, carta | `damageBreakdown.ts`: testo grezzo | 34 «carta mostra il tipo atteso» (`2d6+1 tagliente +3 slashing`) | `50b9bc8d5` |
| A8, extra | `strikeDamageSources.ts`: testo grezzo | 34 «extra dello stesso tipo nel totale» | `50b9bc8d5` |
| A8, parti | `pf2e-math.ts`: testo grezzo | **resta verde** (vedi G4) | `30810b184` |
| A10 | `armorBoostApplies` confronta il nome del Colpo col nome salvato | 13: nomi salvati e lingua (10), «dove dice la regola» (2), copia (1) | **`dcd46f5db`** |
| A24 | `armorBoostApplies` confronta l'identificativo di catalogo | 3: «dove dice la regola» (2), copia (1) | **`dcd46f5db`** |
| A25 | tolto il filtro «da mischia» dalle voci | 2: «voci ammesse» e «riceve l'effetto», tutte e due sull'Arco Corto | **`dcd46f5db`** |
| A11 | tendina: etichetta dal nome salvato e valore per nome | 8: «—» (2), voci in inglese (3), in italiano nell'interfaccia inglese (3) | **`dcd46f5db`** |
| A13 | `statBlock.ts`: `slice(0, 10)` | 23: 22 oggetti mancanti e le armi impugnate | `50b9bc8d5` |
| A13, armi | `statBlock.ts`: senza le armi impugnate | «le armi impugnate sono nel blocco» (2 contro 0), e il file dei nomi si ferma | `50b9bc8d5` |
| A14 | `statBlock.ts`: ingombro grezzo | 34 «ingombro riga↔blocco» (L contro 0.1) | `50b9bc8d5` |
| A15 | `getStrikeLine` senza `weaponRunesBeyondBase` | 18: carta↔blocco e carta↔attivazioni | `50b9bc8d5` |

Le prove di G2 sono state **rifatte** su `dcd46f5db` perché la libreria e i controlli sono cambiati. Quelle di G3 e G4 valgono: i loro file (`k9Names`, `k9Typed`, `k9Variants`, `k9ParityLib.ts`) non sono cambiati da `50b9bc8d5`.

### Prove al contrario (il difetto corretto per un momento nell'app)

Servono perché il ramo «tipo» e la coppia delle ammesse erano stati visti solo in fallimento.

| riga | correzione temporanea | esito |
|---|---|---|
| K9E-07 | familiarità (`weaponFamiliarity.ts`) e critico (`aristocraticArms.ts`) abbinati per tipo | **K9E-07 superata** (0 casi), 0 differenze non classificate, gli altri conteggi invariati |
| K9E-06 | tendina dell'ikon filtrata (mischia, tagliente o perforante) | **K9E-06 superata**, 0 differenze non classificate; **K9E-05 scende da 5 a 3** (due voci in meno con il nome inglese): il cricchetto chiede di aggiornare il numero |

**Errori miei trovati strada facendo, corretti prima delle prove qui sopra:** la prima versione di G4 leggeva in italiano e non vedeva i lettori della carta; la seconda accettava «slashing» scritto dal +3 accanto a un tipo rimasto grezzo; il soggetto di Arma Distintiva era di 4° livello per un talento di 5°; la prima versione di G2 trattava ogni scelta come «voce» e non aveva la coppia delle ammesse (rilievi della revisione).

## Numeri

| famiglia | normale: confronti (che discriminano) | completo |
|---|---|---|
| G4 `typed` | 154 (91) | 460 (277) |
| G3 `names` | 163 (112) | 775 (532) |
| G2 `invariants` | 305 (305) | uguale (non ha un campione) |

Le altre coppie delle tre famiglie sono guardie; nessuna identità. I numeri delle sei famiglie di K9 già esistenti e i loro `KNOWN_CASES` non sono cambiati.

## Durata

- **Tutto K9 in modalità normale, estensioni comprese: 133 s** (9 file, 70 test, `maxForks=2`), con un'altra sessione che lanciava test sul PC; in giri precedenti 96-129 s. Sotto i 3 minuti.
- Tempo dei test per file in quel giro: Invariants 58 s, Strikes 38 s, Stats 20 s, Typed 13 s, Shield 9 s, Spells 8 s, Impulses 6 s, Names 2 s, ParityLib 1 s.
- `AUDIT_FULL=1`: **317 s** (Strikes 235 s, Stats 161 s, Invariants 62 s, Typed 32 s).
- Niente va in `test:guardie`.

Comando:

```powershell
npx vitest run --config vitest.audit.config.ts src/audit/k9 --poolOptions.forks.maxForks=2 --poolOptions.forks.minForks=1
```

## Verifiche finali

Tutte rifatte sul codice finale `dcd46f5db`, con unita `origin/lavoro/migliorie-6` (`b53ea55d7`, solo documenti); dopo c'è solo questo report. Un comando alla volta.

- K9 in modalità normale: 9 file, 70 test verdi;
- K9 con `AUDIT_FULL=1`: 9 file, 70 test verdi;
- **un solo worker** (`singleFork`) con K9, K10, `testoIt` e `testoItLib`: 12 file verdi, 144 test passati e 3 saltati, 396 s;
- test:guardie: esito verde. Corsa principale 63 file, 3.694 test passati e 11 saltati; corsa audit 10 file, 132 test; isolati 1 file, 2 test;
- `obsidianEsporta.audit.test.ts` (pool predefinito): 40 test verdi; `obsidian:esporta` su un vault temporaneo: 398 file, 0 avvisi;
- `npm run lint`: 0 errori, 62 avvisi (il limite è 62);
- tipi dei file K9, del test dell'esportazione e di `scripts/obsidian` (configurazione temporanea fuori dal repo): 0 righe di errore in quei file; restano errori in file dell'app che la configurazione si porta dietro (`tsc -b` non ne ha);
- `check:delegato` (senza `--audit`, contro `origin/lavoro/migliorie-6`, con `scripts/obsidian/*` e il test dell'esportazione fra i file consentiti): **VERDE** — area, residui, sezioni di consegna, chiavi i18n, `src/data/pf2e/` intatto, `tsc -b` 0 errori, eslint 0 problemi sui 9 file cambiati, fixture QA. Nessun test «vicino» ai file cambiati.

## File

- `src/audit/k9Typed.audit.test.ts`, `k9Names.audit.test.ts`, `k9Invariants.audit.test.ts`, `k9InvariantsLib.ts`, `k9Ext.known.ts` (nuovi).
- `src/audit/k9Variants.ts` (varianti del tipo scritto a mano), `k9ParityLib.ts` (tre famiglie in più), `k9ParityLib.audit.test.ts` (chiavi degli elenchi).
- `scripts/obsidian/fonti.mjs`, `esporta.mjs`, `fonti.d.mts`, `src/audit/obsidianEsporta.audit.test.ts` (vedi «Esportazione verso Obsidian»).
- `docs/lezioni/test-tipi-lint.md` (una riga).

## Seguiti per le correzioni

- **K9E-07:** `src/utils/designatedArms.test.ts` si aspetta il comportamento per singola arma («la copia non designata no», per attacco, critico e danno): va cambiato **insieme** alla correzione. Non l'ho toccato. Lo stesso file si aspetta per voce la spada dei Tengu: quella parte resta com'è (decisione qui sopra). Anche `docs/report/lotto-d8-designata.md` descrive la scelta superata.
- **K9E-02:** la correzione deve tenere Stelle Gemelle.
- **K9E-06 e K9E-05 sono legate:** filtrando la tendina dell'ikon spariscono anche due voci con il nome inglese (prova al contrario: K9E-05 da 5 a 3). Chi corregge K9E-06 aggiorna **nella stessa modifica** `EXT_KNOWN_CASES` di K9E-05, altrimenti il cricchetto resta rosso.

## Limiti

- Solo layout desktop.
- G2: un livello per soggetto; non prova il Potenziamento Persistente né le armi da lancio nella tendina; di Armi Aristocratiche solo la prima arma e senza casata (le liste delle casate e la seconda scelta no); Armamento Benedetto con la prima runa offerta; le bende dei colpi potenti non sono fra le voci provate; fra gli ikon d'arma solo il Margine del Tumulo.
- Le ammissioni sono scritte a mano per questo zaino di prova: provano che cosa viene offerto fra queste cinque armi, non ogni arma del catalogo.
- G3: il blocco è in inglese, quindi la scheda si legge in inglese; monete, condizioni e incantesimi non si confrontano.
- L'abbinamento fra righe dello zaino e righe del blocco è per nome (identico, poi contenuto: lo zaino scrive le armi senza rune).

## Checklist

1. Test rosso prima del fix: n.a. (nessun fix); la sensibilità è nelle «Prove di rosso».
2. Stringhe in due lingue: n.a. (nessuna stringa dell'app).
3. Nomi inglesi nell'interfaccia: n.a. (l'audit li segnala: K9E-04, K9E-05).
4. Slug e `_id`: le carte e le scelte si confrontano per voce dello zaino, non per nome.
5. Livello: n.a. per l'app; i soggetti sono al livello del talento o oltre.
6. Righe inerti nel pannello situazionale: n.a.
7. Dati calcolati salvati nell'inventario: n.a.
8. Desktop e mobile: solo desktop, dichiarato nei limiti.
9. Doppia applicazione: è uno degli oggetti dell'audit (dove dice la regola, copia aggiunta).
10. Il report dice quello che fa il codice: sì, numeri dall'ultimo giro.
11. Regola dal manuale: unità e ammissioni dalla description completa; manuali .txt per Tengu e Potenziamento Offensivo (vedi sopra).
12. Advisor: sì.
13. Estensione ad altri oggetti: il registro delle scelte; per i talenti è controllato da un test.
14. Test di tutta l'area: n.a. (nessun codice dell'app toccato); tutti i file K9 e i controlli sotto.
15. Tutte le strade dello stesso dato: quelle elencate; le tre scritture del nome in `WeaponsPanel` no (vedi C15).
16. Collisioni: i file nuovi usano `vi.mock` di `@3d-dice/dice-box` e svuotano `document.body`; provato il giro in un solo worker.

## Test visti rossi prima del fix

Nessun fix. Rossi visti con il bug reintrodotto: il test «ogni differenza è in k9Ext.known.ts…» di `k9Typed` (A8, tre lettori), `k9Invariants` (A10, A11, A24, A25) e `k9Names` (A13, A14, A15). Lo stesso test, visto rosso per riga superata, nelle due prove al contrario.

## Da ricontrollare nel browser

- Esemplare con due Spade Lunghe e un ikon d'arma legato: quante carte hanno il danno spirituale (K9E-02); la tendina con un arco e una mazza (K9E-06).
- Campione con Armamento Benedetto e due Spade Lunghe: tendina e carte (K9E-03).
- Armi Aristocratiche con due copie della stessa arma: Mago (attacco) e Guerriero (critico) (K9E-07).
- Menu della scheda, «Copia blocco statistiche» con delle pile (K9E-01).
- Tendine dell'Armamento Benedetto e dell'ikon in italiano e in inglese (K9E-04, K9E-05).

## Non verificato

- `npm run audit:effects` completo, suite completa, `test:isolated`, build, CI, browser.
- La prova di `pf2e-math.ts` per A8.
- I campi delle scelte che non vengono da un talento: l'elenco non è chiuso da un test.
- Le liste delle casate di Armi Aristocratiche.

## Advisor

1. Prima di scrivere: confronti differenziali per G2 e registro chiuso delle scelte; atteso di G4 scritto a mano; coppie dichiarate con onestà; prove di rosso per ultime sul codice finale.
2. A lavoro committato: tre coppie di G4 dichiarate «discrimina» mai viste rosse; verdetto su C15; Stelle Gemelle; armi impugnate nel blocco; registro e chiavi degli elenchi controllati; durate per file.
3. A PR aperta: controllare l'esportatore di Obsidian, verificare l'effetto sull'Arco Corto, correggere la frase sulla runa di K9E-03.
4. Dopo l'esportazione: allineare il report all'unione della base, controllare i tipi del test dell'esportazione.
5. Prima delle correzioni della revisione: separare ciò che l'app salva dall'unità della regola; Tengu per voce e in cima alle decisioni; un soggetto dove la familiarità si vede; ammissioni come elenchi di voci scritti a mano e un'arma contundente; prove di G2 rifatte e prove al contrario; zone dalla tabella dell'inventario; non toccare i test dell'app.
6. A report committato: niente di bloccante; aggiunta la nota sul legame fra K9E-05 e K9E-06.

Lezione nuova: `docs/lezioni/test-tipi-lint.md` — negli audit su valori scritti dal giocatore, leggere in inglese o il valore grezzo, escludere la parola scritta a mano e provare il rosso un lettore alla volta.

## Revisione di #352

0 alte, 1 media, 1 bassa (riferito dal coordinatore). **Media:** Armi Aristocratiche trattata per voce; ora ogni scelta dichiara la sua unità e il comportamento dell'app è K9E-07. **Bassa:** mancava il controllo delle voci ammesse; ora c'è, copre anche A25, e l'arco del Margine del Tumulo è K9E-06.

## Esportazione verso Obsidian

- `scripts/obsidian/fonti.mjs`: `k9Ext.known.ts` sta sotto la nota «K9 parità», con lo schema di `k9Parity`. La zona è **per difetto**: K9E-01 «Equipaggiamento e oggetti»; K9E-02, 03 e 06 «Privilegi e sistemi di classe»; K9E-04 e 05 «Testo italiano a schermo»; K9E-07, talento d'archetipo, «Talenti e archetipi» (zona 2 della tabella dell'inventario). Un difetto nuovo senza zona ferma l'esportazione. I numeri della nota sommano i due elenchi.
- `esporta.mjs` e `fonti.d.mts`: un difetto può avere la sua PR (quelli dell'estensione puntano alla #352, quelli di parità restano sulla #338).
- `obsidianEsporta.audit.test.ts`: due test (le note dei difetti dell'estensione con casi, gravità e PR; somme ed errori dell'adattatore). Visto rosso togliendo il link per difetto da `esporta.mjs`.
- Prova su un vault temporaneo: nota «K9 parità» con 16 difetti, 176 casi nel completo e 86 nel normale. Il vault vero non è stato toccato.
- Cambiata anche la dicitura di «casi» della nota («confronti che non tornano (giro completo)»): rigenerando il vault cambia la riga «casi =» anche nelle nove note di parità già esistenti.
