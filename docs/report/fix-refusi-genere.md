# Dubbi e refusi rimasti dalla #622

## Esito
Correzioni fatte, controlli verdi. Branch `claude/fix-refusi-genere`, da `origin/lavoro/migliorie-6` (779a6e4c9, poi unita 2da3d57c9 senza conflitti). PR in bozza: https://github.com/Sacrifar/pathfinder-2e-app-ita/pull/627

## File e comportamento (solo testi italiani)

### Casi del brief
- **Succube** al femminile nelle due capacità rimaste al maschile (`creatures-bestiary-texts` lotto-1 «Rejection Vulnerability», lotto-2 «Seductive Presence»), compresi «ferirle» e «infliggerle».
- **Amalgama** maschile: `n1b-03` («un amalgama mostruoso»), `n2c-02`, `n4c-04` («sudici amalgami»), `n6a-03`, `equipment.it.json`, `spells.it.json` («bizzarro»), `feats.it.json`.
- **Geode** maschile: due descrizioni in `equipment.it.json`.
- **«una Cavaliere di Ozem»**: lasciato, Piereta è una donna (testo inglese: «she»).
- **Sostantivo esplicito** (`feats.it.json`): «il tuo incantesimo Guarigione o Danno», «del tuo incantesimo Guarigione», «al tuo talento Predizione Inquietante», «al tuo talento Imitazione dello Sguardo Pietrificante».
- «una bestia morta».
- **Refusi**: «salvezza» (8 in `translations.ts`; in «Amuleto» è «benefici ai tiri salvezza», perché «benefici di salvezza» si legge come *salvation*); «tiro salvezza su Riflessi» e «tiro salvezza base su Riflessi»; «rifiutò»; «Al livello 1 scegli…» (`AnimistModal`); «un Lampo della Tempesta».

### Casi gemelli trovati nelle stesse frasi
- `spells.it.json`: «abbatté», «lottò», «appiattì» (stesso refuso di «rifiutà»: erano scritti con «à»).
- `feats.it.json`: «Kukri Dissanguante» (era «kukri sanguinario»), nella frase del Lampo della Tempesta; è il nome dell'oggetto.
- `equipment-combat.it.json`: «alla dea appena ascesa» (nella frase di Piereta).

### Scansione (`glossario-vietati.json`)
- Nelle due regole di accordo: «succubo» e «i succubi»; «la/una geode», «un'amalgama», «sudice amalgame».
- Nuove: `refusi-noti` (elenco chiuso) e `tiro-salvezza-inglese`.
- `refusi-noti` si legge anche nei rami italiani dei ternari di lingua (le regole lì passano da 3 a 4).
- Senza guardia: «lampo di tempesta» (può essere un modo di dire) e «al tuo + nome femminile» (non sicuro). Whitelist invariata.

## Comandi eseguiti
- `glossarioVietati.test.ts` (`maxForks=2`) con le regole nuove e prima delle correzioni: rosso, 26 segnalazioni, tutti errori veri.
- Dopo le correzioni: `glossarioVietati`, `formeTestiIt`, `caratteriSospetti`, `creatureDescriptionsShared`, `nomiOggettiInDescrizione`, `feyTerminology` 81/81.
- Ricerca delle frasi vecchie in test, `scripts/` e fixture: solo i campioni vietati del test del glossario.
- test:guardie sullo stato unito con 2da3d57c9: tutto verde in 532 s.
- `check:delegato -- --base origin/lavoro/migliorie-6` (senza `--audit`): VERDE (`tsc -b` 0 errori, ESLint pulito, fixture QA, 5 file di test cambiati).

## Checklist
1. Test rosso prima del fix: sì.
2. Stringhe in entrambe le lingue: sono errori solo dell'italiano.
3. Nomi inglesi nell'interfaccia italiana: nessuno aggiunto.
4. Slug e `_id`: n.a.
5. Livello: n.a.
6. Righe inerti nel pannello situazionale: n.a.
7. Dati calcolati salvati nell'inventario: n.a.
8. Desktop e mobile: n.a. (stessi componenti, testo quasi uguale).
9. Doppia applicazione: n.a.
10. Il report dice quello che fa il codice: sì.
11. Regola dal manuale: n.a., è grammatica.
12. Advisor: sì.
13. Estensione ad altri oggetti: sì, cercate tutte le occorrenze di ogni caso.
14. Test di tutta l'area: sì.
15. Tutte le strade dello stesso dato: sì.
16. Collisioni e doppioni: nessuna chiave cambiata.

## Test visti rossi prima del fix
- `glossarioVietati.test.ts` › «nessun termine vietato fuori dalla whitelist» e «accordi di genere e refusi nei rami italiani dei ternari di lingua».

## Misure CSS
Nessun CSS toccato.

## Da ricontrollare nel browser
Lingua IT, 1440 e 375:
- fixture `Q15-animista-forest-heart-L16`, finestra dell'Animista, linguetta della pratica: «Al livello 1 scegli una pratica animica»;
- area GM, catalogo delle creature, Succubus: «Presenza seducente» e vulnerabilità al rifiuto tutte al femminile.

## Non verificato
Suite completa, audit degli effetti, build, resa nel browser.
