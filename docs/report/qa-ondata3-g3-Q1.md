# QA ondata 3, giro 3 mirato — Q1 (senza login)

- Coordinatore `local_e3ea4b1e-069b-44fb-88bc-5516cb20e34d`. Branch `claude/qa-o3-g3-q1`, base `origin/lavoro/migliorie-6` @ `0ca831fc6`; dati rigenerati (`generate:pf2e-data`, invariati).
- Dev server Vite della sessione sulla porta **5261**; Playwright 1.64.1 (`~/.pf2e-qa`), Chromium headless. Larghezze 1440×900 e 375×812 (touch). Lingua italiana salvo dove scritto.
- Fixture aperte con la «Regola unica» di `ricette-qa-ondata3.md`, punto 2 (`seed()` + `/sheet/<id>`, id del file, nessun giro −/+), profilo del browser nuovo per ogni corsa. Stato creato solo dalla UI.
- Legenda: OK · DIF (osservato diverso, testo esatto) · NP (motivo) · «Ricetta errata».

| Riga | Larghezza | Esito | Osservato |
|---|---|---|---|
| F3-1 Q24 linguette e bastone | 1440 | OK | Linguette «Armi, Difesa, Equipaggiamento, Risorse, Incantesimi, Rituali, Dettagli, Talenti, Azioni, Note»; «Incantesimi» si apre su «Incantesimi innati». «Bastoni»: «Bastone del Mentalista · Cariche non preparato · Cariche (preparato da un altro) [0] · Prepara» (Prepara spento); Stordimento, Legame Mentale, Dolore Fantasma con «· nessuna carica» e «Lancia» spento. |
| F3-1 Q24 | 375 | OK | Stessi testi; linguetta «INCANTESIMI» aperta su «Incantesimi innati»; `scrollWidth` 375. |
| B9 (H) Trick, Ladro Q24 | 1440 | OK | Come F3-1, più la frase «Non hai slot incantesimi: … Se il bastone l'ha preparato un altro, scrivi le sue cariche in «Cariche (preparato da un altro)».»; nessun pulsante «Ingannare». |
| B9 (H) | 375 | OK | Identico. |
| F3-2 BP3 apertura | 1440 | OK | Linguetta «Incantesimi» presente, aperta su «Incantesimi innati». «Concessi da oggetti»: «Sbarramento di Forza · Bacchetta Magica (Incantesimo di 1° Rango) · Ingannare un Oggetto Magico: Arcano +11 contro CD 18», «Soffiare Fuoco · Pergamena di Incantesimo di 1° rango · Ingannare un Oggetto Magico: Arcano +11 contro CD 15». «Bastoni»: «Bastone del Fuoco (Superiore) \| Cariche (preparato da un altro) [3] 3/3». Seguono W3-W6 qui sotto. |
| W3 (H) BP3 bacchetta | 1440 | OK | Testata del pannello «CD 17», «+7»; nessuna striscia di incantatore sotto «Concessi da oggetti». «Ingannare» → finestra «Ingannare un Oggetto Magico: Sbarramento di Forza», «TOTALE n · +11»; sulla riga «Successo / Fallimento / Fallimento critico». «Successo» → riga «… · Attacco incantesimo +9 · CD incantesimo 19», «Lancia» attivo, «Fine turno» (sulla riga). «Lancia» → usi `0/1`, finestra «SBARRAMENTO DI FORZA · CD incantesimo 19 · Danno». «Fine turno» → «Ingannare», «Lancia» spento. |
| W4 (H) BP3 fallimenti | 1440 | OK | «Fallimento»: «Ingannare un Oggetto Magico fallito: non di nuovo in questo turno», nessun «Ingannare»; «Fine turno» → «Ingannare». Pergamena «Fallimento critico»: «Ingannare un Oggetto Magico, fallimento critico: non fino alla prossima preparazione giornaliera», «Lancia e consuma» spento, nessun «Ingannare» né «Fine turno» nella sezione. Riposo → «Riposo lungo» → «Esegui Riposo Lungo (8 ore)»: di nuovo «Ingannare». |
| W5 (H) BP3 pergamena | 1440 | OK | «Successo» → «… · Attacco incantesimo +9 · CD incantesimo 19»; «Lancia e consuma» → finestra «SOFFIARE FUOCO · CD incantesimo 19 · Danno»; la riga della pergamena sparisce (resta solo la bacchetta). |
| W6 (H) BP3 bastone di un altro | 1440 | OK | «Palla di Fuoco · Ingannare un Oggetto Magico: Arcano +11 contro CD 24», «Lancia» spento. «Successo» → «Attacco incantesimo +9 · CD incantesimo 19», «Lancia» attivo; «Lancia» → striscia «… 0/3», finestra «PALLA DI FUOCO · CD incantesimo 19 · Danno» (6d6 sulla riga; il rango non è scritto nella finestra). Nessun «Ingannare» rimasto; «Accensione» si lancia, striscia sempre `0/3`; Soffiare Fuoco e le altre «· cariche insufficienti», «Lancia» spento. «Fine turno» → «Ingannare» su tutte e sei. Variante (scheda nuova): «Successo» su «Soffiare Fuoco» → tutti e sei i «Lancia» attivi. `5` → «5/5»; `0` → «Cariche non preparato · Cariche (preparato da un altro) [0]», niente «Fine turno», sei righe «· nessuna carica», «Lancia» spenti. |
| W7 (H) / F3-3 BP4 senza talento | 1440 | OK | Linguetta «Incantesimi» presente, aperta su «Incantesimi innati». Bacchetta e pergamena «· non hai una lista di incantesimi», «Lancia»/«Lancia e consuma» spenti, nessun «Ingannare». Striscia «Cariche (preparato da un altro) 3/3»; sei righe «· preparato da un altro: senza Ingannare un Oggetto Magico (e un'abilità addestrata) non puoi usarlo», «Lancia» spento. |
| W8 (H) Inglese BP3 | 1440 | OK | Lingua cambiata dalla Home (globo «Italiano» → «English»). Campo «Charges (prepared by someone else)» = 3; riga «Force Barrage · Magic Wand (1st-Rank Spell) · Trick Magic Item: Arcana +11 vs DC 18». (BP1 «not on your spell list» era già OK a 1440 nel giro 2.) |
| F3-4 BP3 bastone a 0 dopo un successo | 1440 | OK | «Ingannare» → «Successo» su «Palla di Fuoco»: «Fine turno» presente. Campo `0`: «Cariche non preparato · Cariche (preparato da un altro) [0]», nessun «Fine turno», sei righe (Accensione … Palla di Fuoco) «· nessuna carica», «Lancia» spento. |
| F3-4 | 375 | OK | Identico; `scrollWidth` 375. |
| F3-5 Q21 prima/dopo Prepara | 1440 | OK | Prima: sei righe «· Prepara prima il bastone.», «Lancia» spenti. «Prepara» → «Cariche 3/3», nessun motivo sulle righe, sei «Lancia» attivi. |
| F3-5 | 375 | OK | Identico; `scrollWidth` 375. |
| F3-7 Stampa con il bastone (BP3) | 1440 | OK | Menu → «Stampa / Salva come PDF» → `/sheet/<id>/print`. Sotto «Incantesimi da oggetti» (riga «Car · Attacco +7 · CD 17 · Addestrato»): «Bacchetta Magica (Incantesimo di 1° Rango)» su riga sua, poi «Sbarramento di Forza · da 1 a 3 · R1» con una casella (`ps-box`), senza nota; «Pergamena di Incantesimo di 1° rango», poi «Soffiare Fuoco · ◆◆ · R1» con una casella; «Bastone del Fuoco (Superiore) · Cariche 3/3»; sei righe: Accensione «gratis», Soffiare Fuoco «1 carica» R1, Soffiare Fuoco «2 cariche» R2, Fiamma Fluttuante «2 cariche» R2, Fiamma Fluttuante «3 cariche» R3, Palla di Fuoco «3 cariche» R3. Stampa non lanciata. |
| F3-7 variante Q21 | 1440 | OK | Senza «Prepara»: «Bastone del Fuoco (Superiore) · Cariche non preparato». Dopo «Prepara» negli Innati: «· Cariche 3/3». |
| F3-8 Carta dell'arma (BP4) | 1440 | OK | Linguetta «Armi»: «Bastone del Fuoco (Superiore) … ATTACCO +13/+8/+3 … DANNI: 1d4+4» in linea, come il Pugno; nessun errore in console. |
| F3-6 BP3 campo cariche svuotato | 1440 | OK | Dopo «Successo» su Palla di Fuoco, campo svuotato: valore `''` (non torna 3), «Fine turno» resta. Scritto 4: campo `4`, striscia «4/4», «Fine turno» presente, «Palla di Fuoco» «Lancia» attivo senza nuova prova. Variante: svuotato e clic fuori → torna `4`. |
| F2-1 ST2 passo 6, Il Cielo Porta una Fine (trascendenza L18) | 1440 | OK | Armi: carta «Martello Leggero» → «Riponi»; Equipaggiamento → clic su «Arco Lungo» → dettaglio → «Impugna». Arco Lungo «1d8 perforante +6 spirituale». Acceso «Il Cielo Porta una Fine»: «1d8+6 spirituale», sotto la carta «Modificatori opzionali per un tiro · -2 Il Cielo Porta una Fine: Colpo a distanza, danno spirituale»; stessa spunta nella finestra dei dadi «ARCO LUNGO». Nessuna «Freccia Celeste delle Lame Infinite». |
| F2-1 | 375 | OK | Stessi testi (pannello situazionale nella linguetta «DIFESA»); `scrollWidth` 375. |
| F2-1 inglese | 1440 | OK | Lingua cambiata dalla Home. Carta e finestra «LONGBOW»: «-2 Heaven Rains an Ending: ranged Strike, spirit damage». |
| F2-2 ST2 passo 8, Colpo dello Spirito Fluente (lama fluente L12) | 1440 | OK | Acceso: Spira d'Aspide «1d6+9 spirituale», sotto la carta e nella finestra «-2 Colpo dello Spirito Fluente: secondo Colpo, danno spirituale». Ascia da Battaglia «1d8+5 +2», nessuna spunta −2. |
| F2-2 | 375 | OK | Identico; `scrollWidth` 375. |
| ST2 passo 9, portata | 1440 | OK | Spira d'Aspide «Portata 4,5 m», Ascia da Battaglia «Portata 1,5 m», Pugno «Portata 1,5 m». |
| ST2 passo 9 | 375 | OK | Identico. |
| ST2 passo 10, righe del pannello a 375 | 375 | OK | Uguali a 1440. Lama fluente: «Colpo dello Spirito Fluente», «Allievo del Canone» (nessuna di Oro Compiacente). Trascendenza: «Bruciare Fuori dal Tempo», «Fratturare le Montagne», «Il Cielo Porta una Fine», «Allievo del Canone». Spunte: «Ricongiungersi in Volo», «Allievo del Canone». Tutte spente. |
| F2-3 FL-2 immanenza (spunte L12) | 1440 | OK | Sotto la CA (testata): «+2 Sguardo Tagliente come l'Acciaio (immanenza) (solo se: contro gli attacchi a distanza)». CA 27 → accesa 29 → spenta 27. Pannello: nessuna riga dell'immanenza né «exemplar-ikon-immanence» (righe: Ricongiungersi in Volo, Allievo del Canone, nessun gruppo «Modificatori opzionali per un tiro»). Inglese: «+2 Gaze Sharp as Steel (immanence) (only if: Against ranged attacks)». |
| F2-3 | 375 | OK | Linguetta «DIFESA»: stessa spunta (351×44), CA 27 → 29 → 27; pannello uguale. Più in basso c'è anche l'effetto «Sguardo Tagliente come l'Acciaio (immanenza) +1» tra i bonus attivi (altra voce, non una spunta doppia). |
| F2-4 Colpi Stordenti (Q25) | 1440 | OK | Livello 4 → «Talento di classe» → «Colpi Stordenti» → dettaglio: «Prerequisiti: Raffica di Colpi ¶ Il potere concentrato della tua Raffica di Colpi minaccia di sopraffare il tuo avversario…»; «Pioggia di Colpi» assente. |
| F2-4 | 375 | OK | «Creazione» → «Livello 4»: stesso dettaglio. |
| F2-5 FL-1 dettaglio dal piano (Ostilli L8) | 1440 | **DIF** | Scelta giornaliera «Mutazione Versatile» → «Fuoco» fatta. Nel piano, sotto «Livello 2», ci sono solo «Talento di classe · Non selezionato · Archetipo gratuito · Dedizione dell'Ospite Ostilli · Talento di abilità · Non selezionato»: **nessuna carta «Sputare la Magia Ambientale»** (né «Respingere…»): nel DOM della pagina la parola «Sputare» non c'è in nessun elemento. Stessa assenza in `Q20b-surki-ostilli-L6`. Il dettaglio dal piano non si può aprire. Nel giro 2 (qa-ondata3-g2-B, FL-1) la carta c'era. Sospetto: `getGrantedActionRows` (`src/utils/featGrantedActions.ts:140`) letto da `levelSections.ts:249/783`; n.v. |
| F2-5 | 375 | **DIF** | «Creazione» → «Livello 2»: c'è «Dedizione dell'Ospite Ostilli», nessuna carta «Sputare la Magia Ambientale». |
| F2-6 finestra del dardo (Q20b) | 1440 | OK | Azioni: pulsanti «Danno (TS fallito) (2d6)», «Fallimento critico (doppio) (2d6 ×2)», «Successo (dimezzato)». Finestre (lette a dadi fermi, 12 s): «Sputare la Magia Ambientale — Danno (TS fallito) (2d6 [icona])», icona con `aria-label` «perforante»; «— Fallimento critico (doppio) (2d6 [perforante])» con sotto «(2d6) ×2 = 16»; «— Successo (dimezzato) (2d6 [perforante])». In «Tiri recenti» le righe hanno lo stesso testo. (Letto a 4 s il «×2» non c'era ancora: compare quando i dadi si fermano.) |
| F2-6 | 375 | OK | Identico; fallimento critico «(2d6) ×2 = 6». |

## Esito

Tutte le righe eseguite, nessuna NP. **1 DIF:** F2-5 (FL-1, alla larghezza 1440 e a 375). Nel piano dei livelli e nella colonna «Creazione» non c'è nessuna carta «Sputare la Magia Ambientale» al livello 2, quindi il dettaglio corretto dal fix f2 non si raggiunge dal piano. La carta manca anche in `Q20b-surki-ostilli-L6`. Il dettaglio dalla linguetta Azioni non è stato confrontato perché manca l'altro termine. Gravità: media (era la strada da correggere della riga FL-1). Tutte le altre righe sono OK alle larghezze richieste.

## Anomalie fuori lista
- Nessuna nuova. Il «×2» del fallimento critico nella finestra dei dadi compare solo a dadi fermi: è il comportamento della finestra, non un difetto.

## Non verificato
- W8 BP1 in inglese non è stato rifatto: nel giro 2 era già OK a 1440. Rifatta solo la parte BP3, quella bloccata.
- W6: la finestra della Palla di Fuoco non scrive il rango («al 3° rango» della ricetta). Ho controllato i 6d6 sulla riga e «CD incantesimo 19».
- F3-7: la stampa vera (PDF) non è stata lanciata, ho letto la pagina `/print`. La casella d'uso l'ho letta come `ps-box` nell'HTML.
- Totali dei dadi: non si possono fissare. Ho confrontato formule, CD, modificatori ed etichette.

## Metodo e chiusura
- Script nello scratchpad della sessione (`qa/run.mjs`, `h.mjs`, `w3.mjs`, `st.mjs`, `f24.mjs`, `f37.mjs`): un profilo del browser nuovo per ogni corsa, testi letti dal DOM, clic solo sui comandi dell'app (linguette, «Ingannare», esiti, «Lancia», «Fine turno», campo delle cariche, «Prepara», Riposo, pannello situazionale, «Riponi», «Impugna», catalogo dei talenti, Menu → Stampa, globo della lingua).
- Console: nessun `error` né `pageerror` in tutte le corse.
- Dev server Vite 5261 avviato e fermato da questa sessione; Chromium chiuso a ogni script.

