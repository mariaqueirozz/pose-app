
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Image,
} from 'react-native';

import {
  CameraView,
  useCameraPermissions,
} from 'expo-camera';

import { StatusBar } from 'expo-status-bar';
import { COLORS } from '../theme/colors';

export default function CameraScreen({ referenceImage, onBack }) {
  const [permission, requestPermission] = useCameraPermissions();

  if (!permission) {
    return <View style={styles.container} />;
  }

  if (!permission.granted) {
    return (
      <View style={styles.permissionContainer}>
        <Text style={styles.permissionTitle}>Camera access</Text>

        <Text style={styles.permissionText}>
          A POSEL precisa acessar sua câmera.
        </Text>

        <TouchableOpacity
          style={styles.button}
          onPress={requestPermission}
        >
          <Text style={styles.buttonText}>PERMITIR CÂMERA</Text>
        </TouchableOpacity>

        <TouchableOpacity onPress={onBack}>
          <Text style={styles.permissionBack}>VOLTAR</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar hidden />

      {/* CÂMERA AO VIVO */}
      <CameraView
        style={styles.camera}
        facing="back"
        active={true}
        onCameraReady={() => {
          console.log('Câmera pronta e ativa!');
        }}
        onMountError={(event) => {
          console.error('Erro ao iniciar câmera:', event.message);
        }}
      />

      {/* REFERÊNCIA TRANSPARENTE */}
      {referenceImage && (
        <View
          pointerEvents="none"
          style={styles.referenceLayer}
        >
          <Image
            source={{ uri: referenceImage }}
            style={styles.referenceImage}
            resizeMode="contain"
          />
        </View>
      )}

      {/* CABEÇALHO */}
      <View style={styles.header}>
        <TouchableOpacity onPress={onBack}>
          <Text style={styles.headerText}>← VOLTAR</Text>
        </TouchableOpacity>

        <Text style={styles.headerText}>POSEL</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000000',
  },

  camera: {
    flex: 1,
    width: '100%',
  },

  referenceLayer: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1,
  },

  referenceImage: {
    width: '100%',
    height: '100%',
    opacity: 0.45,
  },

  header: {
    position: 'absolute',
    top: 55,
    left: 24,
    right: 24,
    zIndex: 2,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },

  headerText: {
    color: '#FFFFFF',
    fontFamily: 'GeistMono',
    fontSize: 10,
    letterSpacing: 1.5,
  },

  permissionContainer: {
    flex: 1,
    backgroundColor: COLORS.bone,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 30,
  },

  permissionTitle: {
    fontFamily: 'InstrumentSerif',
    fontSize: 32,
    color: COLORS.ink,
  },

  permissionText: {
    fontFamily: 'Geist',
    color: COLORS.stone,
    marginVertical: 20,
  },

  button: {
    backgroundColor: COLORS.ink,
    paddingHorizontal: 25,
    paddingVertical: 15,
    borderRadius: 40,
  },

  buttonText: {
    color: COLORS.bone,
    fontFamily: 'GeistMedium',
  },

  permissionBack: {
    color: COLORS.ink,
    marginTop: 25,
  },
});
