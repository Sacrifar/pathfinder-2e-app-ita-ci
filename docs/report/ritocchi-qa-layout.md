# Ritocchi QA layout (Lingue nella testata, Tab nel planner)

Delegato: sessione ex hungry-hellman, brief di Coord-B. Base `lavoro/k16-3b` (7598ef011).

## Esito
1. **TopBar, voce Lingue: corretta.** Causa: lo `style` inline `maxWidth: '16em'` sul valore batteva `.physical-stat-optional .physical-value { max-width: 100% }`; il riquadro (`.physical-stat-optional`, `overflow:hidden`, rimpicciolito dal flex) restava più stretto del valore, e con `align-items:center` il testo sbordava e veniva tagliato da entrambi i lati. Ora il tetto 16em sta sul riquadro (`physical-stat-languages`), il valore riempie il riquadro, allineato a sinistra, e tronca solo a destra con «…». `title` col testo completo già presente (invariato). Nessuna modifica all'altezza della barra e ai 6 punteggi (`.ability-scores-bar` ha `flex-shrink:0`).
2. **Planner, Tab: la segnalazione era vera, e più larga del solo livello 4.** In `LevelSidebar.tsx` le righe non di sola lettura e senza select inline (slot di talento, scelte con modale) erano `div` con solo `onClick`: nessun `tabIndex`/role, quindi mai raggiungibili con Tab a nessun livello (il QA vedeva il focus saltare perché il livello 5 aveva un select/riga con descrizione). Ora ogni riga che apre qualcosa (descrizione o modale di scelta) ha `role="button"`, `tabIndex=0`, `aria-haspopup="dialog"` e si attiva con Invio/Spazio (solo se l'evento viene dalla riga, non da un controllo interno). Le righe con select espongono il select; le righe di sola lettura senza descrizione restano non focalizzabili (non sono controlli). Livelli futuri inclusi (nessuna condizione sul livello).

## File cambiati
- `src/components/desktop/TopBar.tsx`: classe `physical-stat-languages` sul riquadro, tolto lo `style` inline dal valore.
- `src/styles/desktop.css`: regole `.character-physical .physical-stat-languages` (max-width 16em, align-items stretch) e `.topbar-languages` (font-size .8em, text-align left, max-width 100%); anello di focus `.choice-card[role="button"]:focus-visible` (solo outline, nessuna variazione di dimensioni). Messe in `desktop.css` accanto alle regole `.physical-stat-optional` e `.choice-inline-select:focus-visible` già lì (CSS-MAPPA: testata e planner desktop).
- `src/components/desktop/LevelSidebar.tsx`: `focusable`/`activate` per le righe.
- Test: nuovo `src/components/desktop/TopBarLanguages.test.tsx` (3), esteso `LevelSidebar.test.tsx` (4 nuovi: riga L4 futura non completata con `tabindex="0"`, completata e livello già raggiunto, select senza doppio stop, sola lettura senza stop).

## Comandi eseguiti
- `git merge lavoro/k16-3b`, `npm install`, `npm run generate:pf2e-data`: ok.
- `npx vitest run` su LevelSidebar, TopBarLanguages, TopBarSituationalSpeeds: 22/22 verdi.
- check:delegato: vedi sotto.

## Misure CSS
- Letto docs/CSS-MAPPA.md (lista «Prima di toccare un CSS»): sì (nessuna voce specifica per testata/planner; regole messe in `desktop.css`, dove già stanno `.physical-stat-optional` e il focus del select del planner).
- Elementi toccati: `.physical-stat-languages`, `.topbar-languages` (testata desktop, riquadro Lingue); `.choice-card[role="button"]:focus-visible` (planner desktop, solo outline).
| elemento | 1440 prima | 1440 dopo | 375 prima | 375 dopo |
|---|---|---|---|---|
| riquadro Lingue | non misurato: nessun browser | non misurato: nessun browser | n/a (testata desktop non usata a 375, layout mobile) | n/a |
| barra testata (altezza) | 48 | 48 attesi (nessuna regola su altezza/padding) | n/a | n/a |
| .choice-card | invariata (solo outline) | invariata | n/a | n/a |

## Da ricontrollare nel browser (1440 e 1280; a 375 non applicabile: testata e planner sono desktop)
- Testata con molte lingue (PG Automa Mago L10 del QA): «Lingue» deve mostrare il testo da sinistra con «…» a destra, hover = title completo, 6 punteggi non spostati, barra 48 px.
- Testata con poche lingue (1-2): il riquadro non deve allargarsi a 16em (la larghezza segue il contenuto fino a 16em).
- Planner: Tab dall'ultimo elemento del livello 3: focus sulle righe del livello 4 una per una, anello oro visibile, Invio/Spazio apre il selettore; Tab su riga con select ferma sul select (un solo stop); l'anello non sposta il layout.

## Non verificato
- Rendering reale (nessun browser usato); suite completa e tsc non lanciati da me (spettano al coordinatore sullo stato integrato).
- i18n: nessuna chiave aggiunta.
