
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Image,
  Alert,
} from 'react-native';

import * as ImagePicker from 'expo-image-picker';
import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';

import { COLORS } from '../theme/colors';

export default function NewPoseScreen({ onBack, onContinue }) {
  const [selectedImage, setSelectedImage] = useState(null);

  async function handlePickImage() {
    const permission =
      await ImagePicker.requestMediaLibraryPermissionsAsync();

    if (!permission.granted) {
      Alert.alert(
        'Permissão necessária',
        'Precisamos de acesso à sua galeria para escolher uma referência.'
      );
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      quality: 1,
    });

    if (!result.canceled) {
      setSelectedImage(result.assets[0].uri);
    }
  }

  return (
    <View style={styles.container}>
      <StatusBar style="dark" />

      <View style={styles.header}>
        <TouchableOpacity onPress={onBack}>
          <Text style={styles.backText}>← VOLTAR</Text>
        </TouchableOpacity>

        <Text style={styles.headerNumber}>002</Text>
      </View>

      <View style={styles.content}>
        <Text style={styles.eyebrow}>NEW SESSION</Text>

        <Text style={styles.title}>Choose your reference.</Text>

        <Text style={styles.description}>
          Toda boa pose começa com uma referência.
          Escolha uma imagem para começar.
        </Text>

        <TouchableOpacity
          style={styles.imageArea}
          onPress={handlePickImage}
          activeOpacity={0.8}
        >
          {selectedImage ? (
            <Image
              source={{ uri: selectedImage }}
              style={styles.selectedImage}
            />
          ) : (
            <View style={styles.placeholder}>
              <Text style={styles.plus}>+</Text>

              <Text style={styles.imageTitle}>
                ADICIONAR REFERÊNCIA
              </Text>

              <Text style={styles.imageSubtitle}>
                Escolha uma foto da sua galeria
              </Text>
            </View>
          )}
        </TouchableOpacity>

        <TouchableOpacity
            style={[
                styles.button,
                !selectedImage && styles.buttonDisabled,
            ]}
            disabled={!selectedImage}
            onPress={() => onContinue(selectedImage)}
            >
            <Text style={styles.buttonText}>CONTINUAR</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.footer}>
        <Text style={styles.footerText}>
          INSPIRE · ALIGN · CAPTURE
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.bone,
    paddingHorizontal: 28,
    paddingTop: 65,
    paddingBottom: 35,
  },

  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },

  backText: {
    fontFamily: 'GeistMono',
    fontSize: 10,
    letterSpacing: 1,
    color: COLORS.ink,
  },

  headerNumber: {
    fontFamily: 'GeistMono',
    fontSize: 10,
    color: COLORS.stone,
  },

  content: {
    flex: 1,
    justifyContent: 'center',
  },

  eyebrow: {
    fontFamily: 'GeistMono',
    fontSize: 10,
    letterSpacing: 2,
    color: COLORS.blue,
    marginBottom: 12,
  },

  title: {
    fontFamily: 'InstrumentSerif',
    fontSize: 38,
    color: COLORS.ink,
    marginBottom: 12,
  },

  description: {
    fontFamily: 'Geist',
    fontSize: 14,
    lineHeight: 22,
    color: COLORS.stone,
    marginBottom: 30,
  },

  imageArea: {
    width: '100%',
    height: 310,
    borderWidth: 1,
    borderColor: COLORS.taupe,
    borderStyle: 'dashed',
    borderRadius: 16,
    overflow: 'hidden',
  },

  placeholder: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },

  plus: {
    fontSize: 38,
    color: COLORS.blue,
    marginBottom: 15,
  },

  imageTitle: {
    fontFamily: 'GeistMono',
    fontSize: 10,
    letterSpacing: 1,
    color: COLORS.ink,
  },

  imageSubtitle: {
    fontFamily: 'Geist',
    fontSize: 11,
    color: COLORS.stone,
    marginTop: 8,
  },

  selectedImage: {
    width: '100%',
    height: '100%',
    resizeMode: 'contain',
  },

  button: {
    height: 48,
    backgroundColor: COLORS.ink,
    borderRadius: 40,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 24,
  },

  buttonDisabled: {
    opacity: 0.35,
  },

  buttonText: {
    fontFamily: 'GeistMedium',
    fontSize: 10,
    letterSpacing: 2,
    color: COLORS.bone,
  },

  footer: {
    alignItems: 'center',
  },

  footerText: {
    fontFamily: 'GeistMono',
    fontSize: 9,
    letterSpacing: 1.5,
    color: COLORS.stone,
  },
});
