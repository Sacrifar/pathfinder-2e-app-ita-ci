# Estensione dell'audit del testo: gruppi G5 e G9

## Esito

Branch `claude/audit-testo-estensione`, base `origin/lavoro/migliorie-6` (`526f535df`; prima del giro delle decisioni ho unito `b53ea55d7`, senza conflitti). Righe del [confronto audit↔bug](confronto-audit-bug.md) assegnate a questa estensione. **Nessun codice dell'app cambiato**: i difetti stanno negli elenchi noti.

| Riga | Bug | Coperta | Come | Prova di rosso |
|---|---|---|---|---|
| A3 | «Danno extra» con i tipi di prima del Remaster | **sì** | `tipiDanno.audit.test.ts` | i quattro tipi rimessi in `weaponCustomOptions.ts`: rosso sulle quattro chiavi `…EXTRA_DAMAGE_TYPES\|evil/good/negative/positive` |
| C5 | «Sacro» / «Empio» tra i tipi di danno | **sì** | difetto noto TD-01 | tolta per un momento TD-01: rosso, `…\|holy` e `…\|unholy` tra i casi nuovi |
| A23 | riga «Chair» in inglese | **sì** | testo-it, regola `sconosciuta` | tolta l'etichetta «Sedia» da `rollOptionToggleName.ts`: rosso `sconosciuta\|Chair` |
| C1 | EN: «persistent, fire» | **sì** | `testoItEn.audit.test.ts` | il difetto c'è oggi: con l'elenco vuoto la corsa è rossa (prima corsa); più le stringhe nello scanner |
| C2 | EN: tratti come slug | **sì**, difetto basso | `testoItEn.audit.test.ts`, regola `tratto-slug` | come C1 |
| C9 | «runa Rinforzo minore» | **sì** (senza «di», o grado senza parentesi) | glossario, regola `runa-rinforzo` (vale anche per testo-it) | prima di ogni passo le prove nuove rosse; poi la scansione dei testi rossa sui testi veri (2 e 2) |

Le modifiche temporanee all'app sono state annullate: `git diff` su `src/utils`, `src/components`, `src/data` e `src/i18n` è vuoto.

## G5.1 — Tipi di danno offerti (`tipiDanno.*`)

**Oracolo scritto dal manuale**, non preso dalla tabella dell'app: Player Core, «Damage Types», p. 409: contundente, perforante, tagliente, sanguinamento, acido, freddo, elettricità, fuoco, sonoro, vitalità, vuoto, forza, spirituale, mentale, veleno. La precisione non è un tipo («using the same damage type»), «fisico» è una categoria, sacro ed empio sono tratti.

**Che cosa legge** (statico, con l'albero di TypeScript, senza caricare i dati): gli elenchi tra quadre con almeno due parole di danno, le `<select>` con le `<option>` scritte a mano, le tabelle uniche di `damageTypes.ts` usate così come sono in qualunque altro file (`SPELL_DAMAGE_SLUGS`…, anche con un altro nome, e `damageTypeSlugsExcept(…)`) e le tabelle lette con `Object.keys`, `entries` o `values` quando almeno metà delle voci sono parole di danno. In tutto più di 80 elenchi.

**Scelta di disegno:** non classifica gli elenchi in «tendine» e «altro», perché molte scelte ricevono l'elenco da una funzione. Controlla **tutti** gli elenchi; chiede una riga (difetto o eccezione col motivo) solo a quelli con una voce che non è un tipo del Remaster. Sentinelle ammesse ovunque: voce vuota, `none`, `custom`, `weapon-damage`, `untyped`.

**Difetti noti** (`KNOWN_CASES` confrontati con `!==`):

| ID | Gravità | Dove | Casi |
|---|---|---|---|
| TD-01 | media | «Danno extra»: «sacro», «empio» (**C5**) | 2 |
| TD-02 | bassa | «Danno extra»: «non letale», «fisico», «precisione» | 3 |
| TD-03 | media | editor degli effetti personalizzati: il danno extra offre «tutti», «fisico», «precisione» | 3 |
| TD-05 | bassa | editor delle creature del GM: «precisione» tra i tipi del danno di un attacco | 1 |
| TD-06 | media | tendina «Aggiungi resistenza/immunità» del pannello Difese: **mancano** sonoro, forza, spirituale, vitalità, vuoto, sanguinamento | 6 |
| TD-07 | bassa | buff personalizzato che dà una resistenza: **manca** il sanguinamento | 1 |

**Controllo inverso sulle resistenze** (chiesto dalla revisione): negli elenchi in cui si **sceglie** il tipo di una resistenza non deve mancare nessun tipo del Remaster. Gli elenchi sono dichiarati uno per uno (`ELENCHI_RESISTENZE`): la tendina di `DefensePanel`, `BUFF_RESISTANCE_TYPES`, l'editor degli oggetti e quello degli effetti (questi ultimi due completi); restano fuori le immunità di singole creature. Un elenco dichiarato che la lettura non trova è rosso. **TD-07 è in più:** la revisione nominava la sola tendina di `DefensePanel`. Le gravità di TD-06 e TD-07 sono mie. Quella tendina è nella finestra «Aggiungi resistenza/immunità» (`id="resistance-type"`): nell'eccezione l'avevo chiamata «filtro», ed era sbagliato.

**Per chi correggerà TD-06:** la chiave di quell'elenco **porta dentro le opzioni della tendina** (`…DefensePanel.tsx#<select> ,Acid,All,…`). Se le opzioni cambiano, cambia la chiave: vanno riscritte insieme la costante `RESISTENZE` di `tipiDanno.known.ts` (che serve l'eccezione e TD-06) o l'audit resta rosso.

**Criterio (decisione del coordinatore):** dipende dall'elenco. Dove si sceglie il **tipo di un danno** (danno extra, tipo personalizzato, danno di un'arma) precisione, fisico, non letale e «tutti» sono difetti: la precisione prende il tipo dell'arma, fisico è una categoria, non letale è un tratto. Negli elenchi di **resistenze, debolezze e immunità** sono voci legittime.

- **TD-03, per chi correggerà:** `CustomEffectEditor.tsx` ha **un solo elenco** per due usi. In resistenze e debolezze le tre voci sono legittime, nel danno extra no: la correzione è **dividere l'elenco**, non toglierle.
- **TD-04 tolta:** l'elenco di `CustomItemModal.tsx` serve solo alle resistenze e debolezze di un oggetto; «precisione» è passata nell'eccezione che già copriva «fisico». Tolta la riga prima di scrivere l'eccezione, l'audit è diventato rosso su `…CustomItemModal.tsx#DAMAGE_TYPES|precision`. Il numero TD-04 resta vuoto.
- **TD-05 controllata:** `DAMAGE_TYPE_OPTIONS` di `GMMonsterEditor.tsx` serve solo alle due tendine del danno di un attacco (primario e secondario) e a scrivere la riga del danno.
- **Gravità:** la decisione non le cambiava, restano quelle di prima. TD-02 (bassa) e TD-03 (media) sono lo stesso tipo di difetto con gravità diverse.

Le eccezioni sono 21 elenchi (resistenze e debolezze con «tutti», «fisico» o «precisione», tratti degli elementi e dei Colpi, immunità, nomi di rune, codice che legge schede e dati di prima del Remaster), ognuna con il motivo e le voci esatte: una voce in più o in meno è rossa.

**Limiti:** non vede elenchi costruiti da codice (`filter`, `concat`), valori dei dati JSON, campi a testo libero, tabelle i cui valori sono elenchi (le voci degli elenchi sì). Non prova che un elenco arrivi davvero a una tendina.

## G5.2 — La parola sconosciuta (testo-it)

**Regola:** su un'etichetta di al massimo 4 parole, una parola di almeno 3 lettere che non sta nel «dizionario di base», se il testo non è già segnalato come inglese, grezzo o slug.

**Dizionario di base:** tra le dipendenze non c'è un dizionario italiano, quindi è tutto il testo italiano del progetto: `it.ts`, i `*.it.json`, le descrizioni scritte nel codice, i nomi italiani dei dati, delle lingue e delle creature evocabili (circa 37.000 parole). Una parola che fa parte di un nome inglese dei dati vale solo con almeno tre usi. «chair» e «deedi» non ci sono. **Limite:** il dizionario nasce dai nostri testi italiani, quindi una parola inglese scritta in `it.ts` o in un `*.it.json` (salvo quelle che stanno in un nome inglese dei dati e hanno meno di tre usi) smette di essere sconosciuta.

**Prova sui dati veri**, sulle 29.239 etichette brevi lette da un giro completo (sonda temporanea, poi tolta):

| Dove vale la regola | Testi segnalati | Parole diverse | Che cosa erano |
|---|---|---|---|
| tutte le brevi | 296 | 228 | in gran parte falsi |
| pulsanti, intestazioni, voci di menu, celle | 170 | 159 | oltre la metà falsi: nomi propri, parole italiane rare, titoli |
| solo pannello situazionale e pulsanti/schede | 66 | 73 | falsi quasi tutti da due tabelle fuori dal dizionario (lingue, creature evocabili) |
| come sopra, con le due tabelle e le creature escluse | 15 | 20 | quasi tutto inglese vero |

I numeri della prima e della seconda riga sono di prima di aggiungere le due tabelle e i prestiti già ammessi.

**Adottata ristretta** (come chiedeva la richiesta in caso di troppi falsi): righe del pannello situazionale, pulsanti, schede e voci richiudibili. **Quindi non vede** una parola sconosciuta in un'intestazione, in una cella o in un testo normale.

**Eccezioni motivate:** 16 parole (`SCONOSCIUTE_AMMESSE`: «Ars», «Protea», 11 nomi propri nei nomi italiani dei background, «embargo», «polis», «saloon»); i nomi di creature, con `sconosciuta` aggiunta ai casi già «da decidere nella fase dei fix» (archivio, scheda) più un caso nuovo per il selettore delle evocazioni; il nome originale sotto il titolo in Sfoglia. Le 16 parole e il caso delle evocazioni sono **confermati dal coordinatore**, coerenti con i nomi delle creature.

**Criterio per le righe di questa regola:** un **nome proprio di Golarion è ammesso** (va in `SCONOSCIUTE_AMMESSE` con il motivo); un **nome comune inglese è un difetto** (va nell'elenco dei noti). Passano allo stesso modo le parole che sono **italiane** o latine ma che il dizionario di base non contiene: «embargo», «polis», «saloon», «protea», «ars» non sono nomi di Golarion.

**11 righe nuove** (tutte medie, salvo un `title` basso): «Esploratore delle Badlands», «(Via del Triggerbrand)», «Conoscenza (Gambling)», «(Spezzaramo; solo se: Radiation)», «Disrupting», «Gravitational Morass», «Ideaform», «Lieutenants Sash», «Resistenza Mentale (Buffer Mentale)», «Serpents Kiss», «Vernais Ire». «Badlands» e «Buffer» sono **difetti** (decisione del coordinatore): i nomi sono in «Nomi approvati dall'utente».

**Scenario nuovo** «oggetti sedie»: le due sedie stanno oltre i due blocchi di oggetti che il campione disegna, e senza uno scenario loro il modo normale non avrebbe visto A23.

**Elenco di testo-it:** 997 → **1008 righe** (4 alte, 917 medie, 87 basse), 1086 → **1098 casi**; campione 399 → 405 righe, 435 → 442 casi. Nessuna riga vecchia tolta o cambiata. Con la regola di C9 (sotto) è poi a **1010 righe** (4 alte, 919 medie, 87 basse), **1100 casi**, campione 407 righe e 444 casi: rigenerato con il giro completo, il confronto dà solo le due righe nuove di «Rinforzo» (etichetta in `ShieldOptionsModal`, testo nel modale del Campione), nessun'altra riga tolta o cambiata.

## G9 — Giro in inglese (`testoItEn.*`)

Gli stessi montaggi di testo-it con l'interfaccia in inglese, e solo queste regole: `grezzo`; `slug` (atomi, trattino basso, cammello, e un testo che è **tutto** uno slug: in inglese le parole col trattino dentro una frase sono parole vere); `tratto-slug` (una parola in minuscolo, con o senza trattini, dentro un elemento di classe `trait`, con la correzione sulle maiuscole del CSS descritta sotto); `persistente-virgola` (nei due ordini). Per C1 **tutte le descrizioni inglesi dei dati** con un danno persistente (683) passano dal parser dell'app, perché l'esplorazione ne apre poche. Un test controlla che l'interfaccia fosse davvero in inglese (tre etichette di `en.ts` presenti e le gemelle italiane assenti).

**Una riga per causa** con il numero dei casi nel modo normale e nel completo (`!==`): **37 cause** (erano 47 prima della revisione).

- **C1:** 240 voci dei dati (58 incantesimi, 82 oggetti, 47 talenti, 36 armi, 6 azioni, 6 scudi, 5 armature), compreso Holy Host citato in `qa-giro-l3.md`; più 3 casi visti a schermo nel completo. Sonda sui JSON di incantesimi, talenti, azioni ed equipaggiamento: 313 occorrenze, tutte uscite di un'annotazione (7 senza dadi subito prima, da formule di rango o di livello), nessun falso di prosa.
- **C2:** difetto **basso**, una causa per componente: **9** componenti e **109 casi** nel completo, 3 componenti e 23 casi nel campione. La decisione nomina Sfoglia («in inglese deve mostrare l'etichetta del tratto e non lo slug»); l'ho applicata a tutti i componenti, e il coordinatore l'ha confermato. Un caso è un tratto distinto in un componente: un aggiornamento dei dati può cambiare i numeri.
- **Maiuscole del CSS (rilievo medio della revisione).** happy-dom non carica i fogli di stile: il giro contava «flourish» dove il CSS scrive «Flourish». Prima erano **19 componenti e 231 casi**; ne sono usciti **122 casi di 10 componenti**:

  | Elemento | Regola CSS | Casi usciti |
  |---|---|---|
  | `.trait-tag` | `capitalize` | 115, in 8 componenti (RitualsPanel 38, SpellsPanel 21, WeaponOptionsModal 21, FeatBrowser 12, ArmorOptionsModal 8, SpellBrowserModal 8, FeatsPanel 5, EquipmentBrowser 2) |
  | `.badge.trait` | `capitalize` di `.badge` | 6 (AncestryBrowser) |
  | `.ps-act-traits` | `uppercase` | 1 (la stampa, componente `Section`) |
  | `.gm-trait-badge` | `uppercase` | 0 (dichiarato perché il CSS è così) |

  - **Un mio errore, corretto:** nella prima versione di questa correzione (commit `4f88a224a`) avevo dichiarato il solo `.trait-tag` e scritto che nessun altro elemento dei tratti aveva le maiuscole: la mia ricerca guardava `capitalize` e i selettori con «trait» nel nome, e cercava `badge trait` in un solo ordine. Dava **11 componenti e 116 casi**, di cui 7 falsi. L'ha fatto emergere l'advisor.
  - **Controllo fatto:** con una sonda temporanea nel giro completo, poi tolta, ogni passaggio di un tratto segnalato (11.046) è stato confrontato, con tutta la catena degli antenati, con le 185 voci `text-transform` dei CSS di `src` e con gli stili in linea. Le maiuscole arrivavano solo a `badge trait` e a `ps-act-traits`. Due voci non erano leggibili (un `:is(…)` spezzato sulla virgola): è una regola che mette `none`. Il giro rifatto dopo la correzione perde esattamente quei 7 casi.
  - **Regola:** dentro un elemento di `MAIUSCOLE_SUI_TRATTI` (la proprietà si eredita) una parola semplice va bene se, con le maiuscole del CSS, è uguale all'etichetta inglese dell'app (`formatTraitLabel`); **trattini e cifre restano difetti** («Versatile-P», «Deadly-D8», «Off-Guard»). `.badge` da solo non è in elenco, perché più regole gli tolgono le maiuscole secondo il contesto.
  - **Guardie** (in `testoItLib`, quindi in `test:guardie`): ogni voce ha la sua regola nei CSS; una regola `capitalize` o `uppercase` su un selettore con «trait» fuori elenco è rossa; e nei componenti una classe di tratto scritta insieme a una classe che mette le maiuscole dev'essere in elenco (questa avrebbe trovato `badge trait`). **Non vedono** le maiuscole ereditate da un antenato senza «trait»: per quello c'è stata solo la sonda.
  - **Che cosa resta:** 72 slug diversi, di cui **7 con trattino o cifra** (`deadly-d8`, `jousting-d6`, `range-100-300`, `thrown-10`, `thrown-20`, `two-hand-d12`, `two-hand-d8`) e **65 parole semplici**, in elementi a cui la sonda non ha visto arrivare maiuscole (per esempio `trait-badge`): a schermo in minuscolo, quindi difetti. «Restano solo trattini e cifre» vale **dentro** gli elementi con le maiuscole.
  - **Le due letture danno lo stesso numero.** Per l'etichetta dell'app «off-guard» è «Off-Guard», uguale a ciò che mostra il CSS: il solo confronto lo assolverebbe, mentre la revisione lo mette tra i difetti. Ho seguito la revisione. Sui dati di oggi **nessuno** slug di questo tipo compare sotto le maiuscole (il giro li annota in `audit-out/testoItEn.json`, campo `colTrattinoComeLEtichetta`: elenco vuoto). **Cambiato nell'integrazione delle estensioni** (revisione di #356): «off-guard» sotto le maiuscole del CSS **non è un difetto**, perché a schermo si vede l'etichetta dell'app; restano difetti gli slug con cifre e quelli che non si leggono come l'etichetta (`eTrattoLeggibile`, `scanSchermoEn`; vedi `integrazione-estensioni.md`).
  - **Non verificato nel browser:** la lettura è dei fogli di stile; la maiuscola dopo il trattino segue gli esempi della revisione.
- **Visti per strada** (alte): `{actor|flags…}` e `{item|flags…}` non risolti, la chiave mancante `esotericPolymath.inRepertoire`, un `@UUID[` in una descrizione. Medie: 13 condizioni del pannello con «Action: Perform: …». Basse: due `aria-label` col nome dell'icona.

**Harness:** la lingua del giro è un parametro (`impostaLingua`); l'attesa dei caricamenti dell'archivio creature riconosceva solo i testi italiani, e in inglese la corsa a tempo sarebbe tornata: ora riconosce anche quelli di `en.ts` (e il «Close» delle finestre), con due asserzioni nel test dello scanner.

## Durata

| Corsa | Durata |
|---|---|
| `tipiDanno` | circa 13 s di corsa, 3 s di test |
| scanner (`testoItLib`) | circa 20 s di corsa, 2-3 s di test |
| testo-it normale, due corse a freddo | 132 s e 132 s |
| testo-it completo | 915 s (scrittura: 750 s e 842 s) |
| inglese normale | 108 s e 122 s (le due corse da cui ho scritto l'elenco), 116 s con l'elenco compilato |
| inglese completo | 764 s e 839 s; dopo la revisione da 698 a 744 s |

`audit:effects` cresce di un file da circa 2 minuti (`testoItEn`, più `tipiDanno` di pochi secondi), e il modo normale di testo-it è salito a 132 s.

`tipiDanno` ora è in `test:guardie` (`GUARDIE_AUDIT`, 11 file). `docs/DELEGA.md` non è cambiato: non ha un elenco dei file, rimanda a `scripts/test-guardie.mjs`.

## Stabilità

- Inglese: le due corse normali hanno le stesse cause e gli stessi casi, elenco per elenco (15.287 e 15.288 testi letti). Il completo ha, per ogni causa del campione, gli stessi casi del campione. Due giri completi hanno le stesse cause e gli stessi casi (23.978 e 23.983 testi letti, 3.527 clic); con l'elenco compilato sono verdi il completo (7 su 7) e il normale (6 passati, 1 saltato).
- Italiano: il giro completo di verifica e le due corse normali hanno gli stessi casi del campione (405 righe, elenco identico); le due normali anche gli stessi totali (18.936 testi, 473 clic, 345 montaggi). Il completo è verde sui numeri scritti dalla rigenerazione.

## Corsa in un solo worker

A lavoro committato, `maxForks=1`: le 10 guardie di `src/audit`, `testoIt` e `testoItEn` in modo normale, `tipiDanno` e `inventarioCopertura`: **14 file passati, 169 test passati e 4 saltati, 254 s**. `testoItEn` è girato dopo `testoIt` nello stesso processo (l'ordine nel registro lo mostra per ultimo). Comprende due prove aggiunte dopo il primo commit: nel giro inglese «un caso in più o in meno sotto una causa nota è rosso», e in `tipiDanno` la tabella intera offerta con un altro nome da un modulo (buco chiuso: la lettura guardava le tabelle uniche solo nei `.tsx`).

## Esportazione verso Obsidian

I due elenchi noti nuovi sono in `scripts/obsidian/fonti.mjs`, con le zone dell'inventario:

| Nota | Note di difetto | Zone | Casi |
|---|---|---|---|
| «Tipi di danno» | 6 (3 medie, 3 basse), una per ID | TD-01 e TD-02 «Armi, danni, dadi, impulsi»; TD-03, TD-06 e TD-07 «Difese, condizioni, buff ed effetti»; TD-05 «Lato GM» | quelli di `KNOWN_CASES`; se l'elenco non torna l'esportazione si ferma, come per un ID senza zona |
| «Testo in inglese» | 8 (3 alte, 3 medie, 2 basse), una per motivo e gravità | «Testo italiano a schermo», come le voci di lingua di «Lingua e layout»: l'inventario non ha una zona per il testo inglese | quelli del giro completo; il campione sta nelle righe |

Nel test dell'esportazione ci sono 4 prove nuove, tutte viste rosse rompendo per un momento gli adattatori (controllo dei casi tolto, una causa saltata, un caso in più). Prova a mano con `--vault` su una cartella temporanea, dopo la revisione: 412 file, 0 avvisi (409 prima di C9 e di TD-06 e TD-07). Il vault vero non è stato toccato.

## Nomi approvati dall'utente (2026-11-28)

**Nessuna traduzione è stata cambiata:** le righe di testo-it restano difetti noti finché il fix non cambia il testo.

| Inglese | Oggi | Approvato dall'utente |
|---|---|---|
| Badlands | nel background «Esploratore delle Badlands» | **«Terre desolate»** |
| Mental Buffer (talento da Psichico) | Buffer Mentale | **«Ammortizzatore Mentale»** |

Per chi correggerà (cose viste, non toccate):

- Il nome intero del background «Badlands Scout» non era nel messaggio: componendolo verrebbe «Esploratore delle Terre desolate».
- **Punto aperto:** «Badlands» è reso anche in altri due modi: «Calanchi» in `translations.ts` (e «Conoscenza (Calanchi)» nella descrizione italiana dello stesso background) e «Orco delle Lande Desolate» per l'eredità «Badlands Orc». Fin dove vale «Terre desolate» **lo chiede il coordinatore all'utente**. Alla chiusura, `docs/HANDOFF.md` sulla base (`8c63c62ff`) registra «Badlands «Terre desolate» ovunque»: se è la risposta, il punto è chiuso; a me non è ancora stata comunicata.
- «Buffer Mentale» è scritto in `translations.ts` e anche a mano in `PsychicModal.tsx`: vanno cambiati entrambi.

Le mie proposte erano «Esploratore dei Calanchi» (superata) e «Ammortizzatore Mentale» (approvata).

## Decisioni prese dal coordinatore

1. TD: il criterio per elenco (G5.1). 2. C2: difetto basso. 3. Le 16 parole e il caso delle evocazioni: confermati. 4. «Badlands» e «Buffer»: difetti; i nomi sono approvati dall'utente (sopra). 5. `tipiDanno` in `test:guardie`. 6. Gli elenchi noti nuovi vanno nell'esportazione verso Obsidian.

## Comandi eseguiti

Vitest con `maxForks` 1 o 2, un comando pesante alla volta.

- `npm run generate:pf2e-data`: dati invariati.
- `tipiDanno` 11/11; scanner (`testoItLib`) 60/60.
- testo-it: un giro completo sulla base prima delle modifiche (12 passati, 1 saltato: l'elenco noto reggeva); due rigenerazioni con `AUDIT_FULL=1 TESTO_IT_WRITE=1` (rosso solo «nessun difetto nuovo», contro l'elenco di prima); poi completo e due normali verdi.
- inglese: due normali e un completo a elenco vuoto, poi completo e normale con l'elenco compilato, verdi.
- **`npm run test:guardie`: tutto verde in 208 s** (principale 63 file, 3694 passati e 11 saltati; audit 10 file, 138 passati; isolati 1 file, 2), lanciato quando non girava nessun altro vitest né Playwright.
- `npm run lint`: 62 avvisi (il tetto), 0 errori. `check:delegato -- --base origin/lavoro/migliorie-6 --allow "src/audit/testoIt*,src/audit/tipiDanno*,docs/report/audit-testo-estensione.md"`: **ESITO VERDE** (senza `--audit`).
- Dopo le modifiche seguite al primo commit (`tipiDannoLib` compreso): la corsa in un solo worker (sopra); 9 file di scansione dei sorgenti della configurazione principale 73/73; `npm run lint` 62 avvisi, 0 errori; `check:delegato` con in più `docs/lezioni/sessioni-messaggi.md` nell'`--allow`: **ESITO VERDE**. `test:guardie` non è stato ripetuto.

**Dopo le decisioni** (base `b53ea55d7` unita):

- `obsidianEsporta` 42/42, `tipiDanno` 12/12, scanner (`testoItLib`) 60/60.
- `npm run test:guardie`: **tutto verde in 219 s** (principale 63 file, 3694 passati e 11 saltati; audit **11** file, 150 passati; isolati 1 file, 2), partito quando non girava nessun altro vitest né Playwright.
- Giro in inglese normale: 7 passati, 1 saltato (104 s).
- `npm run lint`: 62 avvisi, 0 errori. `check:delegato -- --base origin/lavoro/migliorie-6` con in più nell'`--allow` `scripts/test-guardie.mjs`, `scripts/obsidian/fonti.mjs` e `src/audit/obsidianEsporta.audit.test.ts`: **ESITO VERDE** (senza `--audit`).
**Dopo la regola di C9:**

- `glossarioVietati` e `caratteriSospetti` 37/37.
- testo-it: giro completo con rigenerazione (805 s; rosso solo «nessun difetto nuovo», contro l'elenco di prima, 12 passati); poi giro normale verde, nello stesso comando di `obsidianEsporta` e `testoItLib`: 3 file, 113 passati e 3 saltati.
- **`npm run test:guardie`: tutto verde in 211 s** (principale 63 file, 3695 passati e 11 saltati; audit 11 file, 151 passati; isolati 1 file, 2).
- `npm run lint`: 62 avvisi, 0 errori. `check:delegato -- --base origin/lavoro/migliorie-6` con in più nell'`--allow` i due JSON del glossario, `glossarioVietati.test.ts` e `docs/GLOSSARIO-IT.md`: **ESITO VERDE** (senza `--audit`).
**Dopo la regola allargata ai gradi:**

- I 6 file di prova che usano `glossarioLib` o `regoleTestoIt`: 76/76.
- testo-it: giro completo con rigenerazione 13/13 (787 s), elenco identico; poi giro normale con `obsidianEsporta`, `testoItLib` e `inventarioCopertura`: 4 file, 115 passati e 3 saltati.
- **`npm run test:guardie`: tutto verde in 212 s** (principale 3696 passati e 11 saltati; audit 151; isolati 2).
- `npm run lint`: 62 avvisi, 0 errori. `check:delegato` con in più `src/i18n/glossarioLib.ts` nell'`--allow`: **ESITO VERDE** (senza `--audit`).
**Dopo la revisione** (0 alte, 1 media, 0 basse e due note):

- Giri inglesi completi, in ordine: contro l'elenco di prima (rosso sui conteggi); contro l'elenco col solo `.trait-tag`, 8/8; con la sonda temporanea, 8/8; dopo aver dichiarato tutti gli elementi con le maiuscole, rosso solo sui conteggi (spariscono le 2 cause).
- L'**elenco finale** (37 cause) è verificato con un confronto riga per riga contro l'uscita di quell'ultimo giro completo (nessuna differenza) e con il giro **normale** verde, nello stesso comando di `obsidianEsporta`, `testoItLib`, `tipiDanno` e `inventarioCopertura`: 5 file, 130 passati e 1 saltato. **Non** l'ho rilanciato in modo completo.
- testo-it normale dopo la prima correzione della revisione: 10 passati, 3 saltati (le modifiche successive alla libreria toccano solo l'elenco usato dal giro inglese).
- **`npm run test:guardie` sul codice finale: tutto verde in 206 s** (principale 63 file, 3696 passati e 11 saltati; audit 11 file, 157; isolati 2).
- `npm run lint`: 62 avvisi, 0 errori. `check:delegato` con lo stesso `--allow`: **ESITO VERDE** (senza `--audit`).

Un mio primo comando in coda aspettava che sul PC non girasse **nessun** test e dopo 40 minuti ha rinunciato; poi ho seguito la regola aggiornata dal coordinatore (un comando pesante per sessione; PC libero solo per `test:guardie` e il browser).

## Non verificato

`audit:effects` completo, suite completa, `test:isolated`, build, CI, browser (comprese le maiuscole dei tratti). I conteggi del giro completo dell'elenco finale sono controllati per confronto con l'ultimo giro completo, non da un giro completo rilanciato contro di esso. testo-it dopo la regola allargata: l'ultimo giro completo è passato 13/13 contro l'elenco attuale di 1010 righe; dopo la revisione ho rifatto il solo giro normale. La corsa in un solo worker non è stata ripetuta dalle decisioni in poi. `tsc -b` non guarda `src/audit`.

## Da ricontrollare nel browser

Nessun codice dell'app è cambiato. Resta da confermare a occhio la lettura dei CSS, in inglese: un tratto nella finestra di dettaglio (`DetailModal`, atteso in minuscolo) e uno sotto `.trait-tag` (per esempio un incantesimo nel pannello Incantesimi, atteso con la maiuscola, anche dopo il trattino).

## Checklist

1. Test rosso prima del fix: non applicabile (nessun fix); le prove di rosso sono in «Esito».
2-3. Stringhe e nomi inglesi: non applicabile all'app.
4-7, 9, 11 (regole di gioco cambiate), 13: non applicabili.
8. Desktop e mobile: gli audit montano entrambi come prima.
10. Il report dice quello che fa il codice: sì, numeri dalle corse; i limiti sono scritti.
11. Regola dal manuale: sì per i tipi di danno (Player Core p. 409).
12. Advisor: sì, ma in ritardo (sotto).
14. Test dell'area: sì (vedi «Comandi eseguiti»).
15. Tutte le strade dello stesso dato: sì per i tipi di danno (tutti gli elenchi del codice).
16. Collisioni e doppioni: sì (chiavi uniche, con test).

## Test visti rossi prima del fix

Nessun fix. Rossi visti: A3, C5, A23 e il giro inglese a elenco vuoto (tabella in «Esito»); dopo le decisioni, `tipiDanno` con la riga TD-04 tolta e senza eccezione, e le 4 prove nuove di `obsidianEsporta` con gli adattatori rotti per un momento (tutte le modifiche temporanee tolte). Per C9 i rossi sono nella sua sezione. Dopo la revisione: le due prove nuove dei tratti sotto le maiuscole del CSS rosse con elenco e funzione ancora vuoti; il primo giro inglese completo contro l'elenco di prima rosso sui conteggi (8 cause sparite); la prova nuova del controllo inverso rossa con la funzione vuota; con la funzione scritta e prima di TD-06 e TD-07, l'audit rosso sui sette tipi mancanti veri; le tre prove su `badge trait`, stampa e distintivo del GM rosse prima di dichiarare quegli elementi (il controllo sui componenti elencava i tre file con `badge trait`).

## Advisor

La prima consultazione è arrivata **dopo** che avevo già scritto buona parte del codice (le regole chiedevano prima di cominciare): è stata una mia mancanza.

1. **A codice in parte scritto:** nel giro inglese l'attesa dei caricamenti era cieca; leggere le righe nuove prima di tenerle (i «nomi originali» di Sfoglia); un'ancora che l'interfaccia fosse in inglese; provare C5 con un rosso; le tabelle lette con `Object.keys`; segnare «da decidere» ciò che va oltre sacro ed empio.
2. **Dopo il primo commit:** la corsa in un solo worker con i file nuovi; una prova fissa sul conteggio del giro inglese; il buco delle tabelle uniche nei moduli `.ts`; la sezione «Decisioni richieste» e il limite del dizionario.
3. **Giro delle decisioni, prima di modificare:** leggere l'esportatore e le due prove; gli elenchi noti prima dell'adattatore (l'esportazione rifiuta «da decidere»); TD-04 tolta e vista rossa prima dell'eccezione; `DELEGA.md` senza modifiche; l'adattatore che si ferma se i casi non tornano o manca la zona; mai l'esportazione senza `--vault`; dire che C2 su 19 componenti è una mia lettura.
4. **Dopo il commit delle decisioni:** rilanciare l'esportazione sul codice committato (le prove di rosso avevano toccato `fonti.mjs`) con `inventarioCopertura`: **2 file, 44 test passati**; nessun test del giro italiano legge il testo dei motivi (solo la lunghezza); sulla base c'erano 2 commit nuovi, solo `docs/HANDOFF.md`, senza sovrapposizioni.
5. **Prima di coprire C9:** solo le due forme chieste; le prove viste rosse prima della regola; testo-it legge lo stesso glossario e non la sua whitelist, quindi va rigenerato e confrontato (solo righe nuove di «Rinforzo»); non allargare la regola ma segnalare ciò che non copre.
6. **Dopo il commit di C9:** lanciare `inventarioCopertura`, che non è in `test:guardie` e non girava da prima della regola: **verde (2 test)**.
7. **Prima di allargare la regola ai gradi:** lo schema da solo non avrebbe visto `champion.ts`, perché la scansione toglie il testo dei collegamenti; un'opzione della sola regola, non una modifica per tutte; la prova rossa con il testo vero della riga 24; dire che femminile e plurale sono un'aggiunta mia.
8. **Dopo il commit dei gradi:** cercare chi altro usa le librerie del testo: fuori dai file di testo-it solo `regoleTestoIt.ts` e i 6 file di prova già lanciati (76/76); nessun altro audit.
9. **Prima di correggere i rilievi della revisione:** applicare il confronto con l'etichetta e dire il conteggio nelle due letture; `closest('.trait-tag')`; controllare che i componenti senza `.trait-tag` tengano i loro numeri; il giro completo non ha un modo di scrittura e i suoi conteggi vanno verificati con un secondo giro; per il controllo inverso dichiarare gli elenchi, aspettarsi il sanguinamento nei buff, fallire se un elenco non si trova; la tendina è quella di «Aggiungi resistenza», non un filtro; spiegare perché «embargo», «polis» e «saloon» passano.
10. **Dopo il primo commit della correzione:** la frase «nessun foglio di stile mette le maiuscole a quegli elementi» non era coperta dalle ricerche fatte, perché `text-transform` si eredita: raccogliere tutte le regole con qualunque valore e controllare gli antenati. Aveva ragione: c'erano `badge trait` e la riga dei tratti della stampa (7 falsi difetti, corretti sopra).

## C9 — «Runa di Rinforzo (Minore)»

Decisione dell'utente: il nome è **«Runa di Rinforzo (Minore)» ovunque**, anche nel pannello del Campione, nell'etichetta della tendina e nelle descrizioni. Regola `runa-rinforzo` in `glossario-vietati.json`, maiuscole o minuscole:

- «runa/rune» seguita da «Rinforzo» **senza «di»**;
- «runa/rune di Rinforzo» seguita da un **grado senza parentesi**: minore, inferiore, moderato, superiore, maggiore, supremo. Il coordinatore ha elencato queste sei forme; **ho aggiunto anche il femminile e il plurale** («moderata», «suprema», «minori»…), perché il grado può concordare con «runa».

Non scatta su «Runa di Rinforzo (Minore)», «la runa di rinforzo del tuo livello (inferiore al 7°…)», «Runa di rinforzo concessa», «(Rinforzo Moderato)». Il glossario a parole è aggiornato (`GLOSSARIO-IT.md`, una riga).

**Modifica al codice dei controlli (`glossarioLib.ts`):** la scansione dei testi toglie per intero i collegamenti `@UUID[…]{testo}`, e nella descrizione del Campione «Rinforzo» è proprio il testo di un collegamento: allargare solo lo schema non avrebbe visto niente. Ho aggiunto a una regola l'opzione `testoDeiCollegamenti`, che fa leggere anche quel testo, **usata solo da `runa-rinforzo`**; le altre regole leggono come prima (una prova lo controlla).

**Eccezioni temporanee** in `glossario-whitelist.json` («da correggere nella fase dei fix»):

| File | Chiave | Testo |
|---|---|---|
| `src/i18n/it.ts` | `shield.reinforcingRune` | «Runa rinforzo» (etichetta della tendina dello scudo) |
| `src/utils/championBlessingSystem.ts` | `descriptionIt@75` | «la runa Rinforzo minore» (pannello del Campione) |
| `src/data/classFeatureDescriptionsIt/` | `Blessing of the Devoted`, `Blessed Shield` | «la runa di Rinforzo minore» (`champion.ts`, righe 12 e 24) |

La chiave di `championBlessingSystem.ts` è il numero di riga: se il file cambia sopra quella riga, l'eccezione va aggiornata (il test lo dice). Chi corregge un testo toglie anche la sua eccezione e, se c'è, la sua riga in `testoIt.known.ts`.

**Rossi visti:** prima della regola, la prova nuova di `glossarioVietati.test.ts` e quella di `testoItLib`; aggiunta la regola e prima delle eccezioni, «nessun termine vietato fuori dalla whitelist» rosso esattamente sui testi delle prime due righe della tabella (la scansione dei componenti è rimasta verde); il giro completo di testo-it, contro l'elenco di prima, rosso solo su «nessun difetto nuovo» con le due righe.

**Rossi visti per i gradi:** prima della modifica, la prova nuova con il testo vero della riga 24 (collegamento compreso) e quella di `testoItLib` con il testo come si legge; con la regola allargata e prima delle eccezioni, «nessun termine vietato fuori dalla whitelist» rosso esattamente su `Blessing of the Devoted` e `Blessed Shield`. Una ricerca in tutti i sorgenti (testo dei collegamenti compreso, esclusi i dati di Foundry e i generati) trova solo quei due casi.

**testo-it dopo la regola allargata:** giro completo con rigenerazione, 13 test su 13 contro l'elenco di prima (787 s): 1010 righe, nessuna nuova, tolta o cambiata. Quindi **per i due testi di `champion.ts` la guardia è la scansione statica**: non ho verificato se l'audit a schermo disegna quella descrizione (e se la disegna con un collegamento che non è tra i tag in linea, la frase gli arriva spezzata).

**Non è il nome con il grado, e la regola non li guarda:** le forme generiche «la runa di rinforzo del tuo livello».

**Limite:** il ramo dei gradi scatta anche su un paragone («una runa di rinforzo superiore a…»). Oggi non ce ne sono; se ne nasce uno, va in whitelist come `falso-positivo`.

Lezione nuova: `docs/lezioni/sessioni-messaggi.md` — i comandi in coda che aspettano il PC del tutto libero non partono mai con più sessioni al lavoro.
