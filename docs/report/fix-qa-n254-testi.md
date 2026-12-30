# Fix QA n254: testi di gioco

## Esito
Fatto. Branch `claude/fix-qa-n254-testi` (base `origin/lavoro/migliorie-6` dd6892af8).

## File e comportamento
Solo `src/data/i18n/*.it.json` (actions, backgrounds, equipment, equipment-combat, feats, spells) e il test nuovo `salvezzaSu.test.ts`.

1. «Goffo 1» → «Maldestro 1» (1 caso, Onda che Frantuma le Rocce). Gli altri «goffo» minuscoli sono aggettivi di colore, lasciati.
2. «3 sp» → «3 ma» (1 caso, unico con sp/gp/cp/pp in tutti i JSON di `i18n/`).
3. Nomi: «Kit da Ladro» (al posto di set da ladro, kit da scasso, arnesi da scasso), «Chiave Universale», «Disabilitare un Dispositivo» (nome di `translations.ts`). «Attrezzi da Ladro» (Occultabili) resta: è il nome di un oggetto distinto.
4. Tolte le tre righe «Effetto: …» di Urto Chirurgico, Catarsi e Mutageno Braccio Strangolatore (Inferiore).
5. Tolte le glosse (doomed) ×2 e (off-guard) ×1: nessun'altra dopo un nome di condizione.
6. «Inosservato o Non Individuato».
7. Rete: tolto il «(Fuggire)» in coda; stesso trattamento per le due pozioni dei tentacoli con CD 20 già scritta (la seconda occorrenza è identica).
8. «su Tempra/Riflessi/Volontà»: 688 casi con lo script nello scratchpad (controllo automatico riga per riga: cambia solo la preposizione; campione di 15 righe riletto, tutte «tiro salvezza (base) su …»). Un caso era una CD e non un tiro salvezza: corretto a mano in «la tua CD di Riflessi» (`NgW2dKSgieYqrMw1`, equipment).

9. Circa 1.830 collegamenti a effetti Foundry senza etichetta: in italiano mostrano solo il nome tradotto, senza «Effetto:», «Effetto dell'incantesimo:», «Posizione:», «Aura:» (`parseUUIDAnnotation`, usato dal parser ricco e dal loader). L'etichetta `{…}` vince. L'inglese è invariato. I testi italiani delle creature hanno «Effetto: …» scritto a mano e non passano di qui. Test nuovo `uuidEffettiSenzaPrefisso.test.ts` (3 casi rossi prima, il quarto sull'etichetta era già verde); aggiornate alla nuova regola le attese di 5 file di test. Dopo il cambio: 73 file / 728 test verdi, `tsc -b` ok; test:guardie da rilanciare.

10. Revisione della #582: «CD di Volontà per la scrutazione» (unico «CD su»); etichette «{Scassinare una Serratura}» (3). Le 3 righe di effetto tolte a mano (punto 4) sono state ripristinate senza etichetta: tutti i collegamenti passano dalla stessa regola del parser. Il percorso delle creature (`cleanCreatureText`, inglese) è invariato, con un test. Questo supera le ricette «nessuna riga Effetto» sopra: in Urto Chirurgico tra Fallimento e Fallimento Critico si legge «Urto Chirurgico (Fallimento)».

11. Decisione del coordinatore: un paragrafo o una riga con il solo collegamento a un effetto sparisce (`dropEffectOnlyParagraphs`, solo rese italiane: parser, vista ricca, loader). Dentro una frase resta il nome. L'inglese e `cleanCreatureText` sono invariati. Questo supera quanto scritto al punto 10 sulle ricette: in Urto Chirurgico non si vede nessuna riga di effetto, come nella tabella sotto.

12. Decisione utente 2026-12-07: «CD su Tempra/Riflessi/Volontà», mai «CD di» (annulla B1: ora «la CD su Volontà per la scrutazione»). 258 sostituzioni con script nello scratchpad (controllo automatico riga per riga, campione di 15 riletto) in 6 JSON e 10 .ts di `src/data`; guardia estesa in `salvezzaSu.test.ts` (16 casi rossi prima); riga in GLOSSARIO-IT.md. Fuori ambito, ancora con la vecchia forma: `src/i18n/it.ts` (9, `situational.selector.*-dc` e altri), testi delle creature `src/data/i18n/creatures-*` (circa 230), `src/utils/choiceLabel.ts` (2), `characterActions.ts`, `druidGaps.ts`, `psychicAmpData.ts` (1 ciascuno), `src/audit/ruleCoverage.json` (1). La guardia non li guarda.

13. Estensione (coordinatore): 247 casi nei testi delle creature (script con controllo che le chiavi JSON restino identiche) e i 5 in `src/utils`; guardia estesa a `creatures-*`. `it.ts` fatto da un'altra sessione (#584, unita). Supera il «fuori ambito» del punto 12; resta solo `src/audit/ruleCoverage.json`.

## Casi dubbi (non toccati)
- `[[/act escape show-dc=all dc=NN]]` (6 oggetti), `feats.it.json` 7117 e simili: tra parentesi portano la CD, non tolti.
- Urto Chirurgico: «disorientato o goffo» nella frase introduttiva, minuscolo, è descrizione di colore.

## Comandi eseguiti
- `vitest run src/data/i18n/salvezzaSu.test.ts` prima dello script: 6 falliti su 8.
- `vitest run src/data/i18n/ src/utils/description src/utils/richDescription`: 22 file, 213 test verdi.
- 9 file di test che citano i termini toccati: 437 verdi.
- `tsc -b`: ok. `eslint` sul test nuovo: ok.
- test:guardie: verde (75 + 12 + 2 file; 4533 test passati, 30 saltati).

## Checklist
1 sì (salvezzaSu visto rosso); 2 sì (solo testi IT); 3 sì; 4 n.a.; 5 n.a.; 6 n.a.; 7 n.a.; 8 sì (stessi testi su desktop e mobile); 9 n.a.; 10 sì; 11 n.a. (solo traduzione); 12 n.a. (ritocco di testi); 13 n.a.; 14 sì; 15 sì (solo descrizioni italiane); 16 n.a.

## Test visti rossi prima del fix
`src/data/i18n/salvezzaSu.test.ts` › «tiri salvezza «su», senza articolo». Gli altri punti sono correzioni di testo senza test dedicato.

## Da ricontrollare nel browser
| dove | passi | atteso |
|---|---|---|
| Sfoglia › Talenti | «Onda che Frantuma le Rocce» | «Maldestro 1 e Infiacchito 1» |
| Sfoglia › Azioni | «Scassinare una Serratura» | «Disabilitare un Dispositivo», «3 ma», «kit da ladro» |
| Sfoglia › Talenti | «Urto Chirurgico» | nessuna riga «Effetto: …» tra Fallimento e Fallimento Critico |
| Sfoglia › Oggetti | «Rete» | «La CD per Fuggire è 16. Una creatura adiacente…» |
| Sfoglia › Oggetti | «Chiave Universale» | «chiave universale diventa Rotta», «kit da ladro» |
| Sfoglia › Incantesimi | un incantesimo con tiro salvezza (es. Paura) | «tiro salvezza su Volontà» |

## Non verificato
Nessuna prova nel browser. Restano a `src/i18n/it.ts` (altra sessione) i 9 casi di «sulla Tempra/Volontà» e il «Goffo» di `barbarianTotems.ts`.
