import { useState, useEffect } from 'react';

/**
 * Phone layout of the character sheet. `screen and` keeps it out of print: with the default 1 cm print margins an A4 page is
 * ~718 px wide, which used to match the phone width and print the mobile layout (only the plan tab) instead of the sheet.
 * 767.98 and not 767: with a non-integer system zoom the viewport can be 767.2 px wide, which neither `max-width: 767px`
 * nor `min-width: 768px` matches (guard: `src/styles/soglieMedia.test.ts`).
 */
export const SHEET_MOBILE_MEDIA_QUERY = 'screen and (max-width: 767.98px)';

/**
 * Hook to detect media query matches
 */
export function useMediaQuery(query: string): boolean {
    const [matches, setMatches] = useState(() => {
        if (typeof window !== 'undefined') {
            return window.matchMedia(query).matches;
        }
        return false;
    });

    useEffect(() => {
        const mediaQuery = window.matchMedia(query);

        const handleChange = (event: MediaQueryListEvent) => {
            setMatches(event.matches);
        };

        // Initial check
        setMatches(mediaQuery.matches);

        // Add listener
        mediaQuery.addEventListener('change', handleChange);

        return () => {
            mediaQuery.removeEventListener('change', handleChange);
        };
    }, [query]);

    return matches;
}
