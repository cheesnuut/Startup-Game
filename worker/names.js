// Keeps rude names out of the public Hall of Fame.
// Names are checked when a player submits one, and again when the list is shown,
// so anything added before this filter existed is hidden too.
// To block more words, add them to BLOCKED (lower case, letters only). Words are matched anywhere
// inside a name, so avoid very short ones that appear inside normal names.

const BLOCKED = [
  'fuck', 'shit', 'bitch', 'cunt', 'pussy', 'whore', 'slut', 'twat', 'wanker', 'bastard', 'asshole', 'arsehole',
  'penis', 'vagina', 'porn', 'rapist', 'nigger', 'nigga', 'faggot', 'retard', 'kike', 'chink', 'hitler',
];

// Common look-alike swaps, so "sh1t" or "f@ck" are caught too.
const SWAPS = { 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't', '@': 'a', '$': 's', '!': 'i' };

/** True when a name contains a blocked word. */
export function isBlockedName(text) {
  const plain = String(text || '').toLowerCase().replace(/[013457@$!]/g, (c) => SWAPS[c]).replace(/[^a-z]/g, '');
  return BLOCKED.some((w) => plain.includes(w));
}
