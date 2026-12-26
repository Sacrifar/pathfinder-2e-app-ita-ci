// Shared by migration and the live sheet. A Custom Pack background can have the same name.
export const ZODIAC_BOUND_ID = 'Sq3jh7PnlRT6Jt5S';
export const SIGN_BOUND_ID = '5Bfzt3sZyiaKrBO0';
export const HARROW_CHOSEN_ID = 'X1YhwDic2ugT9RuQ';
export const HARROW_LED_ID = '2jeonnY3GZTdEMsm';

/** The spell registry and some older sheets use the slug. Keep it in storage. */
export function backgroundDataId(id: string) {
    return id === 'zodiac-bound' ? ZODIAC_BOUND_ID : id;
}

export function backgroundBoostRule(id?: string) {
    switch (id && backgroundDataId(id)) {
        case 'HwtR519w8GDmuk8K': return 'The Hunted';
        case ZODIAC_BOUND_ID: return 'Zodiac Bound';
        case SIGN_BOUND_ID: return 'Sign Bound';
        case HARROW_CHOSEN_ID: return 'Harrow-Chosen';
        case HARROW_LED_ID: return 'Harrow-Led';
        case 'RC4l6WsxPn89a1f8': return 'Raised by Belief';
    }
}
