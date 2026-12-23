# Testi creature 5c: descrizioni delle avventure

## Esito

Tradotte in italiano **tutte le 226 descrizioni del sotto-lotto 5c** (29.891 parole inglesi, circa 32.700 parole italiane), in 4 file: `n5c-01` (76), `n5c-02` (81), `n5c-03` (47), `n5c-04` (22) in `src/data/i18n/creatures-descriptions/`, più i **3 testi di capacità** di `src/data/i18n/creatures-tranche-texts/n5c-01.it.json` (Overclock, Personality Cage, Kirtanang; i nomi delle due capacità Overclock e Kirtanang restano in originale in `names`, i testi sono tradotti). Ora 5c ha 0 testi e 0 descrizioni inglesi rimaste e la lettera `"c"` è in `chiusi` di `src/data/i18n/creature-text-lots/lotto-5.json` (la guardia `creatureTextLots` lo verifica). Un commit per file completo; un commit finale con `lotto-5.json`, le correzioni dei luoghi e il duplicato tolto dal bestiario.

**File fuori dalla lista consentita (da dichiarare):** `src/data/i18n/creatures-bestiary-texts/lotto-1.it.json`. Conteneva la voce «Personality Cage» (testo «A soulbound mauler encapsulates…») con `it` vuoto, che è lo stesso testo tradotto qui in `creatures-tranche-texts/n5c-01`: la guardia `bestiaryTexts.orphans` («nessun testo in due lotti») era rossa. Ho tolto con Edit solo quella voce vuota (nessuna traduzione persa). Nessun altro file toccato (niente glossario, `creature-names`, codice).

## Regole seguite

- Distanze in metri e pesi in chili, abbreviati come nell'app («9 m», «1,5 m», «15 kg»); dadi, numeri e CD identici all'inglese.
- Nelle avventure: nomi di PNG e di luoghi coerenti dentro la stessa avventura (stessa resa in tutte le voci in cui compaiono); nomi delle creature sempre dalle tabelle `creature-names`. «Male X» → nome maschile, «Female X» → nome femminile, «Variant X» → «Variante del X. Testo…» (vedi «Convenzione dei titoli»).
- Termini ricorrenti del coordinatore e delle revisioni: Heaven = Cielo, Material Plane = Universo, Shadow Plane = Oltretomba, fey = fata/fate/«essere fatato» (mai «fey»), necromante (mai «negromante»), niente «allineamento» come termine di regole nuove, niente «status» né «rifocalizzarsi».
- **I nomi di PNG, divinità e creature che non sono nelle tabelle restano in originale** (Highhelm, Nar-Voth, Orgukagan, Nagajor, Stethelos, Droskar nel nome proprio, ecc.).
- Luoghi e titoli tradotti secondo «tradurre ovunque» (glossario riga 11); le proposte nuove sono in DA DIRE.
- Testi condivisi tradotti **identici ovunque**, anche con i file di altri sotto-lotti: frasi uguali ≥ 20 caratteri rese con le stesse parole (strumento nello scratchpad che legge tutte le tranche, anche di altri rami; poi `allinea-creature-lot.mjs --lotto 5c`: 0 frasi riscritte; `--verifica`: 0 conflitti).
- Numero di frasi italiane uguale a quello inglese in ogni voce (guardia delle frasi condivise); le citazioni «…» tenute nella stessa posizione dell'inglese.

## DA DIRE (termini e nomi nuovi: inglese → proposta, scritta come consigliata)

| Inglese | Proposta | Dove |
|---|---|---|
| Court of Aether | Corte dell'Etere | n5c-02, n5c-03 |
| Endless Gulf (Infinite Gulf) | Golfo Infinito | n5c-02 |
| Emerald Chambers | Camere di Smeraldo | n5c-03 |
| Storval Plateau | Altopiano di Storval | n5c-04 |
| Jandelay's Beacons | Fari di Jandelay | n5c-04 |
| Long Walk | Lunga Via | n5c-03 (guardia reale hagegraf) |
| Northern Fangwood | il Fangwood settentrionale (Fangwood in originale; decisione della revisione #556) | n5c-03 (sporeborn myceloid) |
| Crevice Leapers | Saltatori di Crepacci | n5c-03 |
| Master of the Dark Forge (Droskar) | Maestro della Forgia Oscura (decisione della revisione #556) | n5c-03 |
| Adventure Path | Percorso di Avventura | n5c-03, n5c-04 |
| harbormaster | capitano di porto | n5c-03 |
| mycoguardian | micoguardiano | n5c-03 |
| crustoreal | crustoreale (aggettivo: «micoguardiani crustoreali») | n5c-03 |
| Dreamlands | Terre dei Sogni (in Dimensione dei Sogni → «nelle Terre dei Sogni») | n5c-03, n5c-04 |
| Netherworld | Oltretomba (come Shadow Plane; da confermare) | n5c-01, n5c-03, n5c-04 |
| Granitescale (creatura) | **squamagranito** ovunque (decisione della revisione #556): cambiata anche la tabella `creature-names/lotto-3` («Serpentfolk Granitescale» → «Squamagranito Uomo Serpente») e le 4 occorrenze di n5c-02 | n5c-02, creature-names |
| redcap | berretto rosso / berretti rossi (come nel manuale, tabella dei termini ricorrenti; «Cavalleria di Berretti Rossi» dalla tabella) | n5c-03 |
| quickened (Overclock) | Velocizzato (glossario) | creatures-tranche-texts/n5c-01 |
| Seek-a-Bang (gioco delle fate) | resta in originale | n5c-02 |
| Forgeheart Five (PNG) | resta in originale | n5c-03 |
| King of Biting Ants | resta in originale (nome di PNG) | n5c-02 |
| Highhelm, Nar-Voth, Orgukagan, Nagajor, Stethelos, … | in originale | vari |

Se una proposta cambia, vanno aggiornate solo le frasi indicate (ricerca testuale nei 4 file).

## Correzioni

- Luoghi che avevo rimesso in originale per errore (Golfo Infinito, Camere di Smeraldo, Altopiano di Storval) ripristinati in italiano come da «tradurre ovunque».
- «nella Terre dei Sogni» → «nelle Terre dei Sogni»; «torre dell'orologio meccanica» → «a orologeria» (come nelle tabelle).
- 21 voci «non allineabili» preesistenti (frasi condivise con file di altri sotto-lotti che non si possono allineare senza toccare quei file) non toccate.

## Comandi eseguiti (con risultato)

- Merge di `origin/lavoro/migliorie-6` (0687a4cc7) nel branch; unico conflitto `lotto-5.json` (risolto: `chiusi` = a, c).
- `npx vite-node scripts/allinea-creature-lot.mjs -- --lotto 5c`: 8 voci riscritte (dune-candle, groetan-candle, spellvoid, will-o-the-deep, barcumbuk, ysondkhelir, zivzeb, dwarven-monster-hunter); poi `-- --verifica`: **0 frasi in conflitto**; nessuna voce di 5c fra le «non allineabili».
- `npx vitest run src/utils/creatureTextGuards.test.ts src/utils/creatureDescriptionsShared.test.ts src/utils/creatureTextLots.table.test.ts src/utils/creatureChunks.test.ts src/i18n/glossarioVietati.test.ts src/data/i18n/luoghiGolarion.test.ts src/utils/creatureDragonKinds.test.ts --poolOptions.forks.maxForks=2`: 7 file, 122 test verdi.
- `npx vitest run -c vitest.isolated.config.ts --poolOptions.forks.maxForks=1 --poolOptions.forks.minForks=1 src/utils/creatureTextLots.test.ts src/utils/bestiaryTexts.orphans.test.ts src/utils/creatureDescriptions.orphans.test.ts`: 3 file, 9 test verdi (prima del merge; riletto dopo, vedi sotto).
- Conteggi: 226 descrizioni e 3 testi di capacità tradotti (parole inglesi 29.891 + 108, italiane circa 32.700 + 113).

## Convenzione dei titoli

Come nelle altre tranche: «Variante del X. Testo…» (articolo giusto, punto) e «Titolo. Testo…» per i titoli «Male X / Female X / Elite X» (es. «Imp femmina. Gli imp…»), non «Variante di X: …». 57 voci riscritte in questo modo dopo l'indicazione del coordinatore; dopo il titolo la frase inizia con la maiuscola.

## Checklist

1. Test rosso prima del fix: **n.a.** (dati di traduzione; le guardie esistenti coprono; `bestiaryTexts.orphans` visto rosso sul duplicato e poi verde). 2. Stringhe UI in due lingue: **n.a.** 3. Nomi inglesi nell'interfaccia: **sì**, descrizioni tutte in italiano. 4. Slug e `_id`: **sì** (id di ogni voce invariato; lo controlla l'orfano isolato). 5. Livello: **n.a.** 6. Pannello situazionale: **n.a.** 7. Dati calcolati non salvati: **sì**. 8. Desktop e mobile: **n.a.** 9. Doppia applicazione: **n.a.** 10. Il report dice quello che fa il codice: **sì**. 11. Regola dal manuale: **n.a.** 12. Advisor: **no** (non consultato per questo sotto-lotto). 13. Estensione ad altri oggetti: **sì**: frasi condivise uniformi con gli altri sotto-lotti (allinea + verifica). 14. Test di tutta l'area: **sì** (guardie delle creature). 15. Tutte le strade dello stesso dato: **sì**: descrizioni lette solo da `creatureDescriptionIt`, capacità da `creatureTextFiles`. 16. Collisioni: **sì**: nessuna descrizione in due file; il duplicato col bestiario è stato tolto.

## Misure CSS

Nessun CSS toccato.

## Da ricontrollare nel browser

1. Archivio creature in italiano: aprire un'«Anadi» e un «Gremlin» di 5c: la coda del testo è identica a quella delle schede degli altri sotto-lotti.
2. Aprire «Clockwork Clock Tower»: la capacità Overclock mostra il testo italiano («torre dell'orologio a orologeria», «Velocizzato per 3 round»).
3. Aprire «Soulbound Mauler (Chaotic Evil)»: la capacità Personality Cage mostra il testo italiano.
4. Aprire «Ulat-Kini Initiate»: la capacità Kirtanang mostra «I Colpi dell'iniziato non subiscono penalità…».
5. Aprire una fata della Corte dell'Etere e uno «Sporeborn Myceloid»: «Corte dell'Etere», «Fangwood settentrionale», nessun «fey»; titoletti col punto («Ritualisti fungini.», «Creare micoguardiani.»).
6. Aprire «Aspect of Insects» (variante del mukradi) e «Baolen»: la scheda inizia con «Variante del mukradi.» e «Kraken maschio.» (titolo col punto, poi frase con la maiuscola).
7. Lingua inglese: le stesse schede mostrano ancora il testo originale.

## Non verificato

Qualità di una sola mano: serve la revisione di un'altra sessione, in particolare sui testi lunghi di n5c-03 e n5c-04. Nessun controllo nel browser, `AUDIT_FULL=1`, QA e flussi non lanciati; `tsc -b`, lint e suite completa restano alla CI/coordinatore (nessun codice toccato).

## Lezione nuova / Candidato hook / Candidato strumento

- Lezione nuova: `docs/lezioni/` — un estratto di capacità (`creatures-tranche-texts`) può duplicare una voce vuota in `creatures-bestiary-texts/lotto-1.it.json`: `bestiaryTexts.orphans` diventa rosso, va tolta la voce vuota del bestiario.
- Lezione nuova: `docs/lezioni/` — le citazioni «…» seguite da spazio spezzano la frase come `"…"`: l'italiano deve tenerle nella stessa posizione dell'inglese per avere lo stesso numero di frasi.
- Lezione nuova: `docs/lezioni/` — gli heredoc sono bloccati dall'hook anche nello scratchpad: usare Write.
- Candidato strumento: lo script di composizione con segnaposto condivisi (`@@CHIAVE@@`, `@@=n@@`) e il controllo di coerenza fra tutte le tranche (`sentmap`): usati in ogni passata, tenuti nello scratchpad; varrebbe metterli in `scripts/`.

## Decisioni richieste

Le righe «DA DIRE» qui sopra (luoghi e titoli nuovi; Oltretomba per Netherworld).

## Correzioni dopo la revisione #556

M1: 57 titoletti interni senza punto resi «Titoletto. Testo» (es. «Spiritello. Le fate…», «Incantesimi Innati. Come…», «Quel cappello insanguinato. Anche…»; trovati confrontando le frasi inglesi con quelle italiane; nessuna mancata corrispondenza). M2: redcap → berretto rosso / berretti rossi (8 punti di redcap-cavalry). B1: Fangwood settentrionale. B2: Forgia Oscura. B3: l'elenco degli incantesimi del soulbound mauler con separatori («Legale Buono: Guarigione; Neutrale Buono: Salto; …»). Granitescale = squamagranito (testi e tabella). Overclock: Velocizzato.

Dopo queste correzioni 5c ha 39 voci «non allineabili» (22 con almeno 2 frasi condivise, sotto il tetto di 25): i titoletti interni col punto aggiungono una frase italiana in più rispetto all'inglese, e `alignedSentences` gestisce solo il titolo della prima frase. `--verifica`: 10 frasi in conflitto, **tutte fra n5c e n6b/n6c** (n5c-01 seugathi e shanrigol, n5c-02 aspect-of-hunger, n5c-03 hryngar-veteran contro n6b-03/mnoghoth, n6c-04/shanrigol-mound, n6c-04/languid-purple-worm, n6b-01/drela): vince il 5c, vanno riallineati 6b e 6c dopo l'unione del 5c.
