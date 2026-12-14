
import 'react-native-gesture-handler';

import { useEffect, useState } from 'react';
import {
  View,
  ActivityIndicator,
  StyleSheet,
} from 'react-native';

import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { useFonts } from 'expo-font';
import { StatusBar } from 'expo-status-bar';

import { ThemeProvider } from './src/theme/ThemeContext';

import {
  InstrumentSerif_400Regular,
} from '@expo-google-fonts/instrument-serif';

import {
  Geist_400Regular,
  Geist_500Medium,
} from '@expo-google-fonts/geist';

import {
  GeistMono_400Regular,
} from '@expo-google-fonts/geist-mono';

import HomeScreen from './src/screens/HomeScreen';
import CameraScreen from './src/screens/CameraScreen';
import GalleryScreen from './src/screens/GalleryScreen';
import AuthScreen from './src/screens/AuthScreen';
import ProfileScreen from './src/screens/ProfileScreen';

import { supabase } from './src/lib/supabase';
import { COLORS } from './src/theme/colors';

export default function App() {
  const [currentScreen, setCurrentScreen] = useState('home');

  const [session, setSession] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);

  const [fontsLoaded] = useFonts({
    InstrumentSerif: InstrumentSerif_400Regular,
    Geist: Geist_400Regular,
    GeistMedium: Geist_500Medium,
    GeistMono: GeistMono_400Regular,
  });

  useEffect(() => {
    let mounted = true;

    async function loadSession() {
      const { data, error } = await supabase.auth.getSession();

      if (!mounted) return;

      if (error) {
        console.log('Erro ao recuperar sessão:', error.message);
      }

      setSession(data?.session ?? null);
      setAuthLoading(false);
    }

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, newSession) => {
      setSession(newSession);
      setAuthLoading(false);

      if (!newSession) {
        setCurrentScreen('home');
      }
    });

    loadSession();

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  async function handleSignOut() {
    const { error } = await supabase.auth.signOut();

    if (error) {
      console.log('Erro ao sair da conta:', error.message);
      return;
    }

    setCurrentScreen('home');
  }

  if (!fontsLoaded || authLoading) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator size="large" color={COLORS.blue} />
      </View>
    );
  }

  return (
    <ThemeProvider>
      <GestureHandlerRootView style={{ flex: 1 }}>
        <StatusBar style="auto" />

        {!session ? (
          <AuthScreen />
        ) : currentScreen === 'profile' ? (
          <ProfileScreen
            session={session}
            onBack={() => setCurrentScreen('home')}
            onSignOut={handleSignOut}
          />
        ) : currentScreen === 'camera' ? (
          <CameraScreen
            onBack={() => setCurrentScreen('home')}
            onOpenGallery={() => setCurrentScreen('gallery')}
          />
        ) : currentScreen === 'gallery' ? (
          <GalleryScreen
            onBack={() => setCurrentScreen('camera')}
            onOpenProfile={() => setCurrentScreen('profile')}
          />
        ) : (
          <HomeScreen
            onStart={() => setCurrentScreen('camera')}
            onOpenProfile={() => setCurrentScreen('profile')}
          />
        )}
      </GestureHandlerRootView>
    </ThemeProvider>
  );
}

const styles = StyleSheet.create({
  loading: {
    flex: 1,
    backgroundColor: COLORS.bone,
    justifyContent: 'center',
    alignItems: 'center',
  },
});
