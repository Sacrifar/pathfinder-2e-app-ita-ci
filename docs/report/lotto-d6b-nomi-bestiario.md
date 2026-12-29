# Lotto D6b: nomi di capacità del bestiario, blocchi 7-17

Seguito di [lotto-d6-bestiario.md](lotto-d6-bestiario.md). Branch `claude/lotto-d6b-nomi-bestiario-68a4a1`, PR in bozza verso `lavoro/migliorie-6`. Niente CI lanciata (regola del 2026-11-22).

## Esito
Fatto. Tradotti **3717 nomi** di capacità (11 blocchi da ~340, subagenti sonnet, ~90-100k token ciascuno, nessun blocco fuori budget). Creato `scripts/merge-bestiary-names.mjs` (candidato strumento di D6): unisce l'output dei subagenti nei `names` dei lotti, rifiuta chiavi duplicate, chiavi assenti dal bestiario, chiavi già tradotte (salvo `--force`), vuoti, termini vietati (regole di `glossario-vietati.json`, più «N ft»/«N piedi», «negromanz…») e rese duplicate (anche tra blocchi); non scrive nulla se c'è un solo rifiuto. Opzioni: `--pending N --skip M --out f` (estrae i blocchi), `--patch f` (correzioni sopra l'input), `--write`. Conserva le fine riga CRLF dei lotti.

## Copertura (`count-bestiary-abilities.mjs`: 29 858 capacità, 6121 creature)
| | prima (dopo D6) | dopo D6b |
|---|---|---|
| nomi di capacità in italiano | 87,4 % (26 084) | **99,8 %** (29 801) |
| nomi distinti ancora da tradurre | 3 745 (3 774 occ.) | **28** (57 occ.) |
| creature con TUTTI i nomi tradotti | 3 960 (64,7 %) | **6 066** (99,1 %) |
Restano 18 nomi in `names` uguali all'originale (nomi propri/di specie: Battle Reek, Cacodaemonia, Carapace, Chupar, Idée Fixe…) e 10 nomi con più occorrenze non nei lotti (Berserk 11, Miasma 9, Rigor Mortis 4, Isqulugia 3, Dab, Bob…): non tradotti di proposito (voci mono-parola/proprie), da decidere se servono.

## Blocchi fatti
7-17 (tutti i nomi vuoti dei due lotti, in ordine alfabetico, 340 per blocco; il blocco 17 ne ha 335). Revisione a campione: ~140 nomi riletti + scansioni automatiche su tutti i 3717 (articoli davanti a vocale/«s+cons.», termini fissi, «gelo/freddo», «ft/piedi», conjuration/evocation). Correzioni fatte dopo la lettura: «dei Harrow» → «dell'Harrow» (5 voci), Grave/Intense Chill «Gelo» → «Freddo» (cold = freddo), «Esplosivi Coboldi» → «Esplosivi dei Coboldi», «Sfuggire loro» → «Seminarli».
Una cinquantina di rese erano uguali a un nome già tradotto (nomiDuplicati): ognuna è stata resa con un sinonimo distinto (es. Grasping Armor «Armatura Aggrappante» vs Clutching Armor «Armatura Afferrante»; Freezing/Frozen Breath «Soffio Gelante»/«Soffio Congelante»; Storm of Blades «Turbine di Lame» vs Blade Storm «Tempesta di Lame» vs Whirlwind of Blades «Vortice di Lame»; Terrifying Cry/Strike «Agghiacciante»; Smother «Asfissiare» vs Choke «Soffocare»; Recalibrate «Riaccordare»).

## Rese corrette dopo la revisione di #150 (tutte le voci con lo stesso termine inglese, anche quelle di D6)
- Già nel glossario (corretto): Reactive Strike = «Colpo Reattivo (solo …)» con la parentesi in minuscolo (12 voci, anche «Colpo Reattivo Spezzaincantesimi»); Sense Motive = «Intuire le Intenzioni» (6 voci); Rend = «Squarciare/Squarcio» (7 voci), Tear = «Strappare/Lacerare» (Tear Flesh = «Strappare la Carne», Tear Asunder = «Fare a Brandelli»); graveknight = «Cavaliere Tombale»; Scent come senso = «Fiuto» (Fiuto Perfetto/Psionico/Selettivo); Fast Healing «(mentre tocca …)»; Shove = «Spingere»; Absorb Evocation = «Assorbire l'Invocazione» (evocation = Invocazione); «Negative Recovery» = «Recupero del Vuoto»; «(disattivata da sacro)».
- Vine = **Liana/Liane** (non «Viti»/«Viticci»: tendril resta Viticci), 8 voci; 1 miglio = **1,5 km** (7 voci, prima 1,6 km); Hatchet = Accetta, Morningstar = Mazzafrusto (sono i nomi dell'equipaggiamento); Thoughtsense = «Percezione dei Pensieri» (tutte le 7 voci); Concealed (oggetti) = «nascosti» («celato» è riservato a subtle).
- **Regola Aggrappante/Afferrante**: Grasping = **Aggrappante** (Mani/Armatura/Filamenti/Fogliame/Dita/Radici/Viticci/Visioni Aggrappanti), Clutching = **Afferrante** (Freddo/Pietre/Armatura/Mani Afferranti). Le due radici restano distinte per evitare duplicati.
- Errori di senso corretti: «Attacco da Incubo», «Braccio Teso Teletrasportante», «Buono da Mangiare», «Mescolare il Veleno del Coatl» (superata il 2026-12-03: Mix Coatl è il nome della creatura, resta in originale da N3, quindi «Veleno di Mix Coatl»), «Inchiostro Distorsore di Menti» (Mindwarp Ink; «Distorcimente» non esiste).
- Allineamento (decisione del coordinatore): «Suppressed Alignment» e «Vanished Alignment» restano in inglese (il Remaster non ha allineamento).

- Seconda revisione: Holy = sacro («incantesimi ed effetti sacri», «Armamento/Armamenti Sacri», Holy Weaponry = «Armi Sacre»); Tremorsense = «Percezione Tellurica» in tutti i 14 nomi (e `customItem.sense.tremorsense` in `it.ts`, voce nel glossario); precisione sempre «(impreciso)/(preciso)» (Web Sense, Wavesense); Soulscent = «Fiuto delle Anime»; Rigenerazione «(disattivata da …)» minuscolo e senza articoli (10 voci). Nuova whitelist: Tremorsense (Imprecise) 100 Feet / (imprecise) 100 feet (maiuscole).
- Lo script ha ora `--check` (verifica di tutte le rese già nei lotti, senza scrivere): 8033 rese, 0 rifiuti; le regex di `FIXED` sono con flag `i` (tranne «(disattivata da …)» e la parentesi minuscola di Colpo Reattivo, che devono distinguere le maiuscole).

## Test rosso nella suite completa: «Antimagia del Golem» (bestiaryFamilies)
**Causa**: non è il dato né la regola (il test passa da solo e il nome «Golem Antimagic» → «Antimagia del Golem» è nei `names` di lotto-1). Con `isolate: false` le tabelle di `summonTexts.ts` (`nameTable`/`textTable`) sono globali al worker, e due test le sostituivano senza ripristinarle: `summonLocalization.test.ts` chiudeva con `setSummonTextBatches([])` (tabelle vuote) e `summonTexts.test.ts` con `setSummonTextBatches(SUMMON_TEXT_BATCHES)` (solo i 4 lotti degli evocati, senza i 2 del bestiario). `loadSummonTexts()` è memoizzata, quindi il `beforeAll` di `bestiaryFamilies` non ricaricava nulla: se uno dei due file girava prima nello stesso worker, `translatedName('Golem Antimagic')` non trovava il nome e la regola restituiva `undefined`. Dipende dall'ordine dei file (per questo il rosso era intermittente e già visto in D6).
**Correzione**: nuova `reloadSummonTexts()` in `summonTexts.ts` (azzera la promessa e ricarica i 6 lotti); i due test la chiamano nel `finally` al posto dell'azzeramento. Aspettative dei test invariate. Verificato con i tre file nello stesso worker (`singleFork`, ordine fisso): 43 verdi. Non rilanciata la suite completa (tocca al coordinatore).

## Termini ricorrenti nuovi da far approvare all'utente
- Soffio = Breath, Getto/Fiotto/Sputo = Spew/Gout; Turbine/Tempesta/Vortice = Storm/Storm/Whirlwind; Colpo Agghiacciante/Grido Agghiacciante (Terrifying), Colpo Tramortente (Stunning Blow), Soffio Ustionante (Scalding Breath), Terra Riarsa (Scorched Earth).
- Harrow = «l'Harrow» (singolare con articolo, come «Carte dell'Harrow» di D6).
- Chill = «Freddo» (Freddo Sepolcrale/Intenso), Frost = «Gelo» (Gelo Rallentante, Suscettibilità al Gelo).
- Recalibrate = Riaccordare («Ricalibrare» è vietato dalla regola di Refocus).
I termini fissati dal brief (Fatato, Arcano, Incanalare, Conoscenza, Daimonico, Strillo, Gelo Nero, Piaga Ustionante, Cricca, Bombardamento in Picchiata, freddo, spirituale, metri, Necromanzia) sono stati applicati.

## Strumento `merge-bestiary-names.mjs` (aggiornato dopo la revisione)
Controlla anche le distanze con trattino («10-foot», «60-feet»), rifiuta «1,6 km» (miglio = 1,5 km), applica una lista di rese fissate dal glossario (Reactive Strike, Sense Motive, graveknight, Vine, Hatchet, Morningstar, Thoughtsense, Rend, Grasping/Clutching), conta i duplicati per lotto (come `nomiDuplicati`) e si ferma senza scrivere se le voci scritte non sono tutte quelle accettate.

## Eccezioni in whitelist (`nomi-duplicati-whitelist.json`, 3 voci nuove, tutte `variante-grafia`, categoria lotto-1)
- Go for the Eyes / Go For the Eyes → «Mirare agli Occhi» (maiuscole diverse nei dati).
- +2 to Perception for Initiative / … to Initiative → «+2 a Percezione per l'iniziativa» (for/to).
- Soulsense 60 Feet / 60 feet → «Percezione delle Anime 18 m» (maiuscole).
Whitelist totale: 19 voci.

## Comandi eseguiti (maxForks=2, uno alla volta)
- `nomiDuplicati.test.ts`: 17 verdi (dopo ogni gruppo di blocchi e alla fine). `glossarioVietati.test.ts`: 19 verdi. `summonLocalization.test.ts`: 23 verdi. `bestiaryFamilies.test.ts`: 12 verdi.
- `bestiaryTexts.orphans.test.ts` come suite isolata (`vitest.isolated.config.ts`), da solo: 2 verdi. (Con `--poolOptions.forks.maxForks` la config isolata dà errore all'avvio: lanciarla senza.)
- `count-bestiary-abilities.mjs`: tabella sopra. Suite completa, audit, build, `tsc -b`, `check:delegato`: non eseguiti (regola: CI/coordinatore). Il diff tocca solo JSON di traduzioni, lo script e la whitelist.

## Non verificato
Le rese non sono state riviste una per una (campione ~140 + scansioni). Possibili sfumature di senso nei nomi poco chiari (es. «Piton Pin» = «Fissare il Chiodo», «Stumbling Snag»). Nel brief non c'era il controllo delle iniziali maiuscole sui nomi con cifre (resi in minuscolo dopo la cifra, come negli esempi D6).

## Da ricontrollare nel browser
GM → Archivio creature (italiano): aprire alcune creature varie (Drago, Ghoul, un Golem, un Cultista) e verificare che i nomi delle capacità compaiano in italiano senza testi tagliati, soprattutto nomi lunghi (con cifre/parentesi, es. «Percezione delle Anime 18 m», «+2 di stato a Volontà contro controllato»).

## Decisioni richieste
Approvare i termini della sezione «Termini ricorrenti nuovi». Decidere se tradurre anche i 10 nomi con più occorrenze rimasti (Berserk, Miasma, Rigor Mortis…).

Lezione nuova: `docs/lezioni/test-tipi-lint.md` — i file `creatures-bestiary-texts/lotto-*.it.json` hanno fine riga CRLF: uno script che li riscrive per riga deve conservare il `\r` (altrimenti una regex con `$` non trova nulla); `grep -c $'\r'` in Git Bash non lo mostra.
Candidato strumento: nessuno ulteriore (`merge-bestiary-names.mjs` fatto).
