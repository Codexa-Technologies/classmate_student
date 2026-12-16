import { createContext, useContext, useEffect, useState } from 'react';

type Theme = 'light';

interface ThemeCtx { theme: Theme; resolved: 'dark' | 'light'; setTheme: (t: Theme) => void; }

const Ctx = createContext<ThemeCtx>(null!);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme] = useState<Theme>('light');
  const [resolved] = useState<'dark' | 'light'>('light');

  useEffect(() => {
    document.documentElement.classList.remove('dark');
    localStorage.setItem('nx_theme', 'light');
  }, [theme]);

  const setTheme = () => undefined;

  return <Ctx.Provider value={{ theme, resolved, setTheme }}>{children}</Ctx.Provider>;
}

export function useTheme() { return useContext(Ctx); }
