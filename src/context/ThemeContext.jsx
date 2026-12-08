import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'

const THEME_KEY = 'joblens_theme'

export const THEMES = [
  { id: 'aurora', index: '01', label: 'Aurora', caption: 'Glass & glow' },
  { id: 'brutalist', index: '02', label: 'Brutalism', caption: 'Ink & impact' },
]

const ThemeContext = createContext(null)

function readTheme() {
  if (typeof window === 'undefined') return 'aurora'
  const stored = window.localStorage.getItem(THEME_KEY)
  return THEMES.some((theme) => theme.id === stored) ? stored : 'aurora'
}

export function ThemeProvider({ children }) {
  const [theme, setThemeState] = useState(readTheme)

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    window.localStorage.setItem(THEME_KEY, theme)
    const meta = document.querySelector('meta[name="theme-color"]')
    if (meta) meta.setAttribute('content', theme === 'brutalist' ? '#f4f0e6' : '#0b0d17')
  }, [theme])

  const setTheme = useCallback((next) => {
    setThemeState((current) => (THEMES.some((theme) => theme.id === next) ? next : current))
  }, [])

  const toggleTheme = useCallback(() => {
    setThemeState((current) => (current === 'aurora' ? 'brutalist' : 'aurora'))
  }, [])

  const value = useMemo(() => ({ theme, setTheme, toggleTheme }), [theme, setTheme, toggleTheme])

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
}

export function useTheme() {
  const context = useContext(ThemeContext)
  if (!context) throw new Error('useTheme must be used within ThemeProvider')
  return context
}
