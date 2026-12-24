# Analisi delle mancanze della fase 3 (Plan e selettore talenti)

Data 2026-11-14. Analisi di sola lettura, branch `lavoro/fase3-chiusura`, nessun file di codice toccato. Destinatario: Coord-B.
Fonti: codice (`LevelSidebar.tsx`, `levelSections.ts`, `PlanChoiceModal.tsx`, `FeatBrowser.tsx`, `DesktopCharacterLayout.tsx`, `MobileCharacterSheet.tsx`, `CharacterSheetPage.tsx`), `docs/BUG-REGISTRO.md`, `docs/handoff/INDICE.md`, scatti di Pathbuilder in `reference/ScreenDesktop/` (064435, 064522, 064703, 064924, 065130).
Verifica nel browser: NON eseguita (nessun punto era indecidibile dal codice). Ciò che dipende dal rendering resta "non verificato a schermo" (vedi fondo).

## Premessa sugli scatti di Pathbuilder
Nel Plan di Pathbuilder (scatto 064435) i **contatori** sono i numeri sulle icone a ingranaggio del livello 1 (Set Abilities 4, Skill Training 3, Class Skill 1; spuntati quando completi). Non c'è un totale delle scelte mancanti né una sezione "scelte in sospeso". "Hide Plan" è un bottone in alto a sinistra. I talenti gratuiti sono righe di testo "Free Feat: <nome>" sotto gli slot. Il selettore (scatto 064522) ha schede per FONTE (General / Regional / Campaign / Custom / All), tre menu di filtro (All Feats / All Abilities / All skills), pulsante filtro, pulsanti Accept / Cancel / PRD / Custom. Gli scatti non mostrano nessuna sotto-scelta di talento nel Plan (il Guerriero di livello 1 non ne ha): "tendine sotto il talento" è quindi un requisito di `OBIETTIVI.md`, non verificabile dagli scatti.

## Punti di `OBIETTIVI.md` §2, uno per uno

### Colonna Plan

| Punto | Stato | Prova | Cosa serve | Stima |
|---|---|---|---|---|
| Costruzione livello per livello in un'unica colonna | fatto | `levelSections.ts:193` (ciclo 1-20), `LevelSidebar.tsx:106`; mobile: tab Build `MobileCharacterSheet.tsx:254` | niente | - |
| Slot cliccabili (eredità, talenti per tipo, aumenti caratteristica/abilità) | fatto | `levelSections.ts:200-277` (ascendenza, retaggio, background, classe, boost), `:374-468` (slot talento per tipo, "Non selezionato"), `:325-354` (aumenti abilità, anche custom) | niente | - |
| Contatore delle scelte mancanti | fatto (come Pathbuilder) | badge numerico sull'icona per boost e abilità: `LevelSidebar.tsx:190-203`, mobile "n / m" `MobileCharacterSheet.tsx:214`; righe figlie senza risposta in rosso (`choiceRequired`, `levelSections.ts:602`) | opzionale (decisione D1): un riepilogo totale o per livello. Esiste già codice morto per una sezione "Scelte in sospeso" (livello 0): `LevelSidebar.tsx:111-116` e `MobileCharacterSheet.tsx:255` la disegnano, ma `buildLevelSections` non la produce mai (solo livelli 1-20) | piccolo se si vuole |
| Sotto-scelte come tendine sotto il talento | **parziale** | le righe figlie stanno indentate sotto il genitore (`levelSections.ts:594-620`, `LevelSidebar.tsx:175` marginLeft 16), ma il clic apre un modale (`PlanChoiceModal.tsx`, `levelSections.ts:604`) con dentro il `<select>`; non è una tendina in riga | tendina inline nella riga per le scelte semplici (elenco chiuso, non testuale, non descrittivo): nuovo campo su `BuildChoice` (opzioni, valore, `onChange`), `ctx` di `buildLevelSections` con `onCharacterUpdate` per chiamare `choice.select(...)`. Modale invariato per le scelte descrittive, testo libero e mobile | medio (decisione D2) |
| Privilegi di classe al livello in cui arrivano | fatto | `levelSections.ts:630-688` (privilegi di classe, privilegi concessi da talenti di altre classi, azioni concesse, privilegi di ascendenza), con descrizione al tocco (`LevelSidebar.tsx:229`) | niente | - |
| Talenti gratuiti ("Free Feat") sotto la loro origine | fatto | background al livello 1: `levelSections.ts:233-250` (subito dopo la riga Background); retaggio/classe/specializzazione: `:552-582` (riga "Talento gratuito" nel livello); figli di ChoiceSet non duplicati `:564` | nota: quelli di retaggio compaiono dopo gli slot, non sotto la riga Retaggio (come in Pathbuilder, dove stanno in fondo agli slot): nessun intervento | - |
| Nascondibile | fatto desktop, n/a mobile | `DesktopCharacterLayout.tsx:133-146` (stato in `localStorage` `pf2e-plan-visible`), bottone `:691-698`; sul mobile il Plan è la tab Build | solo cosmetica: il bottone ha stile in linea (`position:absolute; left:4; bottom:4; font 12px`), poco visibile rispetto a "Hide Plan" in alto di Pathbuilder. Da guardare nel QA, non è una mancanza funzionale | piccolo, opzionale |

### Selettore talenti

| Punto | Stato | Prova | Cosa serve | Stima |
|---|---|---|---|---|
| Schede classe / dedica / archetipo / tutti | **parziale** | `FeatBrowser.tsx:389-416,730-750`: schede Classe (o Abilità) / Dedizioni / Talenti di archetipo / Archetipi di classe, con contatori, nascoste se ce n'è una sola. **Manca la scheda "Tutti"**; per ascendenza e generali non ci sono schede (sono una lista sola) | aggiungere un pseudo-tab "Tutti" (lista unita delle altre) in `FeatBrowser.tsx` e chiave i18n `feats.kind.all`; non toccare `FeatKind` (usato da `initialKindTab` e dai test). Decisione D3 sulla posizione (prima o ultima) | piccolo-medio |
| Selezionabili in alto, non disponibili in grigio ma consultabili | fatto | `FeatBrowser.tsx:813` classi `prereq-unmet` / `level-too-high` / `already-owned` (CSS `desktop.css:7659-7680`), dettaglio apribile con motivi (`:930-943`, `rowTooltip :564`), "Seleziona" disabilitato (`:1041`); ordinamento "idonei prima" `:507-520` | niente | - |
| Dettaglio con tratti / testo / fonte | **parziale** | tratti localizzati `:915-921`, testo `:967`, prerequisiti `:923-965`, talenti concessi `:970`. **Manca la fonte**: `LoadedFeat.source` (titolo della pubblicazione) esiste (`pf2e-loader.ts:401,867`) ma `FeatBrowser.tsx` non lo mostra; la chiave `browser.source` = "Fonte" esiste già in `it.ts:2412` | riga "Fonte: <titolo>" nel blocco `detail-meta` | piccolo |
| Ordinamento / ricerca / filtro | parziale | ordinamento nome o livello `:679-686`; ricerca su nome EN/IT, alias Remaster, tratti, prerequisiti `:436-445`; filtri livello `:667`, abilità `:690`, "Nascondi Legacy" e "Nascondi non disponibili" `:707-726`. Mancano: (a) filtro per tratto (Pathbuilder ha menu "All Feats / All Abilities / All skills" + pulsante filtro; il loro contenuto esatto non è documentato) (b) il filtro livello elenca anche livelli senza risultati nello slot aperto: `availableLevels` (`:192-195`) parte da TUTTI i talenti con livello ≤ slot, non da `slotFeats` (registrato come parte di B271) | (b) calcolare `availableLevels` da `slotFeats` (fix chiaro). (a) decisione D4: serve davvero? | (b) piccolo; (a) medio |
| Link alle regole | fatto | `FeatBrowser.tsx:905-913` (ricerca su 2e.aonprd.com col nome inglese, chiave `feats.rules` "Regole") | niente | - |
| Svuota | fatto | `FeatBrowser.tsx:1009-1028` con conferma che riporta numero di talenti, livelli e avviso Dedizioni (`clearFeatSlotConfirm.ts`); passato a tutti e cinque i selettori (`CharacterSheetPage.tsx:679-750`) | niente | - |
| Desktop e mobile | fatto nel codice, non verificato a schermo | il mobile riusa lo stesso `FeatBrowser` a tutto schermo (`mobile-character-sheet.css:326-331`); B081 chiuso; la tab Build mobile mostra le stesse righe del Plan | un giro di QA mobile e desktop sulle modifiche dei lotti qui sotto (percorsi in lista chiusa) | piccolo |

## Bug aperti del registro che toccano la fase 3
Ho letto le righe aperte di area `talenti`, `builder-livelli`, `layout-*`. Quelle che incidono su Plan/selettore:
- **B271** (builder-livelli, aperto, bassa): "filtro livello con voci a 0" = il punto (b) sopra, correggibile; il resto della riga (apertura a freddo ~450 ms, nav 360 px "Personaggi" troncato) non riguarda il selettore in modo diretto.
- **B306** (talenti/ui-flusso, aperto, non indagato): "Invidia del Talento" (liv. 7) compare nel menu del secondo slot e non nel primo. Non ho trovato il codice responsabile in questa analisi: va indagato prima di metterlo in un lotto (probabile filtro dei menu di `featPlanChoices.ts` / `distinctAcrossCopies`).
- **B200** (talenti, aperto): dettaglio di Duelist Dedication con testo "Quick Drawfeat"/"Duelist"; probabile nel blocco "Talenti concessi" (`FeatBrowser.tsx:970-996`, nome ricavato dall'uuid). Non verificato.
- **B351 / B361** (layout 768): in lavorazione in un altro worktree, fuori da questo report.
- B107-B110, B122, B327-B328 e simili (opzioni non consumate, talenti non implementati, prerequisiti): sono di regole/ricalcolo, non di parità del Plan/selettore; non bloccano la fase 3.

## Scelte di design NON decise (da portare al coordinatore o all'utente)
- **D1** Riepilogo delle scelte mancanti (totale o per livello): Pathbuilder non lo ha. Aggiungerlo è opzionale; se sì, come badge nell'intestazione di livello (consigliato) e non come righe duplicate (la regola dell'utente del 2026-11-13 contro i duplicati vale per il pannello situazionale, per il Plan non è decisa). Se non lo si vuole, rimuovere il codice morto del livello 0.
- **D2** Sotto-scelte: tendina inline nella riga del Plan (come dice `OBIETTIVI.md`) o modale (oggi, comportamento che l'utente può aver già approvato con le fasi "Plan choices"). Consiglio: inline solo per le scelte semplici con meno di ~20 opzioni; il resto resta nel modale.
- **D3** Scheda "Tutti" del selettore: prima o ultima, e se vale anche per gli slot ascendenza/generali (oggi senza schede).
- **D4** Filtri aggiuntivi (tratto, caratteristica, tipo di talento): quali. Il riferimento Pathbuilder non è documentato nel repo.

## Lotti di implementazione proposti (aree di file disgiunte)

**Lotto F3-A: rifiniture del selettore** (solo `FeatBrowser.tsx` + test + i18n)
1. Riga "Fonte" nel dettaglio (`selectedFeat.source`, chiave `browser.source`). Prova: test di componente (stile `FeatBrowserSortIt.test.tsx`) con un talento con `source: 'Player Core'` → nel dettaglio compare "Fonte" e il titolo; con `source: ''` non compare.
2. `availableLevels` derivato da `slotFeats` (chiude la parte di selettore di B271). Prova: slot di talenti di ascendenza a livello 5 per un'ascendenza con talenti solo ai livelli 1, 5 → il menu offre solo "Livello 1" e "Livello 5" e nessun livello senza risultati.
3. Scheda "Tutti" (dopo D3). Prova: slot di classe di un Guerriero con Dedizioni e archetipi presenti → la scheda "Tutti" mostra un numero uguale alla somma dei contatori delle altre schede; la ricerca vale su tutte.
File: `src/components/desktop/FeatBrowser.tsx`, `FeatBrowser*.test.tsx`, `src/i18n/en.ts` + `it.ts` (solo piccole aggiunte). Stima totale: piccolo-medio.

**Lotto F3-B: sotto-scelte come tendine nel Plan** (dopo D2; solo Plan)
1. Tendina inline per le righe figlie semplici. Prova: PG con un talento a ChoiceSet con ≤20 opzioni → la riga figlia contiene un `<select>`; cambiare il valore chiama `choice.select` e il talento conserva la nuova scelta dopo `recalculateCharacter` (test su `levelSections` + componente `LevelSidebar`); una scelta descrittiva o testuale apre ancora il modale.
2. Stesso comportamento coerente sul mobile (decisione: mantenere il modale sul mobile, dove la tendina nativa è già ok: da confermare).
File: `LevelSidebar.tsx`, `levelSections.ts` (+ `levelSections.test.ts`), `DesktopCharacterLayout.tsx` (solo il passaggio di `onCharacterUpdate` in `ctx`), CSS del Plan in `desktop.css` (leggere `docs/CSS-MAPPA.md`); `MobileCharacterSheet.tsx` solo se serve. Stima: medio.

**Lotto F3-C: B306 e chiusura** (indagine + QA)
1. Indagare B306 (due slot di talento di abilità/Invidia del Talento con filtro diverso). Prova: PG con due slot dello stesso tipo allo stesso livello → entrambi i menu offrono le stesse voci.
2. QA mirato in lista chiusa (desktop e mobile 375): Plan con tendina inline, selettore con "Fonte" e scheda "Tutti", Svuota, nascondi Plan.
3. Eventuale D1 (badge scelte mancanti) o rimozione del codice morto del livello 0 (`LevelSidebar.tsx:111-116`, `MobileCharacterSheet.tsx:255`).
File: `featPlanChoices.ts` (da confermare), `LevelSidebar.tsx`/`MobileCharacterSheet.tsx` per D1. Stima: piccolo-medio. Da fare DOPO i lotti A e B (tocca i loro file).

A e B si possono assegnare in parallelo (file diversi, salvo `it.ts`/`en.ts`: il coordinatore risolve i conflitti).

## Stima della % attuale della fase 3
La stima corrente di HANDOFF (~85%) è giusta, forse leggermente prudente sul Plan e generosa sul selettore. Conteggio: Plan 5 punti su 6 pieni (manca solo la tendina inline, D2; il contatore è già come Pathbuilder); selettore 3 su 6 pieni e 3 parziali, tutti da piccoli (fonte, filtro livello, scheda "Tutti"). Con i lotti A e B + il QA di C la fase arriva al 100% sulle righe di `OBIETTIVI.md`. Il filtro per tratto (D4) e il riepilogo (D1) sono ampliamenti oltre il riferimento.

## Non verificato
Nessuna verifica a schermo: aspetto del bottone "Nascondi piano", resa mobile del selettore a tutto schermo con le schede, comportamento reale del Plan a 768 px (lavoro dell'altra sessione). Nessun test eseguito (analisi di sola lettura).
