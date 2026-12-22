/** Is this the wide desktop screen? (The phone keeps its own layout: the same 900 px line as the style sheets.) */
export const isDesk = (): boolean => typeof window !== 'undefined' && (window.matchMedia?.('(min-width: 901px)').matches ?? window.innerWidth > 900);
