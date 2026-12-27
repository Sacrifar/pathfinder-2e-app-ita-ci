# Lotto 2J «dettaglio, nomi e testi» (ondata 2, giro 3)

## Esito
Chiuso: tutte le 215 righe di T08 e T09 sono uscite da `testoIt.known.ts`; `testoIt` completo verde, senza difetti nuovi. Branch `claude/fix-2j-dettaglio` da `origin/lavoro/migliorie-6` `46b8a0b72` (la base ha poi solo un commit di `HANDOFF.md`). Nessun subagente.

## File e comportamento
`DetailModal.tsx` non è toccato: le righe che l'audit gli attribuisce nascono nei modali montati dentro.

- Nomi di incantesimo (circa 110 righe, tutti già tradotti nell'app): nuovi `localizeSpellName(s)` in `utils/spellText.ts`, usati da `PsychicModal`, `PsychicArchetypeModal`, `MagusModal`.
- `PsychicModal`: la descrizione della mente conscia usava `description` anche in italiano; durata della psiche, «Livello N», «Resistenza +N».
- `ClericModal`, `clericReminders.ts`: «Fonte Divina», «Fonte Versatile», «Plasmaggio», «di stato»; l'epiteto della divinità passa da `getDeityText` (come in `DeityBrowser`), quindi «Il Fiore dell'Alba».
- `battleFormTab.ts`: i tipi di drago con i nomi di `DRAGON_TYPES`; «Verme delle Caverne».
- `monkWeapons.ts` (tipo di danno), `MonkModal` (gittata dell'arco in metri), `it.ts` `monk.dexCap` «Limite Des»; descrizioni di posizioni in `feats.it.json` con i tratti in italiano.
- `InventorModal`: nomi degli attacchi, tratti, abilità, sensi, stadio e «(magico)» del costrutto; «Automazione Completa».
- `BarbarianModal` (resistenze con `localizeDefenseType`, «PF temporanei»), `barbarianTotems.ts`.
- `EsotericPolymathModal`: descrizione degli incantesimi in italiano; «→Manuale».
- `ThaumaturgeArchetypeModal`: tipo di implemento, abilità, «Riserva di Esoterica», paragrafo dell'Esoterica (corretto anche «Ghiacci» → «Spendi»).
- `MagusModal`: «Incantesimo del Confluire». Scuola del Controllo Quantico (due file di dati): «il Desiderio di Quantium».
- `ThaumaturgeModal`, `ChampionModal` (tratti), `DruidModal`, `GuardianModal`, `ExemplarModal`, `WerecreatureArchetypeModal`, `animistApparitions.ts`, chiavi di `it.ts`.
- `spellDamageLocalizeScan.test.ts`: eccezione «non-incantesimo» per il danno delle armi da monaco.

### Nomi nuovi (approvati dall'utente 2026-11-30, in `GLOSSARIO-IT.md`)
Squarciare il Velo; Lama / Spunzone; Riserva di Esoterica; Schianto / Lanciatore; il Desiderio di Quantium; Velenoso. «incantesimo del Confluire» e «il Fiore dell'Alba» erano già in uso. «Compagno Paragon» e «Via del Triggerbrand» restano così.

## Chiavi: prima → dopo
`testoIt.known.ts`: 219 righe tolte a mano (le 215 di T08/T09 e 4 righe «glossario» gemelle delle stesse frasi: «Abbattere…», «Recupero eroico…», «ritorni a # HP», «Temporanei HP»). Righe del lotto rimaste: 0. Le 4 di T08 `ARCANE`…`PRIMAL` le aveva già tolte 2I.

### Modifiche sotto `src/audit`
- `testoIt.known.ts`: solo righe tolte.
- `testoIt.eccezioni.ts`: titoli dei manuali delle scuole e del racket; nomi propri «Hold» e «Sun-»; «Compagno Paragon» e «Compagno costrutto (paragon)»; parola «triggerbrand».
- `testoIt.audit.test.ts`: soglia di sanità da `> 200` a `> 100` (il campione ora vede 140 righe note).

## Cambi visibili in inglese
- Costrutto: «(magic)» ora è «(magical)».
- Armi da monaco: i tratti con distanza passano da `strikeTraitText`.
- Polimata esoterico: la descrizione parte dal testo grezzo (stesso percorso degli altri dettagli).

## Comandi eseguiti (con risultato)
- `testoIt` completo (`AUDIT_FULL=1`), a nomi applicati e righe tolte: 12 verdi, 1 saltato. Confronto con l'elenco noto: 0 nuovi, 0 righe sparite, 0 conteggi cambiati.
- `testoItEn` completo: 8 verdi. Eseguito **prima** delle correzioni «Dannosa», stadio del costrutto e nomi approvati, tutte su rami solo italiani; non rilanciato.
- `npm run audit:effects`: 64 file, 693 verdi, 5 saltati.
- test:guardie: verde (63 + 12 + 1 file). `situationalNoChange`: verde.
- `lotto2jDettaglio.dom.test.tsx`: 20 verdi. 82 file di test delle aree toccate (prima dei nomi): 81 verdi, il rosso era la scansione del danno, poi corretta.
- `tsc -b`: nel giro finale 1 errore di tipo nel test del lotto, corretto; rilanciato, 0 errori.
- `check:delegato --base origin/lavoro/migliorie-6` (senza `--audit`): VERDE. `eslint`: 0 errori sui file del diff, 3 avvisi (`capitalizeFirst` non usato).

Altri lettori controllati: `formatWeaponDamage` del Monaco (solo `MonkModal`), `getBattleFormChoiceOptionLabel` (`BattleFormTab`, `DruidModal`), `getClericFeatReminders` (`ClericModal`), `abilityIt` degli istinti (`BarbarianModal`), epiteto della divinità (`DeityBrowser` lo traduceva già), nomi degli attacchi del costrutto (`calculateConstructStats` fuori dai test lo chiama solo `InventorModal`; la chiave resta inglese).

Stesso termine altrove: cercati «Pierce Veil», «Pool Esoterica»/«Esoterica Pool», «incantesimo conflux», «Wish di Quantium» in tutto `src` (esclusi dati Foundry, generati e test): restano solo i rami inglesi di `ThaumaturgeArchetypeModal`.

Lezione nuova: nessuna.
Candidato hook: `npx vitest` in un worktree senza `node_modules` (parte un vitest in cache, «Unknown option --poolOptions») → `npm install` e `npm run generate:pf2e-data` prima. Già in `docs/lezioni` (dev-server-browser, test-tipi-lint).

## Checklist
1. Test rosso prima del fix: sì.
2. Stringhe in entrambe le lingue: sì; nessuna chiave nuova.
3. Nomi inglesi nell'interfaccia italiana: restano solo quelli voluti («Paragon», «Triggerbrand», titoli dei manuali).
4. Slug e `_id`: n.a., nessun rilevatore nuovo.
5. Livello: n.a., solo testo.
6. Righe inerti nel pannello situazionale: n.a.
7. Dati calcolati nell'inventario: n.a.
8. Desktop e mobile: i modali sono gli stessi per le due schede; non provato nel browser.
9. Doppia applicazione: n.a.
10. Il report dice quello che fa il codice: sì.
11. Regola dal manuale: n.a., nessuna regola cambiata.
12. Advisor: sì, vedi sotto.
13. Estensione ad altri oggetti: n.a.
14. Test di tutta l'area: sì (82 file, più guardie e audit).
15. Tutte le strade dello stesso dato: vedi «Altri lettori controllati».
16. Collisioni e doppioni: sì; chiavi React invariate.

## Da ricontrollare nel browser
A 1440 e 375 px: Psichico (mente conscia, incantesimi concessi, stato della psiche); Magus (studio, «Incantesimo del Confluire»); Chierico (epiteto, scheda Fonte); Inventore con costrutto (carta: attacchi, tratti, sensi, stadio); Monaco con armi monastiche avanzate (danno e «Gittata 30 m / 90 m»: la riga non deve allargare la carta); Dedizione del Taumaturgo (scheda Esoterica); Druido (tendina del tipo di drago); Barbaro (resistenze); Polimata esoterico (descrizioni); Guardiano (titoli).

## Non verificato
- Nessuna prova nel browser; `lingua-layout-noti.json` e `flussi-noti.json` non toccati.
- `testoItEn` non rilanciato dopo le ultime correzioni (solo italiane).
- Altre descrizioni di posizioni in `feats.it.json` che l'audit non visita possono avere ancora tratti in inglese.
- Nel testo dell'Esoterica (Dedizione del Taumaturgo) la meccanica descritta («spendi un'esoterica per le azioni dell'implemento») mi sembra dubbia rispetto al manuale: ho solo tradotto, allineando all'inglese; fuori dal lotto.

## Seguito della revisione (#391: 1 media, 1 bassa)
- MEDIA: unito `origin/claude/fix-2h-righe` (`641af49f5`, #388): da soli i due lotti, uniti, facevano scattare la soglia di sanità. Conflitti risolti in `testoIt.audit.test.ts` (soglia `> 60`; il campione vede 75 righe note, non 77) e in `testoIt.eccezioni.ts` (tenute `dimenio`, `rannicchiarsi`, `triggerbrand`). Il diff della PR contiene quindi anche i file di 2H.
- BASSA: `gunslinger.deedsTableNote` usa «gesta» (glossario) e «quelle che la tua Via concede».
- Sullo stato unito: `testoIt` completo 12 verdi e 1 saltato (0 nuovi, 0 righe sparite, 0 conteggi cambiati); `testoItEn` completo 8 verdi; `testoIt` a campione 10 verdi e 3 saltati; test:guardie verde (63 + 12 + 1 file); `check:delegato` (senza `--audit`) VERDE, `tsc -b` 0, eslint 0 problemi su 42 file. `audit:effects` intero non rilanciato dopo l'unione.

## Decisioni richieste
Nessuna.

## Test visti rossi prima del fix
`src/components/desktop/lotto2jDettaglio.dom.test.tsx`:
- Primo giro, sorgenti della base: 17 rosse su 18 (la gittata dell'arco rivista rossa a parte sul vecchio `MonkModal`). «in inglese i nomi restano inglesi» è verde anche sulla base: controlla che l'inglese non cambi.
- Nomi approvati, sorgenti dei 4 modali al commit precedente: 4 rosse su 20 («Magus › … del confluire», «Chierico › l'epiteto della divinità», «Inventore › il compagno costrutto…», «Altri modali › Dedizione del Taumaturgo: riserva e azioni…»).
- «Schianto»: con `InventorModal` al commit precedente la prova «Inventore › il compagno costrutto…» è rossa (`to match /Schianto [+-]\d/`).
- «il Desiderio di Quantium»: nessun test suo; la prova è la riga nota «Sei un architetto…», che con il testo nuovo l'audit completo non vede più (riga tolta, nessun difetto nuovo).
- «Lanciatore»: nessun test (compare solo con la modifica Lanciaproiettili); è la stessa mappa di «Schianto».

## Advisor
Consultazioni fatte durante il lotto: la prima sul metodo (mappare le righe dall'uscita dell'audit, correggere per schema, righe «glossario» gemelle, soglia); una a lavoro committato ha trovato la correzione «Dannosa» non applicata, lo stadio del costrutto, prove mancanti e controlli non lanciati. L'ultima è a consegna pronta.

## Misure CSS
Nessun CSS toccato.
