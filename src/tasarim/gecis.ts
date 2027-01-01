const hareketAz = () => matchMedia('(prefers-reduced-motion: reduce)').matches

/** Kısa belirme ve solma. Yalnızca saydamlık ve yer değişir; hareket azaltma açıksa hiç oynamaz. */
export function oynat(e: Element, kareler: Keyframe[], sure: number, pseudoElement?: string, fill: FillMode = 'none') {
  return hareketAz() ? undefined : e.animate(kareler, { duration: sure, easing: 'ease-out', pseudoElement, fill })
}

/**
 * Listenin ekranda görünen kartlarını belirtir. Saydamlık kartın parçalarına verilir:
 * bütününe verilirse koyu temada görselin siyahı kutu gibi görünür.
 */
export function listeyiBelirt(liste: Element) {
  if (hareketAz()) return
  const gorunen = [...liste.querySelectorAll('.eser-ic, .etiketler, .eser > svg, .kart-yazi, h2, h3')].filter((e) => {
    const k = e.getBoundingClientRect()
    return k.top < innerHeight && k.bottom > 0
  })
  for (const e of gorunen) oynat(e, [{ opacity: 0 }, { opacity: 1 }], 150)
}

/** Tema değişince bütün renkler birlikte, yumuşakça döner. */
export function temaGecisi(degistir: () => void) {
  if (!document.startViewTransition || hareketAz()) return degistir()
  const gecis = document.startViewTransition(degistir)
  gecis.ready.catch(() => {}) // Yeni bir geçiş başlayınca öncekinin atlanması beklenen durumdur.
}
