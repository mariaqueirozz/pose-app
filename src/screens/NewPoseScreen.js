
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
    try {
      const permission =
        await ImagePicker.requestMediaLibraryPermissionsAsync();

      if (!permission.granted) {
        Alert.alert(
          'Permissão necessária',
          'Precisamos acessar suas fotos para escolher uma referência.'
        );
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: false,
        quality: 1,
        exif: true,
      });

      if (!result.canceled && result.assets?.length > 0) {
        setSelectedImage(result.assets[0].uri);
      }
    } catch (error) {
      console.error('Erro ao selecionar referência:', error);
      Alert.alert('Ops!', 'Não foi possível selecionar essa imagem.');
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
          Escolha uma imagem para usar como referência.
          Você poderá ajustar posição, tamanho e transparência
          depois, diretamente na câmera.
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
              resizeMode="contain"
            />
          ) : (
            <View style={styles.placeholder}>
              <Text style={styles.plus}>+</Text>

              <Text style={styles.imageTitle}>
                ADICIONAR REFERÊNCIA
              </Text>

              <Text style={styles.imageSubtitle}>
                A imagem será mantida no formato original
              </Text>
            </View>
          )}
        </TouchableOpacity>

        {selectedImage && (
          <TouchableOpacity onPress={handlePickImage}>
            <Text style={styles.changeImage}>
              ESCOLHER OUTRA FOTO
            </Text>
          </TouchableOpacity>
        )}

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
    backgroundColor: COLORS.sand,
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
  },

  changeImage: {
    fontFamily: 'GeistMono',
    fontSize: 9,
    letterSpacing: 1,
    color: COLORS.blue,
    textAlign: 'center',
    marginTop: 12,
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
