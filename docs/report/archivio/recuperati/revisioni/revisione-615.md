# Revisione PR #615: «Punti Ferita di guarigione» nei testi delle creature e Heal = «Guarigione»

Branch `claude/fix-guarigione-creature-it`, head 06af8de1d, base `origin/lavoro/migliorie-6` 91aa0029e. 61 file. Report del delegato: `docs/report/fix-guarigione-creature-it.md`.

## RIEPILOGO

**0 alte, 0 medie, 0 basse.** Le chiavi inglesi sono invariate in tutti i 50 file. Ho riletto una per una le 156 frasi cambiate: sono coerenti con la regola della #606 e nessuna aveva bisogno di «guarigione». Le 3 frasi senza «da vuoto» e le 5 riscritte corrispondono all'inglese.

## Verificato

- **Chiavi inglesi.** Uno script nello scratchpad confronta base e head dei 50 JSON cambiati, campo per campo:
  - chiavi degli oggetti, lunghezze degli elenchi, campi `en` e `creatures` identici;
  - cambiano solo 156 valori italiani (170 ricorrenze);
  - quindi le traduzioni si trovano come prima (chiave = testo inglese pulito, che non cambia).
- **147 casi semplici:** il nuovo testo è il vecchio senza « di guarigione». Ho letto il contesto di tutti.
  - I verbi sono sempre di recupero: «recupera», «recuperando», «ripristina», «restituendo», «fa recuperare».
  - Ci sono anche alcuni elenchi o parentesi, come «curato dalla pianta (area 2d6 PF)» e «(54 PF per la maggior parte…)», dove il senso di guarigione viene dalla frase.
  - Nessun «ottiene X PF» residuo che si potrebbe confondere con PF temporanei (ho cercato ottiene, guadagna, concede, fornisce davanti ai PF nei testi nuovi: 0 casi).
- **9 casi non semplici,** confrontati con l'inglese:
  - **Wight (BB)**, «regains 2 void, healing Hit Points»: «recupera 2 Punti Ferita».
  - **Magia Rappresa Concentrata** (normale ed Elite), «regains 5 healing, void HP»: «recupera 5 PF» / «3 PF».
  - In questi tre casi «da vuoto» si leggerebbe come un tipo di danno. Il tratto Vuoto è nella testata della capacità, e il parser italiano dei tiri (#606) scrive solo i dadi. Toglierlo è giusto.
  - **Grendel**, «regains 40 healing HP; this is a healing effect»: «recupera 40 PF; questo è un effetto di guarigione». Il tratto resta detto dalla frase dopo.
  - **Urbulinex**, «the ravener's soul ward gains 5 healing HP»: «la protezione dell'anima del ravener recupera 5 PF». «Recupera» rende il senso di guarigione meglio di «ottiene» senza «di guarigione».
  - **Deg e Sentinella Dero**, «healing themself or an ally in reach for 3d8+18 / 2d8+10 healing Hit Points»: «facendo recuperare X Punti Ferita a sé stesso o a un alleato a portata». Più naturale di «curando… di X Punti Ferita».
  - **Coda di pelagastr** ×2, «Off-Guard and gain 1d6 healing Hit Points»: «Impreparato e recupera 1d6 Punti Ferita». Corretto: con «ottiene» senza «di guarigione» sembrerebbero PF temporanei.
- **Residui:** nella head nessun «PF/Punti Ferita/Punto Ferita» seguito da «di guarigione», «guarigione», «da vuoto» o «vuoto» nei file `creatures-*`.
- **Regola della #606** («recupera 10d6 Punti Ferita»; «di guarigione» solo senza i Punti Ferita dopo): rispettata. Le frasi che dicono «effetto di guarigione» restano.
- **Guardia** (`guarigioneCreature.test.ts`, aggiunta a `test:guardie`).
  - Legge tutti i file `creatures-*` (cartelle e file singoli) e salta `en` e `_nota`.
  - La regex prende anche «PF temporanei di guarigione» e «Punti Ferita guarigione» senza «di».
  - Non tocca `spells.it.json` («40 PF di guarigione per Ingombro», che lì ha senso).
- **Heal = «Guarigione»** (nome registrato, `spells.it.json:751`).
  - I quattro promemoria del Chierico sono talenti che agiscono su heal, o su heal e harm: Martire, Recupero eroico, Recupero difensivo, Rimediare.
  - L'Incantesimo Purificante del Druido (Purifying Spell) agisce su heal.
  - Il nome dell'incantesimo è sempre in maiuscolo, anche nella seconda menzione («Guarigione ottiene il tratto acqua»).
  - Nel codice non restano «su Cura», «lanciare Cura», «Cura o Danno».
  - Restano a ragione «Cura Ferite» e «Cura Malattia» (azioni) e «Cura» verbo o pulsante dei PF.

## Note (fuori ambito, segnalate dal delegato)

- Healing Potion ha tre rese diverse: «Pozione Curativa», «Pozione di Cura», «Pozione di Guarigione».
- Bound in Death ha due nomi: «Legato nella Morte», «Vincolati nella Morte».

Da sistemare in un lotto di nomi a parte.

## Da ricontrollare nel browser

Le righe 1-5 del report del delegato vanno bene così. Ne aggiungo una:

6. GM, archivio creature, «Grendel» (Digrignare i Denti) e una «Coda di pelagastr» (Ondata Deformante Inferiore, esito 2), IT: «Grendel recupera 40 PF; questo è un effetto di guarigione.»; «Impreparato e recupera 1d6 Punti Ferita».

## Comandi eseguiti

Solo letture: `git diff/show/grep` e due script Node nello scratchpad. Il primo confronta chiavi e campi inglesi dei 50 JSON tra base e head; il secondo estrae il contesto delle 170 rimozioni. Nessun test lanciato e nessuna prova nel browser.
