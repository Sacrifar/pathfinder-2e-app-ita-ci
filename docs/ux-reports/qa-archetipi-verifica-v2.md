# QA browser MOBILE — verifica v2 fix archetipi (E2 + E3)

Data: 2026-11-08. Worktree `integrazione-fix`, branch `integrazione/fix-classi` (HEAD dc4234f2 + modifiche E2/E3 non committate). SOLO REPORT: nessuna modifica al codice del repo, nessun commit. Un solo Chromium (Playwright, viewport 375x812, touch, UA Android, lingua IT), chiuso a fine lavoro.

**Deviazione dal brief**: la porta **5202 era già occupata** da un vecchio `vite` (PID 3188, avviato il 6/11, non mio) che serve codice **senza** i fix E2/E3 (verificato: `isArchetypeDedication` servito era quello vecchio). Non l'ho toccato; ho usato un dev server mio su **5206** (`npx vite --port 5206 --strictPort`, poi fermato). Chi usa la 5202 per verificare i fix vede un risultato non valido.

## Metodo (e cosa è reale / simulato)
- 11 archetipi × 2 classi = **22 personaggi** (Guerriero e Mago, Umano, caratteristiche 14): Dandy, Captain, Linguist, Cleric, Bard, Sanguimancer, Archfiend (mitico), Vigilante, Warrior of Legend, Spellmaster, Gelid Shard. Livello = max livello dei talenti dell'archetipo (da 8 a 20).
- **Costruzione del personaggio simulata via codice** (stessi moduli dell'app dentro il browser: `parseFeatChoices`, `calculateDedicationAdditionalChoices`, `applyFeatSelection`, prima opzione valida per ogni scelta), poi salvato in `localStorage`. I talenti sono nello slot di classe a livello 2 (anche quelli di livello più alto): serve solo a popolare la scheda, non è un build legale.
- **Tutto il resto è UI reale mobile**: apertura `/sheet/:id`, lettura di tutte le tab (9 per il Guerriero, 10-11 per i caster/familiare), controlli automatici su ogni tab (pageerror/console, overflow orizzontale, elementi fuori viewport, testo tagliato con ellipsis/overflow, target touch <44px, chiavi grezze `{item|..}`, `{actor|..}`, `dragonBloodline.*`, `system.*`, `undefined`, `NaN`, `[object`, chiavi i18n `modulo.chiave`, nomi EN di talenti con traduzione), tap sui pulsanti `−`/`+` del Livello (da livello N a 1 e ritorno), tap sul talento di Dedizione → "Rimuovi" (modale di selezione talenti) e confronto del personaggio risultante con un personaggio vuoto della stessa classe/livello passato dalla stessa pipeline della scheda (migrate + initializeSpellcasting + recalculate).
- Script e screenshot: `C:/Users/sacri/AppData/Local/Temp/claude/b7a3217966ce1d19/0c57853e-5cf9-4b8e-aa6c-e26287800d28/scratchpad/qm/` (`seed.mjs`, `run.mjs`, `rem2.mjs`, `out.json`, `rem2.json`, `txt-*.txt`, `shots/`).

## Esito sintetico
**0 HIGH, 2 MEDIUM, 6 LOW.** I fix E2/E3 verificati funzionano su mobile (vedi tabella). Nessun crash, nessun errore console/pageerror su 22 schede × tutte le tab, nessuna chiave grezza di formula, nessun talento mancante o con nome EN, nessun overflow orizzontale in verticale 375x812 e in orizzontale 667x375.

## Per voce
| Voce | Esito |
|---|---|
| Apertura scheda senza crash/pageerror (22/22) | **OK** (0 errori console/pageerror) |
| Tab Talenti/Incantesimi/Difesa/Azioni/… leggibili, tutti i talenti elencati (nomi IT) | **OK** (talenti mancanti 0; nomi EN 0; senza traduzione 0) |
| Effetti situazionali (Difesa) senza `{item\|…}`/`{actor\|…}` | **OK**. Spellmaster: "(Resilienza del Maestro di Incantesimi: Arcano)" e "(Dedizione…: Solo con azione: Identificare la Magia)" risolti; Warrior of Legend: "Condannato" leggibile; Archfiend: "Immortale Infernale" leggibile |
| `dragonBloodline.damageType`, `undefined`, `NaN`, `[object` | **OK** (0 occorrenze in tutte le tab e nella modale) |
| Dedizione riconosciuta: Sanguimancer, Archfiend (mitico) | **OK** (Dedizione riconosciuta, 5 e 11 talenti, rimovibili) |
| Rimozione Dedizione da mobile (tap talento → "Rimuovi", bottone 82x44) | **OK** per Dandy, Captain, Linguist, Cleric, Bard, Sanguimancer, Archfiend, Vigilante, Spellmaster: 0 talenti residui, nessuna differenza dal personaggio vuoto. **Vigilante: Acrobat Dedication / Frightening Appearance non restano più** (M-2/M-4 del lotto 3 risolti). Spellmaster: spariscono anche le tab Incantesimi/Compagni dove non servono |
| Rimozione senza residui di spellcasting | **Quasi OK** → vedi L-1 (`spellcastingFromFeats` resta) |
| Scendi a 1 / risali al livello massimo senza perdere talenti | **OK** (22/22: talenti e scelte identici a livello 1 e al ritorno; nessuna chiave grezza a livello 1) |
| Orizzontale 667x375 (layout mobile) | **OK** (nessun overflow) |
| Target touch ≥44px | **OK**: tab 44px, bottoni principali 44px, `Rimuovi` 82x44. Le checkbox degli effetti situazionali sono 22-24px ma dentro `label` 329x72/120 (area di tocco ampia) e quelle degli slot incantesimi 16px dentro `span` 44x44 |
| Testo non tagliato | **OK** tranne L-5 |

## Bug

### MEDIUM
**M-1 — Scelte del talento mostrate come valori grezzi nella tab Talenti.**
Accanto al nome del talento compare il valore memorizzato, non un'etichetta: Archfiend "Dedizione dell'Arcidemonio **(acid)**", Bard "Dedizione del Bardo **(enigma)**", Captain "Dedizione del Capitano **(diplomacy)**", Spellmaster "Resilienza del Maestro di Incantesimi **(arcane)**", Linguist "Dedizione del Linguista **(1)**", Dandy "Dedizione del Damerino **(2, 2)**" (numeri senza significato per il giocatore). Causa: `FeatsPanel.tsx` (`displayChoice`, righe ~118-125) traduce solo i valori in forma slug con trattino; i valori semplici restano grezzi, EN e minuscoli. Passi: aprire la scheda mobile di uno di questi personaggi → tab Talenti. Atteso: "Acido", "Enigma", "Diplomazia", "Arcano", "Competente/Esperto" o l'abilità/lingua a cui si riferisce il numero. Screenshot: `shots/archfiend-Fighter-talenti.png`. (La stessa riga è condivisa col desktop.)

**M-2 — Gelid Shard: rimuovere il talento d'ingresso "First Frost" lascia 9 talenti orfani e l'immunità al freddo.**
Archetipo-oggetto senza Dedizione (voluto da E3: `First Frost` è solo "entry feat"). Rimuovendo `First Frost` dalla tab Talenti restano Expert/Master Snowcasting, Snow Step, Frozen Breadth, Icy Apotheosis, Winter's Embrace/Kiss, Snowcaster, Greater Snow Step, l'**immunità al freddo** (Apoteosi Gelida) e `spellcastingFromFeats`. Atteso (se si vuole coerenza con le altre Dedizioni): rimozione a catena, oppure conferma esplicita all'utente. **Decisione di design per il coordinatore**: se E3 voleva "nessuna rimozione a catena", il bug è solo che l'orfano continua a dare effetti (immunità).

### LOW
**L-1 — `spellcastingFromFeats` non viene ripulito alla rimozione.** Dopo aver rimosso Cleric e Bard Dedication (Guerriero e Mago) e First Frost, il campo resta `["Cleric Dedication","Expert Cleric Spellcasting","Master Cleric Spellcasting"]` (analogo per Bard e Gelid Shard). Scritto solo in `featProficiencies.ts:99-104`, mai letto né azzerato: nessun effetto visibile, ma è residuo nei dati salvati/esportati. Nessun altro residuo di spellcasting: tab Incantesimi sparisce dal Guerriero, tradizione/slot/focus tornano allo stato vuoto.

**L-2 — "Winters Embrace" (Gelid Shard)**: titolo del toggle in *Effetti situazionali* in inglese e senza apostrofo, mentre la riga sotto dice "Abbraccio dell'Inverno". Passi: Mago Gelid Shard → Difesa.

**L-3 — Resistenza "Arcane 5" (Spellmaster, Resilienza)** in inglese nel riquadro Resistenze e Immunità (gli altri tipi sono tradotti: "Acido", "Gelo"). Screenshot: `shots/spellmaster-Fighter-difesa.png`.

**L-4 — Etichetta "DEITY (CLERIC)" in inglese** nei Privilegi speciali (Cleric Dedication, tab Talenti). Nella modale di un talento mitico il tratto "Destiny" resta in inglese accanto a "Mitico" (`shots/archfiend-Fighter-dedmodal.png`); prerequisiti dei talenti in inglese ("Intelligence, Wisdom or Charisma +2; …" per Spellmaster).

**L-5 — Pulsante "Seleziona" della modale talenti** tagliato di ~9px (testo 89px in un bottone 80px, `scrollWidth 89 > clientWidth 80`) nello stato disabilitato; stessa modale degli screenshot sopra.

**L-6 — Orizzontale ≥768px apre il layout desktop con scroll orizzontale** (812x375: larghezza pagina 989-1049px, nessuna tab mobile, screenshot `shots/land-812.png`). In orizzontale ≤767px (667x375, 767x375) il layout mobile è corretto. Non specifico degli archetipi (tutti e 22 i personaggi); è il breakpoint `max-width: 767px` di `CharacterSheetPage`.

### Osservazioni (non bug, da confermare)
- **Warrior of Legend**: dopo la rimozione restano *Needle in the Gods' Eyes* (Lv16) e *Spear Dancer* (Lv6). Sono nella cartella dell'archetipo ma con solo il tratto `fighter` (come già L-3 del lotto 3): probabilmente corretto.
- La modale di selezione mostra ⚠️ su quasi ogni talento perché il personaggio seed non soddisfa i prerequisiti (atteso).

## Non verificato
- Costruzione reale dei personaggi passo-passo dal builder mobile (scelta talento/scelte guidate cliccate a mano): simulata via moduli.
- Nessun controllo desktop né inglese; solo Guerriero e Mago, solo Umano.
- Effetti situazionali solo nella tab Difesa letti per intero; l'Attacco è stato scansionato per chiavi grezze/overflow ma non letto riga per riga. Non ho attivato i toggle situazionali né eseguito tiri.
- Altri archetipi/classi, rimozione di un singolo talento di archetipo (non Dedizione), cloud sync, tab Compagni/Iniziativa a fondo.
- La 5202 (server vecchio altrui) non è stata usata né fermata: vedi deviazione sopra.
