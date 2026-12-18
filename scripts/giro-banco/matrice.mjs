// I test che condividono la costruzione dei PG restano nello stesso processo.
export const gruppi = {
    comandi: { parti: 13, strati: ['comandi', 'pannelli'] },
    scelte: { parti: 3, strati: ['scelte', 'proprieta'] },
    numeri: { parti: 2, strati: ['numeri', 'situazioni'] },
    scheda: { parti: 2, strati: ['scheda'] },
};

export const matrice = Object.entries(gruppi).flatMap(([strato, { parti }]) =>
    Array.from({ length: parti }, (_, parte) => ({ strato, parte, parti })));

export const nome = ({ strato, parte }) => 'parte-' + strato + '-' + parte;

if (import.meta.main) console.log(JSON.stringify({ include: matrice }));
