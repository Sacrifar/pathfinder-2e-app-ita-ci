# QA n236: creature T2 (testi delle capacità del Monster Core, da Jinkin a Pipefox, più fix del bestiario)

Base `lavoro/migliorie-6` a `494c1cf5e`, worktree `qa-login-k-435400` (branch locale `claude/qa-creature-n234`, fast-forward, nessun commit). Server 5181 riavviato su quella testa. Archivio del GM (`/gm/monsters?tab=archive`) su 5181, in italiano, a 1440×900 e a 375×812. Il login di 5181 era ancora attivo (pulsante «Account»), ma l'archivio non lo usa e non ho scritto nulla nel cloud.

## Esito

**0 DIF, 0 NP.** Righe fatte: 11 su 11.

| # | Ricetta | 1440 | 375 | Esito |
|---|---|---|---|---|
| 1 | **Esploratore Coboldo** (MC). Costruire una Trappola inizia con «(Manipolare) L'esploratore coboldo crea una trappola rudimentale» e contiene «1d6 danni perforanti e 1 danno persistente da sanguinamento con un tiro salvezza base di Riflessi CD 16». Dado 1d6 cliccabile: finestra «Esploratore Coboldo: Costruire una Trappola - 1d6», totale 5 a 1440 e 6 a 375 | OK | OK: dado 40×40 px, nessun taglio, pagina 375 | OK |
| 2 | **Melma di Fogna** (MC). Ondata di Sudiciume contiene «una penalità di –3 m alle sue Velocità per 1 minuto» e finisce con «Effetto: Ondata di Sudiciume» | OK | OK | OK |
| 3 | **Shade (Elisio)** (MC2). Intestazione «Incarnazione Planare - Elisio (I Prescelti)». Il testo contiene «Santificazione sacra Linguaggio Empireo Capacità aggiuntiva immune ad Accecato e Abbagliato Mischia pugno +7, Danno 1d8+2 contundente» | OK | OK | OK |
| 4 | **Progenie dell'Invidia** (MC). Morso Peccaminoso finisce con «Fallimento critico: Nauseata 2 più Infiacchita 2 per 1 minuto» | OK | OK | OK |
| 5 | **Pipefox** (MC). Erudizione Rapida: «(Concentrazione) Requisiti Il pipefox ha visto lanciare un trucchetto nell'ultimo minuto; Effetto Il pipefox può lanciare il trucchetto che ha visto come incantesimo arcano innato per 1 minuto.» (testo identico) | OK | OK | OK |
| 6 | **Shade (Fratture Esterne)**. Intestazione «Incarnazione Planare - Fratture Esterne (Le Larve) · Passiva». Il testo dice «Fratture Esterne (Le Larve) Le larve appaiono…» e «Abisso» non compare in tutta la scheda | OK | OK | OK |
| 7 | **Shade (Terre dei Sogni)**: «Terre dei Sogni (I Sognatori)», sia nell'intestazione sia nel testo. **Shade (Oltretomba)**: «Oltretomba (I Mutilati)». **Shade (Piano del Legno)**: il testo inizia con «(Legno) Tutti gli shade…», e l'attacco è «Mischia pugno +7 (legno)» | OK | OK | OK |
| 8 | **Kappa** (MC2). Capacità «Ciotola sulla Testa · Passiva». Il testo parla di «ciotola», mai di «teschio» | OK | OK | OK |
| 9 | **Veterano Biloko** (la riga si chiama «Biloko Veteran», Lost Omens The Mwangi Expanse, liv. 4). Intestazione «Sferzata · 2 azioni». Il testo dice «Una Sferzata conta come due attacchi…», e «Fendente» non compare nella scheda | OK | OK | OK |
| 10 | **Zombie della Pestilenza**: nell'archivio la riga è «Zombie della Peste» (Plague Zombie, MC). Putrefazione Zombie · Passiva: «…dalla putrefazione zombie finché non è guarita dalla malattia…»; «marciume» non compare nella scheda | OK | OK | OK |
| 11 | **Campione T2** (righe Monster Core): Esploratore Coboldo, Melma di Fogna, Pipefox, Kappa, Jinkin (MC) e Lama Sussurrante Wayang. Altre schede viste a 375: Progenie dell'Invidia, le 5 shade, Biloko Veteran e Zombie della Peste. Su ogni scheda ho controllato quattro cose. (a) Parole inglesi in tutti i `p.gm-action-text`: Trigger, Effect, Requirements, the, and, feet, damage, save… (b) Nessun elemento oltre il bordo destro e nessun `scrollWidth > clientWidth` con overflow non visibile. (c) `document.scrollWidth` 375. (d) Nessuna distanza in ft, feet o piedi | n.a. (stesso testo) | OK | OK |

Note:
- **Cinder Rat** è di **livello 3** e non sta in T2: T2 va da Jinkin a Pipefox, con estrazione da −1 a 3, parte 2 di 3 (`creature-t02.md`, riga 121). Al suo posto ho preso Kappa e Jinkin. Il Ratto di Cenere ha ancora «Esalazioni Fetide» in inglese e in piedi (vedi FL-1).
- Il controllo automatico delle parole inglesi ha segnalato «creature» sugli shade, sulla Progenie dell'Invidia e sul Wayang. Sono falsi positivi: «creature» è anche una parola italiana, e ho letto i testi, che sono in italiano.

## Fuori lista (bassi, da valutare)

- FL-1: **Ratto di Cenere** (MC, liv. 3), «Esalazioni Fetide» ancora in inglese e in piedi: «(Aura, Fire) 5 feet. A creature that enters the aura…». È già segnalato nel QA di T1: atteso in T3.
- FL-2: **Shade (Dead Vault)**: il nome della riga resta in inglese. Il report T2 lo dice voluto («Abaddon, Axis, Dead Vault, Maelstrom e Nirvana in originale»), ma Dead Vault è l'unico di questi che sia una frase inglese comune. Da confermare.
- FL-3: **Biloko Veteran** e **Biloko Reaver**: i nomi delle righe restano in inglese, mentre «Guerriero Biloko» è tradotto. Il brief lo chiama «Veterano Biloko».
- FL-4: **Jinkin** di *Pathfinder #196: The Summer That Never Was* (non Monster Core): Attacco Furtivo ancora in inglese («The jinkin deals 1d6 extra precision damage to off-guard creatures.»). Il Jinkin MC e quello di #193 sono in italiano.
- FL-5: **Kappa**, Ciotola sulla Testa: «Se un kappa è afferrato, Trattenuto o stordito». Le tre condizioni hanno maiuscole diverse (Afferrato, Trattenuto, Stordito). È un dettaglio di stile.

## Dati e pulizia

- Nessun dato creato o cancellato: nessun personaggio, nessuna sessione, nessuna scrittura nel cloud.
- Viewport tornata «desktop» e lingua italiana su 5181. Server 5182 non avviato (non serviva). Nessun codice modificato; questo report non è committato.
