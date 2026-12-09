import { useEffect } from 'react'

const SITE = 'Greenhouse Buah Naga Palora Ekuador'

export function usePageTitle(page) {
  useEffect(() => {
    document.title = page ? `${page} | ${SITE}` : SITE
  }, [page])
}
