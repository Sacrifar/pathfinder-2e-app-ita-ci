# Test primo utente — pathbuilder — ricreare un personaggio — 2026-11-26

Obiettivo provato: ricreare un personaggio che conosco da Pathbuilder 2e (Mago umano di livello 5, «Elric») e usarlo in una sessione.
Profilo: pathbuilder (esperto di Pathbuilder, nuovo dell'app). Viewport: desktop 1024 (emulato) e passata a 375×812. Build testata: sito online https://pathfinder2e-ita.web.app (stesso codice di `origin/lavoro/migliorie-6` a de629ddaa), in una scheda nuova senza accesso (non loggato), quindi archivio vuoto. Solo ciò che vede un utente, nessun codice letto. Confronto da memoria d'uso di Pathbuilder. Screenshot non salvati nel repo, citati a parole.

## Esito in breve
Parzialmente riuscito: il Mago L5 è stato ricreato (stirpe, retaggio, background, classe, aumenti, scuola, un talento, un incantesimo) in circa 60 azioni, ma non completato (restano 18 scelte da fare) e non l'ho usato in una sessione, perché senza accesso Google non si entra in nessuna sessione. I numeri tornano con quelli che mi aspetto (PF 48, CA 18, CD di classe 21, attacco incantesimo +11, Tempra +9, Riflessi +10, Volontà +10). Su desktop la scheda è tutta una pagina («scheda = builder»); su 375 ricorda molto di più Pathbuilder.

## Problemi (ordinati per gravità)

### UX-01 — nessuna sessione senza accesso Google; la pagina non dice perché — grave (differenza che rallenta)
- Dove: Home → «Entra nella sessione» (/join).
- Atteso: come in Pathbuilder, inserire un codice e giocare senza account.
- Osservato: la pagina mostra solo il testo «Inserisci il codice fornito dal tuo Game Master…» e il pulsante «Accedi con Google». Niente campo codice finché non si accede; nessuna spiegazione del perché serva un account. Per non toccare i login non ho proseguito: la parte «usarlo in una sessione» non è stata provata con Elric.
- Perché ci si perde: un giocatore al tavolo senza account Google è bloccato.
- Suggerimento: dire perché serve l'accesso, o permettere l'ingresso con solo codice.

### UX-02 — nessun percorso guidato: si apre una scheda vuota e una lista di «scelte da fare» che cresce — fastidio (differenza che rallenta)
- Dove: Home → «Crea personaggio».
- Atteso: passi in ordine (nome → stirpe → classe → caratteristiche…), come in Pathbuilder.
- Osservato: si apre subito una scheda «Avventuriero sconosciuto» di livello 1 con il piano a sinistra («7 scelte da fare»); nome con la matita in alto; ogni scelta è una carta nel piano. Le scelte cambiano da sole: scelto il retaggio «Umano Versatile» compare «Talento di retaggio»; scelta la classe passano a 8 e poi a 17 al livello 5; dopo gli aumenti di caratteristica salgono da 17 a 19 (l'INT 18 dà abilità e lingue in più) senza avviso. Il piano mostra tutti i livelli fino al 20.
- Perché ci si perde: non si sa cosa è obbligatorio e in che ordine; il contatore sale mentre si lavora.
- Suggerimento: spiegare che il contatore può salire e perché; evidenziare la «prossima scelta» (esiste il pulsante «Vai alla prima scelta ancora da fare», ma è poco visibile).

### UX-03 — le caratteristiche contano solo come modificatori e il personaggio «funziona» già prima di scegliere — fastidio (differenza neutra)
- Dove: scheda appena creata; modale «Aumenti di caratteristica».
- Osservato: a punteggi 10 la scheda già mostra PF, CA e salvezze; il modale degli aumenti è molto simile a Pathbuilder (sezioni Stirpe / Background / Classe / Liberi con contatori «0/2», «0/4»), ma la sezione dei livelli si chiama solo «Liberi 0/4», senza dire che sono gli aumenti del livello 5. Su 375 della Creazione si vedono solo i modificatori (+0, +4) e non i punteggi.
- Suggerimento: etichettare «Liberi (livello 5)» e mostrare il punteggio.

### UX-04 — gergo interno nei testi di scelta — fastidio (differenza che rallenta)
- Dove: modale del retaggio «Umano Versatile».
- Osservato: «Scegli le opzioni concesse negli slot figli del piano del personaggio». Un utente di Pathbuilder non sa cosa siano «slot figli» né «piano».
- Suggerimento: «Scegli il talento nella voce “Talento di retaggio” sotto».

### UX-05 — Grimorio vuoto dopo aver imparato un incantesimo — da riverificare
- Dove: scheda → tab Incantesimi → «+ Aggiungi incantesimo» → «Dardo di Fase» → «+ Impara incantesimo».
- Osservato: il browser si chiude e l'incantesimo compare nell'elenco, ma l'etichetta «Grimorio (0)» resta a zero. Non ho capito se «Impara» lo metta nel grimorio o in un altro elenco; per un Mago (preparato) in Pathbuilder si sceglie prima il grimorio e poi si prepara.
- Suggerimento: dire dove finisce l'incantesimo e far corrispondere il contatore.

### UX-06 — il pannello «Effetti situazionali» compare da solo dopo la scelta del background — fastidio
- Dove: scheda, in alto, dopo aver scelto «Accolito».
- Osservato: appare «Allievo del Canone — spento», con la frase «Modifica del grado di successo…», senza spiegare cos'è né quando usarlo. Pathbuilder non ha niente di simile.
- Suggerimento: una riga di spiegazione o ripiegarlo di default.

### UX-07 — cosmetici
- Nel modale dei background il tratto «Allievo Del Canone» ha «Del» maiuscolo.
- Nel browser degli incantesimi i pallini colorati accanto a ogni incantesimo (tradizioni) non hanno legenda.
- Con le stirpi, «Umano» e «Retaggio» si scelgono in due modali separati; in Pathbuilder è una sola schermata.

## Confronto con Pathbuilder (differenza che rallenta / neutra)
- **Nome**: matita in alto, conferma con Invio — neutra.
- **Stirpe/Retaggio/Background/Classe**: modale con ricerca e scheda dei dettagli (PF, taglia, velocità, aumenti, lingue) — neutra, anzi meglio: i dettagli prima di scegliere. Il background ha filtri per caratteristica e abilità (come Pathbuilder).
- **Aumenti di caratteristica**: sezioni come Pathbuilder, ma in un modale a parte dopo aver scelto le altre voci — neutra.
- **Livello**: pulsanti − e + sulla scheda (Pathbuilder: passi per livello) e il piano mostra tutti i livelli insieme — differenza che rallenta per chi segue i livelli uno alla volta, neutra per chi vuole il quadro completo.
- **Scuola arcana**: 22 curricula con nomi di scuole (Elementale, Portali, Magia di Battaglia…) e non le otto scuole classiche — neutra (regole Remaster), ma il giocatore di Pathbuilder cerca «Evocazione» e non la trova.
- **Talenti**: il selettore ha filtri per livello, ordinamento, schede Classe / Dedizioni / Archetipi (215 in tutto) e «Nascondi talenti Legacy» — meglio di Pathbuilder.
- **Incantesimi**: browser con filtri per rango (C, 1–10), per tradizione («Solo la mia tradizione»), conteggio «Mostrati 300 / 905» — meglio; ma l'aggiunta al grimorio è poco chiara (UX-05).
- **Mobile 375**: schede in alto Creazione / Difesa / Attacco / Equipaggiamento / Abilità / Incantesimi / Talenti / Azioni / Iniziativa / Profilo, molto simili a «Home / Skills / Spells / Equipment / Feats» di Pathbuilder; nessuno scroll orizzontale (scrollWidth 375 su tutte); il pulsante «Privilegi e scelte di classe» fa da ingresso al modale della classe — neutra, buona.
- **Valori calcolati**: PF 48, CA 18, CD 21, attacco incantesimo +11 e salvezze coincidono con quelli attesi — nessun ricalcolo manuale necessario.
- **Esportazione / modifica rapida**: non provate.

## Cosa non è chiaro
- Il contatore «N scelte da fare» che sale.
- «Slot figli», «piano», «Effetti situazionali», «Liberi».
- Dove stanno gli incantesimi imparati (grimorio / incantesimi del giorno).
- Perché serve un account Google per le sessioni.

## Cosa ha funzionato bene
- Creazione in pochi clic, nome con Invio, modali di scelta con ricerca e dettagli.
- Aumenti di caratteristica nello stesso schema di Pathbuilder.
- Selettore dei talenti e browser degli incantesimi molto ricchi di filtri.
- Su 375 le schede in alto sono molto vicine a Pathbuilder e non c'è overflow.
- Calcoli esatti sul Mago L5.

## Non verificato
- Uso in una sessione (serve accesso Google, non inserito), esportazione/importazione del personaggio, preparazione degli incantesimi del giorno, scelta della Tesi arcana e di tutti i talenti (18 scelte restano aperte), lingue, equipaggiamento.
- Nel browser compare anche un personaggio «Lyra Test» che non ho creato io (altra sessione dello stesso profilo del browser): ignorato.
- Dati di prova: personaggio «Elric» nel localStorage di pathfinder2e-ita.web.app di questo browser.
