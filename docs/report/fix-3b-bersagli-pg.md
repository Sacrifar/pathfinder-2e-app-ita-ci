# Lotto 3B: bersagli di tocco del giocatore (causa L02) e Punti Eroe più grandi

## Esito
Fatto, sul branch `claude/fix-3b-bersagli-pg` (base `origin/lavoro/migliorie-6`, `9f5c11bfb`).
QA di lingua e layout sulle schermate del lotto: **prima** 99 voci `bersaglio-piccolo` non `gm-*` (12 medie, 87 basse), **dopo** 4; 0 voci nuove e 0 aumentate a 1440 e a 375.
Delle 99 voci, 95 sono risolte (11 medie, 84 basse), più `home-pacchetto@375|taglio|button.modal-close`. Le altre 4 spettano al 3A.

| voce rimasta | g | chi |
|---|---|---|
| `equipaggiamento-oggetto-proprio@375…div.form-group.custom-item-check > input` | media | **risolta da 3A** (messaggio del coordinatore: `CustomItemModal.tsx` e il suo CSS sono suoi) |
| `sessione-pg-pagina@375…button.btn.btn-ghost` («Account») | bassa | 3A (`ResponsiveLayout.tsx`, detto dal coordinatore) |
| `sessione-pg-pagina@375…button.gm-rolls-toggle` | bassa | non toccata: sta in `gm-session.css`, foglio del 3A (da confermare) |
| `sessione-pg-pagina@375…span.gm-move-btns > button` | bassa | come sopra |

Il brief parlava di 96 voci: sono le 99 meno le 3 di `sessione-pg-pagina`.

**Triage:** nessuna bassa del lotto è rimasta fuori perché «non conviene allargarla».

## Chiavi: prima → dopo (`docs/audit/lingua-layout-noti.json`, non toccato: lo abbassa il coordinatore)

| gruppo (schermata@375, elemento) | voci prima → dopo | casi prima → dopo |
|---|---|---|
| linguette: `classe-*` (anche `classe-druid-compagno`), `archetipo-*`, `psichico-amp`, `psichico-psiche` (`button.<x>-tab` e `.active`) | 68 → 0 | 598 → 0 |
| `polimata-esoterico` `button.esoteric-tab` e `.active` | 2 → 0 | 2 → 0 |
| `arma-opzioni` `div.rune-card-header > input` (media) | 1 → 0 | 89 → 0 |
| `armatura-opzioni` `div.rune-card-header > input` (media) | 1 → 0 | 77 → 0 |
| `arma-opzioni`, `scudo-opzioni` `label.checkbox-label > input` | 2 → 0 | 4 → 0 |
| `compagno-eidolon` `div.eidolon-options > input` (media) | 1 → 0 | 3 → 0 |
| `pacchetto-ascendenza/-classe/-incantesimo/-materiale/-pet` `label…cpm-inline > input` (5 medie) | 5 → 0 | 24 → 0 |
| `equipaggiamento-armatura-propria` `label.cpm-field.cpm-inline > input` | 1 → 0 | 1 → 0 |
| `scelta-lingua` `label.language-picker-hide > input` (media) | 1 → 0 | 1 → 0 |
| `home-pacchetto`: `button.active`, `button.btn-primary`, `button.danger`, `button.modal-close` (media), `div.cpm-gear-group > button` (media), `div.cpm-tabs > button`, `div.modal-footer.cpm-footer > button` | 7 → 0 | 17 → 0 |
| `personaggi` `button.btn.btn-secondary.btn-sm`, `button.btn.btn-danger.btn-sm` | 2 → 0 | 6 → 0 |
| `browse-equip`, `sfoglia-talenti` `div.search-input.mb-4 > input` | 2 → 0 | 2 → 0 |
| `incantesimo-browser` `input.search-input` | 1 → 0 | 1 → 0 |
| `sfoglia-dettaglio` `button.modal-close` | 1 → 0 | 1 → 0 |
| `home-pacchetto@375|taglio|button.modal-close` (non era nel lotto) | 1 → 0 | |

Nessun elenco `*.known.ts` è di questo lotto e nulla sotto `src/audit` è cambiato.

## File e comportamento
- **Punti Eroe** (`desktop.css`, `mobile-character-sheet.css`): il pallino passa da 12 a 22 px (28 sul telefono). Area di tocco 28×28 su desktop (era 16×24) e 44×44 sul telefono; le aree vicine si toccano senza sovrapporsi. Sul telefono la riga è alta 44 px, così l'area non esce sul blocco sotto.
- `StatsHeader.tsx` **non toccato**: non lo disegna nessuno (lo dice anche `src/audit/testoItComponenti.ts`). I pallini veri sono solo `HeroPointDots` in `CombatColumn`, usato dalla scheda desktop e dalla linguetta Attacco del telefono.
- **Linguette dei modali di classe** (`mobile-character-sheet.css`, regola unica per `.detail-modal *-tabs`): `min-height` 40 → 44. È una regola condivisa da tutti i modali di dettaglio **della scheda mobile**.
- **Carte di runa** (nuovo `RuneCardCheck.tsx`, usato da opzioni arma, armatura e scudo): la casella sta in una `label`, di 44×44 sul telefono e `display: contents` su desktop. La label ferma il clic verso la carta: un tocco cambia la runa una volta sola (prima partivano insieme `onChange` e il clic della carta, con lo stesso risultato).
- **Altre caselle**: la riga intera (`label`) è alta 44 px nelle opzioni arma e scudo, negli editor del Custom Pack, in «nascondi le lingue già note» e nelle opzioni dell'eidolon. Nessuna area finta con `::after` sugli `input`.
- **Custom Pack** (`custom-pack-modal.css`, senza `.mobile-sheet-host` perché si apre anche dalla home): chiusura 44×44; linguette, piè, barra, righe e «+ Arma/Armatura/Scudo personalizzato» alti 44.
- **/browse** (`browse-page.css`): ricerca e chiusura del dettaglio a 44 px.
- **Browser del telefono** (`mobile-item-browsers.css`): ricerca da 36 a 44 px minimi. La regola è comune a incantesimi ed equipaggiamento.
- **Elenco personaggi**: le misure minime di Duplica ed Elimina passano dallo stile in linea al nuovo `character-list.css` (40 px come prima, 44 sul telefono); aggiunta la riga in `docs/CSS-MAPPA.md`.
- Nessun testo nuovo, nessuna chiave i18n, nessun foglio generale (`index.css`, `components.css`) né regola globale dei pulsanti.

## Comandi eseguiti (con risultato)
- `npm run qa:lingua-layout -- --solo <54 schermate del lotto + difesa, attacchi, scheda-risorse, scheda-azioni, mobile-initiative, sessione-pg-scheda>` (sola lettura), prima e dopo: due volte uscita 0, 119 schermate@larghezza, 0 non aperte. Prima 100 voci presenti (99 + 1 taglio), 0 nuove; dopo 4 voci, 0 nuove, 96 risolte.
- Misure e prove di tocco sulla stessa build di QA con uno script nello scratchpad (`misure.mjs`, sessione finta): vedi «Misure CSS».
- Vitest, i 35 file che citano le aree toccate (`maxForks=2`): 33 file, 385 test verdi; gli altri 2 sono della suite isolata.
- test:guardie: esito verde, 249 s (63 + 12 + 1 file), nessun file riscritto.
- `npm run lint`: 0 errori, 62 avvisi (tetto 62).
- `npm run check:delegato -- --base origin/lavoro/migliorie-6 --allow …` (senza `--audit`): VERDE, con `tsc -b` 0 errori. Avvisi: le 3 righe `style={{` di `CharacterListPage.tsx` non sono stili nuovi (c'erano già; ho tolto `minWidth`/`minHeight` e aggiunto una classe). Il controllo del PC è partito insieme a questo comando invece che prima.
- `npm run audit:effects` (a PC libero): verde, 64 file, 607 s; nessun file riscritto.
- `qa:lingua-layout -- --solo <le altre 68 schermate non gm-*>` (sola lettura), perché le regole condivise (linguette `.detail-modal`, Custom Pack, ricerca dei browser) arrivano anche a schermate senza voci: uscita 0, 134 schermate@larghezza, 0 non aperte, **0 voci nuove, 0 aumentate** (3 voci già in elenco). Con le due misure del lotto, sono coperte tutte le schermate non `gm-*`.
- File in comune con il 3A (`claude/fix-3a-bersagli-gm`, commit e worktree): nessuno. Nessuna schermata `gm-*` del catalogo usa le classi toccate in `custom-pack-modal.css` e `mobile-item-browsers.css`.
- Fotografie riscritte: nessuna.

## Checklist
1. Test rosso prima del fix: sì, 5 test (sotto).
2. Stringhe in entrambe le lingue: n.a., nessun testo nuovo.
3. Nomi inglesi nell'interfaccia italiana: n.a.; nel giro QA a 375 e 1440 nessuna voce nuova di lingua.
4. Slug e `_id`: n.a.
5. Livello: n.a.
6. Righe inerti nel pannello situazionale: n.a., pannello non toccato.
7. Dati calcolati salvati nell'inventario: n.a.
8. Desktop e mobile: sì, QA alle due larghezze e misure sotto.
9. Doppia applicazione: sì per le carte di runa (un tocco = un cambio, test del componente e della finestra).
10. Il report dice quello che fa il codice: sì, conteggi presi dai file delle due misure.
11. Regola dal manuale: n.a., solo aspetto e tocco.
12. Advisor: sì (vedi sotto).
13. Estensione ad altri oggetti: n.a.
14. Test di tutta l'area: sì, i 35 file trovati con grep.
15. Tutte le strade dello stesso dato: n.a.; lettori dei pallini controllati: `CombatColumn` (desktop e telefono). `PrintSheet` stampa i Punti Eroe come testo.
16. Collisioni e doppioni: n.a.

**Altri lettori controllati:** `.weapon-options-modal` (arma, armatura, scudo); `custom-pack-modal.css` (anche `CustomGearModal`); `.search-input` dei browser del telefono (incantesimi ed equipaggiamento). `docs/MAPPA-APP.md` §2.8 (opzioni di arma, armatura e scudo), letta a codice già scritto: `runes` si salva ancora come prima (cambia solo il markup della casella), nessun lettore nuovo, mappa non modificata.

## Test visti rossi prima del fix
`src/components/desktop/touchTargets.dom.test.tsx` (con `RuneCardCheck` ancora ridotto alla sola casella: 5 rossi, 4 verdi):
- › Punti Eroe: misure a vista e area di tocco › 'desktop' e 'telefono' (rossi: `expected 12 to be greater than or equal to 20/26`);
- › carte di runa… › area intorno alla casella e casella stessa;
- › carte di runa… › casella disabilitata;
- › carte di runa… › nella finestra delle opzioni arma.

Per le regole solo CSS la prova rossa/verde è il QA: le voci presenti prima e sparite dopo.

## Misure CSS
- Letto `docs/CSS-MAPPA.md` (lista «Prima di toccare un CSS»): sì. Ogni regola sta nel foglio dell'area: pallini e `.rune-card-check` di base in `desktop.css`; scheda e finestre del telefono in `mobile-character-sheet.css`; il resto nel foglio del suo componente. Nessun `!important`, nessuno stile in linea nuovo.
- «Prima» dei pallini: stessa pagina con le vecchie regole iniettate. Altri «prima» a 375: campo `es` dell'elenco noto. «≥44 (QA)» = la voce è sparita, misura esatta non presa. A 1440 le regole dentro `@media (max-width: 767px)` non valgono.

| elemento | 1440 prima (L×A px) | 1440 dopo | 375 prima | 375 dopo |
|---|---|---|---|---|
| `.hero-point-icon` | 12×12 | 22×22 | 12×12 | 28×28 |
| area di tocco del pallino | 16×24 | 28×28 | 44×44 | 44×44 |
| `.hero-points-icons` | 44×12 | 78×22 | 100×12 | 116×28 |
| `.hero-points-display` | 215×25 | 215×30 | 311×26 | 311×44 |
| `.status-box` | 231×316 | 231×322 | 327×341 | 327×359 |
| linguette `.detail-modal` | invariate (media) | invariate | alte 40–43 | ≥44 (QA) |
| `.rune-card-check` | non c'era | nessun riquadro (`contents`) | casella 18×18 | 44×44 |
| casella della runa (posizione) | – | 18×18, x = riga, y = riga+2 | 18×18 | 18×18, x = riga, y = riga+3 |
| `.checkbox-label` (opzioni arma) | 108×36 | 108×36 | 108×36 | 108×44 |
| `label.cpm-inline` (pacchetto classe) | invariata (media) | 189×20 | 331×20 | 331×44 |
| Custom Pack dalla home: chiusura | 32×32 | 32×32 | 20×32 | 44×44 |
| … linguette / «+ … personalizzata» | invariate (media) | alte 38 / 20 | 38 / 20 | 44 / 44 |
| … barra / piè | invariati (media) | alti 30 / 30 | 30 / 30 | 44 / 44 |
| `.browse-page .detail-modal .modal-close` | 32×32 | 32×32 | 32×32 | 44×44 |
| ricerca di /browse | invariata (media) | invariata | 313×43 | ≥44 (QA) |
| ricerca nel browser incantesimi | invariata (media) | invariata | 351×38 | ≥44 (QA) |
| Duplica / Elimina sulla carta | 40×40 | stessa regola (compaiono al passaggio del mouse, non misurati) | 40×40 | 44×44 |
| `.language-picker-hide` | invariata (media) | invariata | 335×20 | ≥44 (QA) |
| riga delle opzioni eidolon | invariata (media) | invariata | 317×18 | ≥44 (QA) |

Prove di tocco con `elementFromPoint` sulla build: ogni pallino riceve il tocco sui 4 bordi della sua area (28 px a 1440, 44 a 375). A 375 la carta di runa dà la casella anche a ±20 px dal centro in orizzontale e ±19 in verticale. Tocchi ripetuti su casella e nome: scelta, tolta, scelta, tolta, a tutte e due le larghezze; a 375 anche con un tocco fuori dal quadratino (+18, +15).

## Da ricontrollare nel browser
Voci LL attese risolte: tutte quelle della tabella «Chiavi».
- Scheda, 1440 (colonna sinistra) e 375 (linguetta Attacco): Punti Eroe. Pallini grandi, accesi e spenti distinti; ogni tocco cambia il valore a cascata; l'intestazione «Punti Eroe» resta su una riga. Controllare anche fra 768 e 1023 px (desktop a tocco), non misurato.
- Opzioni arma, armatura e scudo, 375 e 1440: scelta e rimozione di una runa da casella e da carta. Dopo la scelta la carta scende perché sopra compare il riepilogo (succedeva anche prima).
- Home → Pacchetto personalizzato, 375: il piè con tre pulsanti impilati è più alto di circa 42 px e le tre «+ … personalizzata» più alte; il modulo deve scorrere.
- Un modale di classe a 375 (le linguette vanno a capo come prima, al massimo 4 px più alte).
- Editor del Custom Pack a 375 (ascendenza, classe, incantesimo, materiale, pet): le righe con casella sono alte 44 px invece di 20, quindi i gruppi di caratteristiche occupano più spazio.
- Browser equipaggiamento a 375: anche lì la ricerca è alta 44 (non è tra le schermate con voci).
- Guardate in foto: pallini (375 e 1440), opzioni arma (375), elenco personaggi (375), Custom Pack dalla home (375). Misurate solo dal QA: linguette, eidolon, scelta lingua, ricerche.

## Non verificato
- Nessuna prova su un telefono vero né in Firefox (solo Chromium di Playwright).
- Fascia 768–1023 px.
- `npm run qa:flussi`: non lanciato (vietato dal brief).

## Advisor
2 consultazioni.
1. Prima di scrivere: niente `::after` sugli `input` (varrebbe solo in Chromium e renderebbe verde il controllo senza correggere), regole fuori da `.mobile-sheet-host` per le pagine, test «un tocco = un cambio» per le rune.
2. A lavoro committato: la misura «dopo» non copriva le schermate senza voci raggiunte dalle regole condivise (lanciate tutte le altre 68); report, commento del test e lettura di MAPPA-APP da completare; controllo dei file in comune col 3A.

## Candidato strumento
Il controllo `bersaglio-piccolo` non vede due cose provate qui a mano: se un'area allargata riceve davvero il tocco (`elementFromPoint` sui bordi) e se due aree allargate si sovrappongono.
