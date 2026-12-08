import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { api } from '../lib/api.js'

const BookmarkContext = createContext(null)

export function BookmarkProvider({ children }) {
  const [ids, setIds] = useState(() => new Set())
  const [loading, setLoading] = useState(true)
  const [version, setVersion] = useState(0)
  const idsRef = useRef(ids)

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    api('/api/bookmarks')
      .then((data) => {
        if (cancelled) return
        const next = new Set((data.items || []).map((item) => String(item.job_id)))
        idsRef.current = next
        setIds(next)
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [])

  const has = useCallback((jobId) => ids.has(String(jobId)), [ids])

  const toggle = useCallback(async (job) => {
    const id = String(job?._id || job?.id || job || '')
    if (!id) return

    const currentlySaved = idsRef.current.has(id)
    const optimistic = new Set(idsRef.current)
    if (currentlySaved) optimistic.delete(id)
    else optimistic.add(id)
    idsRef.current = optimistic
    setIds(optimistic)

    try {
      await api(`/api/bookmarks/${id}`, { method: currentlySaved ? 'DELETE' : 'POST' })
      setVersion((value) => value + 1)
    } catch (error) {
      const rollback = new Set(idsRef.current)
      if (currentlySaved) rollback.add(id)
      else rollback.delete(id)
      idsRef.current = rollback
      setIds(rollback)
      throw error
    }
  }, [])

  const value = useMemo(
    () => ({ ids, count: ids.size, loading, version, has, toggle }),
    [ids, loading, version, has, toggle]
  )

  return <BookmarkContext.Provider value={value}>{children}</BookmarkContext.Provider>
}

export function useBookmarks() {
  const context = useContext(BookmarkContext)
  if (!context) throw new Error('useBookmarks must be used inside BookmarkProvider')
  return context
}
