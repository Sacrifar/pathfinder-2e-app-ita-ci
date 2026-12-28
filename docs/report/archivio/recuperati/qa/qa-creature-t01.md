# QA n235: creature T1 (testi delle capacità del Monster Core, livello −1…1, da Animated Broom a Imp)

Base `lavoro/migliorie-6` a `07dcce6b8`, worktree `qa-login-k-435400` (branch locale `claude/qa-creature-n234`, fast-forward, nessun commit). Server 5181 e 5182 riavviati su quella testa. Archivio del GM (`/gm/monsters?tab=archive`) su 5181, lingua italiana, a 1440 e a 375.

## Esito

**0 DIF, 0 NP.** Righe fatte: 6 su 6, più la riga `qa:lingua-layout` di `creature-t01.md`, verificata direttamente sulla schermata (vedi riga 5).

**Login:** quando ho riavviato i server, il riquadro del browser è stato ricreato e i login sono spariti: localStorage con 3 chiavi, «Accedi con Google» su 5182. Non ho inserito credenziali e ho avvisato il coordinatore. Le ricette di questo giro usano solo l'archivio creature, che non chiede login e non scrive nel cloud: le ho eseguite così. Per i prossimi QA con sessione o cloud serve che l'utente rientri a mano su 5181 (GM) e 5182 (giocatore).

| # | Ricetta | 1440 | 375 | Esito |
|---|---|---|---|---|
| 1 | **Guerriero Goblin** (MC): cerca «Guerriero Goblin», apri la riga Monster Core. Scatto Goblin · Reazione: «Innesco Un alleato goblin termina un'azione di movimento adiacente al goblin. Effetto Il guerriero goblin fa un Passo.» (testo identico) | OK | OK: paragrafo 267 px, scrollWidth = clientWidth, pagina 375 | OK |
| 2 | **Pugwampi** (MC): Aura di Sfortuna inizia con «(Aura, Mentale, Sfortuna, Primordiale) 6 m.» e finisce con «Effetto: Aura di Sfortuna» | OK | OK: nessun taglio, pagina 375 | OK |
| 3 | **Cacodaemon**: Cambiare Forma contiene «(Concentrazione, Divino, Polimorfismo) Lucertola Velocità 6 m Mischia fauci +8 (agile, accurata), Danni 1d8+1 perforanti Polpo …». Sei dadi cliccabili (`button.gm-dice-link`: 1d8+1, 1d8+1, 1d6, 1d6+1, 1d6+1, 1d4); clic sul primo 1d8+1: finestra dei dadi «Cacodaemon: Cambiare Forma - 1d8+1», totale 7 (+1) a 1440 e 9 (+1) a 375 | OK | OK: dado 52×40 px, tiro riuscito | OK |
| 4 | **Spia a Orologeria**: Caricamento · Passiva inizia con «24 ore, Furto CD 14, in attesa» | OK | OK: nessun taglio, pagina 375 | OK |
| 5 | `creature-t01.md`, «Da ricontrollare nel browser»: le 4 righe sopra. In più: «`qa:lingua-layout` non deve più segnalare le 8 voci `gm-archivio-creatura`». Quelle 8 voci (tolte da `docs/audit/lingua-layout-noti.json` in 07c68b635) sono «Trigger A goblin ally ends…» ed «Effect The goblin warrior Steps.» in `p.gm-action-text`, a 1440 e 375. Sulla schermata del Guerriero Goblin, a 1440 e 375, nessun `p.gm-action-text` contiene inglese: Innesco ed Effetto sono in italiano (riga 1) | OK | OK | OK (verifica diretta; `npm run qa:lingua-layout` non lanciato: 13 min, da far girare da solo sul PC) |
| 6 | **Campione T1, a 375** (righe Monster Core): Scopa Animata (−1), Scheletro Guardia (−1), Zombie Barcollante (−1), Wisp del Fuoco (0, MC2), Ghoul Inseguitore (1), Imp (1). Per ogni scheda: tutti i `p.gm-action-text` e i paragrafi del dettaglio passati con un controllo di parole inglesi (Trigger, Effect, Requirements, the, feet…), nessun elemento oltre il bordo destro, nessun `scrollWidth > clientWidth`, `document.scrollWidth` 375, nessuna distanza in ft/feet/piedi (solo metri) | n.a. (stesso testo) | OK | OK |

Note sul campione:
- Nella lista del brief c'era **Cinder Rat**, ma è di **livello 3**: T1 va da Animated Broom (−1) a Imp (1) (`creature-t01.md`, riga 46). Il Ratto di Cenere sta in T2 o T3. Ha ancora «Esalazioni Fetide · Passiva» in inglese: «(Aura, Fire) 5 feet. A creature that enters the aura…». Non lo conto come DIF di T1: va ricontrollato dopo T2/T3. Al suo posto ho preso Scheletro Guardia e Zombie Barcollante.
- Il «Ghoul» del brief: la riga Monster Core è «Ghoul Inseguitore» (Ghoul Stalker). La riga «Ghoul» semplice viene dal Bestiary.
- Su Imp e Wisp del Fuoco il controllo automatico ha dato falsi positivi («round», «creature»). Ho letto i testi: sono in italiano.

## Fuori lista (bassi, da valutare)

- FL-1: Ratto di Cenere (MC, livello 3), «Esalazioni Fetide» in inglese e in piedi («5 feet»): previsto per T2/T3, da ricontrollare dopo.
- FL-2: Pugwampi, Aura di Sfortuna: «Effettua un tiro salvezza di Volontà CD 16; deve tirare due volte e prendere il risultato peggiore.» La frase sembra dire che il tiro salvezza si fa con la sfortuna, ma è identica nell'inglese dei dati («It attempts a will save DC 16; it must roll twice and take the worse result.»). Traduzione fedele: semmai è un'errata dei dati.
- FL-3: Pugwampi in inglese, Percezione «(darkvision; (–2 to hear things))» con le parentesi doppie, come nei dati (in italiano non controllato).

## Dati e pulizia

- Nessun dato creato o cancellato: nessun personaggio, nessuna sessione, nessuna scrittura nel cloud (senza login).
- Lingua di nuovo italiana su 5181, viewport tornata «desktop». Nessun codice modificato; questo report non è committato.
