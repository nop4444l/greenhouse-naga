import { useEffect } from 'react'

const SITE = 'Greenhouse Buah Naga Kuning'

export function usePageTitle(page) {
  useEffect(() => {
    document.title = page ? `${page} | ${SITE}` : SITE
  }, [page])
}
