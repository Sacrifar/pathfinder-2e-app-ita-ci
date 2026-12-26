# Revisione #499: tranche 2, lotti l25-l27 dei testi delle creature (claude/tranche2-l25-l27, avventure)

HEAD `f8ec9353f`. Il diff contro `origin/lavoro/migliorie-6` tocca:
- 3 JSON nuovi (`creatures-tranche-texts/l25-l27.it.json`, 144 + 170 + 172 = 486 voci);
- `src/data/effectNamesIt.ts`, con 6 voci nuove;
- il report `docs/report/tranche2-l25-l27.md`.

La revisione è in sola lettura: `git show`, `git grep` e node sui JSON estratti in `r499/`, nello scratchpad. Per wind walk ho letto il diario Foundry `journals/remaster-changes.json` e i manuali .txt.

- **Campione di fedeltà: 46 voci,** una ogni 10 per lotto, più le voci dei dubbi (l25 #1, #42, #114; l26 #31, #72, #121, #151; l27 #41, #85, #125, #140, #152).
- **Glossario: tutte le 486 voci,** con `r493/pat.mjs` e una ricerca di condizioni e parole inglesi rimaste nel testo italiano.
- **Luoghi: tutte le 486 voci.** Ho cercato le parole maiuscole uguali in inglese e in italiano, e i nomi di luogo inglesi (Fen, Sanctum, Station, Plane e simili).
- **Effetti: tutte le 486 voci,** con `r496/eff.mjs`.

## Esito: 0 alte, 0 medie, 3 basse

## Rilievi

### B1: due luoghi rimasti in inglese (riga 11 del glossario)
- **l27 #85** (Manifestation of Dahak): «non può uscire fisicamente dall'**Adamantine Fen**… né possono esiliarla dall'**Adamantine Fen**» (2 volte).
- **l26 #121**: «In un'area intrisa di lapislazzuli, come il **Sanctum of the Starved**».

Nessuno dei due ha una resa in app.

**Rese consigliate:**
- «**Palude Adamantina**» («dalla Palude Adamantina»);
- «**Santuario degli Affamati**» («come il Santuario degli Affamati»).

Seguito facoltativo: aggiungere «Adamantine Fen» e «Sanctum of the Starved» a `LUOGHI_INGLESI` in `luoghiGolarion.test.ts`.

**Restano in originale, coerenti con l'app** (non sono rilievi):
- Promise: l'app scrive già «la città di Promise» nei background e negli oggetti.
- Jewelgate: l'app ha già «Stazione di Posta di Jewelgate» in `lotto-1`, la stessa forma di l26 #151.
- Highhelm, nello stesso schema delle Cittadelle del Cielo: Kovlar e Saggorak restano come nomi propri di una parola.
- Ravounel, nome di una nazione di una parola, come Pitax e Brevoy.
- Piani e aldilà già tradotti bene: Piano Astrale (l27 #115), Grande Aldilà (l27 #24).

**Nota, non un rilievo:** Earthfall (l25 #14) è un evento, non un luogo. In app convivono «Earthfall» e «Caduta Terrestre» (backgrounds, 4 volte). Lasciarlo com'è va bene; se si vuole uniformare, la forma consigliata è «Caduta Terrestre».

### B2: l27 #125, «prova di Intimidazione»
La voce Aggressive Rush del lupo sanguinario dice prima «una prova di Intimidire per Demoralizzare» e subito dopo «Questa prova di **Intimidazione** non subisce la penalità». La correzione del report (l27 #20 e #125) ha preso solo la prima occorrenza.

**Correzione:** «Questa prova di **Intimidire**».

### B3: «di N° livello» per gli incantesimi, contro «rango» nella stessa PR
- l25 #18 (Drain Oculus): «qualsiasi incantesimo arcano fino al **6° livello**»;
- l25 #65 (Wild Reincarnation): «Resuscitare Morti (intensificato al **10° livello**)»;
- l27 #28 (Contingency): «incantesimo Contingenza permanente di 8° rango, con uno dei suoi incantesimi innati arcani di **5° livello** o inferiore». Qui le due forme sono nella stessa frase.

Le altre voci della PR usano «rango»: l25 #136, l27 #41, #53, #64 e #90. È lo stesso rilievo della #498 (B3).

**Correzione: «rango» in queste 3 voci.** Restano «livello» i livelli di creature, personaggi, infestazioni e portali: l25 #14 «mago di 20° livello», l26 #51 e #77, l26 #67 e #134, l27 #34 e #117. Sono corretti.

## Effetti: le 6 voci nuove di `effectNamesIt.ts` sono giuste
Tutte coincidono con il nome della capacità già in app:

| Voce | Resa | Fonte in app |
|---|---|---|
| Aura of Disquietude | Aura di Inquietudine | `lotto-2.it.json:243` |
| Consume Memories | Consumare i Ricordi | `lotto-1.it.json:727` |
| Twin Parry (Parry Trait) | Parata Gemella (tratto Parata) | talento «Parata Gemella», `feats.it.json:3666` |
| Xulgath Stench, Ghast Stench | Fetore | `'Stench': 'Fetore'`, `effectNamesIt.ts:114` |
| Sting of the Lash | Morso della Frusta | `lotto-2.it.json:3357` |

- **Nessun conflitto con la #498:** l'unico rimando di l22-l24 è «Effect: Twin Parry», senza «(Parry Trait)», e la voce nuova non lo tocca.
- **Gli altri «Effetto: X»** (7 coincidono con il nome della capacità; Furia, Prosciugare la Vita, Fetore) sono già noti al parser.

## Dubbi: rese consigliate

| Dubbio | Resa consigliata | Perché |
|---|---|---|
| **Summon Fiend** (l26 #31) | **«Evoca Demone», come nella PR** | È il nome dell'incantesimo in `spells.it.json:1524`: il GM lo cerca e lo trova. Il nome però è impreciso, perché fiend è «immondo» (la descrizione italiana dello stesso incantesimo dice «tratto immondo») e i demoni sono solo una parte degli immondi. **Seguito fuori lotto:** rinominare l'incantesimo in «Evoca Immondo» ovunque. È un nome nuovo, quindi va approvato. |
| **minion** (l27 #140) | **«tirapiedi», come nella PR** («creatura tirapiedi») | Tratto minion = Tirapiedi, approvato dall'utente il 2026-12-02 (`GLOSSARIO-IT.md:155`). **Seguito fuori lotto, preesistente:** la capacità «Minion» si chiama «Servitore» in `lotto-1.it.json:2213` (l27 #152 la eredita), e la riga 56 del glossario dice ancora «servitore traduce minion». Consiglio «Tirapiedi» anche lì, aggiornando la riga 56. «servitore» resta per retainer (l27 #136-138). |
| **wind walk** (l27 #41) | **«Migrazione», come nella PR** | Il diario Foundry dei cambi del Remaster lo dice esplicitamente: «Wind Walk — Renamed — Migration» (`journals/remaster-changes.json`). Wind walk non c'è in Player Core, Migration sì (incantesimo di 8° rango). `spells.it.json:981` = «Migrazione». |
| **Zephyr Guard** (l27 #46-48) | **lasciare in originale: «guardia Zephyr»** | La Zephyr Guard è il corpo di guardia di Katapesh, cioè un'organizzazione, e le organizzazioni restano in originale (riga 11). È lo stesso schema di «mercenario Bloody Blade» in l25. «Guardia dello Zefiro» tradurrebbe un nome proprio. |
| Graveshell | **«guscio tombale»** | Va bene. «Il guscio del guscio tombale» non compare nei testi. |
| glaive femminile (l25 #62) | **«la glaive»** | Coincide con il nome della capacità «Richiamare la Glaive». L'allineamento dei testi degli oggetti («questo glaive») è un giro a parte. |

## Regole: rispettate
- **Glossario:** 0 «Esibizione», 0 «Parata con lo Scudo», «Blocco con lo Scudo» in l25 #101; l'unica «Intimidazione» rimasta è B2.
- **Danni persistenti:** sempre «danni persistenti da fuoco / veleno / vuoto / sanguinamento»; bleed senza persistent (l25 #1, #114) reso con «danni persistenti da sanguinamento», come nelle PR precedenti.
- **Infiacchito/Prosciugato:** accordati (Infiacchita, Prosciugata).
- **Falsi positivi dello script:**
  - Fiala di Gelo (nome approvato dell'oggetto);
  - «alle creature Prone» (l26 #72), che è l'aggettivo italiano «prone», non la condizione inglese;
  - «frenesia stridente»;
  - «a ogni tiro salvezza di questo tipo» (l27 #164);
  - i «–N» col trattino lungo.
- **Pre-Remaster:** magic missile = Sbarramento di Forza (l25 #74), crushing despair = Ondata di Disperazione, bind soul = Afferrare l'Anima: tutti con il nome Remaster presente in app.

## Campione: fedeltà
Le 46 voci sono fedeli: niente omissioni, e dadi, CD, bonus e distanze sono giusti (9, 4,5, 30 e 150 m; +10 piedi = +3 m).

Sono corretti anche:
- tiri salvezza «su …» e minuscola dopo gli esiti;
- condizioni maiuscole e accordate: Impreparato, Nascoste, Non Individuate, Afferrata, Immobilizzata, Velocizzata, Priva di Sensi, Prosciugata, Rallentato, Stordito, Occultata;
- tratti: Sfoggio, Manipolare, Furia, Incapacitazione;
- azioni: Disarmare, Inghiottire Intero, Fare un Passo, Muoversi, Congedare, Prestare Primo Soccorso;
- «terreno difficile maggiore».

## Non verificato
- Guardie e `test:guardie` non li ho eseguiti: il report del delegato li dà verdi (565 s).
- Nessuna prova nel browser.
- Le circa 440 voci fuori dal campione le ho controllate solo con i pattern, la ricerca dei luoghi e lo script degli effetti.
