# Test primo utente — principiante — creare un guerriero di livello 3 — 2026-11-18

Obiettivo provato: creare da zero un guerriero umano di livello 3 senza conoscere il gioco.
Profilo: principiante (mai giocato a PF2e). Viewport: 1366×768 (emulato, desktop). Build: commit 3163d3c69 (branch `qa/test-principiante`), dev server porta 5181. Lingua passata da EN a IT al primo passo.
Report PARZIALE: la sessione ha esaurito il budget; vedi «Non verificato».

## Esito in breve
Riuscito: personaggio «Brenna», Guerriero 3, FOR 16 DES 14 COS 14 SAG/CAR 12, PF 44, CA 17, scelte di stirpe/retaggio/background/classe/talenti L1-L3/abilità/lingua tutte completate (oltre 100 azioni nel browser, tempi non cronometrati, comprese le attese di caricamento). Non è mai comparso un errore bloccante; il percorso è però fatto di ~12 finestre diverse, ognuna con gergo non spiegato. Un principiante completa il compito solo scegliendo "a caso" e fidandosi dei pulsanti.

## Problemi (ordinati per gravità)

- **UX-01 — grave — «Crea personaggio» apre direttamente la scheda piena, senza guida.** Home → Create Character → scheda con 20 livelli di slot, Punti Eroe, iniziativa, abilità, tab Armi/Difesa… Nessun "primo passo: scegli la stirpe". Atteso: percorso guidato (o almeno evidenziare il primo slot). Un principiante non sa che deve cliccare gli slot a sinistra né in che ordine. Suggerimento: banner/ordine consigliato ("1 Stirpe, 2 Retaggio, 3 Background, 4 Classe…") e badge sul prossimo slot da riempire.
- **UX-02 — grave — gergo senza spiegazione ovunque.** Esempi: sigle T/E/M/L (armi e competenze classe), N/A/E accanto alle abilità, «PF 8» nella lista stirpi, «TEM/RIF/VOL», «CD di classe», «Talento di stirpe/retaggio/generale/di abilità», tag «Comune/Umano/Umanoide», «Sfoggio», «Colpo», «penalità per attacchi multipli», «Minuscolo… tratto minion», «Dedizioni», «Archetipi». Nessun tooltip, glossario o "?". Suggerimento: tooltip sulle sigle e link al glossario dei termini nelle descrizioni.
- **UX-03 — grave — testo "Scegli le opzioni concesse negli slot figli del piano del personaggio."** Compare nel retaggio, nel background (due volte) e in «Addestramento abilità». È testo di sistema, incomprensibile; l'utente non capisce che deve chiudere la finestra e cercare nuove righe nello slot. Suggerimento: sostituire con "Dopo aver confermato, completa la scelta che comparirà sotto questo slot".
- **UX-04 — fastidio/grave — nuove scelte compaiono in silenzio.** Dopo Stirpe→Lingue, Retaggio→Talento di retaggio, Background→Conoscenza, Classe→Abilità di classe/«Guerriero della leggenda»/Addestramento abilità/Lingue, Talento di stirpe→talento figlio, Animale Domestico→tab «Compagni», Livello 3→pannello «Effetti situazionali» che sposta il layout. Il solo indizio è il riquadro giallo «⚠ Scelta richiesta» (ottimo quando c'è) ma non c'è un contatore globale "ti restano 3 scelte". Suggerimento: indicatore "scelte mancanti" nel titolo/scheda.
- **UX-05 — fastidio — terminologia incoerente.** Retaggio (slot) vs «eredità» (titolo della finestra «Scegli il tuo talento di eredità»); «Incrementi di caratteristica» (slot) vs «potenziamento» (modale background) vs «aumenti» (testo classe) vs «Aumento abilità»; «Background» non tradotto; «Talento libero» vs «Talento generale»; «Addestramento abilità» usato anche per la scelta dell'abilità di Assicurazione (fuorviante).
- **UX-06 — fastidio — inglese rimasto in interfaccia italiana.** Opzioni «Legal Lore»/«Warfare Lore» (e slot che poi mostra «Warfare Lore» mentre la scheda dice «Conoscenza (Guerra)»); «Prerequisiti: trained in at least one skill» in Assicurazione; schermata «Caricamento…» in italiano mentre l'app parte in inglese.
- **UX-07 — fastidio — liste in ordine alfabetico senza guida.** Stirpi: parte da Anadi/Androide/Athamaru/Automa (esotiche) senza "comune/consigliato"; retaggi umani mescolati a retaggi non umani (Aiuvarin, Ardande, Bestiale…); lista classi senza una riga che dica cosa fa ciascuna classe (solo «PF 8 · INT»); talenti con «Legacy» e «Non comune» mescolati agli altri. Suggerimento: evidenziare comuni/consigliati e una riga di sintesi.
- **UX-08 — fastidio — i testi di stirpe/classe sono solo lore.** Stirpe Umano: nessun testo su cosa cambia ai numeri; la classe mostra competenze come lettere arancioni senza legenda; «Incrementi: Libero, Libero» non spiegato.
- **UX-09 — fastidio — layout delle finestre instabile e finestra dettagli piccola.** La modale cambia altezza mentre la lista si filtra o durante l'animazione, spostando il pulsante «Accetta/Seleziona» (un click è andato a vuoto, tre volte). A 768 px di altezza la lista talenti mostra ~5 righe e i dettagli ~3 righe (doppio scroll interno). Un tester ha dovuto aspettare ~2 s dopo ogni apertura per cliccare nel punto giusto.
- **UX-10 — fastidio — la scelta di Lore mostra a destra la descrizione del background invece della conoscenza scelta; la scheda dopo la classe cambia numeri (CA 13, PF 18, FOR 12) senza dire da dove vengono.** Il modale Incrementi di caratteristica usa solo sigle FOR/DES/COS…, nasconde cosa fanno, disattiva COS/INT/SAG/CAR per la classe senza spiegarlo e mostra «Difetti volontari» (regola opzionale) a un principiante.
- **UX-11 — fastidio — caricamento e cambio lingua lenti/senza feedback (dev server).** Primo avvio ~20 s di schermo nero poi «Caricamento…»; dopo «Create Character» ~8 s con la home ferma prima di aprire la scheda; il cambio lingua ricarica tutta la pagina con schermo nero ~20 s. In produzione può essere diverso (da verificare), ma manca comunque un indicatore sul clic.
- **UX-12 — cosmetico — home: «Join session», «GM Panel», «Custom Pack»** hanno lo stesso peso visivo di «Create Character» e nessuna spiegazione.
- **UX-13 — cosmetico — pannello «Effetti situazionali» al livello 3** mostra «successo → un grado migliore – Volontà (Coraggio; solo se: Effetto con tratto: Paura)»: incomprensibile per chi non conosce i tratti. Il simile «portata 3 m per questo Colpo Affondo» sotto l'arma è chiaro solo a chi conosce il talento.
- **UX-14 — cosmetico — lo slot «Guerriero della leggenda (privilegio alternativo): Guerriero standard»** compare per default senza spiegare cosa sia; l'icona matita per rinominare il personaggio è molto piccola.

## Cosa non è chiaro
- Che cosa siano "slot", "talento" (di cinque tipi diversi) e perché ce ne siano 20 livelli già visibili (i livelli > attuale sono più scuri, ma l'utente non lo sa).
- Perché alcune abilità sono grigie nella finestra «Addestramento abilità» (già addestrate da classe/background) e alcune caratteristiche nella finestra incrementi.
- Che il livello si alza con il «+» accanto a «LIVELLO» (trovato per prova).
- Dove sono armi e armatura: la scheda mostra solo «Pugno» (non verificato il tab Equipaggiamento).

## Cosa ha funzionato bene
- «⚠ Scelta richiesta» in giallo sugli slot con scelta pendente, con il valore scelto visibile poi nello slot.
- La finestra «Aumento abilità – Livello 3» con «Non addestrato → Addestrato / Esperto» a parole (molto più chiara delle sigle N/A/E della scheda).
- La finestra Lingue con filtri Comuni/Non comuni/Rare e il riepilogo «1/2 · automatiche».
- La finestra Addestramento abilità con caratteristica associata a ogni abilità e contatore «Selezionate 3/3».
- La descrizione del background «Guardia» spiega bene incrementi, abilità e talento concessi; i talenti già scelti sono marcati «✓ Già selezionato».
- Ricalcolo immediato e coerente di PF, CA, TS, bonus abilità a ogni scelta (PF 44 a livello 3 con COS 14).
- Rinomina personaggio e salita di livello funzionano al primo tentativo.

## Non verificato (budget finito)
Tab Equipaggiamento/armi/armatura; tab Talenti/Azioni/Compagni (Animale Domestico) dopo il livello 3; indietro/ricarica pagina a metà scelta (persistenza); campi vuoti; finestra stretta e mobile; scelta di una classe a incantatore; verifica in produzione dei tempi di caricamento; errori in console (non letti). Nota di metodo: alcuni clic di scelta incrementi sono stati dati via JavaScript per velocità (il risultato è stato verificato a schermo).

## Profilo: cosa ha cambiato
Un giocatore esperto non avrebbe notato (o avrebbe perdonato): le sigle T/E/M/L, N/A/E e «PF»; il gergo «slot figli», «Colpo», «tratto minion»; le differenze di parola (retaggio/eredità, incremento/potenziamento/aumento) perché le conosce già come sinonimi; la mancanza di un percorso guidato (UX-01) e di un contatore di scelte mancanti (UX-04), perché sa già che cosa deve riempire; il fatto che «Libero, Libero» e «Difetti volontari» spaventino. Per un principiante invece ogni finestra è un test di fiducia: sceglie per nome ("Animale Domestico" perché sembra divertente) senza poter valutare le conseguenze (UX-08), e non capisce se ha "sbagliato" finché non vede i numeri cambiare. Il tempo vero perso è stato sulle attese e sui clic a vuoto per il layout instabile (UX-09), che un esperto aggira per abitudine.
