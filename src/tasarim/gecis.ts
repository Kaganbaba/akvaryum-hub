const hareketAz = () => matchMedia('(prefers-reduced-motion: reduce)').matches

/** Kısa belirme ve solma. Yalnızca saydamlık ve yer değişir; hareket azaltma açıksa hiç oynamaz. */
export function oynat(e: Element, kareler: Keyframe[], sure: number, pseudoElement?: string, fill: FillMode = 'none') {
  return hareketAz() ? undefined : e.animate(kareler, { duration: sure, easing: 'ease-out', pseudoElement, fill })
}

/**
 * Listenin ekranda görünen kartlarını belirtir. Saydamlık kartın parçalarına verilir:
 * bütününe verilirse görselin siyahı kutu gibi görünür.
 */
export function listeyiBelirt(liste: Element) {
  if (hareketAz()) return
  const gorunen = [...liste.querySelectorAll('.eser-ic, .etiketler, .eser > svg, .kart-yazi, h2, h3')].filter((e) => {
    const k = e.getBoundingClientRect()
    return k.top < innerHeight && k.bottom > 0
  })
  for (const e of gorunen) oynat(e, [{ opacity: 0 }, { opacity: 1 }], 150)
}
