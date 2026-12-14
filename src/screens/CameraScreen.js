
import { useRef, useState, useEffect } from 'react';
import * as ScreenOrientation from 'expo-screen-orientation';

import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Image,
  Alert,
  ActivityIndicator,
  useWindowDimensions,
} from 'react-native';

import Slider from '@react-native-community/slider';

import { CameraView, useCameraPermissions } from 'expo-camera';
import * as ImagePicker from 'expo-image-picker';
import * as MediaLibrary from 'expo-media-library/legacy';

import {
  Gesture,
  GestureDetector,
} from 'react-native-gesture-handler';

import Animated, {
  useSharedValue,
  useAnimatedStyle,
  runOnJS,
} from 'react-native-reanimated';

import { StatusBar } from 'expo-status-bar';
import { COLORS } from '../theme/colors';

import {
  addPhoto,
  getAutoSaveSetting,
} from '../storage/database';

import {
  savePhotoLocally,
} from '../storage/photoStorage';

export default function CameraScreen({
  referenceImage,
  onBack,
  onOpenGallery,
}) {
  const cameraRef = useRef(null);
const { width, height } = useWindowDimensions();

const [orientation, setOrientation] = useState(
  ScreenOrientation.Orientation.PORTRAIT_UP
);

useEffect(() => {
  let subscription;

  async function detectOrientation() {
    const currentOrientation =
      await ScreenOrientation.getOrientationAsync();

    setOrientation(currentOrientation);
  }

  detectOrientation();

  subscription =
    ScreenOrientation.addOrientationChangeListener((event) => {
      setOrientation(event.orientationInfo.orientation);
    });

  return () => {
    if (subscription) {
      ScreenOrientation.removeOrientationChangeListener(subscription);
    }
  };
}, []);

const isLandscape =
  orientation === ScreenOrientation.Orientation.LANDSCAPE_LEFT ||
  orientation === ScreenOrientation.Orientation.LANDSCAPE_RIGHT;

const footerOnLeft =
  orientation === ScreenOrientation.Orientation.LANDSCAPE_LEFT;

const footerOnRight =
  orientation === ScreenOrientation.Orientation.LANDSCAPE_RIGHT;
  const [permission, requestPermission] = useCameraPermissions();

  const [facing, setFacing] = useState('back');
  const [cameraReady, setCameraReady] = useState(false);
  const [isCapturing, setIsCapturing] = useState(false);

  const [currentReference, setCurrentReference] = useState(referenceImage);

  const [editing, setEditing] = useState(false);
  const [opacity, setOpacity] = useState(0.40);
  const [zoomValue, setZoomValue] = useState(1);

  const [cameraFormat, setCameraFormat] = useState('fourThree');
  const [flashMode, setFlashMode] = useState('off');

  // Posição e tamanho da referência
  const translateX = useSharedValue(0);
  const translateY = useSharedValue(0);
  const scale = useSharedValue(1);

  const startX = useSharedValue(0);
  const startY = useSharedValue(0);
  const savedScale = useSharedValue(1);

  function updateZoom(value) {
    const newValue = Math.max(0.3, Math.min(4, value));

    scale.value = newValue;
    setZoomValue(newValue);
  }

  const panGesture = Gesture.Pan()
    .onBegin(() => {
      startX.value = translateX.value;
      startY.value = translateY.value;
    })
    .onUpdate((event) => {
      translateX.value = startX.value + event.translationX;
      translateY.value = startY.value + event.translationY;
    });

  const pinchGesture = Gesture.Pinch()
    .onBegin(() => {
      savedScale.value = scale.value;
    })
    .onUpdate((event) => {
      const newValue = Math.max(
        0.3,
        Math.min(4, savedScale.value * event.scale)
      );

      scale.value = newValue;
      runOnJS(setZoomValue)(newValue);
    });

  const combinedGesture = Gesture.Simultaneous(
    panGesture,
    pinchGesture
  );

  const animatedReferenceStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: translateX.value },
      { translateY: translateY.value },
      { scale: scale.value },
    ],
  }));

  // Formatos adaptados automaticamente à orientação
  const formats = {
    fourThree: isLandscape ? 4 / 3 : 3 / 4,
    sixteenNine: isLandscape ? 16 / 9 : 9 / 16,
    square: 1,
  };

  const ratio = formats[cameraFormat];

  // Área disponível para a referência
    const area = isLandscape
    ? {
        left: editing ? 285 : 125,
        right: footerOnRight ? 125 : 16,
        top: 75,
        bottom: 20,
        }
    : {
        left: 16,
        right: 16,
        top: 95,
        bottom: editing ? 275 : 150,
        };

  const availableWidth = Math.max(
    100,
    width - area.left - area.right
  );

  const availableHeight = Math.max(
    100,
    height - area.top - area.bottom
  );

  const frameWidth = Math.min(
    availableWidth,
    availableHeight * ratio
  );

  const frameHeight = frameWidth / ratio;

  const frameLeft =
    area.left + (availableWidth - frameWidth) / 2;

  const frameTop =
    area.top + (availableHeight - frameHeight) / 2;

  // Edição
  function handleToggleEditing() {
    setEditing((current) => !current);
  }

  function handleConfirmEditing() {
    setEditing(false);
  }

  // Trocar referência
  async function handleChooseReference() {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: false,
        quality: 1,
      });

      if (!result.canceled) {
        setCurrentReference(result.assets[0].uri);

        translateX.value = 0;
        translateY.value = 0;
        scale.value = 1;
        setZoomValue(1);
      }
    } catch (error) {
      Alert.alert(
        'Ops!',
        'Não foi possível escolher a referência.'
      );
    }
  }

  // Flash
  function handleFlash() {
    if (facing === 'front') {
      Alert.alert(
        'Flash indisponível',
        'O flash está disponível somente na câmera traseira.'
      );
      return;
    }

    setFlashMode((current) => {
      if (current === 'off') return 'auto';
      if (current === 'auto') return 'on';
      return 'off';
    });
  }

  const flashLabel = {
    off: 'FLASH OFF',
    auto: 'FLASH AUTO',
    on: 'FLASH ON',
  };

  // Capturar fotografia
  async function handleTakePicture() {
    if (!cameraRef.current || !cameraReady || isCapturing) {
      return;
    }

    try {
      setIsCapturing(true);

      const photo = await cameraRef.current.takePictureAsync({
        quality: 0.95,
        skipProcessing: false,
      });

      if (!photo?.uri) {
        throw new Error('A câmera não retornou uma imagem.');
      }

      const internalUri = await savePhotoLocally(photo.uri);

      await addPhoto(internalUri);

      const autoSave = await getAutoSaveSetting();

      if (autoSave) {
        const permissionResult =
          await MediaLibrary.requestPermissionsAsync(true);

        if (permissionResult.granted) {
          await MediaLibrary.saveToLibraryAsync(internalUri);

          Alert.alert(
            'Foto salva!',
            'Sua fotografia está na POSEL e também na galeria do celular.'
          );
        } else {
          Alert.alert(
            'Foto guardada na POSEL',
            'Não foi possível exportar a foto para a galeria do celular. Verifique a permissão.'
          );
        }
      } else {
        Alert.alert(
          'Foto salva!',
          'Sua fotografia está guardada na galeria da POSEL.'
        );
      }
    } catch (error) {
      console.error('Erro ao fotografar:', error);

      Alert.alert(
        'Não foi possível salvar',
        'Tente tirar a foto novamente.'
      );
    } finally {
      setIsCapturing(false);
    }
  }

  // Alternar câmera
  function handleFlipCamera() {
    if (isCapturing) return;

    setCameraReady(false);

    setFacing((current) =>
      current === 'back' ? 'front' : 'back'
    );
  }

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
          style={styles.permissionButton}
          onPress={requestPermission}
        >
          <Text style={styles.permissionButtonText}>
            PERMITIR CÂMERA
          </Text>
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
        key={facing}
        ref={cameraRef}
        style={StyleSheet.absoluteFill}
        facing={facing}
        flash={facing === 'back' ? flashMode : 'off'}
        active={true}
        onCameraReady={() => setCameraReady(true)}
        onMountError={(event) => {
          console.error('Erro na câmera:', event.message);
          setCameraReady(false);
          Alert.alert('Erro na câmera', event.message);
        }}
      />

      {/* REFERÊNCIA */}
      {currentReference && (
        <View
          style={[
            styles.referenceContainer,
            {
              top: frameTop,
              left: frameLeft,
              width: frameWidth,
              height: frameHeight,
            },
          ]}
        >
          {editing ? (
            <GestureDetector gesture={combinedGesture}>
              <Animated.View
                style={[
                  styles.referenceContent,
                  animatedReferenceStyle,
                ]}
              >
                <Image
                  source={{ uri: currentReference }}
                  style={[
                    styles.referenceImage,
                    { opacity },
                  ]}
                  resizeMode="contain"
                />
              </Animated.View>
            </GestureDetector>
          ) : (
            <Animated.View
              style={[
                styles.referenceContent,
                animatedReferenceStyle,
              ]}
              pointerEvents="none"
            >
              <Image
                source={{ uri: currentReference }}
                style={[
                  styles.referenceImage,
                  { opacity },
                ]}
                resizeMode="contain"
              />
            </Animated.View>
          )}
        </View>
      )}

      {/* MOLDURA SOMENTE DURANTE A EDIÇÃO */}
      {editing && (
        <View
          pointerEvents="none"
          style={[
            styles.frame,
            {
              top: frameTop,
              left: frameLeft,
              width: frameWidth,
              height: frameHeight,
            },
          ]}
        />
      )}

      {/* CABEÇALHO */}
      <View
        style={[
          styles.header,
          isLandscape && styles.headerLandscape,
        ]}
      >
        <TouchableOpacity onPress={onBack}>
          <Text style={styles.headerText}>← VOLTAR</Text>
        </TouchableOpacity>

        <Text style={styles.headerText}>POSEL</Text>

        <TouchableOpacity
          style={[
            styles.editButton,
            editing && styles.editButtonActive,
          ]}
          onPress={handleToggleEditing}
        >
          <Text style={styles.editButtonText}>
            {editing ? 'FECHAR EDIÇÃO' : 'EDITAR REFERÊNCIA'}
          </Text>
        </TouchableOpacity>
      </View>

      {/* FLASH NO TOPO */}
      <TouchableOpacity
        style={[
          styles.flashButton,
          isLandscape && styles.flashButtonLandscape,
        ]}
        onPress={handleFlash}
      >
        <Text style={styles.flashIcon}>
          {flashMode === 'off' ? 'ϟ̸' : 'ϟ'}
        </Text>

        <Text style={styles.flashLabel}>
          {flashLabel[flashMode]}
        </Text>
      </TouchableOpacity>

      {/* PAINEL DE EDIÇÃO */}
      {editing && (
        <View
          style={[
            styles.editPanel,
            isLandscape && styles.editPanelLandscape,
          ]}
        >
          <Text style={styles.panelTitle}>
            AJUSTAR REFERÊNCIA
          </Text>

          <Text style={styles.controlLabel}>
            FORMATO DA CÂMERA
          </Text>

          <View style={styles.formatOptions}>
            {[
              { id: 'fourThree', label: '4:3' },
              { id: 'sixteenNine', label: '16:9' },
              { id: 'square', label: '1:1' },
            ].map((format) => (
              <TouchableOpacity
                key={format.id}
                style={[
                  styles.formatButton,
                  cameraFormat === format.id && styles.formatSelected,
                ]}
                onPress={() => setCameraFormat(format.id)}
              >
                <Text style={styles.formatButtonText}>
                  {format.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* TAMANHO E OPACIDADE LADO A LADO */}
          <View style={styles.slidersRow}>
            <View style={styles.sliderColumn}>
              <Text style={styles.controlLabel}>
                TAMANHO · {Math.round(zoomValue * 100)}%
              </Text>

              <Slider
                style={styles.slider}
                minimumValue={0.3}
                maximumValue={4}
                step={0.05}
                value={zoomValue}
                onValueChange={updateZoom}
                minimumTrackTintColor={COLORS.blue}
                maximumTrackTintColor="#777777"
                thumbTintColor="#FFFFFF"
              />
            </View>

            <View style={styles.sliderColumn}>
              <Text style={styles.controlLabel}>
                OPACIDADE · {Math.round(opacity * 100)}%
              </Text>

              <Slider
                style={styles.slider}
                minimumValue={0.1}
                maximumValue={1}
                step={0.01}
                value={opacity}
                onValueChange={setOpacity}
                minimumTrackTintColor={COLORS.blue}
                maximumTrackTintColor="#777777"
                thumbTintColor="#FFFFFF"
              />
            </View>
          </View>

          <View style={styles.editActions}>
            <TouchableOpacity onPress={handleChooseReference}>
              <Text style={styles.changeReferenceText}>
                TROCAR FOTO
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.confirmButton}
              onPress={handleConfirmEditing}
            >
              <Text style={styles.confirmButtonText}>
                CONFIRMAR
              </Text>
            </TouchableOpacity>
          </View>

          <Text style={styles.gestureHint}>
            ARRASTE PARA POSICIONAR · PINÇA PARA AMPLIAR
          </Text>
        </View>
      )}

    {/* CONTROLES INFERIORES */}
    {!editing && (
    <View style={styles.footer}>

        {/* ATALHOS ACIMA DO BOTÃO */}
        <View style={styles.footerShortcuts}>
        <TouchableOpacity
            style={styles.footerButton}
            onPress={handleChooseReference}
        >
            <Text style={styles.sideIcon}>▧</Text>
            <Text style={styles.sideLabel}>FOTO</Text>
        </TouchableOpacity>

        <TouchableOpacity
            style={styles.footerButton}
            onPress={handleFlash}
        >
            <Text style={styles.sideIcon}>ϟ</Text>
            <Text style={styles.sideLabel}>FLASH</Text>
        </TouchableOpacity>

        <TouchableOpacity
            style={styles.footerButton}
            onPress={onOpenGallery}
        >
            <Text style={styles.sideIcon}>▣</Text>
            <Text style={styles.sideLabel}>GALERIA</Text>
        </TouchableOpacity>
        </View>

        {/* BOTÃO CENTRALIZADO */}
        <TouchableOpacity
        style={[
            styles.shutterOuter,
            (!cameraReady || isCapturing) && styles.disabled,
        ]}
        onPress={handleTakePicture}
        disabled={!cameraReady || isCapturing}
        activeOpacity={0.7}
        >
        {isCapturing ? (
            <ActivityIndicator color={COLORS.ink} />
        ) : (
            <View style={styles.shutterInner} />
        )}
        </TouchableOpacity>

        {/* INVERTER À DIREITA */}
        <TouchableOpacity
        style={styles.flipButton}
        onPress={handleFlipCamera}
        >
        <Text style={styles.sideIcon}>⇄</Text>
        <Text style={styles.sideLabel}>INVERTER</Text>
        </TouchableOpacity>

    </View>
    )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000000',
  },

  referenceContainer: {
    position: 'absolute',
    zIndex: 1,
    overflow: 'visible',
    justifyContent: 'center',
    alignItems: 'center',
  },

  referenceContent: {
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
  },

  referenceImage: {
    width: '100%',
    height: '100%',
  },

  frame: {
    position: 'absolute',
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.9)',
    zIndex: 2,
  },

  header: {
    position: 'absolute',
    top: 48,
    left: 22,
    right: 22,
    zIndex: 5,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },

  headerLandscape: {
    top: 18,
    left: 22,
    right: 120,
  },

  headerText: {
    color: '#FFFFFF',
    fontFamily: 'GeistMono',
    fontSize: 10,
    letterSpacing: 1.5,
  },

  editButton: {
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 20,
    backgroundColor: 'rgba(0,0,0,0.65)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.5)',
  },

  editButtonActive: {
    backgroundColor: COLORS.blue,
    borderColor: COLORS.blue,
  },

  editButtonText: {
    color: '#FFFFFF',
    fontFamily: 'GeistMedium',
    fontSize: 9,
    letterSpacing: 0.8,
  },

  flashButton: {
    position: 'absolute',
    top: 100,
    right: 24,
    zIndex: 7,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: 'rgba(0,0,0,0.65)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.35)',
  },

  flashButtonLandscape: {
    top: 65,
    right: 120,
  },

  flashIcon: {
    color: '#FFFFFF',
    fontSize: 20,
  },

  flashLabel: {
    color: '#FFFFFF',
    fontFamily: 'GeistMono',
    fontSize: 7,
    letterSpacing: 0.7,
    marginTop: 2,
  },

  editPanel: {
    position: 'absolute',
    left: 16,
    right: 16,
    bottom: 16,
    zIndex: 6,
    backgroundColor: 'rgba(20,20,20,0.94)',
    borderRadius: 16,
    padding: 14,
  },

  editPanelLandscape: {
    left: 16,
    right: undefined,
    width: 255,
    bottom: 16,
  },

  panelTitle: {
    color: '#FFFFFF',
    fontFamily: 'GeistMedium',
    fontSize: 11,
    letterSpacing: 1.5,
    marginBottom: 12,
  },

  controlLabel: {
    color: '#FFFFFF',
    fontFamily: 'GeistMono',
    fontSize: 8,
    letterSpacing: 0.6,
  },

  formatOptions: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 8,
  },

  formatButton: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 9,
    borderRadius: 8,
    backgroundColor: 'rgba(255,255,255,0.12)',
    borderWidth: 1,
    borderColor: 'transparent',
  },

  formatSelected: {
    borderColor: COLORS.blue,
    backgroundColor: 'rgba(0,114,168,0.3)',
  },

  formatButtonText: {
    color: '#FFFFFF',
    fontFamily: 'GeistMono',
    fontSize: 11,
  },

  slidersRow: {
    flexDirection: 'row',
    gap: 14,
    marginTop: 16,
  },

  sliderColumn: {
    flex: 1,
    minWidth: 0,
  },

  slider: {
    width: '100%',
    height: 32,
    marginTop: 5,
  },

  editActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 12,
  },

  changeReferenceText: {
    color: '#FFFFFF',
    fontFamily: 'GeistMedium',
    fontSize: 9,
    letterSpacing: 1,
  },

  confirmButton: {
    backgroundColor: COLORS.blue,
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 30,
  },

  confirmButtonText: {
    color: '#FFFFFF',
    fontFamily: 'GeistMedium',
    fontSize: 9,
    letterSpacing: 1,
  },

  gestureHint: {
    color: 'rgba(255,255,255,0.55)',
    fontFamily: 'GeistMono',
    fontSize: 7,
    letterSpacing: 0.4,
    textAlign: 'center',
    marginTop: 10,
  },

    footer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 175,
    backgroundColor: 'rgba(0,0,0,0.85)',
    zIndex: 10,
    alignItems: 'center',
    justifyContent: 'flex-end',
    paddingBottom: 18,
    },

    footerShortcuts: {
    position: 'absolute',
    top: 15,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 38,
    },

    footerButton: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    minWidth: 48,
    },

    flipButton: {
    position: 'absolute',
    right: 22,
    bottom: 35,
    width: 65,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    },

    footerLandscape: {
    top: 0,
    bottom: 0,
    width: 112,
    height: undefined,
    paddingHorizontal: 0,
    paddingVertical: 24,
    flexDirection: 'column',
    justifyContent: 'space-evenly',
    alignItems: 'center',
    },

    footerRight: {
    left: undefined,
    right: 0,
    },

    footerLeft: {
    left: 0,
    right: undefined,
    },

  sideButton: {
    width: 65,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
  },

  sideIcon: {
    color: '#FFFFFF',
    fontSize: 27,
  },

  sideLabel: {
    color: '#FFFFFF',
    fontFamily: 'GeistMono',
    fontSize: 8,
    letterSpacing: 1,
  },

  shutterOuter: {
    width: 76,
    height: 76,
    borderRadius: 38,
    borderWidth: 3,
    borderColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
  },

  shutterInner: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#FFFFFF',
  },

  disabled: {
    opacity: 0.4,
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

  permissionButton: {
    backgroundColor: COLORS.ink,
    paddingHorizontal: 25,
    paddingVertical: 15,
    borderRadius: 40,
  },

  permissionButtonText: {
    color: COLORS.bone,
    fontFamily: 'GeistMedium',
  },

  permissionBack: {
    color: COLORS.ink,
    marginTop: 25,
  },
});
