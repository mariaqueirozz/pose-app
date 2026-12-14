
import { useState } from 'react';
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

  if (currentScreen === 'newPose') {
    return (
      <NewPoseScreen
        onBack={() => setCurrentScreen('home')}
        onContinue={(image) => {
          setReferenceImage(image);
          setCurrentScreen('camera');
        }}
      />
    );
  }

  if (currentScreen === 'camera') {
    return (
      <CameraScreen
        referenceImage={referenceImage}
        onBack={() => setCurrentScreen('newPose')}
      />
    );
  }

  return (
    <HomeScreen
      onStart={() => setCurrentScreen('newPose')}
    />
  );
}
