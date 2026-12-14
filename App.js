
import 'react-native-gesture-handler';

import { useState } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { useFonts } from 'expo-font';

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
import NewPoseScreen from './src/screens/NewPoseScreen';
import CameraScreen from './src/screens/CameraScreen';
import GalleryScreen from './src/screens/GalleryScreen';

export default function App() {
  const [currentScreen, setCurrentScreen] = useState('home');
  const [referenceImage, setReferenceImage] = useState(null);

  const [fontsLoaded] = useFonts({
    InstrumentSerif: InstrumentSerif_400Regular,
    Geist: Geist_400Regular,
    GeistMedium: Geist_500Medium,
    GeistMono: GeistMono_400Regular,
  });

  if (!fontsLoaded) {
    return null;
  }

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      {currentScreen === 'newPose' ? (
        <NewPoseScreen
          onBack={() => setCurrentScreen('home')}
          onContinue={(image) => {
            setReferenceImage(image);
            setCurrentScreen('camera');
          }}
        />
      ) : currentScreen === 'camera' ? (
        <CameraScreen
          referenceImage={referenceImage}
          onBack={() => setCurrentScreen('newPose')}
          onOpenGallery={() => setCurrentScreen('gallery')}
        />
      ) : currentScreen === 'gallery' ? (
        <GalleryScreen
          onBack={() => setCurrentScreen('camera')}
        />
      ) : (
        <HomeScreen
          onStart={() => setCurrentScreen('newPose')}
        />
      )}
    </GestureHandlerRootView>
  );
}
