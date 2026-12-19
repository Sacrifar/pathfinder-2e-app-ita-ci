# QA m6-b — stato integrato di `lavoro/migliorie-6` (PR #132)

Porta 5183 (dev server dal worktree, `itemActivations.ts` servito come javascript). Browser integrato, PG di prova locali seminati via localStorage (Guerriero L12 «M6 Mantis» con Mantis Plate indossata/investita, Sparkblade impugnata, The Hollow Star, Midday Lantern (Lesser), Gorget of the Primal Roar, Cresset, Gadget Skates, Bracelet of Buoyancy; «M6 Zaino» con Mantis Plate/Sparkblade/Root Boots/Golden Greaves nello zaino).
Viewport 1440x900 (desktop) e 375x812 (mobile) dove indicato.

## 1. Attivazioni degli oggetti (#130)

| Riga | Esito | Note |
|---|---|---|
| 1a Mantis Plate | OK (desktop) | Riquadro «Bracciali a Mandibola» con glifo 2 azioni, tratti Concentrazione/Manipolare, «se colpisci», danno 6d6 cliccabile (apre il pannello dadi, totale coerente), «Fallimento critico ×2» tira 12d6, «Successo: metà»; «TS Riflessi base, CD 30» è uno `span` non cliccabile: cliccarlo non apre alcun tiro. |
| 1b EN/IT | OK | EN: «Mandible Vambraces», «if it hits», «Save Reflex basic, DC 30», «Critical failure ×2», ecc. IT: tutto italiano. |
| 1c Costo variabile | OK | Midday Lantern (Lesser) «Attivazione 1–3 azioni» (IT) / «Activate 1–3 actions» (EN). |
| 1d Sparkblade impugnata | **KO** | Nessun riquadro per la Sparkblade (impugnata, `wielded`), né in Equipaggiamento né in Armi. Causa verificata nel browser: `getWeapons()` non espone `rawDescription` (0 armi su 1032 ce l'hanno; `LoadedWeapon` in `src/data/pf2e-loader.ts:305` non ha il campo e il mapper ~r.829 non lo scrive) e `collectActiveItemActivations` (`src/utils/itemActivations.ts:334`) scarta le fonti senza `rawDescription`. Quindi nessuna arma con «Activate» (Sparkblade 2d4+4 elettrico, Mazza Rosso Sangue, ecc.) mostra mai la sua attivazione. |
| 1e Prova di abilità del portatore | **KO (confermato dal coordinatore)** | Gadget Skates e Bracelet of Buoyancy: compare solo il chip informativo «Acrobazia CD 20» / «Atletica CD 17» (nome italiano corretto), NON un tiro del personaggio (`renderChecks` mostra pulsante solo per le prove secche `flat`, `ItemActivationsSection.tsx:97-100`). Se il comportamento voluto è «solo informazione», OK; se il brief intendeva un tiro con il modificatore di abilità, è KO. Il Gorget (Intimidire senza CD) non mostra alcun chip. |
| 1f Zaino / non investito | OK | PG «M6 Zaino» (Mantis Plate, Sparkblade ecc. nello zaino): nessuna sezione. Armatura Fungina nello stato «Pronto/investibile» non investita: nessun riquadro. |
| 1g Pannello situazionale | OK | Nessuna riga nuova dalle attivazioni (solo La Stella Cava/Bracciale e i due modificatori di classe). |

Mobile 375x812 (1a/1c): sezione «Attivazioni» presente nella tab Equipaggiamento, nessun overflow (scrollWidth 343 = clientWidth), pulsanti 6d6 / ×2 / metà presenti. OK.

## 2. CD nella vista GM (#129)
Sessione reale: GM nel browser integrato (codice C3D2F321, creata da me), giocatore in Chrome (stesso account Sacrifar; un solo uid, quindi un solo giocatore alla volta). PG «M6 Giocatore» Guerriero L12 con Mantis Plate equipaggiata, poi Root Boots, poi Golden Greaves. Il GM vede le CD nella lista Giocatori (tab Sessione).

| Riga | Esito | Note |
|---|---|---|
| 2a CD TS | OK | Con la Mantis (resilient +1): CA 34, Percezione 31, Tempra 32, Riflessi 31, Volontà 30 = 10 + modificatori della scheda (TEM +22, RIF +21, VOL +20, Perc +21): il bonus oggetto della resilienza è contato una volta. |
| 2b CD Atletica | OK | Pillola «CD Atletica» solo con la Mantis: 17 = 10 + Atletica +5 + 2 (Forza 20, penalità non applicata perché Forza ≥ requisito). Con Forza 10: scheda Atletica −3, pillola 9 (= 10 − 3 + 2) e nota «CD Atletica senza penalità d'armatura contro azioni con tratto attacco (es. Fuggire): 12». Nota assente quando non c'è penalità (Forza 20). Senza Mantis la pillola non compare (Golden Greaves/Root Boots soli): non ricontrollato su un PG senza Mantis, ma con le sole calzature la pillola resta perché la Mantis è ancora indossata. |
| 2c Root Boots / Golden Greaves | OK con nota | Root Boots indossate+investite: numero invariato (Tempra 32), nota «CD Tempra +3 contro Tirare, Riposizionare, Spingere, il movimento forzato dopo Mettere Radici (Stivali di Radici)». Il brief diceva +4: l'app mostra +3 perché il +4 sostituisce il +1 oggetto già dato dalla resilienza (corretto per le regole, i bonus oggetto non si sommano). Golden Greaves (con resilienza +1): nessuna nota. |
| 2d Italiano | OK | Note e nomi delle eredità in italiano («Stivali di Radici», «Mettere Radici»). |
| 2e Giocatore | OK (desktop) | In tutte le tab della scheda del giocatore (Armi, Difesa, Equipaggiamento, Risorse, Rituali, Dettagli, Talenti, Azioni, Note) nessun testo «CD Tempra/Riflessi/Volontà/Percezione/Atletica/Inganno» né sezione CD. |

Attenzione (ambiente, non bug dell'app): in Chrome loggato la sincronizzazione cloud riscrive `localStorage['pf2e-characters']` (un PG di prova aggiunto a mano è sparito al ricarico); ho riusato il PG già presente cambiandogli classe. I PG di prova «M6 Giocatore/M6 Bardo» possono essere finiti nel cloud dell'utente: da cancellare.

## 3. Aure (#131)
| Riga | Esito | Note |
|---|---|---|
| 3a Composizione Persistente | OK | Bardo L5 in sessione: «Offri agli alleati» → «Inno Coraggioso» con selettore Durata 1 / 3 / 4 round; offerta con 4 round → «Inno Coraggioso · 4 round rimasti» con «Ritira». |
| 3b Aura di Vita su scheda ricevente | non provato | serve un secondo giocatore ricevente (un solo account: un solo uid in sessione). Sulla scheda del Campione L14 «Aura del campione» compare una sola volta con «+1 Stato TS (Aura di Vita)», Resistenza Vuoto 5, Resistenza Empio 5 e «Aura del Maresciallo» separata. |
| 3c Nodo del Demone | parziale | Indossato+investito: riga «Nodo del Demone», «Modificatore −1 Stato – Volontà»; spuntandolo il TS Volontà resta +20 (può essere voluto: si applica al tiro). Offerta e nemici: non provato (serve la sessione). Non indossato: non provato. |
| 3d La Stella Cava | **da verificare / sospetto KO** | La spunta esiste («Modificatore +1 Oggetto – Occultismo») e si accende; ma Occultismo resta +1 sulla scheda e il tiro «Roll Occultismo» mostra modificatore +1 sia con spunta spenta sia accesa (dopo anche − / + di livello per forzare il ricalcolo). L'effetto numerico +1 non l'ho visto. |
| 3d verifica (decisione coordinatore) | **KO** | Tiro di Occultismo con La Stella Cava accesa: il modificatore è +1 e il totale non cambia rispetto a spenta; nessun «modificatore opzionale» di Occultismo nella lista del pannello. Il +1 oggetto non entra mai nel tiro. |
| 3c Nodo del Demone, testo e app | **KO (portatore)** / offerta non provata | Testo JSON: «Creatures within 30 feet of the demon's knot … take a –1 status penalty to Will saves»: TUTTE le creature entro 9 m. Il JSON dell'aura ha `affects: all` e `includesSelf: true`, quindi vale anche per il portatore (non solo per i nemici). Il catalogo `allyBuffCatalog.ts` lo modella già «anche chi lo indossa». App: con la spunta accesa il TS Volontà del portatore resta +20 e il tiro salvezza Volontà ha modificatore +20 sia con la spunta accesa (totale 37) sia spenta (33): la penalità −1 non è applicata. Offerta (in sessione, bardo con Nodo del Demone indossato+investito): «Le mie offerte» mostra «Nodo del Demone — Sospendi aura», cioè l'aura è offerta agli ALLEATI (coerente col testo «tutte le creature entro 9 m», non limitata ai nemici); non indossato/non investito: la voce sparisce (OK). Che i NEMICI ricevano −1 Volontà non è modellato lato GM/nemici: non verificato. |
| 3e Pannello situazionale | OK | Nessuna lista vuota né riga inerte nei PG provati (Guerriero con oggetti, Campione). |

## 4. Regressioni veloci
- Console senza errori su Guerriero, Bardo (Enigma), Campione (3 classi): OK.
- Cambio lingua IT↔EN con ricarica: OK (sezione attivazioni tradotta).

## Da ricontrollare nel browser / non verificato
- 3b (Aura di Vita sulla scheda ricevente): serve un secondo giocatore/account.
- Mobile 375 della vista GM e della scheda in sessione non provato.
- Fungal Armor indossata (reazione o …) non provata.
- La sessione C3D2F321 resta aperta nel cloud (GM + bardo collegati): da chiudere.

## Ricontrollo (dopo PR #133, commit 95061335b)
Dev server 5183 dal worktree aggiornato; PG di prova «M6 Ricontrollo» (Guerriero L12: Mantis Plate, Sparkblade impugnata, Gadget Skates, Spider Gun (Greater), Sage's Lash, The Crows, Demon's Knot, The Hollow Star, Overwatch Dedication). Desktop 1440 e mobile 375.

| Riga | Esito | Note |
|---|---|---|
| 1d Sparkblade | OK | Riquadro «Lamscintilla»: pulsante 2d4+4 con icona «elettricità», «Fallimento critico ×2», «Successo: metà», «TS Riflessi base, CD 19» solo informazione. Anche a 375. |
| 1e Gadget Skates | OK | «Acrobazia CD 20» è un pulsante: il tiro si intitola «Pattini Ingegnosi — Acrobazia CD 20» con modificatore +4 (Des). |
| 1e Spider Gun / Sage's Lash | OK | Spider Gun: «Atletica CD 25» e «TS Riflessi, CD 25» solo chip informativi (nessun tiro, solo i danni 15/5); Sage's Lash: «Furtività CD 43» solo chip. |
| 1e The Crows | OK | Pulsante del portatore «Furto» (IT) / «Thievery» (EN); la prova contro la CD di Riflessi della creatura resta nel testo. |
| 3d La Stella Cava | OK | Niente più spunta: Occultismo +2 sulla scheda (Int +1, oggetto +1; a 375 «Item +1») e il tiro «Prova di Occultismo» ha modificatore +2. |
| 3c Nodo del Demone | OK | Indossato e investito: nessuna spunta, buff Volontà −1 stato: TS Volontà +20 sulla scheda e nel tiro (+21 senza il Nodo). Non investito: nessun buff, Volontà +21. |
| Overwatch Dedication | OK (desktop) | Riga «Campo di Sorveglianza»: acceso, iniziativa sulla scheda +22 → +24 e il tiro «Iniziativa (Percezione)» ha modificatore +24. Mobile non provato. |
| Regressione 1a | OK | Mantis Plate: 6d6, ×2, metà, TS Riflessi CD 30 solo informazione. |
| Pannello situazionale | OK | Solo righe attivabili/condizionali reali (Campo di Sorveglianza, I Corvi «solo se Disarmare/Afferrare», Osservatore, Coraggio); nessuna riga inerte. |
| Console | OK | Nessun errore. |
| Mobile 375 | OK | Attivazioni senza overflow (343/343, documento 375), Occultismo +2 nel tiro. |

## Giro 3 (dopo #134, #135, #136; head `lavoro/migliorie-6` 98edf08e6)
Dev server 5183 riavviato dal worktree (`sessionLazy.ts` servito come javascript). Il vecchio processo era sopravvissuto a TaskStop: terminato a mano prima del riavvio. Browser integrato (GM Fabio, login mantenuto) e Chrome (giocatore Sacrifar). Per il lato ricevente ho usato una «sessione senza GM» (F835AF71): Sacrifar con il Campione e Fabio con M6 Mantis (due uid diversi), perché in una sessione con GM non c'è un secondo giocatore.

| Riga | Esito | Note |
|---|---|---|
| 1a Home, console, rete | OK | Console senza errori (solo i warning dei validatori di sviluppo), nessuna chiave grezza. Da scollegato (origine 127.0.0.1:5183 con hint `pf2e-auth-hint=0`, storage separato dal login): nessuna richiesta a firebase_app/auth/firestore. In un profilo mai visto (nessun hint) Firebase si carica comunque all'avvio: è il comportamento di `AuthContext` (lo salta solo dopo un logout noto). Il chunk `firebase-vendor` della build non è verificabile in dev. |
| 1b Con il login | OK | Dopo ricarica l'utente resta collegato; «Sync» parte e termina; lista PG invariata. Firebase si carica all'avvio quando c'è l'hint di login. |
| 1c Cambio lingua EN↔IT | OK | Home, scheda e sessione tradotte, nessun lampo di chiavi (scan regex sul testo). |
| 1d Sessione GM | OK | GM apre la sessione (C3D2F321), il giocatore entra con il Campione e il GM lo vede con le CD (CA 30, Perc 28, Temp 30, Rifl 28, Vol 30). Tiro di Atletica dal giocatore arrivato al GM (8 = 1d20+1 [7]; 4 = [3]). Nota: il «TOTALE» animato nell'overlay parte da valori diversi e si assesta sul valore registrato (animazione, non errore). |
| 1e Link di condivisione | OK | `/#share=…` apre «Importa personaggio condiviso» con anteprima (nome, livello, ancestry, classe); «Importa» aggiunge il PG e apre la scheda. Provato da scollegato e da collegato. |
| 1f Mobile 375 | OK | Avvio e cambio lingua; schermo vuoto scuro solo nel primo caricamento a freddo (poi la home compare). Nessun overflow (375/375). |
| 2 Equipaggiamento | OK | Desktop e 375: aggiunta Hardlight Buckler (Bulk 8 → 8; 1 L), investitura (4/10 → 5/10), rimozione (torna 8 e 4/10); oggetto personalizzato aggiunto; attivazione Mantis Plate (6d6 apre il pannello dadi). |
| 2 Cambio livello | OK | Su e giù con l'avviso «Livello N: X scelte da fare» (12→11→12→13→12). |
| 2 Biografia | OK | Digitando 34 caratteri nell'aspetto e 11 nel genere il focus resta (activeElement invariato, valore completo). |
| 2 Tutte le tab | OK | 9 tab a 375 (Build, Difesa, Attacco, Equip., Abilità, Talenti, Azioni, Iniziativa, Info) e 9 tab desktop (Armi, Difesa, Equip., Risorse, Rituali, Dettagli, Talenti, Azioni, Note): nessun errore in console, nessun overflow. |
| 3a Giuramento del Difensore: scelta | OK | Campione L14 santificato sacro (Aesocar): elenco Aberrazione/Drago/Immondo/Non morto, senza Celestiale (vietato con sacro). La scelta si salva nel talento (`choiceMap.oathOfTheDefender`). |
| 3a Offerta | OK | «Le mie offerte» (giocatore): «Giuramento del Difensore (tratto: non morto) — Sospendi aura», «Aura di Fede (tratto: sacro) — Sospendi aura». |
| 3b Scheda ricevente | OK | Sul Guerriero: «Da alleati» con Aura di Vita (+1 Stato TS situazionale, Resistenza Vuoto 5), Aura di Rettitudine (Resistenza Empio 5), Giuramento (Resistenza Danno da non morti), Aura di Fede, Aura del Maresciallo; spuntando si spostano negli effetti attivi. |
| 3b Resistenza per livello | OK | Livello del Campione 6 → 2, 7 → 3, 12 → 4, 14 → 4, 17 → 5. |
| 3b Reazione del Campione | OK | Con la spunta (da attivare solo contro il danno che ha fatto scattare la reazione) la resistenza è 7 + livello: 13 (L6), 14 (L7), 19 (L12), 21 (L14), 24 (L17); con la spunta spenta resta il valore base. |
| 3c Aura di Fede | OK | Campione L12+: la voce dice «I tuoi Colpi ottengono il tratto sacro»; spuntandola, Sparkblade e Pugno del ricevente mostrano il tratto «Holy/Sacro» sulla riga dell'arma. Il tiro per colpire (overlay) non elenca i tratti: non so se previsto. |
| Console | OK | Nessun errore su integrato (tab sessione/scheda) e su Chrome. |

KO / da segnalare
- **KO minore (traduzione)**: nel selettore «Scelte giornaliere» del Giuramento del Difensore, con interfaccia italiana, i tratti restano in inglese: «Aberration / Dragon / Fiend / Undead» (attesi Aberrazione, Drago, Immondo, Non morto).
- **Nota**: la voce «Aura di Fede (tratto: sacro)» si vede con livello ≥ 12 (talento di livello 12), coerente.

### Ricontrollo tratti del Giuramento (dopo #138, merge 6517ebe72)
| Riga | Esito | Note |
|---|---|---|
| Selettore tratto, italiano | OK | Aberrazione, Drago, Immondo, Non morto (valori invariati aberration/dragon/fiend/undead); offerta «Giuramento del Difensore (tratto: non morto)» e «Aura di Fede (tratto: sacro)». |
| Selettore tratto, inglese | OK | Aberration, Dragon, Fiend, Undead. Il testo inglese dell'offerta non l'ho riprovato (il giocatore offerente era in italiano). |
Nota: dopo il merge Vite serviva ancora il vecchio `effectChoiceLabels.ts` (watcher non aggiornato): server riavviato sulla 5183, login intatti.

Non verificato / da chiudere
- Mobile 375 della sessione GM e dei lati ricevente/offerente non provato (solo desktop).
- Chunk `firebase-vendor` della build di produzione: non verificabile con il dev server.
- Sessioni lasciate nel cloud: C3D2F321 (GM Fabio disconnesso) e F835AF71 (senza GM, Sacrifar e Fabio collegati). PG di prova nel cloud di Sacrifar: «Campione Aure QA» (importato da link) e «M6 Bardo»; da cancellare.
- Dev server 5183 e login lasciati accesi (nessun logout).
