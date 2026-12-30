import type { ComponentProps } from 'react';
import { MobileCharacterSheet } from './MobileCharacterSheet';
import { PhoneSheet } from '../mobile-nuova/PhoneSheet';
import type { PhoneInterface } from '../mobile-nuova/usePhoneInterface';

// Both layouts share the build plan, detail modal and menu styles. Load them together only on phones.
export default function MobileSheet({ variant, ...props }: ComponentProps<typeof PhoneSheet> & { variant: PhoneInterface }) {
    return variant === 'nuova' ? <PhoneSheet {...props} /> : <MobileCharacterSheet {...props} />;
}
