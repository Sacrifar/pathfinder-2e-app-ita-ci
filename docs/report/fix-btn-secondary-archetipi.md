# Fix: `.btn-secondary` globali nei CSS d'archetipo

Branch `claude/fix-btn-secondary-archetipi` da `origin/lavoro/migliorie-6` (`b32ddf4e9`), PR in bozza: https://github.com/Sacrifar/pathfinder-2e-app-ita/pull/614. Fonte: `fix-qa-n262-finestre.md`, «Da segnalare».

## Esito
Fatto. Nessun CSS di finestra ridefinisce più `.btn-secondary` per tutta la scheda; i secondari delle altre finestre hanno lo stile di `components.css` (testo chiaro su grigio-blu scuro, 13,98:1).

## File e comportamento
- `psychic-archetype-modal.css`, `thaumaturge-archetype-modal.css`: tolte le regole `.btn-secondary` (anche `:hover` e `:disabled`). Le due finestre non disegnano nessun bottone secondario.
- `swashbuckler-archetype-modal.css`: le regole partono da `:where(.swashbuckler-archetype-modal-content)`; forma invariata, azzurro più scuro (vedi la tabella dei contrasti). Il `:disabled` lo dà `index.css`.
- `gunslinger-`, `thaumaturge-`, `werecreature-archetype-modal.css`: fondo più scuro della linguetta attiva (e della forma scelta).
- `dragon-disciple-modal.css`: testo scuro nei riquadri chiari (righe dei talenti e informazioni sul drago).
- `components.css`: `.btn-secondary:where(:not(.btn))` dà imbottitura 8/16 e raggio 4 px. Serve: circa 90 bottoni secondari non hanno `.btn` e prendevano la forma solo dalle regole tolte.
- `animist-modal.css`: **tolta** la regola `.detail-modal:has(.animist-modal-content) .modal-actions > .btn-secondary`. Non serve più: il piede prende dalla base testo chiaro su scuro (13,98:1 invece di 5,28:1). Tetto dell'Animista 85→83.
- `item-activations.css`: il chip di prova che si tocca torna alla sua regola (2/8 px) e sul computer sarebbe alto 23 px: `min-height: 24px` da 768 px in su.
- `classiCondiviseModali.test.ts`: guardia (nessun `.btn-secondary` da solo fuori da `components.css`; nei CSS caricati con la scheda parte dal contenitore), forma della base, contrasto della base a riposo e col mouse.
- `docs/CSS-MAPPA.md`: una riga sulla base di `.btn-secondary`.
- Dopo la revisione (B1): tolte le regole «di riparo» di `champion-`, `commander-`, `druid-`, `ranger-`, `fighter-` e `magus-modal.css`; nella guardia, al posto delle righe di contrasto di quelle regole, «i secondari tengono il colore della base». I tetti dei selettori fuori contenitore non cambiano (quelle regole partivano dal contenitore). La regola `:has` dell'Animista era già tolta.

## Cosa cambia a schermo (da sapere)
- Sulla scheda i secondari erano quasi tutti azzurri `#3498db` (3,15:1): ora sono grigio-blu scuro con bordo, come in home, elenco personaggi e pagine GM. Il coordinatore ha confermato il colore (l'azzurro era una fuga dei CSS d'archetipo).
- I `btn btn-secondary` della scheda tornano alle misure di `.btn` / `.btn-sm` (raggio 12 px).
- Con B1 passano da azzurro scuro `#1f6fb2` a grigio-blu anche: i tasti dei PF del compagno (Campione, Comandante, Druido, Ranger), i secondari della finestra del Guerriero («Danno subito dalla debolezza…», «Esci dalla Posizione», «Azzera i talenti temporanei») e quelli della «Panoramica» del Magus (esempio: «Segna come usato»). Il tasto bianco nel riquadro Spellstrike del Magus resta com'è.

## Contrasti dentro le finestre d'archetipo (richiesta del coordinatore, dopo il primo giro)
Misurato ogni tasto, linguetta per linguetta, a 1440 (riposo e mouse sopra) e 375:

| tasto | prima | dopo (colore) |
|---|---|---|
| «Ottieni Panache» / «Perdi Panache» (Spadaccino) | 3,15:1 | 5,28:1, mouse 7,22:1 (`#1f6fb2` / `#185a91`) |
| linguetta attiva del Pistolero | 3,63:1 | 4,79:1 (`#b34700`) |
| linguetta attiva del Taumaturgo | 2,48:1 | 4,64:1 (`#a85410`) |
| linguetta attiva della Creatura Mutaforma e forma scelta («Umanoide») | 3,33:1 | 4,74:1 (`#c0392b`) |
| Discepolo del Drago, informazioni sul drago scelto (testo) | 1,14:1 | leggibile (`#222222` su `#f0f0f0`) |
| Discepolo del Drago, nomi dei tre talenti | 3,39-3,5:1 | oltre 4,5:1 (`#222222`) |
| Discepolo del Drago, spunta / lineetta accanto ai talenti | 2,47-2,55:1 | oltre 4,5:1 (`#2e7d32`) |

Le linguette non sono «secondari»: le ho sistemate perché stanno nelle stesse finestre e cambiano solo il colore di fondo. Nessun altro tasto di quelle finestre è sotto 4,5:1. Discepolo del Drago e Signore delle Bestie hanno come unico tasto la X di chiusura: lì ho misurato ogni testo, vuote e piene, a 1440 e 375 (374 elementi, 0 sotto 4,5:1 dopo). Il Signore delle Bestie era già a posto. Nelle altre finestre d'archetipo ho misurato i tasti, non i testi.

## Follow-up (non toccati)
- Il commento in testa a `runesmith-modal.css` dice ancora che `.btn-primary` / `.btn-secondary` sono ridefiniti da altri fogli di classe: oggi non è più così.
- `.btn-small` è ancora globale in `guardian-modal.css` (cambia l'imbottitura di altri bottoni dopo aver aperto il Guardiano; era così anche prima).

## Comandi eseguiti
- `npx vitest run src/components/desktop/classiCondiviseModali.test.ts src/styles/` (2 fork): 18 file, 181 verdi.
- `npx eslint src/components/desktop/classiCondiviseModali.test.ts`: pulito.
- Dopo il merge di `origin/lavoro/migliorie-6` (`630ca470f`), col turno del PC dato dal coordinatore:
  - `npm run test:guardie`: verde (77 file, 4554 test e 30 saltati; 12 file, 160 test; 2 file, 7 test).
  - `npm run check:delegato -- --base origin/lavoro/migliorie-6 --allow …`: **VERDE** (13 file in area, misure CSS presenti, `tsc -b` 0 errori, eslint 0, `qaFixtures` verde). Nota: aspetto toccato (9 file), controllato a 1440 e 375.

- Dopo B1: stessi test CSS, 18 file e 177 verdi. Poi, dopo il merge di `origin/lavoro/migliorie-6` (`b3776e31f`), `check:delegato` **VERDE** (19 file in area, `tsc -b` 0 errori, eslint 0). `test:guardie` non rilanciato: B1 tocca solo CSS e test (indicazione del coordinatore).

## Test visti rossi prima del fix
- B1: «i secondari tengono il colore della base», 6 rossi (i sei CSS), poi verdi.

In `classiCondiviseModali.test.ts`:
- «nessun CSS ridefinisce .btn-secondary per tutta l'app» (9 selettori);
- «components.css dà la forma ai bottoni secondari senza .btn»;
- «nei CSS delle finestre i selettori fuori contenitore non aumentano» (tetto Animista 83 contro 85);
- le due righe di contrasto del secondario dello Spadaccino e le quattro «il bianco si legge su…» di Pistolero, Taumaturgo, Mutaforma (linguetta e forma);
- le cinque righe di contrasto del Discepolo del Drago.

Il contrasto della base era già buono: quella riga è una guardia. Il minimo di 24 px del chip non ha un test (solo misura).

## Misure CSS
- Letto docs/CSS-MAPPA.md («Prima di toccare un CSS»): sì. La base sta in `components.css` perché è il file dei pulsanti condivisi; specificità 0,1,0 e caricata per prima, quindi ogni regola di finestra vince.
- Script Playwright nello scratchpad: ogni `.btn-secondary` visibile in schede e finestre di 20 personaggi, prima e dopo, a 1440 e 375. Al primo giro, 60 voci: 6 identiche (Panache dello Spadaccino, poi scurito, e «Segna come usato» bianco del Magus), 54 cambiate come da tabella, nessuna sparita. Nessuno scorrimento orizzontale prima né dopo.

| elemento | 1440 prima (L×A px) | 1440 dopo | 375 prima | 375 dopo |
|---|---|---|---|---|
| «Annulla» Animista | 88×36 | 90×38 | 88×44 | 90×44 |
| «Carica risorse classe» (`btn-sm`) | 172×36 | 166×36 | 192×44 | 186×44 |
| tiri della linguetta Forma, «+9» (`btn-sm`) | 50×36 | 44×36 | 53×44 | 47×44 |
| PF del compagno, «-1 PF» | 70×36 | 72×38 | 70×44 | 72×44 |
| «Nuovo round» spento | 130×34 | 132×36 | 153×60 | 153×62 |
| «Ottieni Panache» (cambia solo il colore) | 151×36 | 151×36 | 287×44 | 287×44 |
| linguette attive e forma scelta | solo colore | invariato | solo colore | invariato |
| testi del Discepolo del Drago | solo colore | invariato | solo colore | invariato |
| chip di prova (disegnato dallo script) | non misurato (era vestito dal globale) | 159×24 | non misurato | 146×44 |

Dopo B1, stesso script su compagno, Campione, Comandante, Magus e Guerriero a 1440 e 375: tutti i secondari accesi a 13,98:1 (il bianco dello Spellstrike 9,45:1), nessuno scorrimento orizzontale, imbottitura 8/16 e raggio 4. Misure: «-1 PF» 72×38 / 72×44, «Segna come usato» 195×38 / 195×44, «Danno subito dalla debolezza…» 726×38 / 319×58: cambia solo il colore.

## Da ricontrollare nel browser
A 1440 e 375, in italiano, fixture in `scripts/qa/fixtures`. Finestra di classe: a 1440 dal nome della classe sotto il nome del personaggio; a 375 «Creazione» → «Privilegi e scelte di classe». «Grigio» = testo chiaro su grigio-blu scuro con bordo sottile.

| # | Personaggio | Passi | Atteso |
|---|---|---|---|
| 1 | `Q15-animista-forest-heart-L16` | finestra → «Apparizioni» | nel piede «Annulla» grigio, accanto a «Salva» rosso |
| 2 | `Q40-guerriero-spadaccino-evasiveness-L12` | finestra → «Archetipo Spadaccino» → «Panache», scorrere | «Ottieni Panache» e «Perdi Panache» azzurro scuro con testo bianco, quello non disponibile sbiadito; linguetta «Panache» viola |
| 3 | `O3S2-esemplare-spunte-L12` | finestra → «Scintilla Divina» | «Sposta Scintilla» e gli altri secondari grigi, con imbottitura |
| 4 | `Q05-monaco-posizioni-L14` | scheda → «Risorse» | «Carica risorse classe» grigio, angoli tondi |
| 5 | `Q16-druido-forme-ordini-L12` | scheda → «Forma» | i tasti dei tiri («+9», «+15») grigi, nessuno schiacciato |
| 6 | `H-guerriero-oggetti-con-modalita-L16` | scheda → «Equipaggiamento», attivazioni della Visiera Pharasmina | «12d6», «Fallimento critico ×2», «Successo: metà» grigi; il tiro parte come prima |
| 7 | `O3S2-ranger-compagno-L16` | finestra → linguette una per una fino a quella con i PF del compagno | «-1 PF», «+1 PF», «PF al massimo» grigi |
| 8 | `QU-guerriero-L3` | «Equipaggiamento» → «+ Aggiungi equip.» → cercare «Pattini Ingegnosi» → «Aggiungi gratis», chiudere; toccare i pattini → «Posizione: Indossato», chiudere | nelle attivazioni «Acrobazia CD 20» è un tasto grigio (alto 24 px a 1440, 44 a 375) |
| 9 | QA con accesso (giocatore in sessione, GM in combattimento) | il GM dà un danno persistente al personaggio; sulla scheda del giocatore aprire l'iniziativa | «Tira …» e «Prova semplice CD 15» grigi, a capo se non ci stanno, nessuno scorrimento orizzontale; idem gli altri secondari del pannello |
| 10 | QA con accesso (in sessione) | «Menu» | «Dettagli sessione» grigio, grande come prima |
| 11 | QA con accesso | «Menu» → uscita dall'account, senza confermare | «Annulla» grigio nella finestra di conferma, che sta nello schermo |
| 12 | `QFA-24-guerriero-dedizioni-modali-L12` | attivare «Archetipo Gratuito» nelle regole varianti; finestra → «Archetipo Pistolero», poi «Archetipo Taumaturgo», poi «Creatura Mutaforma» → «Trasformazione» | linguetta attiva arancio scuro (Pistolero), ocra scuro (Taumaturgo), rosso scuro (Mutaforma) con testo bianco; «Umanoide» rosso scuro |
| 13 | `QFA-24-guerriero-dedizioni-modali-L12` | attivare «Archetipo Gratuito»; in uno slot d'archetipo libero prendere «Dedizione del Discepolo del Drago» e scegliere il drago «Oro»; finestra → «Discepolo del Drago», scorrere in fondo | nomi dei tre talenti in nero sulle righe chiare, lineette verde scuro; nel riquadro del drago «Nome: Oro», «Resistenza», «Arma a soffio» in nero |
| 14 | `QLV-12-guerriero-della-leggenda-L3` | finestra di classe, prima linguetta | «Danno subito dalla debolezza…» grigio, sta nella finestra |
| 15 | `O3S2-magus-maelstrom-L5` | finestra di classe, prima linguetta; poi la terza | «Segna come usato» grigio nella prima, bianco con testo bordeaux nel riquadro Spellstrike |

## Non verificato
- Suite completa (la fa il coordinatore).
- Riga 12: le finestre sono state aperte da una copia della fixture con «Archetipo Gratuito» già acceso, non accendendolo dall'interfaccia.
- Riga 13: non eseguita dall'interfaccia; lo stato è stato misurato scrivendolo in una copia di prova.
- Righe 9-11: servono sessione o accesso. Sono gli unici `btn btn-secondary` pieni della scheda (senza `btn-sm`): passano da 8/16 all'imbottitura di `.btn`, quindi crescono. Hanno già quell'aspetto nelle pagine GM, che non caricano i CSS d'archetipo.
- Altri secondari in stati non creati dallo script (Furia, ampliamenti dello Psichico, Spellstrike, vendita oggetti, oggetto personalizzato, evocazioni): controllati solo leggendo i selettori CSS che li toccano.
- Colore col mouse sopra: letto dalle regole, non misurato.
- Tema chiaro: non esiste (`design-tokens.css` ha un solo tema).

## Checklist («Prima di aprire la PR»)
1. Test rosso prima del fix: sì (vedi sopra; il minimo del chip solo misurato).
2. Stringhe in entrambe le lingue: n.a., nessun testo nuovo.
3. Nomi inglesi nell'interfaccia italiana: n.a.
4. Slug e `_id`: n.a.
5. Livello: n.a.
6. Righe inerti nel pannello situazionale: n.a.
7. Dati calcolati salvati nell'inventario: n.a.
8. Desktop e mobile: sì, misure a 1440 e 375.
9. Doppia applicazione: n.a.
10. Il report dice quello che fa il codice: sì.
11. Regola dal manuale: n.a., solo aspetto.
12. Advisor: sì.
13. Prove nel browser dichiarate: sì, con i limiti sopra.
14. Test di tutta l'area: sì (`src/styles/` e la guardia CSS).
15. Fixture: n.a., nessuna nuova.
16. Lavoro preesistente: nessuna modifica altrui toccata.

## Advisor
2 consultazioni: la prima ha fatto emergere i circa 90 bottoni senza `.btn` (da qui la base in `components.css`); la seconda ha fatto eseguire le righe 2 e 8 e aggiungere le righe 9-11.

## Lezione nuova / Candidato hook
- Lezione nuova: dev-server-browser.md — Playwright lanciato subito dopo `preview_start` trova la porta ancora chiusa.
- Candidato hook: `cd src && …` con Bash → sposta la cartella anche per le chiamate dopo (lezione già scritta, solo avviso).

## Altri lettori controllati
Tutte le regole CSS che toccano un bottone secondario (per classe `.btn-secondary`, per le classi che lo accompagnano o per elemento `button`): o danno fondo e colore insieme, o stanno su fondi scuri. I bottoni nudi sono tutti `<button>`. Solo la scheda carica il barrel con i CSS d'archetipo.
