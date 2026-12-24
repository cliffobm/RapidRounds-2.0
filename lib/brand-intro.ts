/** Device presentation preference only; separate from learning records and Auth. */
export const BRAND_INTRO_SEEN_PREFIX = 'rr.brand-intro.seen.v1:'
export const brandIntroSeenKey = (owner: string) =>
  BRAND_INTRO_SEEN_PREFIX + encodeURIComponent(owner)

type IntroStorage = Pick<Storage, 'getItem' | 'setItem'>
export function createBrandIntroVisits(
  getStorage: () => IntroStorage = () => window.localStorage
) {
  const seenThisTab = new Set<string>()
  const remember = (owner: string) => {
    seenThisTab.add(owner)
    try {
      getStorage().setItem(brandIntroSeenKey(owner), '1')
    } catch {
      // This tab still remembers a dismissal if device storage is unavailable.
    }
  }
  const hasSeen = (owner: string) => {
    if (seenThisTab.has(owner)) return true
    try {
      if (getStorage().getItem(brandIntroSeenKey(owner)) === '1') {
        seenThisTab.add(owner)
        return true
      }
    } catch {
      // An unavailable preference store does not prevent entering Home.
    }
    return false
  }
  return {
    remember,
    hasSeen,
    claim(owner: string) {
      if (hasSeen(owner)) return false
      remember(owner)
      return true
    },
  }
}
export const brandIntroVisits = createBrandIntroVisits()
