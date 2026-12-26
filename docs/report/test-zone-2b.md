# Prove automatiche: cambio di classe, libro del Bardo, Provocazione, finestra dei PF

## Esito

Fatto. Ramo `claude/test-zone-2b`, da `claude/unione-z1`. Solo file di prova: nessun file dell'app cambiato, nessun push.

Trovati 14 difetti dell'app. **Tutti corretti** in `claude/unione-z2`: C1–C4, G1 e P1 in [difetti-z2-classe-codex.md](difetti-z2-classe-codex.md), B1–B8 in [difetti-z2-bardo-codex.md](difetti-z2-bardo-codex.md). L'elenco sotto descrive il codice di allora.

| Zona | File | Prove |
|---|---|---|
| Cambio di classe di un incantatore | `CharacterSheetPage.cambioClasse.dom.test.tsx` | 4 |
| Libro del Cultore dell'Esoterismo | `CharacterSheetPage.libroBardo.dom.test.tsx` | 5 |
| Provocazione, protetto e posizioni | `CharacterSheetPage.provocazione.dom.test.tsx` | 10 |
| Provocazione, senza schermo | `guardianTaunt.test.ts` | 9 nuove su 15 |
| Danni e cure dalla finestra dei PF | `CharacterSheetPage.finestraPf.dom.test.tsx` | 28 |

## File e comportamento

Le prove `.dom` aprono la scheda vera, premono i pulsanti e leggono quello che vede il giocatore. Di finto c'è solo la rete. `src/pages/personaggioTestUtils.ts` costruisce i personaggi con le funzioni dell'app: prima la classe, poi i talenti.

- **Cambio di classe.** Un mago con un innato e un rituale diventa guerriero: restano tutti e due e gli slot spariscono. Innato, rituale, incantesimo focus di un talento e incantesimo della Spilla del Cacciatore restano una volta sola da mago a guerriero, a stregone e di nuovo a mago; l'uso del giorno e il punto focus spesi restano spesi. La voce della Dedizione da chierico resta la stessa nello stesso giro.
- **Libro del Bardo.** Parte dal repertorio, senza doppioni. Un incantesimo già conosciuto non si aggiunge due volte. Uno da pergamena entra ed esce solo dal libro. Il preparato è distintivo se è nel repertorio; cambiando o cancellando la scelta torna tutto come prima.
- **Provocazione.** Uno e tre bersagli, stesso bersaglio due volte, avviso su chi esce, togliere uno o tutti, protetto, posizioni. Otto azioni lasciano invariato il personaggio di partenza.
- **PF.** −7 e +7 con campo e Invio, campo e Applica, righello; con e senza PF temporanei; al massimo e a zero; zero e testo non valido.

Regole usate per gli attesi:

- Esoteric Polymath: «Add all the spells in your repertoire to this book for free»; «If that spell is already in your spell repertoire, you can treat it as an additional signature spell that day. If it isn't in your repertoire, treat it as though it were until your next daily preparations».
- Muses: «your 1st-level muse grants you a specific 1st-level bard feat and adds a spell to your repertoire».
- Taunt: «you can have only one Taunt in effect at a time. Taunting a new enemy ends this effect on any current target». Group Taunt: «you can have up to three taunted enemies at a time» (Battlecry! p. 45).
- Bodyguard: «the penalty your taunted enemy takes increases to −2 against your charge».
- Unconscious: «You receive healing, other than the natural healing you get from resting».

Altri lettori controllati: nessuno, il lavoro non cambia dati né codice dell'app.

## Difetti trovati

Dal più grave. La sigla è quella della prova rossa (`zzZone2bClasse`, `zzZone2bBardo`, `zzZone2bGuardianoPf`).

1. **C1, incantesimi della Dedizione persi.** Un guerriero con Dedizione da chierico (Guida, Benedizione) diventa mago.
   - Atteso: gli incantesimi restano nella voce del chierico, e tornando guerriero ci sono ancora.
   - Ottenuto: il mago è di tradizione divina e li ha come suoi, la voce è vuota; tornando guerriero sono persi.
   - `spellcastingInitializer.ts:150-152`: un blocco d'archetipo senza `builtForClassId` non è riconosciuto come di un'altra classe.
2. **C2, seconda Dedizione svuotata.** Un mago con Dedizioni da chierico e da bardo cambia classe: Frastornare e Lenire del bardo spariscono, e non tornano. `spellcastingInitializer.ts:38-51`: `carriedOver` non porta `archetypeEntries`.
3. **C3, Dedizione persa passando dalla sua stessa classe.** Mago con Dedizione da chierico → chierico → mago: la voce torna vuota. Stessa funzione: non porta `dormantArchetypeEntries`.
4. **B1, «Rimuovi dal libro» cancella dal repertorio.** Tolto Lenire dal libro, sparisce anche dagli incantesimi conosciuti. `esotericPolymath.ts:206` e, per quelli da pergamena, `:258`.
5. **G1, posizione non attivabile appena scelta.** Si sceglie Posizione Intralciante e si apre il Guardiano: «Nessuna posizione disponibile» e Talenti (0), finché non si ricarica. `GuardianModal.tsx:129`, `:598` e `:629` confrontano solo lo slug, mentre il talento appena scelto ha l'id di Foundry.
6. **C4, slot della Dedizione che si ricarica.** Mago con Dedizione da chierico, uno slot speso, diventa guerriero: lo slot torna pieno. `spellcastingInitializer.ts:117`. Per la stessa via si perdono gli incantesimi preparati della Dedizione (`:119` prende solo quelli noti): visto nei dati salvati con una sonda, senza prova rossa.
7. **B5, il libro non segue il repertorio.** Un incantesimo imparato dopo la prima apertura non entra nel libro. `EsotericPolymathModal.tsx:99` lo riempie solo se manca.
8. **B4, aggiungere al libro aggiunge al repertorio.** Senza la spunta «da pergamena» l'incantesimo diventa anche conosciuto. Per la regola va solo nel libro. `esotericPolymath.ts:141`.
9. **B2, preparato fuori dal repertorio trattato da distintivo.** Invisibilità, 2° grado, preparata dal libro si lancia anche al 3°. `esotericPolymath.ts:354-366`.
10. **B8, distintivo che resta sotto il livello del talento.** Talento preso al 4°, Lenire preparato al 5°; scesi al 3° si lancia ancora al 2° grado. `spellHeightening.ts:293` legge i gradi salvati senza guardare il talento.
11. **B3, gradi rimasti dopo la rimozione.** Lenire preparato, tolto dal libro e poi imparato di nuovo: si lancia anche al 2° e 3° grado senza preparazione. `esotericPolymath.ts:162-212` toglie la preparazione e non i gradi.
12. **B7, l'incantesimo della musa manca dal libro.** Servitore Fantasma è nel repertorio ma non nel libro. `esotericPolymath.ts:90` legge solo `knownSpells`.
13. **B6, la ricerca del libro non conosce l'italiano.** «lentezza» non trova niente, «slow» trova Lentezza. `EsotericPolymathModal.tsx:89`.
14. **P1, «0» sveglia chi è Privo di sensi.** Con 30 PF, «0» e Invio tolgono la condizione. `HPManageModal.tsx:145-148` lo manda come cura.

Non contati:

- **I due difetti di `addTaunt` dell'incarico** sono già corretti nel ramo di partenza (`6ddd55e4c`, `7351eaea9`). Rimesso il codice di prima fuori dal repo, le prove tornano rosse.
- Nel libro, l'etichetta «Incantesimo distintivo» sta su tutto il repertorio, non solo sul preparato. È un testo ambiguo.

## Comandi eseguiti (con risultato)

- Prove nuove: 56 verdi su 56. Il file più lento, quello dei PF, impiega 14 s.
- Con i file vicini, 48 file in due ordini casuali: 650 verdi su 650 col seme 11 e col seme 22.
- eslint sui sei file: pulito.
- test:guardie: rosso, un test su 6281 (principale 6071 verdi e 1 rosso, audit 195, isolati 14; 689 s), una volta sola. Il rosso era di questo lavoro: `rawFeatsReads.audit.test.ts` non conosceva `personaggioTestUtils.ts`, che aggiunge talenti a `feats`. Messo il segno previsto dalla guardia, `// feats-grezzo:` con il motivo, e rilanciati quel file e i tre che usano l'aiuto: 30 verdi su 30. Le altre guardie non sono state ripetute, perché è cambiato solo un commento.
- `check:delegato` con base `claude/unione-z1`: verde.
- Suite completa e suite isolata: non lanciate, vanno in CI.

Una regola non rispettata: una sonda è partita mentre girava il vitest di un'altra sessione, perché controllo e lancio erano nello stesso comando. Dopo, uno script aspetta che il PC sia libero.

## Checklist

1. Test rosso prima del fix: sì, con i guasti elencati sotto (qui non ci sono fix).
2. Stringhe in entrambe le lingue: n.a., nessun testo nuovo nell'app.
3. Nomi inglesi nell'interfaccia italiana: n.a.; le prove leggono i testi italiani.
4. Slug e `_id`: sì, è il difetto G1.
5. Livello: sì, è il difetto B8.
6. Righe inerti: n.a.
7. Dati calcolati non salvati: n.a.
8. Desktop e mobile: solo la scheda desktop, vedi «Non verificato».
9. Doppia applicazione: sì, doppioni al cambio di classe e numero applicato una volta sola nei PF.
10. Il report dice quello che fa il codice: sì, conteggi presi dall'uscita dei comandi.
11. Regola dal manuale: sì, vedi «File e comportamento».
12. Giro di critica: sì, i sei guasti sfuggiti al primo giro hanno fatto aggiungere quattro controlli (punto focus speso, slot salvati, rituali e oggetti salvati).
13. Estensione ad altri oggetti: n.a.
14. Test di tutta l'area: sì, prove vicine più guardie.
15. Tutte le strade dello stesso dato: n.a.
16. Collisioni e doppioni: sì, vedi il punto 9.

## Test visti rossi prima del fix

I 14 difetti: 14 prove rosse su 14, lanciate da fuori dal repo sul codice del ramo.

Guasti in una copia in memoria, uno per volta: 51, di cui 48 rossi.

- **Cambio di classe** (12): rituali persi o raddoppiati, innati persi, punto focus restituito, oggetti tolti o raddoppiati, slot del mago che restano, voce della Dedizione persa fra due incantatori, svuotata da guerriero, svuotata tornando incantatore.
- **Libro del Bardo** (10): libro doppio, libro vuoto, conosciuti offerti di nuovo, pergamena nel repertorio, togliere spento, scelta vecchia che resta, gradi che restano, preparato non distintivo, preparare spento, cancellare spento.
- **Guardiano** (15): `addTaunt` di prima (scheda e unitaria), nessun limite, bersaglio doppio, Provocazione di Gruppo ignorata, rimuovi tutti, rimuovi nessuno, cancella tutte spento, protetto provocato, protetto che non si toglie, posizione sbagliata, posizione che non si spegne, pulsante acceso senza ID, personaggio di partenza modificato, penalità contro il protetto.
- **PF** (14): massimo sbagliato, temporanei tolti da una cura, ignorati o che fermano il danno, minimo sbagliato, segno ignorato, zero che fa danno, testo che vale uno, Invio spento, Applica spento, righello al contrario, Applica sempre acceso, campo che non si svuota.

I tre rimasti verdi, perché il ricalcolo fa da seconda difesa: incantesimi focus raddoppiati e incantesimi degli oggetti persi in `carriedOver`, cura oltre il massimo in `applyHPDelta`. Gli stessi gesti hanno un altro guasto che li fa diventare rossi, tranne il raddoppio degli incantesimi focus.

## Seguito: i guasti che le prove non vedevano

La revisione ha introdotto 13 guasti che nessuna prova vedeva. Li coprono 14 prove nuove, nei file `CharacterSheetPage.<zona>Confini.dom.test.tsx`, dal ramo `claude/test-zone-2b2` (partito da `claude/unione-z2`).

| Zona | Prove | Guasti visti |
|---|---|---|
| Provocazione | 3 | provocare toglie il protetto; provocare fa uscire dalla posizione; «Cancella tutte» toglie protetto e posizione; «Disattiva» cancella i provocati |
| Libro del Bardo | 4 | offerti incantesimi non occulti; filtro del grado spento; tolta una pergamena se ne vanno tutte; innati, focalizzati o incantesimi da oggetti nel libro |
| Finestra dei PF | 6 | la cura non toglie Morente; numero oltre il massimo ignorato; righello che non torna a zero |
| Cambio di classe | 1 | repertorio, distintivi o versioni potenziate della vecchia classe passati alla nuova |

- Il tredicesimo guasto, «→Manuale» che non segna niente, non esiste più: il pulsante è stato tolto con il libro nuovo.
- Ogni guasto, messo solo in memoria, fa diventare rossa la sua prova. Sono 16: i 12 rimasti, più le versioni potenziate e le tre fonti fuori dal libro.
- Nuove e vicine insieme, 14 file in due ordini casuali: 205 verdi su 205 coi semi 4711 e 90210.
- **Difetto trovato, poi corretto** (`431b3e49a`). Impossible Polymath non aveva effetto: un bardo di 18° addestrato in Arcano non poteva aggiungere Palla di Fuoco al libro, perché `EsotericPolymathModal.tsx` offriva solo incantesimi occulti. La prova «Aggiungi» di questo giro usa un bardo di 5° senza quel talento e resta giusta.

## Da ricontrollare nel browser

Niente.

## Non verificato

- La scheda mobile.
- Il trascinamento del righello col mouse e la rotella: le prove usano le frecce, perché happy-dom non ha un layout.
- Un cambio di classe con Classe Doppia attiva.
- Se altre finestre di classe hanno lo stesso difetto di G1.

## Decisioni richieste

Nessuna.

## Lezione nuova

- Un guasto per volta non vuol dire un avvio di vitest per volta: un plugin che mette tutti i guasti dietro un interruttore, più un file per guasto che importa la prova con `?g=<nome>`, li prova tutti in un avvio solo (48 in 4 minuti).
- Il controllo «nessun altro vitest in corso» deve bloccare il lancio, non solo stamparlo.
- Un aiuto di prova che non si chiama `*.test.ts` passa dalle guardie dell'app: se scrive `feats`, serve il segno `// feats-grezzo: <motivo>`.
