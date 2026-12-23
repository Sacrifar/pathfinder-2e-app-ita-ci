# Revisione PR #603: bassi del QA n260 sullo Spadaccino

Branch `claude/fix-qa-n260-spadaccino` (head a5cff53a8), base 47cba788d. Revisione del solo codice: nessun test lanciato, nessun browser.

Il commit annunciato («Danno del Finalizzatore» per Finisher Damage) **non è ancora nella head**: `SwashbucklerModal.tsx:184` dice ancora «Danno Finale». Da rivedere quando arriva.

## Esito

**0 alte, 1 media, 0 basse.**

## Rilievi

### Media

**M1. Punto 2 fatto a metà: le altre maiuscole sbagliate della finestra restano.**

Il brief chiedeva «Non hai Panache» e anche le altre maiuscole sbagliate della stessa finestra. Il delegato ha corretto solo «Non Hai Panache» e ha lasciato gli altri titoli, sostenendo che le finestre usano le maiuscole da titolo. La regola scritta dice il contrario: `docs/GLOSSARIO-IT.md:167`, «le stringhe UI italiane usano la maiuscola da frase ("Non selezionato", "Tutte le tradizioni"); Title Case solo per nomi propri e nomi di contenuti».

Stringhe di interfaccia in Title Case che non sono nomi di contenuto (righe della head):

| file:riga | ora | proposta |
|---|---|---|
| `SwashbucklerModal.tsx:93` | Seleziona Stile | Seleziona lo stile |
| `SwashbucklerModal.tsx:95` | Stile & Abilità | Stile e abilità |
| `SwashbucklerModal.tsx:97`, `:291` | Stato Panache | Stato del Panache |
| `SwashbucklerModal.tsx:98`, `:408` | Talenti Spadaccino | Talenti dello Spadaccino |
| `SwashbucklerModal.tsx:156` | Tuo Stile | Il tuo stile |
| `SwashbucklerModal.tsx:203` | Dettagli Stile | Dettagli dello stile |
| `SwashbucklerModal.tsx:211` | Abilità Addestrata | Abilità addestrata |
| `SwashbucklerModal.tsx:217` | Talento Gratuito | Talento gratuito |
| `SwashbucklerModal.tsx:272` | Tutti gli Stili | Tutti gli stili |
| `SwashbucklerModal.tsx:307` | Tempo Rimanente | Tempo rimanente |
| `SwashbucklerModal.tsx:311` | Usa Finalizzatore (Perdi Panache) | Usa un Finalizzatore (perdi il Panache) |
| `SwashbucklerModal.tsx:381` | Informazioni Panache | Informazioni sul Panache |

Restano maiuscoli perché sono nomi propri o di contenuto: Panache, Spadaccino, Finalizzatore, Colpo Preciso, Finalizzatore Esemplare, Trucchi Stilosi, Spavalderia (in «Azioni con Spavalderia»).

Gli stessi titoli compaiono nella finestra d'archetipo, toccata da questa PR:

| file:riga | ora | proposta |
|---|---|---|
| `SwashbucklerArchetypeModal.tsx:107` | Nessuna Dedizione | Nessuna dedizione (come «Dedizione acquisita», riga 106) |
| `SwashbucklerArchetypeModal.tsx:109` | Stile & Azioni con Spavalderia | Stile e azioni con Spavalderia |
| `SwashbucklerArchetypeModal.tsx:112`, `:205` | Talenti Archetipo | Talenti dell'archetipo |
| `SwashbucklerArchetypeModal.tsx:173` | Tuo Stile | Il tuo stile |
| `SwashbucklerArchetypeModal.tsx:188` | Bonus Attivi | Bonus attivi |
| `SwashbucklerArchetypeModal.tsx:233` | Selezione Stile | Scelta dello stile |
| `SwashbucklerArchetypeModal.tsx:241` | Stile Selezionato | Stile scelto |
| `SwashbucklerArchetypeModal.tsx:253` | Tutti gli Stili | Tutti gli stili |
| `SwashbucklerArchetypeModal.tsx:370` | Talenti Archetipo Spadaccino | Talenti dell'archetipo Spadaccino |

I nuovi titoli in italiano sono una proposta: se il coordinatore preferisce, basta abbassare le maiuscole senza cambiare le parole. Le versioni inglesi non vanno toccate.

Va aggiunto un test che fissa i titoli della linguetta.

Nota per dopo, fuori ambito: lo stesso schema in Title Case c'è nelle altre finestre di classe; è un giro separato.

## Punti controllati senza rilievi

**1. Talenti dell'archetipo**
- Player Core 2, archetipo Spadaccino (txt, righe 11218-11251): Dedizione 2, Basic Flair 4, Finishing Precision 4, Advanced Flair 6, Swashbuckler's Riposte 6, Swashbuckler's Speed 8, Evasiveness 12. L'ordine di `ARCHETYPE_FEAT_SLUGS` coincide.
- Basic Flair: «a 1st- or 2nd-level swashbuckler feat». Advanced Flair: si può prendere più volte, e la PR mostra una riga per ogni volta.
- Il livello in scheda è quello del talento, dal JSON (`feat.level`), non scritto a mano.
- I nomi vengono da `feats.it.json`: Estro di Base, Estro Avanzato, Precisione Finale. Nessun termine nuovo.
- `getArchetypeFeatList`:
  - usa i talenti effettivi, quindi un talento preso sopra il livello attuale non compare e torna quando si risale;
  - riconosce sia lo slug sia l'`_id` (`getFeatById` sulla voce e su `grantedBy`);
  - toglie il doppione di una voce salvata due volte;
  - mostra solo i talenti di classe concessi da Estro; Colpo Reattivo preso come talento di classe non compare.
- Le schede senza riassunto scritto a mano mostrano la descrizione italiana del talento con `RichDescription`, senza `@UUID` né HTML grezzo; il test lo controlla.
- La Panoramica (`getArchetypeSummary().feats`) usa la stessa lista e lo stesso conteggio. Non ha altri lettori fuori dalla finestra.
- Il riassunto di Velocità dello Spadaccino è preesistente e coerente col manuale: +1,5 m, +3 m con il Panache.

**2. «Non hai Panache»**
- `SwashbucklerModal.tsx:317` corretto. La finestra d'archetipo diceva già «Non hai Panache».

## Da ricontrollare nel browser

1. **`Q60-guerriero-spadaccino-estro-L12`, 1440 e 375, finestra Archetipo Spadaccino → Talenti.**
   - Atteso «(9)», nell'ordine: Dedizione dello Spadaccino 2, Estro di Base 4, Precisione Finale 4, Estro Avanzato 6, Risposta dello Spadaccino 6, Velocità dello Spadaccino 8, Elusività 12, Dopo di Te 2, Scatto Infame 4.
   - Testi in italiano, senza codici e senza «Colpo Reattivo»; schede con testo lungo leggibili a 375.
   - Panoramica: gli stessi 9 nomi.
2. **Stesso personaggio portato al livello 5.** Le schede da Estro Avanzato in su non ci sono; riportandolo a 12 tornano.
3. **`QLV-10-spadaccino-L1` → finestra dello Spadaccino → Panache, senza Panache.** Atteso «Non hai Panache». Dopo M1, gli altri titoli della finestra hanno la maiuscola solo all'inizio, tranne i nomi propri e di contenuto.
4. **Dopo il commit annunciato.** Panoramica dello Spadaccino di classe: «Danno del Finalizzatore».

## Ricontrollo delle correzioni (38812527b, 6c2835b69)

**0 alte, 0 medie, 0 basse.**

**M1, titoli con la maiuscola da frase**
- I 21 titoli sono corretti come proposto nelle due finestre: per esempio «Il tuo stile», «Stato del Panache», «Talenti dello Spadaccino», «Usa un Finalizzatore (perdi il Panache)», «Nessuna dedizione», «Talenti dell'archetipo», «Scelta dello stile», «Stile scelto».
- I nomi propri e di contenuto restano maiuscoli. L'inglese non è toccato.
- Il test apre tutte le linguette di entrambe le finestre e vieta le vecchie forme.

**«Danno del Finalizzatore» e «finalizzatore» nei testi**
- `SwashbucklerModal` dice «Danno del Finalizzatore».
- L'effetto del Finalizzatore Esemplare del Danzatore di Battaglia ora dice «subito dopo il finalizzatore».
- Le descrizioni sono corrette:
  - Confident Finisher: «un elegante finalizzatore»;
  - Combination Finisher: «I Colpi dei tuoi finalizzatori…»;
  - Bleeding Finisher: «pari ai danni di precisione che il tuo colpo preciso infligge con un finalizzatore», fedele a «equal to your precise strike finisher damage» del JSON.
- I tre guanti laceranti: «Finalizzatore Dilaniante». Il JSON dice «Activate—Shredding Finisher», quindi la resa è giusta.
- «Precisione Finale» per Finishing Precision resta, per decisione del coordinatore. È un nome di talento, non il tratto: il test sul «finale» non lo tocca.

Righe in più da ricontrollare nel browser:
- Panoramica dello Spadaccino di classe: «Danno del Finalizzatore: Nd6 precisione».
- Dettaglio dei Guanti Laceranti: «Attivazione—Finalizzatore Dilaniante».

## RIEPILOGO

0 alte, 1 media (M1: punto 2 incompleto; restano 21 titoli in Title Case nelle due finestre, contro GLOSSARIO-IT.md:167), 0 basse. Talenti dell'archetipo verificati su Player Core 2 e sul JSON. «Danno del Finalizzatore» non è ancora nella head.
