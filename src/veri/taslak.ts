import { useCallback, useEffect, useRef, useState } from 'react'

const ON = 'akvaryum.form.'

/** Yarım kalan formların kullandığı fotoğraflar; bunlar temizlenmez. */
export function taslakFotolari() {
  const s = new Set<string>()
  for (let i = 0; i < localStorage.length; i++) {
    const a = localStorage.key(i)!
    if (a.startsWith(ON)) for (const e of localStorage.getItem(a)!.matchAll(/"fotoId":"([^"]+)"/g)) s.add(e[1])
  }
  return s
}

function oku<S>(anahtar: string, temel?: string): S | undefined {
  try {
    const t = JSON.parse(localStorage.getItem(ON + anahtar) ?? 'null')
    // Kayıt bu arada değiştiyse eski taslak üstüne yazmasın.
    return t && t.temel === temel ? t.deger : undefined
  } catch {
    return undefined
  }
}

/** Formun durumunu cihazda taslak olarak saklar. */
export function useTaslak<S extends object>(anahtar: string, ilk: S, temel?: string) {
  const [taslaktan, setTaslaktan] = useState(() => oku<S>(anahtar, temel) !== undefined)
  const [deger, setDeger] = useState<S>(() => oku<S>(anahtar, temel) ?? ilk)
  const son = useRef<{ deger: S; degisti: boolean }>({ deger, degisti: false })

  const [sakli, setSakli] = useState(taslaktan)

  const yaz = useCallback(() => {
    if (!son.current.degisti) return
    try {
      localStorage.setItem(ON + anahtar, JSON.stringify({ temel, deger: son.current.deger }))
      setSakli(true)
    } catch {
      setSakli(false)
      // Yer kalmadıysa taslak saklanmaz; form yine de çalışır.
    }
  }, [anahtar, temel])

  useEffect(() => {
    if (deger === son.current.deger) return
    son.current = { deger, degisti: true }
    const z = setTimeout(yaz, 250)
    return () => clearTimeout(z)
  }, [deger, yaz])

  useEffect(() => {
    addEventListener('pagehide', yaz)
    return () => {
      removeEventListener('pagehide', yaz)
      yaz()
    }
  }, [yaz])

  const kapat = () => {
    son.current.degisti = false
    localStorage.removeItem(ON + anahtar)
  }
  return {
    deger,
    setDeger,
    taslaktan,
    /** Ekrandaki hâl cihaza yazıldı mı? */
    sakli,
    kapat,
    bastan() {
      kapat()
      setSakli(false)
      son.current.deger = ilk
      setDeger(ilk)
      setTaslaktan(false)
    },
  }
}
