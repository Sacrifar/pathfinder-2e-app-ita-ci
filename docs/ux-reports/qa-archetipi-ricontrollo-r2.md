# QA browser MOBILE — ricontrollo R2 dei fix archetipi (E2-E7)

Data: 2026-11-08. Worktree `integrazione-fix`, branch `integrazione/fix-classi` (HEAD dc4234f2 + lavoro E2-E7 non committato). SOLO REPORT: nessuna modifica al repo, nessun commit. Un solo Chromium (Playwright, 375x812, touch, UA Android, lingua IT), chiuso a fine lavoro. Dev server mio `npx vite --port 5232 --strictPort` (PID verificato = quello avviato da me, codice corrente), fermato a fine lavoro; 5231/5233 appartenevano ad altri QA e non sono stati toccati.

## Metodo (reale / simulato)
- **31 personaggi** (Umano, caratteristiche 14): Guerriero, Mago, Investigatore (metodologia Esoterica) × 10 archetipi (Dandy, Captain, Linguist, Kitharodian Actor, Red Mantis Assassin, Archfiend, Bard, Spellmaster, Gelid Shard, Palatine Detective) + 1 Investigatore liv. 1 senza archetipo. Livello = max livello dei talenti dell'archetipo.
- **Costruzione simulata via codice** (stessi moduli dell'app: `parseFeatChoices`, `calculateDedicationAdditionalChoices`, `applyFeatSelection`, prima opzione valida; metodologia con `applyClassSpecializationSelection`) e salvataggio in `localStorage`; talenti nello slot di classe a liv. 2 (serve a popolare la scheda, non è un build legale).
- **UI reale mobile**: apertura `/sheet/:id`, lettura di ogni tab, controlli automatici (pageerror/console, overflow orizzontale, elementi fuori viewport, testo tagliato, target <44px, chiavi grezze `{item|..}`/`undefined`/`NaN`/`[object`/chiavi i18n, nomi EN di talenti), tap su −/+ del Livello (da N a 1 e ritorno), tap sul talento di Dedizione → "Rimuovi" e confronto con un personaggio vuoto passato dalla stessa pipeline della scheda (migrate + initializeSpellcasting + recalculate), orizzontale 667x375.
- Script/screenshot: `C:/Users/sacri/AppData/Local/Temp/claude/b7a3217966ce1d19/cf0f5a3c-96a3-4f24-8d7f-61498de3c113/scratchpad/qm/` (`seed.mjs`, `run.mjs`, `rem2.mjs`, `b.mjs`, `m.mjs`, `r.mjs`, `out.json`, `rem2.json`, `summary.txt`, `txt-*.txt`, `shots/`).

## Esito sintetico
**0 HIGH, 0 MEDIUM, 3 LOW.** Tutte le correzioni (A) e il planner (B) verificati OK, eccetto la resistenza "Arcano" (ancora in inglese). Regressione (C) pulita: 0 pageerror/console error su 31 schede × tutte le tab.

## (A) Correzioni dopo il QA V2
| Voce | Esito |
|---|---|
| Tab Talenti: scelte leggibili, niente `(acid)` / `(enigma)` / `(1)` / `(2, 2)` | **OK**. Archfiend "(Acido)", Bard "(Enigma)" e "(Tradizione Bardica)", Captain "(Diplomazia)", Spellmaster "(Arcano)", Linguist "(Società: Addestrato)", Dandy "(Inganno: Esperto, Società: Esperto)". Nessuna occorrenza dei valori grezzi in nessuna scheda |
| Gelid Shard: rimozione di First Frost rimuove gli orfani | **OK**. Guerriero, Mago e Investigatore: 10-11 talenti → 0 (Investigatore: resta solo Identificazione Rapida, dovuta alla metodologia); confronto con personaggio vuoto: 0 differenze (immunità al freddo e `spellcastingFromFeats` non restano) |
| Pulsante "Seleziona" non tagliato, footer a capo | **OK**. Modale di selezione talento da Creazione: Annulla 86x44, Svuota 83x44, Seleziona 103x44; testo non tagliato (scrollWidth = clientWidth), footer `flex-wrap: wrap`, nessun overflow |
| "Winters Embrace" tradotto | **OK**: "Abbraccio dell'Inverno" sia come titolo del toggle sia nella riga sotto; "Bacio dell'Inverno" in Talenti |
| Resistenza Arcano in IT (Spellmaster, Resilienza) | **BUG LOW** → vedi L-1 |

## (B) Planner mobile Investigatore
| Voce | Esito |
|---|---|
| Investigatore liv. 1, metodologia Esoterica: Quick Identification come riga gratuita a liv. 1 | **OK**. Tab Creazione, Livello 1: riga "TALENTO LIBERO — Identificazione Rapida" (nessuno slot di abilità a liv. 1); compare anche in Talenti. Presenti anche le righe "Esoterica — Divino/Occulto — Trucchetto" |
| Investigatore con Dedizione del Detective Palatino (liv. 12) | **OK**: "TALENTO LIBERO — Identificazione Rapida" al liv. 1, "Dedizione del Detective Palatino" nello slot di classe al liv. 2; Identificazione Rapida non duplicata |
| Mystic Aegis visibile | **OK** nella tab Azioni ("Egida Mistica", icona reazione, badge Talento) per Guerriero, Mago e Investigatore con la Dedizione; **non** compare nel planner/Creazione (solo nelle Azioni, come previsto "planner e/o Azioni") |
| Guerriero/Mago con Dedizione Palatino: Identificazione Rapida | correttamente **assente** (solo con metodologia) |

## (C) Regressione
| Voce | Esito |
|---|---|
| 5 archetipi del crash (Dandy, Captain, Linguist, Kitharodian Actor, Red Mantis) × 3 classi: apertura scheda, tutte le tab | **OK** 15/15, 0 pageerror/console error |
| Chiavi grezze (`{item\|..}`, `undefined`, `NaN`, `[object`, `system.*`, chiavi i18n) | **OK**: 0 occorrenze in tutte le tab di tutte le schede |
| Nomi EN di talenti / talenti mancanti | **OK**: 0 / 0 |
| Rimozione Dedizione da mobile (tap talento → Rimuovi, 90x44) | **OK** 30/30: 0 talenti residui (Investigatore: solo Identificazione Rapida da metodologia) e **0 differenze dal personaggio vuoto** (pipeline reale), `spellcastingFromFeats` incluso; spariscono le tab Incantesimi/Compagni dove non servono. (La prima versione del confronto dava 7-9 differenze: erano artefatti del confronto senza pipeline, non bug) |
| Scendi a 1 / risali al livello massimo | **OK** 31/31: talenti e scelte identici, nessuna chiave grezza a liv. 1 |
| Scroll orizzontale | **OK** in verticale 375x812 (documento e pannelli) e in orizzontale 667x375; vedi L-3 per ≥768px |
| Touch target ≥44px | **OK** per tab, bottoni principali, Rimuovi, footer modali. Eccezioni (non nuove): checkbox degli effetti situazionali 22-24px dentro `label` di tap ampia; checkbox slot incantesimo 16px nello `span` 44x44 |

## Bug
### LOW
**L-1 — Resistenza "arcane 5" in inglese (Spellmaster, Resilienza).** Tab Difesa → Resistenze e immunità: `<span class="resistance-type">arcane</span>` (testo DOM "arcane", `text-transform: none`), valore 5, fonte "Resilienza del Maestro di Incantesimi". Atteso: "Arcano". Gli altri tipi (acido, gelo…) sono tradotti; manca la voce "arcane" nel mapping dei tipi di danno. Passi: Guerriero Spellmaster (liv. 18) → Difesa.

**L-2 — Sottoschede della tab Incantesimi tagliate a destra senza indizio.** Con 375px la barra "Mago / Incantesimi di focalizzazione / Rituali / Incantesimi innati" è più larga dello schermo (Rituali e Incantesimi innati a x=335-575); è un contenitore scorrevole (nessun overflow del pannello: scrollWidth = clientWidth = 375) ma "Ri" è tagliato e non c'è indicatore di scorrimento. Atteso: scorrimento evidente o a capo. Già presente nel codice precedente, non una regressione.

**L-3 — Orizzontale ≥768px (812x375) apre il layout desktop con scroll orizzontale** (larghezza 989-1049px). Preesistente (breakpoint `max-width: 767px`), non specifico degli archetipi; già L-6 del v2.

## Non verificato
- Costruzione reale passo-passo dal builder mobile (scelta guidata di talenti/scelte con tap): i personaggi sono seedati via moduli; ho verificato solo l'apertura reale della modale "Seleziona" e della rimozione.
- Sola lingua IT; solo Umano, Guerriero/Mago/Investigatore; nessun desktop né inglese.
- Effetti situazionali: non attivato nessun toggle, nessun tiro eseguito; tab Attacco scansionata ma non letta riga per riga.
- Metodologia Esoterica cambiata dalla UI (solo seed via `applyClassSpecializationSelection`); Dedizione del Detective Palatino aggiunta via seed, non dal selettore del planner.
- Prerequisiti dei talenti e etichette tipo "DEITY (CLERIC)"/tratto "Destiny" (L-4 del v2) non ricontrollati; altri archetipi, rimozione di un singolo talento non-Dedizione, cloud sync.
