# Fix QA ondata 3, giro 3

## Esito
Fatto. Branch `claude/fix-qa-o3-g3-85c0d9`, partito da `origin/lavoro/migliorie-6` (0ca831fc6). Commit: a112f77ed (punto 1), 802e9ee45 (punto 6), dbea8e78a (punti 4 e 7), più questo report.

| Punto | Esito | Tipo |
|---|---|---|
| 1 f1-5 FL-A2 anteprima Élite | corretto | difetto di codice |
| 2 F2-5 FL-1 carta del dardo nel piano | nessun difetto: la carta c'è | metodo del QA (testo in maiuscolo da CSS) |
| 3 r1 Cineticista a 375 | nessun difetto: l'intestazione c'è | ricetta imprecisa e pannello caricato a parte |
| 4 colore dell'icona di avviso | corretto (CSS) | difetto di codice |
| 5 3E7 tratti a 1440 | nessun difetto nella carta Azioni | il QA ha aperto la riga del piano |
| 6 testo del prerequisito dello Spettro | corretto | difetto di codice |
| 7 FL-G3-1 copia del codice fallita | corretto | difetto di codice |

## File e comportamento

### 1. Anteprima Élite/Debole con i nomi italiani (`GMMonsterStatBlock.tsx`, `MonsterAdjustmentBar`)
- Causa: l'anteprima prendeva il nome dalla copia di resa con `name`. Lì il nome italiano sta in `nameIt` (`localizeMonsterForDisplay`), e lo statblock legge quello. Il `name` resta il nome inglese salvato.
- Ora in italiano il nome del Colpo o della capacità è `nameIt` della copia di resa. Gli effetti del danno con il nome di una capacità («stunning shock») si traducono con le capacità della copia di resa (`monsterDamageTextIt(value, shownMonster.actions)`).
- La copia salvata parte sempre dall'originale (`adjustSource`) e resta in inglese, come voluto.
- Vale anche per il bestiario del GM: `GMMonstersPage` passa `adjustSource={selected}` (righe 441 e 518) e come `monster` la resa `localizeSavedMonster(selected, language)` (riga 94), che per una copia dell'archivio è `localizeMonsterForDisplay`. Letto nel codice, non provato nel browser.

### 4. Icona del prerequisito non verificabile (`src/styles/desktop.css`)
- Causa: l'icona usava lo stile comune `.item-level-warning` (badge viola `rgb(155, 89, 182)` con l'icona del colore di fondo `--desktop-bg`, `rgb(13, 13, 13)`). La ricetta r1 prometteva un'icona arancione, come la riga «Non verificabile…» del dettaglio (`--desktop-accent-orange`).
- Nuova regola `.item-level-warning.item-prereq-unverifiable`: sfondo trasparente e colore `var(--desktop-accent-orange)` (`rgb(255, 140, 0)`). Il padding non cambia, quindi l'icona resta 23×20,5.
- Gli altri usi di `.item-level-warning` (livello troppo alto, prerequisito mancante a parole) restano viola.

### 6. Prerequisito in seconda persona come voce d'elenco (`spellText.ts`, `FeatBrowser.tsx`)
- Causa: `asSentence` (`prerequisitePhrasesIt.ts`) scrive le frasi «you…» come frase a sé («Sei morto e sei tornato come fantasma.»). Va bene nella riga «Prerequisiti:» del dettaglio, non dentro un elenco dopo «controlla tu:».
- Nuove `localizePrerequisiteInList` e `localizePrerequisiteList`. Solo in italiano e solo per i testi che in inglese cominciano con «you/your», tolgono la maiuscola iniziale e il punto finale. I nomi propri («Inno Coraggioso») e un testo rimasto in inglese non cambiano.
- Usate nell'avviso della riga del catalogo (`title`/`aria-label` dell'icona), nella riga arancione del dettaglio e in `localizeUnmetPrerequisites` (elenchi «Prerequisiti mancanti: …» e «Manca: …»). `asSentence` non è stato toccato: la riga «Prerequisiti:» del dettaglio resta «Sei morto e sei tornato come fantasma.».
- Controllo su tutti i dati (sonda temporanea, poi cancellata): le 91 frasi di prerequisito dei talenti che cominciano con «you/your», in forma d'elenco, sono tutte minuscole all'inizio e senza punto finale, e nessuna è rimasta inglese (per esempio «hai una velocità di nuoto», «la tua forma animale non è Piccola», «segui le Leggi della Mortalità»). Le prove con test sono su due frasi (Ghost, Mummy) e su un nome proprio.
- Atteso cambiato in un test esistente: `qaFixturesO3S4.ts:293` (`O3S4-guerriero-favore-L6`) passa da «Manca: Hai un privilegio di classe da incantatore.» a «Manca: hai un privilegio di classe da incantatore». È la stessa regola del brief («minuscolo e senza punto, coerente con gli altri»). Era l'unico rosso del primo giro di `test:guardie`. Le ricette vecchie con il testo precedente (`ricette-qa-ondata3.md:714`, `fix-va6-vc5.md:35-37`) non le ho riscritte: l'atteso nuovo è nella riga 8 di «Da ricontrollare».

### 7. Copia del codice e del link non riuscita (`hooks/useClipboardCopy.ts`, `GMCopyButton.tsx`, `GMSessionManager.tsx`, `GMSessionPage.tsx`, `en.ts`, `it.ts`)
- Causa: `handleCopyCode` e `handleCopyLink` scrivevano l'errore solo in console. Senza l'API degli appunti (pagina non sicura) `navigator.clipboard.writeText` lanciava un errore non gestito.
- Nuovo hook `useClipboardCopy` con tre stati: `idle`, `done` (2 s) e `failed` (4 s). Gestisce sia il rifiuto sia l'API assente.
- Nuovo `GMCopyButton`, con lo stesso markup dei due pulsanti di prima nella testata del GM: classi, `data-done` ed etichetta `.gm-ctl-label`. In caso di fallimento:
  - l'etichetta dice «Copia non riuscita» (EN «Copy failed», chiave nuova `gm.copyFailed`);
  - `data-done` la rende visibile anche a 375, con la stessa regola di «Codice copiato!» (`gm-monsters.css:86`, nessun CSS nuovo);
  - c'è anche `data-failed`, e l'etichetta ha `aria-live="polite"`.
- Le sei righe misurate in G-7 non cambiano: a riposo il markup è identico; solo per 2-4 s dopo il clic l'etichetta riappare, come già succede per la conferma.
- Stessa correzione nella copia del codice di `GMSessionPage` (stesso hook).

Altri lettori controllati:
- punto 1: `GMCreatureBrowser` (archivio, `adjustSource` + `localizeMonsterForDisplay`) e `GMMonstersPage` (bestiario, `adjustSource`), stessa barra; `monsterDamageTextIt` (tabella `ATTACK_EXTRA_EFFECTS_IT` e capacità con `nameIt`).
- punto 6: tutti i chiamanti di `localizeUnmetPrerequisites` (`FeatBrowser` 587, 868, 974; `qaFixturesO3S4.ts:281`, che calcola l'atteso con la stessa funzione). La riga «Prerequisiti:» del dettaglio (`FeatBrowser` 966, frase a sé) è invariata.
- punto 7: le due copie della testata del GM e la copia del codice di `GMSessionPage`. Nessun altro `navigator.clipboard` nella sessione GM.

## Analisi dei punti 2, 3, 5 (provati nel browser)
Prove con Vite su 5287 (poi 5288, perché il primo serviva file vecchi), con le fixture messe nel `localStorage` e aperte con `/sheet/<id>`.

### 2. F2-5 FL-1: la carta c'è
- La carta c'è, al 2° livello, in tutte e due le fixture e alle due larghezze. Nel piano desktop la sezione «Livello 2» si legge: «TALENTO DI CLASSE · Non selezionato · ARCHETIPO GRATUITO · Dedizione dell'Ospite Ostilli · TALENTO DI ABILITÀ · Non selezionato · RESPINGERE LA MAGIA AMBIENTALE · SPUTARE LA MAGIA AMBIENTALE».
- Perché il QA non l'ha vista:
  - le righe di sola lettura del piano hanno `text-transform: uppercase`, quindi su `innerText` il nome esce «SPUTARE LA MAGIA AMBIENTALE» e `includes('Sputare')` dà `false` anche con la carta presente (provato);
  - nel DOM il testo è «Sputare la Magia Ambientale», ma dentro un elemento che ha anche l'icona dell'azione, quindi non è una foglia;
  - le righe in maiuscolo sembrano intestazioni: l'elenco del QA si ferma proprio prima di «RESPINGERE…».
- A 1440 la sezione del piano compare circa 6 s dopo l'apertura della scheda (il piano si calcola a fette).
- Il dettaglio dal piano è uguale a quello della carta Azioni, tranne la riga «Tratti:», che il dettaglio del piano non ha (vedi punto 5):
  - `O3S2-guerriero-ostilli-L8` con Fuoco: «Questo dardo magico infligge 2d6 danni da fuoco (Tiro Salvezza Riflessi base …)»;
  - `Q20b-surki-ostilli-L6`: «2d6 danni perforanti».
  - Nessuna formula «(1 + un quarto…)» in nessuno dei due.
- Ricetta corretta: sotto, «Da ricontrollare», riga 2.

### 3. Cineticista a 375: l'intestazione c'è
- L'intestazione sta nella linguetta «Attacco», sotto le carte delle armi (dopo il Pugno), dentro `.impulse-panel`: «Attacco impulso · A · E · M · L · Cos +5 · Comp +4 · Liv. +13 · Altri +0».
- Perché il QA non l'ha vista (causa probabile, non provata):
  - `ImpulsePanel` si carica a parte (`lazy`, `sheetPanels.tsx:6`) e sta sotto le armi; probabilmente la linguetta è stata letta prima che il pannello arrivasse. Bisogna aspettare `.impulse-panel` prima di leggere;
  - la scheda telefono dipende solo dalla larghezza (`useMediaQuery(SHEET_MOBILE_MEDIA_QUERY)`), quindi 375 senza emulazione del telefono dà la stessa scheda.
- La ricetta r1 diceva «finestra della classe o pannello impulsi». La finestra della classe non ha mai avuto l'intestazione.
- «Impulsi (0)» è giusto: conta i talenti d'impulso attivi (`KineticistModal.tsx:38`) e la fixture non ne ha (solo `student-of-the-canon`). Esplosione Elementale e Cinesi di Base sono privilegi di classe.

### 5. 3E7 a 1440: i tratti ci sono nella carta Azioni
- Dalla linguetta «Azioni», carta «Manifestare l'Eidolon» (una sola, `action-card action-card-compact action-source-feat`): il dettaglio finisce con «Tratti: Concentrazione, Manipolare, Evocatore, Teletrasporto, Primordiale» (provato a 1440).
- Il testo della riga 34 del QA coincide parola per parola con il dettaglio della riga «Manifestare l'Eidolon» del **piano dei livelli** (Livello 1, `aria-label` «Chiudi» e «3 Azioni», nessun «Tratti»). A 375 il piano non è a schermo, ed è per questo che lì era OK. Il testo della riga 34: «Manifestare l'Eidolon [Chiudi] [3 Azioni] Il tuo eidolon appare … (arcano, divino, occulto o primordiale).», senza «Tratti:».
- Il dettaglio delle righe di sola lettura del piano (privilegi e azioni concesse) non mostra mai i tratti. Vale per tutte le righe, quindi non l'ho cambiato qui: vedi «Decisioni richieste».

## Comandi eseguiti (con risultato)
- `git fetch`: il worktree era già su `origin/lavoro/migliorie-6` (0ca831fc6). `npm run generate:pf2e-data`: ok.
- Test mirati con `--poolOptions.forks.maxForks=2`:
  - `GMMonsterStatBlock*` (10 file) + `monsterTextIt*` + `fixQaO3G3`: 13 file, 139 verdi;
  - i 19 file di test che usano `localizePrerequisite` / `localizeUnmetPrerequisites` / `prereqUnverifiable` / `prereqMissingShort`: 316 verdi;
  - `GMCopyButton.dom`, `GMSessionManager.memberActions`, `fixQaO3G3`: 9 verdi.
- `npx tsc -b`: pulito.
- `npx eslint` sui file toccati: 0 errori; 1 avviso già presente in `GMMonsterStatBlock.tsx:193` (react-refresh), non mio. L'avviso nuovo di `GMCopyButton.tsx` l'ho tolto spostando l'hook in `src/hooks/`.
- test:guardie, primo giro (02:18-02:21, circa 3,5 min, PC libero): rosso, 1 test. `qaFixtures.test.ts › O3S4-guerriero-favore-L6 › numeri chiave` si aspettava «Manca: Hai … incantatore.»: era l'effetto voluto del punto 6, e ho aggiornato l'atteso (vedi punto 6).
- test:guardie, secondo giro (02:24-02:27, circa 3,5 min): verde, uscita 0. Config principale 4276 passati e 30 saltati; config audit 160 passati; config isolata 2 passati.
- Rilanciati dopo il primo giro: `qaFixtures`, `monsterAdjustments`, `sessionNames`, `GMMonstersPage.resaItaliana.dom`, `GMMonstersPage.saveError.dom`, `authLoadingState`: 2375 passati e 30 saltati.
- `npm run check:delegato -- --base origin/lavoro/migliorie-6 --allow "<17 file del diff>"`, senza `--audit`: VERDE (area, residui, misure CSS, sezioni, i18n, tsc, eslint 0 su 14 file, fixture QA, 12 file di test verdi).
- grep dei testi vecchi («tornato come fantasma», «controlla tu», `feat-prereq-unverifiable`) in `src/audit`, `docs/audit` e `scripts/qa`: nessuna lista nota con il testo vecchio.
- Browser integrato (Vite 5287/5288, chiusi a fine lavoro): punti 2, 3, 5 come sopra; punto 4 misurato prima e dopo; punto 6 visto (riga e dettaglio).

## Checklist
1. Test rosso prima del fix: sì per 1 e 6. Per 7 il test è nato con il componente (rosso perché il modulo non c'era); il vecchio codice non aveva nessuno stato di fallimento da provare. Per 4 non c'è test: è CSS, misurato nel browser. Per 2 il test è una guardia mai rossa: la carta c'era.
2. Stringhe in entrambe le lingue: sì. `gm.copyFailed` è in EN e IT, provate tutte e due. Il punto 6 cambia solo l'italiano, e l'inglese è provato invariato.
3. Nomi inglesi nell'interfaccia italiana: sì, è proprio il punto 1 («Jaws», «Tail», «Stunning Shock» spariti dall'anteprima).
4. Slug e `_id`: n.a.
5. Livello: n.a.
6. Righe inerti nel pannello situazionale: n.a.
7. Dati calcolati non salvati: sì. Il punto 1 cambia solo la resa; la copia salvata resta inglese (test).
8. Desktop e mobile: sì. Catalogo dei talenti e testata del GM sono comuni; le misure del punto 4 sono a 1440 e 375. Il resto è in «Da ricontrollare».
9. Doppia applicazione: n.a.
10. Il report dice quello che fa il codice: sì, controllato su diff e test.
11. Regola dal manuale: n.a. (testi, colore e UI).
12. Advisor: sì, due consultazioni (sotto).
13. Estensione ad altri oggetti: il punto 6 vale per tutte le frasi «you…» degli avvisi (test su Ghost e Mummy Dedication, e un nome proprio invariato con Discordant Voice). Il punto 7 copre le due copie della testata e quella di `GMSessionPage`.
14. Test di tutta l'area: sì (grep e file elencati sopra). `FeatBrowserUnmetPrereq.test.tsx:93` calcolava l'atteso con `localizePrerequisite`: ora usa `localizePrerequisiteList`, che per «courageous anthem» dà lo stesso testo.
15. Tutte le strade dello stesso dato: punto 6, riga del catalogo, riga del dettaglio ed elenchi dei mancanti; punto 1, archivio e bestiario.
16. Collisioni e doppioni: n.a. (nessuna chiave nuova oltre a `gm.copyFailed`, presente in tutti e due i dizionari).

## Test visti rossi prima del fix
- `src/components/desktop/GMMonsterStatBlock.eliteNamesIt.dom.test.tsx` › «Anguilla Elettrica: Fauci, Coda e Scossa Stordente nell'anteprima; la copia salvata resta inglese» (rosso: «Bonus di attacco: Jaws»).
- `src/components/desktop/FeatBrowserUnmetPrereq.test.tsx` › «Ghost Dedication: voce d'elenco …» e «Mummy Dedication: voce d'elenco …» (rossi: «Sei morto … fantasma.»). Il test «un nome proprio resta maiuscolo (Discordant Voice)» è una guardia, verde anche prima.
- `src/components/desktop/GMCopyButton.dom.test.tsx`: nato insieme al componente (vedi checklist, riga 1).
- `src/utils/fixQaO3G3.test.ts` (F2-5): guardia, mai rossa.

## Misure CSS
- Letto docs/CSS-MAPPA.md (lista «Prima di toccare un CSS»): sì. La regola sta in `desktop.css`, subito dopo `.item-level-warning`: il browser dei talenti è in `desktop.css` (tabella della sezione 1) e il selettore composto batte quello comune senza `!important`.
- Elementi toccati: `.item-level-warning.item-prereq-unverifiable` (icona nella riga del catalogo dei talenti, `FeatBrowser`).
- Misure con `getBoundingClientRect()` nel browser integrato, sulla fixture Q21b al 18°, con ricerca «Dedizione dello Spettro».

| elemento | 1440 prima (L×A px) | 1440 dopo | 375 prima | 375 dopo |
|---|---|---|---|---|
| icona `.item-prereq-unverifiable` | 23×20,5, `rgb(13, 13, 13)` su `rgb(155, 89, 182)` | 23×20,5, `rgb(255, 140, 0)` su trasparente | 23 di larghezza (x 330-353, dal report Q2), `rgb(13, 13, 13)` | 23×20,5 (x 138,7-161,7), `rgb(255, 140, 0)` |
| riga `.browser-item` | 482,4×41,3 | 482,4×41,3 | entro 375 (bordo destro 353 dal report Q2) | 359,2×64,8 (x 8-367,2), pagina larga 375 |

- La misura «dopo» a 375 è presa restringendo la finestra con il catalogo già aperto (emulazione telefono), non riaprendo la scheda a 375: la posizione orizzontale dell'icona non è confrontabile con quella del QA. Larghezza e altezza dell'icona sono identiche (il padding non cambia).

## Da ricontrollare nel browser
Ogni riga a 1440 e a 375. Fixture importate da «Personaggi» → «Importa da file».

1. **f1-5 FL-A2, anteprima Élite** (GM, nessuna fixture).
   - Passi: `/gm/monsters` → «Archivio creature» → «Anguilla Elettrica» → «Strumenti» → «Élite» (gli stessi del report login).
   - Atteso nell'anteprima, righe esatte:
     - «Bonus di attacco: Fauci +6 → +8»;
     - «Danno: Fauci 1d6+3 perforante → 1d6+5 perforante»;
     - «Bonus di attacco: Coda +6 → +8»;
     - «Danno: Coda 1d4+1 contundente più 1d4 elettricità più Scossa Stordente → 1d4+3 contundente più 1d4 elettricità più Scossa Stordente»;
     - «Testo di Scossa Stordente CD 17 → CD 19».
   - Nessun «Jaws», «Tail», «Stunning Shock» né «stunning shock». Gli stessi nomi dello statblock sopra («Fauci +6», «Coda +6», «Scossa Stordente»).
   - Dopo «Salva Anguilla Elettrica (Élite) nel mio bestiario» (`gm.adjust.confirm`): la copia nell'«Editor Bestiario» ha ancora i campi «Jaws», «Tail», «Stunning Shock» (voluto).
2. **F2-5 FL-1, carta del dardo nel piano** (`O3S2-guerriero-ostilli-L8` e `Q20b-surki-ostilli-L6`). Ricetta corretta.
   - Passi:
     1. Solo per O3S2: Effetti situazionali (a 375 nella linguetta «Difesa») → «Scelte giornaliere» → «Mutazione Versatile» → «Fuoco».
     2. A 1440 aspetta che la sezione «Livello 2» del piano a sinistra abbia le righe (circa 6 s). A 375: «Creazione» → sezione «Livello 2».
     3. Cerca la riga senza distinguere maiuscole e minuscole: a schermo è «SPUTARE LA MAGIA AMBIENTALE», in maiuscolo da CSS, con il simbolo di 1 azione. A 1440 è una `.choice-card` dentro `[data-level-section="2"]`, a 375 un `button.mobile-build-choice`.
     4. Toccala.
   - Atteso: sezione «Livello 2» = «Talento di classe · Archetipo gratuito: Dedizione dell'Ospite Ostilli · Talento di abilità · RESPINGERE LA MAGIA AMBIENTALE · SPUTARE LA MAGIA AMBIENTALE». Il dettaglio dice «… Questo dardo magico infligge 2d6 danni da fuoco (Tiro Salvezza Riflessi base contro la più alta tra la tua CD di classe o la CD dell'incantesimo) …» (Q20b: «2d6 danni perforanti»). Nessun «(1 + un quarto…)». Il testo è uguale a quello del dettaglio della carta nella linguetta Azioni, che in più ha «Tratti: Concentrazione, Magico, Fuoco».
3. **r1 Cineticista** (`O3S2-cinetista-acqua-L13`). Ricetta corretta.
   - Passi: a 1440 linguetta «Impulsi»; a 375 linguetta «Attacco», poi scorri sotto le carte delle armi (dopo il Pugno) e aspetta `.impulse-panel` (il pannello si carica a parte).
   - Atteso: «Attacco impulso A E M L Cos +5 | Comp +4 | Liv. +13 | Altri +0»; in inglese «T E M L». La finestra della classe («Panoramica», «Impulsi (0)») non ha questa riga: «Impulsi (0)» è giusto, perché la fixture non ha talenti d'impulso.
4. **Icona del prerequisito non verificabile** (`Q21b-taumaturgo-L17`).
   - Passi: «Sali di livello» (+) una volta, fino al 18. A 1440: nel piano, Livello 18 → «Talento di classe» (oggi «Implemento Intenso») → cerca «Dedizione dello Spettro». A 375: «Creazione» → sezione «Livello 18» → «Talento di classe» → stessa ricerca.
   - Atteso: nella riga, l'icona di avviso ha colore calcolato `rgb(255, 140, 0)`, sfondo trasparente e misura 23×20,5, e sta dentro la riga. `title`/`aria-label` = «Non verificabile in automatico, controlla tu: sei morto e sei tornato come fantasma». La riga resta selezionabile. A 375 la pagina resta larga 375.
   - Variante Bardo, ricetta del QA: «Voce Discordante» → stessa icona arancione, `title` «…controlla tu: Inno Coraggioso».
5. **3E7** (`O3S2-evocatore-eidolon-L5`). Ricetta ripetuta, senza cambiare l'atteso.
   - Passi: la carta è quella della linguetta **«Azioni»**, non la riga «Manifestare l'Eidolon» del piano a sinistra (Livello 1). Toccala.
   - Atteso: una carta; il dettaglio finisce con «Tratti: Concentrazione, Manipolare, Evocatore, Teletrasporto, Primordiale».
6. **Prerequisito dello Spettro, testo** (stessa scheda del 4).
   - Passi: tocca la riga «Dedizione dello Spettro» per aprire il dettaglio.
   - Atteso: riga arancione «Non verificabile in automatico, controlla tu: sei morto e sei tornato come fantasma» (minuscola, senza punto). La riga «Prerequisiti:» resta «Sei morto e sei tornato come fantasma.».
7. **FL-G3-1 / G-7, copia non riuscita** (GM con sessione attiva, pannello del browser che nega gli appunti).
   - Passi: testata della sessione → «Copia codice» e poi «Copia link invito».
   - Atteso:
     - nel pannello che nega gli appunti l'etichetta diventa «Copia non riuscita» per circa 4 s, poi torna «Copia codice» / «Copia link invito»;
     - a 375 l'etichetta compare accanto all'icona per quei secondi, come «Codice copiato!»; la pagina resta larga 375 e le sei righe di G-7 restano sei (da guardare: «Copia non riuscita» è più lunga di «Codice copiato!»);
     - su un browser con gli appunti permessi: «Codice copiato!» / «Link copiato!» per 2 s.
   - Il caso riuscito non si prova nel pannello: lo chiude il test `GMCopyButton.dom.test.tsx`.
8. **«Manca:» in forma d'elenco** (`O3S4-guerriero-favore-L6`).
   - Passi: dalla ricetta VA6b (`fix-va6-vc5.md`), catalogo del talento di classe → «Favore del Signifer dei Cavalieri Infernali».
   - Atteso: «Manca: hai un privilegio di classe da incantatore» (minuscola, senza punto), non più «Manca: Hai … incantatore.».

## Non verificato
- Il punto 7 non l'ho visto nel browser: serve una sessione GM con login, e qui non c'era. È coperto dal test DOM (riuscita, rifiuto, API assente, inglese).
- Il punto 1 nel browser: non visto, coperto dal test DOM sulla creatura vera (`electric-eel`) con i testi italiani caricati.
- La copia del codice di `GMSessionPage` (stesso hook) non ha un test suo.
- Punto 7 a 375: non ho visto se, nei 4 s di «Copia non riuscita», la riga del codice va a capo (riga 7 di «Da ricontrollare»).
- Punto 2 a 375 con O3S2: visto il dettaglio con Fuoco, con la scelta fatta a 1024 e salvata nel personaggio.

## Seguito della revisione #455 (1 bassa: punto 6 a metà)
- Rilievo: le righe «Prerequisiti:» del dettaglio (`FeatBrowser.tsx:966`, `FeatsPanel.tsx:482`, `browseData.ts:258`) mettevano ancora ogni prerequisito in forma di frase. Con più prerequisiti, una voce «you…» usciva con la maiuscola e il punto in mezzo all'elenco (51 talenti, per esempio Beast Gunner Dedication, Aldori Swordlord, Swordlord Exile, Fiend Worshipper, Insulated Poppet).
- Fix: nuova `localizePrerequisiteLine` (`spellText.ts`), usata nelle tre righe.
  - Un solo prerequisito resta una frase: «Sei morto e sei tornato come fantasma.».
  - Due o più diventano un elenco con ogni voce in forma d'elenco (`localizePrerequisiteList`).
  - Così nel dettaglio del FeatBrowser la riga «Prerequisiti:» e la riga arancione «controlla tu: …» non mostrano più lo stesso prerequisito in due forme, quando ce n'è più di uno.
- Test `src/components/desktop/FeatPrereqLine.dom.test.tsx`, Beast Gunner Dedication in italiano: terza voce «possiedi un…», minuscola e senza punto finale; nessuna voce con la maiuscola o il punto finale.
  - Rossi prima del fix: «catalogo dei talenti, dettaglio di Beast Gunner Dedication» (FeatBrowser), «scheda, linguetta Talenti → catalogo del pannello (FeatsPanel)» e «Sfoglia: localizeMeta», tutti con «Possiedi un'arma…».
  - Guardia, verde anche prima: «un solo prerequisito resta una frase (Ghost Dedication)».
- Comandi: 24 file di test dell'area (prerequisiti, Sfoglia, catalogo) verdi, 333 test. `npx tsc -b` pulito. `npx eslint` sui 5 file: 0 errori, 1 avviso già presente (`FeatsPanel.tsx:143`, exhaustive-deps).
- Ricetta (1440 e 375, qualsiasi scheda in italiano, per esempio `Q21b-taumaturgo-L17`):
  - (a) Sfoglia → «Talenti» → cerca «Beast Gunner» → apri «Dedizione del Cannoniere Bestiale»;
  - (b) dal catalogo dei talenti della scheda, un talento di classe del 2° o superiore → filtro «Tutti» → cerca lo stesso talento → dettaglio.
  - Atteso: la riga «Prerequisiti:» ha tre voci separate da «; ». La terza comincia con «possiedi un'arma da fuoco bestiale…» (minuscola) e non finisce col punto. Nessuna voce comincia con la maiuscola.
  - Con «Dedizione dello Spettro» (un solo prerequisito) la riga resta «Prerequisiti: Sei morto e sei tornato come fantasma.».

## Decisioni richieste
- **Tratti nel dettaglio delle righe del piano** (dal punto 5): il dettaglio delle righe di sola lettura del piano (privilegi e azioni concesse, `LevelSidebar` → `DetailModal`) non mostra mai i «Tratti:», mentre la carta Azioni sì. Riguarda tutte le righe del piano, quindi l'ho lasciato fuori. Se va fatto: un lotto a parte su `levelSections.ts` / `LevelSidebar.tsx`.

## Advisor
2 consultazioni:
1. Prima di scrivere i fix. Ha indicato che il testo del punto 5 era quello del dettaglio del piano, ed è stato confermato nel browser. Mi ha anche detto di non toccare `asSentence` né i nomi propri nel punto 6, di mettere `color` e non lo sfondo nel punto 4, e di controllare dove compare l'etichetta a 375 nel punto 7.
2. Prima della consegna. Mi ha fatto lanciare altri test (bestiario, `monsterAdjustments`, `sessionNames`), cercare i testi vecchi negli audit (nessuno), controllare tutte le 91 frasi «you…», correggere le ricette (passi a 375, pulsante di conferma) e dichiarare come ipotesi le cause non provate.

## Lezione nuova / Candidato hook / Candidato strumento
- Lezione nuova: docs/lezioni/qa-browser-5.md — `innerText` dà in maiuscolo il testo con `text-transform: uppercase` (righe del piano): cercare su `textContent` o con `/…/i`; il dettaglio del piano non ha «Tratti:».
- Candidato hook: Vite riavviato dopo `TaskStop` resta sulla porta («already in use»): il `node.exe` va chiuso a mano (`Get-NetTCPConnection -LocalPort N` → `Stop-Process`). La lezione c'è già nella lista breve.
- Candidato strumento: righe del piano e carte con `text-transform: uppercase` → il kit QA (`scripts/qa/lib.mjs`) potrebbe offrire una ricerca senza distinzione di maiuscole su `textContent`. Due righe di questo giro (F2-5 e, in parte, 3E7, dove è stato aperto il dettaglio sbagliato) vengono da letture del DOM, non da difetti.
