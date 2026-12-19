# QA fase 7: buff degli alleati (lista chiusa)

Servono due sessioni da giocatore nella stessa sessione GM (A concede, B riceve) più il GM; accesso Google nel browser integrato. Si fa insieme al QA con sessione della fase 6. Viewport: desktop 1440 e mobile 375.

| # | Percorso | Atteso |
|---|---|---|
| P1 | A (Bardo) offre Inno Coraggioso da «Le mie offerte» → B, desktop | In B compare la sezione blu «Dagli alleati» con nome, «da A», portata; spunta → effetto «da A» negli effetti attivi, +1 di stato al colpo, la riga sparisce |
| P2 | B su mobile in una scheda diversa da Difesa; A ritira l'offerta | L'effetto di B sparisce comunque |
| P3 | B ricarica la scheda con la sessione attiva; poi A va offline > 90 s | Nessun «non confermato» al ricaricamento (salvo un attimo all'avvio a freddo, limite accettato); dopo 90 s compare «non confermato» |
| P4 | A (Bardo) con due composizioni conosciute e una attiva sceglie l'altra | Riga «Sostituisce …»; conferma → resta solo la nuova; Inno di Raccolta senza selettore di rango, testo «Lanciato al rango N» |
| P5 | Chierico L3 con Protezione; poi L5 | A L3 la voce non è offribile; a L5 sì |
| P6 | Campione con aura: «sospendi aura» | In B l'offerta dell'aura sparisce; riattivata torna |
| P7 | Cinetista con Scudi Frantumati / Necromante con Aura Ectoplasmatica | Voce offribile, fonte col nome italiano |
| P8 | GM e giocatore senza sessione; contrasto del blu; righe del modulo e «Ritira» a 375 px | Nessuna sezione per il GM e fuori sessione; testo leggibile; niente scorrimento orizzontale |
