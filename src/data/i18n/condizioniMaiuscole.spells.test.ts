/**
 * Descrizioni italiane degli incantesimi: il nome di una condizione di gioco ha l'iniziale maiuscola (GLOSSARIO-IT.md).
 * Lista chiusa delle parole che restano minuscole (senso comune, verbi, casi dubbi), con quante volte compaiono per voce.
 * Gli atteggiamenti (amichevole, ostile…) hanno un controllo a parte.
 */
import { describe, expect, it } from 'vitest';
import spells from './spells.it.json';

const CONDITION = /(?<!\p{L})(?:(?:accecat|maldestr|occultat|confus|controllat|abbagliat|assordat|condannat|risucchiat|indebolit|sbigottit|accelerat|ingombrat|prosciugat|infiacchit|affascinat|affaticat|spaventat|afferrat|nascost|immobilizzat|impreparat|paralizzat|pietrificat|pron|velocizzat|trattenut|nauseat|rallentat|stordit|stupefatt|ferit|osservat|inosservat)[oaie]|invisibil[ei]|morent[ei]|sovraccaric[oa]|sovraccarich[ie]|priv[oaie] di sensi|in fuga|non individuat[oaie])(?!\p{L})/gu;

/** «<_id> <parola>» → occorrenze minuscole ammesse. */
const EXCEPTIONS: Record<string, number> = {
    // «ferita/ferite»: la lesione (nome), mai la condizione
    '0xR9vrt6uDFl0Umo ferite': 1, '2Vkd1IxylPceUAAF ferite': 1, 'gSUQlTDYoLDGAsCP ferite': 1, 'KIV2LqzS5KtqOItV ferite': 1,
    'scTRIrTfXquVYHGw ferita': 1, 'szIyEsvihc5e1w8n ferite': 1, 'tFKJCPvOQZxKq6ON ferite': 1, 'Zmh4ynfnCtwKeAYl ferite': 1,
    'sBSalosrt7C4IXas ferite': 1, 'INEAWirvb8c1eAFD ferita': 1, 'V4IpjSlefultlOuY ferita': 1, 'OTd17oXwJH9qb1cS ferite': 1,
    'VXUrO8TwRqBpNzdU ferita': 1, 'BWvGBx51RevizICD ferite': 1, 'vF52ktg0wUIAlf57 ferite': 1, 'TvZiwZRianfTSbEg ferite': 1,
    'eidmNlfl2DUVIclc ferite': 1, 'eidmNlfl2DUVIclc ferita': 1, 'MavAJJo6jhQfdBXW ferita': 1, '5XUn9NADr05IyiVw ferite': 1,
    'ksJFGSGlNpUhwcsp ferite': 1, 'KAWQ5x2j4tUJ91ry ferite': 1, '11P3KgDTMIeQIJD7 ferite': 1, 'rnFAHvKpcsU4BJD4 ferite': 1,
    'CGB3a9gJU5S8gjKk ferite': 1, 'ZMY58Yk5hnyfeE3q ferita': 1,
    // ferire, osservare, nascondere, trattenere, afferrare, condannare, prosciugare, sovraccaricare come verbi; senso comune
    '4DaHIgtMBTyxebY3 ferito': 1, '6dDtGIUerazSHIOu ferito': 1, 'PtX16vbWzDehj8qc ferito': 1, '3wmX7htzOXiHLdAn ferito': 1,
    'opXqASAY37ltENB8 ferito': 1, '0zU8CPejjQFnhZFI osservata': 1, '115Xp9E38CJENhNS osservate': 1, 'LQzlKbYjZSMFQawP osservato': 1,
    'WVc30DGbM7TRLLul osservato': 1, 'L6kr9AUZ8iwuxIip osservato': 1, 'M6HsK7W6JMkJXeog osservato': 1, '5z1700cfG8Ybm0e6 osservato': 1,
    '94EfNC1jq94nyzKY osservato': 1, 'yH13KXUK2x093NUv inosservato': 1, 'd18m4AAaxJQqUEh2 inosservata': 1, 'YIMampGpij4Y30yE nascosto': 1,
    'vJZ83ehQiM906lea nascosto': 1, '6GjJtLJnwC18Y0aZ nascosta': 1, 'QjdvYC1QkpMaemoX nascosto': 1, 'ou56ShiFH7GWF8hX nascosti': 1,
    's3LISC5Z55urpBgU nascosto': 2, 'Y8cSjhU33oUqccxJ nascosto': 1, 'Jq9mbSwJHMbNv7Pu nascoste': 1, '11P3KgDTMIeQIJD7 nascosti': 2,
    'GzdgM0m7wXKuFSho nascosta': 1, 'iAmHJbFN3lOoOkNG nascosta': 1, 'vuehhQN8gPSpqcEK nascoste': 1, '9F4qWQ1ITWFSNDiz nascosto': 1,
    'Ywe64VHwcBOAWBtq nascoste': 1, 'Azoh0BSoCASrA1lr trattenuto': 1, 'ok26J262gEnrWKOO afferrato': 1, '0aoRcxRyIPHfbifk occultato': 1,
    'oCdcZ8EqoC1K0Drq condannato': 1, 'xh6hPMDx2n4OaBU7 prosciugata': 1, 'A7NXFVgENRVtYoe3 prosciugata': 1, 'KkimKrhDxEJVm6TH prosciugata': 1,
    'vNc9vsGyb27POoES sovraccarica': 1, 'TvZiwZRianfTSbEg paralizzati': 1,
    // indebolire e risucchiare nel senso comune («struttura indebolita», «l'aria risucchiata dai polmoni»)
    'IkGYwHRLhkuoGReG indebolito': 1, 'nxnGKgcVii5KTwtM indebolito': 1, '0chL1b4OFIZxpN3v indebolita': 1, '92JNBuY5pfFmywOd indebolita': 1,
    'kk7JKox6MdGAWmCH risucchiata': 1, 'sFwoKj0TsacsmoWj risucchiata': 1,
    // «invisibile» di rune, pareti, sensori, armi e altri oggetti
    '4LSf04FFvDgMyDk6 invisibile': 1, '7Iela4GgVeO3LfAo invisibile': 1, 'AUctDF2fqPZN2w4W invisibile': 1, 'Azoh0BSoCASrA1lr invisibili': 1,
    'nX85Brzax9f650aK invisibile': 2, 'pwzdSlJgYqN7bs2w invisibile': 1, 'WPXzPl7YbMEIGWfi invisibile': 1, 'ViqzVEprQVzCXZ9f invisibile': 1,
    'm1vKX4xxWQJXfupu invisibile': 1, 'L6kr9AUZ8iwuxIip invisibile': 1, 'XQSPJHOf3TyfqvgS invisibile': 1, 'kvZCQz4NoMAfjvif invisibile': 1,
    'EAkuu0qgr2Hi2xGk invisibile': 1, 'a8xXWCQhIR7o6IvP invisibile': 1, 'BBiO9ZdwyEJ581ES invisibile': 1, 'qBSyP5csMVmaOWCF invisibile': 1,
    '6AqH5SGchbdhOJxA invisibili': 1, 'vuehhQN8gPSpqcEK invisibile': 2, 'ru3YdXajUREbKQDV invisibile': 1, '7idCEYHnPpVNL9vX invisibile': 1,
    'pt3gEnzA159uHcJC invisibili': 1, 'BI4iwu3nApyIG0zY invisibile': 1, '6fN8ePYatRCW1yck invisibile': 1,
    // «confuso» di ricordi, informazioni, messaggi, terreno
    'PesUKf0lIt5zRofj confuse': 1, 'SAmyaiVKTDrUNjot confuse': 1, 'RWwiFnjxoJXn7H6D confusi': 1, 'sYd3hqv2ZQqa0PSc confusa': 1,
    'XhgMx9WC6NfXd9RP confusi': 1, '08Or2bBJuQTV2MAN confuse': 1, 'ThE5zPYKF4weiljj confuso': 1, 'EFLXGyIz2HZVSmll confusi': 1,
    'M7leucozfgQXW0eV confusa': 1,
    // dubbi, o senso comune: morente, controllato, stordita
    'GnAuGxu72vCIQH2P morenti': 1, 'rTvNWcKNpOnGklGF morente': 3, 'KrtyumXXHtUYbFO1 morente': 1, 'yUM5OYeMY8971b2S morente': 1,
    'NeyyAPwa639WjYGG controllato': 1, '9I8mp7RkjeXbkYfx stordita': 1,
};

/** «rotto» è anche il verbo/aggettivo comune: si controlla solo dove è di sicuro la condizione. */
const BROKEN = /(?<!\p{L})(?:condizione(?: di)?|diventa(?: immediatamente)?|è|già|danneggiata o) rott[oaie](?!\p{L})/gu;

const ATTITUDE =/(?<!\p{L})(?:amichevol[ei]|ostil[ei]|indifferent[ei]|disponibil[ei]|scortes[ei]|maldispost[oaie])(?!\p{L})/gu;

/**
 * Atteggiamenti rimasti minuscoli per voce: usi descrittivi («azioni ostili», «creature ostili», «un modo amichevole», «spazio
 * disponibile»). Maiuscolo è lo stato o il cambio di atteggiamento di una creatura («diventa Amichevole»).
 */
const LOWERCASE_ATTITUDES: Record<string, number> = Object.fromEntries(
    ('2ykmAVKrsAWcazcC 8xRzLhwGL7Dgy3EZ aEitTTb9PnOyidRf b515AZlB0sridKSq BBvV7qoXGdw09q1C Er9XNUlL0wB0PM36 fkDeKktdmbeplYRY GUeRTriJkMlMlVrk ' +
    'I0j56TNRmGcTyoqJ:2 IihxWhRfpsBgQ5jS IkGYwHRLhkuoGReG KMFRKzNCq7hVNH7H:2 mBojKJatf9PTYC38:2 mwPfoYfVGSMAaUec nX85Brzax9f650aK:2 ' +
    'o0l57UfBm9ScEUMW:2 O6VQC1Bs4aSYDa6R:2 qvwIwJ9QBihy8R0t RA7VKcen3p56rVyZ scTRIrTfXquVYHGw:2 Um0aaJotqMKGmAlR:2 ut9IhJ9jSZSHDUop:4 ' +
    'vLA0q0WOK2YPuJs6:4 WPXzPl7YbMEIGWfi XXqE1eY3w3z6xJCB:3 yhz9fF69uwRhnHix ZhLYJlOZzUB1OKoe ZqmP9gijBmK7y8Xy:2 s7ILzY2xh1tc9U1v ' +
    '4EmLum6EdvXxbxCj YNAthsgsJjQIXbc8:3 PGVhjDbzC4lf6aXF KFpBT6FPfSFhxQ27 X3RUan7TVqo6UpUG:2 aXoh6OQAL57lgh0a:2 FQZaQXiKtHdVjSc5 ' +
    'L1JnU3RepQiWxysc:2 AkF4yFcSCdhoULyZ UkXTcJAeTOF2inPy:3 ADwX87fWrpB8cQ5Q a8xXWCQhIR7o6IvP:3 Lr737SofpsFtLpEo A7w3YQBrFNH8KYsB ' +
    'YWuyjhWbdoTiA1pw:2 1QMjWGq1DPOQr4VL ddqmGnShyoRBKFkZ QGfVFyQhoalZbE9s s0SerOrkkUd7SAH9 Rr2JGW2A4MwGpaZU:2 ZwwIUavMbEwcZz35 ' +
    'vZSWzkw0uF4iFWSM m2i7N8tnqar3gZDZ:3 BhJtCTLbngvZm8EA AzTFMy9E9HQcLNRg:2 Juk3cD5385Ftybct:2 Fq9yCbqI2RDt6Orw zLtu2ipfuJECS4gq ' +
    'trxGUCs2MB9DbeZ0 jOWQ5wPd4xvSkjI5 ksJFGSGlNpUhwcsp pQ3NIzZXeIIcU81C:2 Cd6Crl4wpQaMSYrF BBw5oGFvoQc3gg52 caehfpQz7yp9yNzz ' +
    'hdzyDrRdHSse88XM nEXkk85BQu1cREa4 ZClfmMoKG3E926Uq:2 ftZ750SD2iIJKIy3:6 VUMtDHr8CRwwr3Mj flKde7BHrZnRheMl kWDt0JcKPgX6MvdD ' +
    'o4ew3prcQTQ8suoa xFY9RtDE4DQKlWNR 6WZgtQ2Iw9CTbv2c').split(' ').map(item => [item.split(':')[0], Number(item.split(':')[1] ?? 1)]),
);

describe('condizioni nelle descrizioni degli incantesimi', () => {
    it('atteggiamenti minuscoli solo negli usi descrittivi contati', () => {
        const found: Record<string, number> = {};
        for (const [id, text] of Object.entries(spells.descriptions as Record<string, string>)) {
            const count = [...text.replace(/@\w+\[[^\]]*\]/g, ' ').matchAll(ATTITUDE)].length;
            if (count) found[id] = count;
        }
        expect(found).toEqual(LOWERCASE_ATTITUDES);
    });

    it('«Rotto» maiuscolo quando è la condizione', () => {
        const found = Object.entries(spells.descriptions as Record<string, string>)
            .flatMap(([id, text]) => [...text.replace(/@\w+\[[^\]]*\]/g, ' ').matchAll(BROKEN)].map(m => `${id} ${m[0]}`));
        expect(found).toEqual([]);
    });

    it('minuscole solo nella lista delle eccezioni', () => {
        const found: Record<string, number> = {};
        for (const [id, text] of Object.entries(spells.descriptions as Record<string, string>)) {
            for (const match of text.replace(/@\w+\[[^\]]*\]/g, ' ').matchAll(CONDITION)) {
                const key = `${id} ${match[0]}`;
                found[key] = (found[key] ?? 0) + 1;
            }
        }
        expect(found).toEqual(EXCEPTIONS);
    });
});
