import { useEffect, useState, useCallback } from 'react'

type Theme = 'light' | 'dark' | 'system'

const STORAGE_KEY = 'tracero-theme'
// Keeps every component using the hook in step when one of them changes it
const CHANGE_EVENT = 'tracero-theme-change'

function getSystemTheme(): 'light' | 'dark' {
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

function applyTheme(theme: Theme) {
    const resolved = theme === 'system' ? getSystemTheme() : theme
    document.documentElement.classList.toggle('dark', resolved === 'dark')
    // Colors the phone's status bar to match the page
    const canvas = getComputedStyle(document.documentElement).getPropertyValue('--canvas').trim()
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', canvas)
}

export function useTheme() {
    const [theme, setThemeState] = useState<Theme>(() => {
        const stored = localStorage.getItem(STORAGE_KEY) as Theme | null
        return stored || 'system'
    })

    const setTheme = useCallback((newTheme: Theme) => {
        setThemeState(newTheme)
        localStorage.setItem(STORAGE_KEY, newTheme)
        applyTheme(newTheme)
        window.dispatchEvent(new CustomEvent<Theme>(CHANGE_EVENT, { detail: newTheme }))
    }, [])

    useEffect(() => {
        const onChange = (e: Event) => setThemeState((e as CustomEvent<Theme>).detail)
        window.addEventListener(CHANGE_EVENT, onChange)
        return () => window.removeEventListener(CHANGE_EVENT, onChange)
    }, [])

    const toggleTheme = useCallback(() => {
        const resolved = theme === 'system' ? getSystemTheme() : theme
        setTheme(resolved === 'dark' ? 'light' : 'dark')
    }, [theme, setTheme])

    // Apply on mount + listen for system preference changes
    useEffect(() => {
        applyTheme(theme)

        if (theme === 'system') {
            const mq = window.matchMedia('(prefers-color-scheme: dark)')
            const handler = () => applyTheme('system')
            mq.addEventListener('change', handler)
            return () => mq.removeEventListener('change', handler)
        }
    }, [theme])

    const resolvedTheme = theme === 'system' ? getSystemTheme() : theme

    return { theme, resolvedTheme, setTheme, toggleTheme }
}
