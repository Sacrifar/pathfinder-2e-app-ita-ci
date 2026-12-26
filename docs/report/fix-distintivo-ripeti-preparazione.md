# Incantesimo distintivo e «Ripeti ultima preparazione» (QA n274, B2 e B3)

## Esito
Corretti entrambi, branch `claude/fix-distintivo-ripeti-preparazione` (base 52dbf14ec).

- **B2:** «incantesimo (di) firma» → «incantesimo distintivo» in `it.ts`, `translations.ts`, `feats.it.json` (5 talenti), privilegio «Signature Spells» (`_comuni.ts`), `WizardModal.tsx`, `sorcererEvolutions.ts`; «repertoire» → «repertorio». Tolta da EN e IT la chiave non usata `wizard.signatureSpells`. Due regole nuove in `glossario-vietati.json`. «Espansione di Incantesimo Distintivo» in `it.ts` era già nella base; il testo dello Psichico in `translations.ts` è identico a quello della #640.
- **B3:** un incantesimo non più preparabile ma ancora nel suo slot (anche il secondo dello slot) non è più elencato tra i «Non ripristinati».

## Comandi eseguiti
- 44 file dell'area, maxForks=2: 1641 verdi, 1 saltato; `tsc -b` ed eslint puliti.
- test:guardie (base 857962b56 unita): tutto verde.
- check:delegato senza `--audit`: ESITO VERDE.

## Test visti rossi prima del fix
I 2 casi «QA n274-B3» di `repeatPreparation.test.ts`. Il caso di `glossarioVietati.test.ts` è stato scritto dopo le regole.

## Checklist
1. Sì. 2. EN/IT: chiave tolta da entrambe. 3. Sì, «repertoire» corretto. 4-7. n.a. 8. Stessi testi su desktop e mobile. 9. n.a. 10. Sì. 11. n.a. 12. Advisor: non consultato (correzioni piccole). 13. Grep di «firma» su tutti i testi italiani. 14. Sì. 15. «Ripeti» ha un solo chiamante (`spellsPanelState`). 16. Id delle regole nuovi.

## Dopo la revisione
- La guardia ora vede anche i rami italiani dei ternari (6 regole) e la metà italiana delle `description` bilingui: vista rossa rimettendo «Incantesimi Firma» in `WizardModal.tsx` e «incantesimo firma» in `sorcererEvolutions.ts`. Limite scritto nel commento della guardia.
- `preparedSlots`, principale non preparabile ma al suo posto e secondo cambiato: era sbagliato (il secondo salvato non tornava e non veniva segnalato). Ora il principale conta come ripristinato e il secondo si ripristina o si elenca; test visto rosso.

## Nome approvato
«Versatile Signature» = «Distintivo Versatile» (utente, 2026-12-08, riferito dal coordinatore): `translations.ts` e glossario; riscritta anche la prima frase della descrizione. In `feats.it.json` il nome non c'è. Controllo una tantum con «signature» e «repertoire» vietati insieme: nessun residuo nelle fonti lette dalla guardia.

## Trovato e non corretto
«Signature Weapon» è «Arma Caratteristica» come nome di talento in `translations.ts` (il brief dice di non toccarlo; nel glossario «Arma designata» è l'arma scelta, non il talento).

## Da ricontrollare nel browser
`SS2-mago-incantesimi-sacri-L8` col libro vuoto: «Ripeti ultima preparazione» non elenca gli incantesimi rimasti nel loro slot.

## Non verificato
Browser; suite completa, audit, build.
