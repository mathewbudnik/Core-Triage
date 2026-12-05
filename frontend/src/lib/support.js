// Tip link (Ko-fi, Buy Me a Coffee, or a Stripe Payment Link). Set
// VITE_SUPPORT_URL in Vercel; every support mention stays hidden until it is.
const raw = import.meta.env.VITE_SUPPORT_URL || ''

export const SUPPORT_URL = /^https:\/\//.test(raw) ? raw : ''
