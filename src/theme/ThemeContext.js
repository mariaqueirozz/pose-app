
import {
  createContext,
  useContext,
  useEffect,
  useState,
} from 'react';

import {
  Appearance,
} from 'react-native';

import AsyncStorage from '@react-native-async-storage/async-storage';

import { THEMES } from './colors';

const ThemeContext = createContext(null);

const STORAGE_KEY = '@posel:theme';

export function ThemeProvider({ children }) {
  const [themeMode, setThemeMode] = useState('automatico');
  const [systemTheme, setSystemTheme] = useState(
    Appearance.getColorScheme() || 'light'
  );
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    async function loadTheme() {
      try {
        const savedTheme = await AsyncStorage.getItem(STORAGE_KEY);

        if (
          savedTheme === 'claro' ||
          savedTheme === 'escuro' ||
          savedTheme === 'automatico'
        ) {
          setThemeMode(savedTheme);
        }
      } catch (error) {
        console.log('Erro ao carregar tema:', error);
      } finally {
        setLoaded(true);
      }
    }

    loadTheme();
  }, []);

  useEffect(() => {
    const subscription = Appearance.addChangeListener(({ colorScheme }) => {
      setSystemTheme(colorScheme || 'light');
    });

    return () => subscription.remove();
  }, []);

  async function changeTheme(mode) {
    setThemeMode(mode);

    try {
      await AsyncStorage.setItem(STORAGE_KEY, mode);
    } catch (error) {
      console.log('Erro ao salvar tema:', error);
    }
  }

  const activeTheme =
    themeMode === 'claro'
      ? 'light'
      : themeMode === 'escuro'
        ? 'dark'
        : systemTheme;

  const colors = THEMES[activeTheme];

  return (
    <ThemeContext.Provider
      value={{
        colors,
        themeMode,
        setThemeMode: changeTheme,
        loaded,
        isDark: activeTheme === 'dark',
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const context = useContext(ThemeContext);

  if (!context) {
    throw new Error(
      'useTheme precisa ser usado dentro de ThemeProvider.'
    );
  }

  return context;
}
