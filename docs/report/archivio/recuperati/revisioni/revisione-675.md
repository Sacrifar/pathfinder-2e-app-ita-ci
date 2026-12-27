# Revisione #675: variabili CSS mai definite (claude/fix-css-var-mancanti)

Base 67a631288 (merge-base con `origin/lavoro/migliorie-6`), punta af59ce259, 4 commit, 45 file. Report del delegato: `docs/report/fix-css-var-mancanti.md`.

**Verdetto: approvata. 0 alte, 0 medie, 0 basse.** Un difetto preesistente fuori lista (F1), da correggere a parte.

## Sostituzioni: il token giusto per l'area
Le sostituzioni seguono la mappa: nei pannelli della scheda e nelle finestre di classe si usa la palette `--desktop-*`; dove l'area usa già i token generici (`--accent`, `--bg-*`, `--border-primary`), si usano quelli.
- `--desktop-text-primary` → `--desktop-text`.
- `--desktop-panel-bg` → `--desktop-bg-tertiary`, il fondo dei riquadri delle altre finestre di classe.
- `--desktop-bg-primary` → `--desktop-bg`.
- `--desktop-accent` → `--desktop-accent-blue`.
- `--desktop-bg-hover` → `--desktop-card-hover`.
- `--font-mono` → `--font-family-mono`.
- `--desktop-accent-yellow` → `--desktop-accent-gold`.
- `--desktop-accent-orange-dark` → `-orange-strong`.
- `--desktop-text-dim` → `--desktop-text-muted`.
- Rune di proprietà: `--accent-dim` → `color-mix(--accent 20%, --bg-secondary)`. È coerente con il resto della carta, che usa già `--accent` e `--bg-hover`.
- Scelta della divinità: `--border-color` → `--border-primary`, come gli altri campi lì.
- `--desktop-accent-purple`: due token nuovi, il pieno per bordi e fondi e il chiaro per il testo. La linguetta attiva usa `color: …-purple-light` con il bordo del pieno.
- Dove il ripiego era `inherit` (Signore delle Bestie, Fantasma, che hanno fondi chiari `#f5f5f5`) la PR scrive `inherit`, non il bianco. Era il punto più a rischio ed è giusto.
- `.btn-danger:hover`: tenuto il valore scritto `#b91c1c` (non c'è un token dedicato). Nessun cambiamento.
- `.ability-value`: la regola riattivata tingeva di blu i punteggi in testata. Ora è circoscritta a `:where(.zodiac-sign-card) .ability-value`. Prima la dichiarazione era annullata, quindi la testata non era mai stata blu: resta come prima.
- `CSS-MAPPA.md`: la riga dei token cita i token nuovi.

## Contrasti dei colori cambiati (calcolati a mano)
| Cambio | Prima | Dopo | Esito |
|---|---|---|---|
| rossi d'errore → `--color-error` `#ef4444` | `#c0392b` (L 0,14), `#dc2626` (0,17), `#e5484d` (0,22) | L 0,23: ≈4,6:1 su `#1a1a1a` | meglio di tutti e tre |
| avvisi → `--color-warning` `#f59e0b` | `#d97706`, `#e0a030` | più chiaro | meglio |
| oro → `--desktop-accent-gold` `#D4AF37` | `#c9a227`, `#d49a37` | più chiaro sul fondo scuro; nero su oro (`.situational-badge`) ≈9:1 | meglio |
| attenuato `#888` → `#9a9a9a` | — | — | meglio |
| attenuato `#a3a3a3` → `#9a9a9a` (`.ability-name`, `.skills-title`, su `--desktop-bg-tertiary`) | ≈6,1:1 | ≈5,4:1 | peggiora di poco, resta sopra 4,5 |
| bianco su viola pieno `#9b59b6` | trasparente (dichiarazione annullata) | ≈4,7:1 | ok |
| viola chiaro `#c39bd3` sul fondo scuro | — | ≈6,5:1 su `#252525` | ok |

Il delegato ha misurato anche nel browser 88 schermate (4273 testi, 1440 e 375): nessun contrasto basso nuovo.

## La guardia (`variabiliCss.test.ts`, in `test:guardie`)
Falsi negativi controllati:
- **Ripieghi annidati:** `var(--a, var(--b))` controlla `--b`, che non ha ripiego. Il caso è nel test unitario. `var(--a, var(--b, x))` non controlla niente, ed è giusto: si vede il ripiego.
- **`@property`:** conta come definizione, ed è nel test unitario.
- **Definite solo in JS o in linea:** contano come definite le chiavi `'--x':` (anche `['--x' as string]:`) e `setProperty('--x')`. Oggi in `src` c'è una sola definizione così, `--ps-scale` in `PrintSheet.tsx:321`, ed è vera. Nessun ternario `? '--x' :` e nessun `cssText` fuori dal codice Foundry escluso, quindi oggi nessuna stringa viene scambiata per una definizione.
- **Valori a variabile:** `--a: var(--mancante)` viene visto, perché l'uso di `--mancante` è un `var()` senza ripiego.
- **File:** sono esclusi i file di test (le loro stringhe non contano come definizioni) e i dati e il codice Foundry esclusi anche da tsconfig; `index.html` è compreso. Le soglie minime (più di 100 definizioni, più di 1000 usi) evitano che la guardia passi senza vedere i file.

Limiti dichiarati, non falsi negativi di questa PR:
- l'ambito: una variabile definita su un contenitore e usata fuori passa (`--threat-*`, `--gm-*`, `--mobile-prof-color`, `--ally-color`, definite sul proprio contenitore);
- i 71 usi col ripiego non sono controllati, perché lì si vede il ripiego;
- in futuro un ternario `cond ? '--a' : '--b'` in un `.tsx` verrebbe contato come definizione di `--a`. Non c'è oggi; volendo, la forma JS si può stringere a `[{,]\s*['"`]--x['"`]…:`.

## Fuori lista (preesistente)
- **F1:** `.language-rarity-rare` (`language-picker-modal.css:85`) usa il viola pieno `#9b59b6` come **colore del testo** («Rara» nella scelta delle lingue, fondo scuro trasparente). Il contrasto è ≈3,7:1. Il colore è identico a prima (era il ripiego), quindi non è una regressione. Però la PR stessa introduce `--desktop-accent-purple-light` proprio per il testo. Rimedio di una riga: `color: var(--desktop-accent-purple-light)`.
- **Altri contrasti bassi preesistenti, già elencati dal delegato:** `.elixir-level`, `.stat-value` del Barbaro, «Nuovo turno» del Guerriero, `.spell-level-badge`, `.thesis-feat-badge`, `.feat-badge.missing` dello Stregone, `.feat-status-badge` dell'Oracolo, «+ Aggiungi formula» a 375. Vanno corretti a parte, come F1.

## Note
- `test:guardie` non è ancora stato lanciato sulla punta: il delegato lo lascia al via del coordinatore.
- Cambiamenti visibili che prima non c'erano: fondi dei riquadri in 9 finestre di classe, bordi nuovi (`.field-benefit`, `.aura-base`, `.aura-card`), bordo blu al passaggio su `.spell-card` e `.feat-card`, bonus d'attacco in carattere a spaziatura fissa (72 → 69 px). Sono tutti dichiarati nel report.

## Comandi eseguiti
- `git fetch origin claude/fix-css-var-mancanti lavoro/migliorie-6`, `git merge-base`, `git log`, `git diff --stat`.
- `git diff` di `design-tokens.css`, `CSS-MAPPA.md`, `beast-lord-modal.css`, `ghost-modal.css`, `language-picker-modal.css`, e delle righe con i ripieghi cambiati (`color-error`, `color-warning`, oro, attenuato, `color-mix`, `border-primary`, `.ability-value`).
- `git show` del report del delegato, di `variabiliCss.test.ts` e di `language-picker-modal.css`.
- `git grep`: definizioni JS (`'--x':`, ternari, `cssText`), usi di `--desktop-accent-purple` come colore del testo, fondi chiari nei CSS toccati, `language-rarity-` nei componenti.
- Nessun test lanciato (solo lettura).

## Da ricontrollare nel browser
| Dove | Passi | Atteso |
|---|---|---|
| 1440 e 375 | testata della scheda | punteggi di caratteristica bianchi, non blu |
| 1440 | carta del segno zodiacale e incantesimo di retaggio | titoletti e valori blu; bordo blu al passaggio |
| 1440 e 375 | finestre di Alchimista, Barbaro, Campione, Chierico, Guerriero, Oracolo, Ladro, Stregone, Mago | riquadri con fondo `#252525`; stati scelti (scuola, tesi, mistero, maledizione) riconoscibili dal bordo colorato |
| 1440 | Signore delle Bestie e Fantasma, campi del modulo | etichette scure leggibili sul fondo chiaro |
| 1440 | Equipaggiamento: runa di proprietà scelta; contenitori aperti; «investito» | runa scelta con un fondo rosso scuro; contenuto dei contenitori su fondo scuro; tasto viola pieno con testo bianco |
| 1440 | scelta della divinità | menu dei gruppi con il bordo |
| 1440 e 375 | Armi: bonus d'attacco; tratto Agile | carattere a spaziatura fissa; fulmine dorato |
| 1440 | Pacchetto personalizzato: errori ed elementi selezionati; pannello situazionale con una voce attiva | rosso `#ef4444` leggibile; bordo e distintivo dorati |
| 375 | iniziativa con il proprio turno | riga «tocca a me» dorata |
