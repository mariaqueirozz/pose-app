import { useRef, useState, useEffect } from 'react';
import * as ScreenOrientation from 'expo-screen-orientation';
import { Accelerometer } from 'expo-sensors';


import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Image,
  Alert,
  ActivityIndicator,
  useWindowDimensions,
  Platform,
  ScrollView,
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
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { BRAND, COLORS } from '../theme/colors';
import PoseLogo from '../components/PoseLogo';
import CameraIcon from '../components/CameraIcon';
import CameraEditor from '../components/CameraEditor';
import LiveFilter from '../components/LiveFilter';
import DateStampPreview from '../components/DateStampPreview';
import {
  loadStampColor,
  saveStampColor,
  STAMP_COLORS,
} from '../camera/dateStamp';
import { LIVE_FILTER_AVAILABLE } from '../camera/lookShader';
import { CAMERAS, getCamera, temperatureColor } from '../camera/cameras';
import { applyCamera } from '../camera/photoFilter';
import {
  deleteCustomCamera,
  loadCustomCameras,
  saveCustomCamera,
} from '../camera/customCameras';

import {
  addPhoto,
  getAutoSaveSetting,
  getPhotos,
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

// Só é "deitado" no desktop/web; no celular a tela fica travada em pé
const isLandscape = width > height;

// ---------- ROTAÇÃO DOS ÍCONES E DA REFERÊNCIA ----------
const [angle, setAngle] = useState(0);
const [menuOpen, setMenuOpen] = useState(false);
const [showGrid, setShowGrid] = useState(false);

// ---------- DATA E HORA NA FOTO ----------
const [stampColor, setStampColor] = useState(null); // null = desligada

useEffect(() => {
  loadStampColor()
    .then(setStampColor)
    .catch((error) => console.log('Erro ao carregar a data:', error));
}, []);

function changeStamp(color) {
  setStampColor(color);
  saveStampColor(color).catch((error) => {
    console.log('Erro ao salvar a data:', error);
  });
}

// ---------- CÂMERAS (FILTROS) E TEMPERATURA ----------
const [selectedCamera, setSelectedCamera] = useState('original');
const [cameraPickerOpen, setCameraPickerOpen] = useState(false);
const [temperature, setTemperature] = useState(0); // -1 = frio, 1 = quente
const [temperatureOpen, setTemperatureOpen] = useState(false);

// ---------- EXPOSIÇÃO (SOLZINHO) ----------
const [exposure, setExposure] = useState(0); // -1 = escuro, 1 = claro
const [exposureOpen, setExposureOpen] = useState(false);

// Câmeras criadas pela pessoa
const [customCameras, setCustomCameras] = useState([]);
const [editorOpen, setEditorOpen] = useState(false);
const [cameraToEdit, setCameraToEdit] = useState(null); // null = criar nova

useEffect(() => {
  loadCustomCameras()
    .then(setCustomCameras)
    .catch((error) => {
      console.log('Erro ao carregar suas câmeras:', error);
    });
}, []);

function openCameraEditor(camera) {
  if (isCapturing || countdown !== null) return;

  setMenuOpen(false);
  setCameraToEdit(camera);
  setEditorOpen(true);
}

function handleCameraPress(camera) {
  // Tocar de novo em uma câmera criada abre a edição
  if (camera.custom && camera.id === selectedCamera) {
    openCameraEditor(camera);
    return;
  }

  setSelectedCamera(camera.id);
}

async function handleSaveCamera(data) {
  const result = await saveCustomCamera(customCameras, data);

  setCustomCameras(result.cameras);
  setSelectedCamera(result.camera.id);
  setEditorOpen(false);
}

async function handleDeleteCamera(id) {
  const cameras = await deleteCustomCamera(customCameras, id);

  setCustomCameras(cameras);
  setSelectedCamera('original');
  setEditorOpen(false);
}

const activeCamera = getCamera(selectedCamera, customCameras);
const temperatureLayer = temperatureColor(temperature);

// Soma a exposição do solzinho com o visual da câmera escolhida
const activeLook = {
  ...activeCamera.look,
  exposure: Math.max(
    -1.5,
    Math.min(1.5, activeCamera.look.exposure + exposure)
  ),
};

// Usado só na prévia simples, sem filtro ao vivo
const exposureLayer =
  exposure === 0
    ? null
    : exposure > 0
      ? `rgba(255,255,255,${(exposure * 0.35).toFixed(3)})`
      : `rgba(0,0,0,${(-exposure * 0.55).toFixed(3)})`;

// Filtro ao vivo no visor. Se der erro, volta para a prévia simples.
const [liveFailed, setLiveFailed] = useState(false);
const liveAvailable = LIVE_FILTER_AVAILABLE && !liveFailed;
const hasFilter =
  activeCamera.id !== 'original' ||
  temperature !== 0 ||
  temperatureOpen ||
  exposure !== 0 ||
  exposureOpen;

useEffect(() => {
  Accelerometer.setUpdateInterval(300);

  const sub = Accelerometer.addListener(({ x, y }) => {
    // Android usa o sinal contrário ao do iPhone
    const sign = Platform.OS === 'android' ? -1 : 1;

    if (x * sign < -0.7) setAngle(90);
    else if (x * sign > 0.7) setAngle(-90);
    else if (y * sign < -0.7) setAngle(0);
  });

  return () => sub.remove();
}, []);

// Animação suave até o novo ângulo
const [animatedAngle, setAnimatedAngle] = useState(0);
const angleRef = useRef(0);

useEffect(() => {
  const from = angleRef.current;
  const start = Date.now();
  let frame;

  function step() {
    const t = Math.min((Date.now() - start) / 300, 1); // duração em ms
    const eased = 1 - Math.pow(1 - t, 3); // desacelera no final
    const value = from + (angle - from) * eased;

    angleRef.current = value;
    setAnimatedAngle(value);

    if (t < 1) frame = requestAnimationFrame(step);
  }

  frame = requestAnimationFrame(step);

  return () => cancelAnimationFrame(frame);
}, [angle]);

const rotate = { transform: [{ rotate: `${animatedAngle}deg` }] };

  const [permission, requestPermission] = useCameraPermissions();

  const [facing, setFacing] = useState('back');

    // ---------- ZOOM E LENTES DA CÂMERA ----------
  const [availableLenses, setAvailableLenses] = useState([]);
  const [selectedLens, setSelectedLens] = useState(
    'AVCaptureDeviceTypeBuiltInWideAngleCamera'
  );
  const [cameraZoom, setCameraZoom] = useState(0);
  const [zoomOption, setZoomOption] = useState('1x');
  const [cameraReady, setCameraReady] = useState(false);
  const [isCapturing, setIsCapturing] = useState(false);

  const [currentReference, setCurrentReference] = useState(referenceImage);
  const [editing, setEditing] = useState(false);
  const [opacity, setOpacity] = useState(0.40);
  const [zoomValue, setZoomValue] = useState(1);

  const [cameraFormat, setCameraFormat] = useState('fourThree');
  const [flashMode, setFlashMode] = useState('off');

    // ---------- TEMPORIZADOR ----------
  const [timerSeconds, setTimerSeconds] = useState(0); // 0 = desativado
  const [countdown, setCountdown] = useState(null); // null = sem contagem
  const countdownRef = useRef(null);
  const takePictureRef = useRef(null);

  // ---------- MINIATURA DA ÚLTIMA FOTO ----------
  const [lastPhotoUri, setLastPhotoUri] = useState(null);

  // Mantém sempre a versão mais recente da função de captura
  useEffect(() => {
    takePictureRef.current = handleTakePicture;
  });

  // Carrega a última foto salva (mesmo banco usado pela galeria)
  useEffect(() => {
    let active = true;

    async function loadLastPhoto() {
      try {
        const photos = await getPhotos();

        if (active && photos.length > 0) {
          setLastPhotoUri(photos[0].uri);
        }
      } catch (error) {
        console.error('Erro ao carregar a última foto:', error);
      }
    }

    loadLastPhoto();

    return () => {
      active = false;
    };
  }, []);

  // Limpa a contagem se sair da tela
  useEffect(() => {
    return () => {
      if (countdownRef.current) {
        clearInterval(countdownRef.current);
      }
    };
  }, []);

  function clearCountdown() {
    if (countdownRef.current) {
      clearInterval(countdownRef.current);
      countdownRef.current = null;
    }

    setCountdown(null);
  }

  function handleTimer() {
    if (countdown !== null) return;

    setTimerSeconds((current) => {
      if (current === 0) return 3;
      if (current === 3) return 5;
      if (current === 5) return 10;
      return 0;
    });
  }

  function handleShutterPress() {
    // Tocar durante a contagem cancela
    if (countdown !== null) {
      clearCountdown();
      return;
    }

    if (timerSeconds === 0) {
      handleTakePicture();
      return;
    }

    let remaining = timerSeconds;
    setCountdown(remaining);

    countdownRef.current = setInterval(() => {
      remaining -= 1;

      if (remaining <= 0) {
        clearCountdown();
        takePictureRef.current?.();
      } else {
        setCountdown(remaining);
      }
    }, 1000);
  }

  const flashIconName = {
    off: 'flash-off',
    auto: 'flash-auto',
    on: 'flash',
  };

  // ---------- INTERFACE FIXA EM RETRATO ----------
  // Os controles ficam sempre na parte de baixo do celular,
  // e a foto segue a orientação do aparelho.
  useEffect(() => {
    ScreenOrientation.lockAsync(
      ScreenOrientation.OrientationLock.PORTRAIT_UP
    ).catch(() => {});

    return () => {
      ScreenOrientation.unlockAsync().catch(() => {});
    };
  }, []);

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
  const hasUltraWideLens =
    Platform.OS === 'ios' &&
    availableLenses.some(
        (lens) =>
        lens.deviceType ===
        'AVCaptureDeviceTypeBuiltInUltraWideCamera'
    );

  // Área reservada para a referência.
  // Fixa: é a mesma dentro e fora do modo de edição.
  const area = isLandscape
    ? { left: 285, right: 16, top: 62, bottom: 140 }
    : { left: 16, right: 16, top: 108, bottom: 200 };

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

  // Referência gira junto com o celular
  // O tamanho também muda aos poucos, para a imagem não dar um "pulo"
  const turn = Math.min(Math.abs(animatedAngle) / 90, 1);
  const referenceRotation = {
    width: frameWidth + (frameHeight - frameWidth) * turn,
    height: frameHeight + (frameWidth - frameHeight) * turn,
    ...rotate,
  };

  // Edição
  function handleToggleEditing() {
    clearCountdown();
    setMenuOpen(false);
    setCameraPickerOpen(false);
    setTemperatureOpen(false);
    setExposureOpen(false);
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
      const captureDate = new Date();

      const photo = await cameraRef.current.takePictureAsync({
        quality: 1,
        skipProcessing: false,
      });

      if (!photo?.uri) {
        throw new Error('A câmera não retornou uma imagem.');
      }

      let finalUri = photo.uri;

      try {
        finalUri = await applyCamera(
          photo.uri,
          {
            // Com exposição, até a Original precisa passar pelo ajuste
            id: exposure === 0 ? activeCamera.id : 'com-exposicao',
            look: activeLook,
          },
          temperature,
          stampColor ? { color: stampColor, date: captureDate } : null
        );
      } catch (filterError) {
        console.log('Erro ao aplicar a câmera:', filterError);

        Alert.alert(
          'Foto salva sem o filtro',
          'Não foi possível aplicar o visual desta câmera.'
        );
      }

      const internalUri = await savePhotoLocally(finalUri);

      await addPhoto(internalUri);
      setLastPhotoUri(internalUri);

      const autoSave = await getAutoSaveSetting();

      if (autoSave) {
        const permissionResult =
          await MediaLibrary.requestPermissionsAsync(true);

        if (permissionResult.granted) {
          await MediaLibrary.saveToLibraryAsync(internalUri);
        } else {
          Alert.alert(
            'Foto guardada na POSE',
            'Não foi possível exportar a foto para a galeria do celular. Verifique a permissão.'
          );
        }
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
    if (isCapturing || countdown !== null) return;

    setCameraReady(false);
    setZoomOption('1x');
    setCameraZoom(0);
    setSelectedLens('AVCaptureDeviceTypeBuiltInWideAngleCamera');

    setFacing((current) =>
      current === 'back' ? 'front' : 'back'
    );
  }

  async function handleCameraReady() {
    setCameraReady(true);

    if (Platform.OS !== 'ios') return;

    try {
      const lenses = await cameraRef.current?.getAvailableLensesAsync();
      setAvailableLenses(lenses || []);
    } catch (error) {
      console.log('Erro ao detectar lentes:', error);
    }
  }

  function handleAvailableLensesChanged(event) {
    setAvailableLenses(event?.lenses || []);
  }

  function handleSelectZoom(option) {
    setZoomOption(option);

    if (Platform.OS === 'ios') {
      setSelectedLens(
        option === '0.5x'
          ? 'AVCaptureDeviceTypeBuiltInUltraWideCamera'
          : 'AVCaptureDeviceTypeBuiltInWideAngleCamera'
      );
    }

    // Ajuste fino do 2x: compare com a câmera do celular
    const zoom2x = Platform.OS === 'ios' ? 0.14 : 0.25;
    setCameraZoom(option === '2x' ? zoom2x : 0);
  }

  if (!permission) {
    return <View style={styles.container} />;
  }

  if (!permission.granted) {
    return (
      <View style={styles.permissionContainer}>
        <Text style={styles.permissionTitle}>Camera access</Text>

        <Text style={styles.permissionText}>
          A POSE precisa acessar sua câmera.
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
        style={{
          position: 'absolute',
          top: frameTop,
          left: frameLeft,
          width: frameWidth,
          height: frameHeight,
          borderRadius: 24,
          overflow: 'hidden',
        }}
        facing={facing}
        selectedLens={
            Platform.OS === 'ios' && facing === 'back'
            ? selectedLens
            : undefined
        }
        zoom={cameraZoom}
        flash={facing === 'back' ? flashMode : 'off'}
        active={true}
        mirror={facing === 'front'}
        responsiveOrientationWhenOrientationLocked
        onAvailableLensesChanged={handleAvailableLensesChanged}
        onCameraReady={handleCameraReady}
        onMountError={(event) => {
          console.error('Erro na câmera:', event.message);
          setCameraReady(false);
          Alert.alert('Erro na câmera', event.message);
        }}
      />

      {/* FILTRO AO VIVO NO VISOR */}
      {liveAvailable && cameraReady && hasFilter && !editorOpen && (
        <LiveFilter
          key={`filtro-${facing}`}
          cameraRef={cameraRef}
          look={activeLook}
          temperature={temperature}
          mirror={facing === 'front'}
          style={{
            position: 'absolute',
            top: frameTop,
            left: frameLeft,
            width: frameWidth,
            height: frameHeight,
            borderRadius: 24,
          }}
          onError={() => setLiveFailed(true)}
        />
      )}

      {/* PRÉVIA SIMPLES, QUANDO NÃO HÁ FILTRO AO VIVO */}
      {!liveAvailable && [activeCamera.preview, temperatureLayer, exposureLayer].map((color, index) =>
        color ? (
          <View
            key={index}
            pointerEvents="none"
            style={{
              position: 'absolute',
              top: frameTop,
              left: frameLeft,
              width: frameWidth,
              height: frameHeight,
              borderRadius: 24,
              backgroundColor: color,
            }}
          />
        ) : null
      )}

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
                    referenceRotation,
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
                  referenceRotation,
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

      {/* GRADE */}
      {showGrid && (
        <View
          pointerEvents="none"
          style={[styles.grid, { top: frameTop, left: frameLeft, width: frameWidth, height: frameHeight }]}
        >
          {['33.33%', '66.66%'].map((pos) => (
            <View key={`v${pos}`} style={[styles.gridLine, { left: pos, top: 0, bottom: 0, width: 1 }]} />
          ))}
          {['33.33%', '66.66%'].map((pos) => (
            <View key={`h${pos}`} style={[styles.gridLine, { top: pos, left: 0, right: 0, height: 1 }]} />
          ))}
        </View>
      )}

      {/* DATA E HORA NO VISOR */}
      {stampColor && !editing && !editorOpen && !cameraPickerOpen && (
        <DateStampPreview
          width={frameWidth}
          height={frameHeight}
          angle={angle}
          color={stampColor}
          style={{
            position: 'absolute',
            top: frameTop,
            left: frameLeft,
            zIndex: 2,
          }}
        />
      )}

      {/* TOCAR FORA FECHA O MENU DOS 3 PONTINHOS */}
      {menuOpen && !editing && (
        <TouchableOpacity
          style={styles.menuBackdrop}
          activeOpacity={1}
          onPress={() => setMenuOpen(false)}
          accessibilityLabel="Fechar menu"
        />
      )}

      {/* BOTÃO DOS 3 PONTINHOS, DENTRO DO QUADRO */}
      {!editing && (
        <TouchableOpacity
          style={[styles.menuButton, { top: frameTop + 6, right: frameLeft + 8 }]}
          onPress={() => setMenuOpen((open) => !open)}
          accessibilityLabel="Mais opções"
        >
          <MaterialCommunityIcons name="dots-horizontal" size={28} color="#FFFFFF" style={rotate} />
        </TouchableOpacity>
      )}

      {/* MENU DOS 3 PONTINHOS */}
      {menuOpen && !editing && (
        <View style={[styles.menu, { top: frameTop + 56, right: frameLeft + 12 }]}>
          <TouchableOpacity style={styles.menuItem} onPress={() => setShowGrid((v) => !v)}>
            <MaterialCommunityIcons name={showGrid ? 'grid' : 'grid-off'} size={24} color={showGrid ? BRAND.cream : '#FFFFFF'} style={rotate} />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.menuItem}
            onPress={() => changeStamp(stampColor ? null : STAMP_COLORS[0])}
            accessibilityLabel="Data e hora na foto"
          >
            <MaterialCommunityIcons
              name="calendar-clock"
              size={24}
              color={stampColor || '#FFFFFF'}
              style={rotate}
            />
          </TouchableOpacity>

          {/* CORES DA DATA */}
          {stampColor && STAMP_COLORS.map((color) => (
            <TouchableOpacity
              key={color}
              style={styles.stampOption}
              onPress={() => changeStamp(color)}
              accessibilityLabel={`Cor da data ${color}`}
            >
              <View
                style={[
                  styles.stampColor,
                  { backgroundColor: color },
                  color === stampColor && styles.stampColorSelected,
                ]}
              />
            </TouchableOpacity>
          ))}
        </View>
      )}

      {/* CABEÇALHO */}
      <View
        style={[
          styles.header,
          isLandscape && styles.headerLandscape,
        ]}
      >
        <TouchableOpacity onPress={onBack}>
          <View style={styles.headerBack}>
            <MaterialCommunityIcons
              name="chevron-left"
              style={rotate}
              size={18}
              color="#FFFFFF"
            />
            <Text style={styles.headerText}>VOLTAR</Text>
          </View>
        </TouchableOpacity>

        <View pointerEvents="none" style={styles.headerTitle}>
          <PoseLogo width={92} color={BRAND.cream} />
        </View>

        {editing ? (
          <TouchableOpacity
            style={[styles.editButton, styles.editButtonActive]}
            onPress={handleToggleEditing}
          >
            <Text style={styles.editButtonText}>FECHAR EDIÇÃO</Text>
          </TouchableOpacity>
        ) : (
          <View style={styles.headerSpacer} />
        )}
      </View>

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
                minimumTrackTintColor={BRAND.cream}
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
                minimumTrackTintColor={BRAND.cream}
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

    {/* SELETOR DE ZOOM DA CÂMERA TRASEIRA */}
        {!editing && !cameraPickerOpen && facing === 'back' && (
        <View style={[styles.zoomSelector, { bottom: height - frameTop - frameHeight + 14 }]}>
            {hasUltraWideLens && (
            <TouchableOpacity
                style={[
                styles.zoomButton, rotate,
                zoomOption === '0.5x' && styles.zoomButtonSelected,
                ]}
                onPress={() => handleSelectZoom('0.5x')}
            >
                <Text
                style={[
                    styles.zoomText,
                    zoomOption === '0.5x' && styles.zoomTextSelected,
                ]}
                >
                0.5x
                </Text>
            </TouchableOpacity>
            )}

            <TouchableOpacity
            style={[
                styles.zoomButton, rotate,
                zoomOption === '1x' && styles.zoomButtonSelected,
            ]}
            onPress={() => handleSelectZoom('1x')}
            >
            <Text
                style={[
                styles.zoomText,
                zoomOption === '1x' && styles.zoomTextSelected,
                ]}
            >
                1x
            </Text>
            </TouchableOpacity>

            <TouchableOpacity
            style={[
                styles.zoomButton, rotate,
                zoomOption === '2x' && styles.zoomButtonSelected,
            ]}
            onPress={() => handleSelectZoom('2x')}
            >
            <Text
                style={[
                styles.zoomText,
                zoomOption === '2x' && styles.zoomTextSelected,
                ]}
            >
                2x
            </Text>
            </TouchableOpacity>
        </View>
        )}


    {/* BOTÃO DE TEMPERATURA */}
    {!editing && !cameraPickerOpen && (
      <TouchableOpacity
        style={[
          styles.temperatureButton,
          rotate,
          (temperatureOpen || temperature !== 0) && styles.zoomButtonSelected,
          {
            left: frameLeft + 14,
            bottom: height - frameTop - frameHeight + 14,
          },
        ]}
        onPress={() => {
          setExposureOpen(false);
          setTemperatureOpen((open) => !open);
        }}
        accessibilityLabel="Temperatura"
      >
        <MaterialCommunityIcons
          name="thermometer"
          size={22}
          color={
            temperatureOpen || temperature !== 0 ? '#000000' : '#FFFFFF'
          }
        />
      </TouchableOpacity>
    )}

    {/* CONTROLE DE TEMPERATURA */}
    {!editing && !cameraPickerOpen && temperatureOpen && (
      <View
        style={[
          styles.temperaturePanel,
          {
            left: frameLeft + 14,
            width: frameWidth - 28,
            bottom: height - frameTop - frameHeight + 66,
          },
        ]}
      >
        <MaterialCommunityIcons name="snowflake" size={18} color="#7DB5FF" />

        <Slider
          style={styles.temperatureSlider}
          minimumValue={0}
          maximumValue={200}
          step={5}
          value={Math.round(temperature * 100) + 100}
          onValueChange={(value) => setTemperature((value - 100) / 100)}
          minimumTrackTintColor="#7DB5FF"
          maximumTrackTintColor="#FFB35C"
          thumbTintColor="#FFFFFF"
        />

        <MaterialCommunityIcons name="white-balance-sunny" size={18} color="#FFB35C" />

        <TouchableOpacity
          style={styles.temperatureReset}
          onPress={() => setTemperature(0)}
          accessibilityLabel="Zerar temperatura"
        >
          <Text style={styles.temperatureValue}>
            {temperature > 0 ? '+' : ''}{Math.round(temperature * 100)}
          </Text>
        </TouchableOpacity>
      </View>
    )}

    {/* BOTÃO DE EXPOSIÇÃO */}
    {!editing && !cameraPickerOpen && (
      <TouchableOpacity
        style={[
          styles.temperatureButton,
          rotate,
          (exposureOpen || exposure !== 0) && styles.zoomButtonSelected,
          {
            left: frameLeft + frameWidth - 56,
            bottom: height - frameTop - frameHeight + 14,
          },
        ]}
        onPress={() => {
          setTemperatureOpen(false);
          setExposureOpen((open) => !open);
        }}
        accessibilityLabel="Exposição"
      >
        <MaterialCommunityIcons
          name="white-balance-sunny"
          size={22}
          color={exposureOpen || exposure !== 0 ? '#000000' : '#FFFFFF'}
        />
      </TouchableOpacity>
    )}

    {/* CONTROLE DE EXPOSIÇÃO */}
    {!editing && !cameraPickerOpen && exposureOpen && (
      <View
        style={[
          styles.temperaturePanel,
          {
            left: frameLeft + 14,
            width: frameWidth - 28,
            bottom: height - frameTop - frameHeight + 66,
          },
        ]}
      >
        <MaterialCommunityIcons name="brightness-4" size={18} color="#A9A7A2" />

        <Slider
          style={styles.temperatureSlider}
          minimumValue={1}
          maximumValue={201}
          step={5}
          value={Math.round(exposure * 100) + 101}
          onValueChange={(value) => setExposure((value - 101) / 100)}
          minimumTrackTintColor="#FFFFFF"
          maximumTrackTintColor="#777777"
          thumbTintColor="#FFFFFF"
        />

        <MaterialCommunityIcons name="white-balance-sunny" size={18} color="#FFFFFF" />

        <TouchableOpacity
          style={styles.temperatureReset}
          onPress={() => setExposure(0)}
          accessibilityLabel="Zerar exposição"
        >
          <Text style={styles.temperatureValue}>
            {exposure > 0 ? '+' : ''}{Math.round(exposure * 100)}
          </Text>
        </TouchableOpacity>
      </View>
    )}

    {/* ESCOLHA DE CÂMERA */}
    {!editing && cameraPickerOpen && (
      <View style={styles.cameraPicker}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.cameraPickerContent}
        >
          {[...CAMERAS, ...customCameras].map((camera) => {
            const selected = camera.id === selectedCamera;

            return (
              <TouchableOpacity
                key={camera.id}
                style={[
                  styles.cameraOption,
                  selected && styles.cameraOptionSelected,
                ]}
                onPress={() => handleCameraPress(camera)}
                accessibilityLabel={`Câmera ${camera.name}`}
              >
                <CameraIcon camera={camera} size={50} />
                <Text style={styles.cameraName} numberOfLines={1}>
                  {camera.name}
                </Text>

                {camera.custom && selected && (
                  <View style={styles.editBadge}>
                    <MaterialCommunityIcons name="pencil" size={13} color="#000000" />
                  </View>
                )}
              </TouchableOpacity>
            );
          })}

          {/* CRIAR UMA CÂMERA NOVA */}
          <TouchableOpacity
            style={styles.cameraOption}
            onPress={() => openCameraEditor(null)}
            accessibilityLabel="Criar câmera"
          >
            <View style={styles.createCamera}>
              <MaterialCommunityIcons name="plus" size={26} color="#FFFFFF" />
            </View>
            <Text style={styles.cameraName}>Criar câmera</Text>
          </TouchableOpacity>
        </ScrollView>
      </View>
    )}

    {/* CRIAR OU EDITAR CÂMERA */}
    {editorOpen && (
      <CameraEditor
        camera={cameraToEdit}
        suggestedName={`Minha ${customCameras.length + 1}`}
        photoUri={lastPhotoUri}
        liveAvailable={liveAvailable && cameraReady}
        cameraRef={cameraRef}
        mirror={facing === 'front'}
        onLiveError={() => setLiveFailed(true)}
        onCancel={() => setEditorOpen(false)}
        onSave={handleSaveCamera}
        onDelete={handleDeleteCamera}
      />
    )}

    {/* CONTAGEM REGRESSIVA DO TEMPORIZADOR */}
    {countdown !== null && (
      <View pointerEvents="none" style={styles.countdownOverlay}>
        <Text style={[styles.countdownText, rotate]}>{countdown}</Text>
      </View>
    )}

    {/* CONTROLES INFERIORES */}
    {!editing && (
      <View style={styles.footer}>

        {/* FILEIRA DE FERRAMENTAS */}
        <View style={styles.toolsRow}>
          <TouchableOpacity
            style={[styles.toolButton, rotate]}
            onPress={handleChooseReference}
            accessibilityLabel="Trocar foto de referência"
          >
            <MaterialCommunityIcons name="image-plus" size={27} color="#FFFFFF" />
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.toolButton, rotate]}
            onPress={handleToggleEditing}
            accessibilityLabel="Ajustar referência"
          >
            <MaterialCommunityIcons name="layers-outline" size={27} color="#FFFFFF" />
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.toolButton, rotate]}
            onPress={handleTimer}
            accessibilityLabel="Temporizador"
          >
            {timerSeconds > 0 ? (
              <Text style={styles.timerValue}>{timerSeconds}s</Text>
            ) : (
              <MaterialCommunityIcons name="timer-outline" size={27} color="#FFFFFF" />
            )}
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.toolButton, rotate]}
            onPress={handleFlash}
            accessibilityLabel="Flash"
          >
            <MaterialCommunityIcons
              name={facing === 'front' ? 'flash-off' : flashIconName[flashMode]}
              size={27}
              color={
                facing === 'back' && flashMode !== 'off'
                  ? BRAND.cream
                  : '#FFFFFF'
              }
            />
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.toolButton, rotate]}
            onPress={handleFlipCamera}
            accessibilityLabel="Inverter câmera"
          >
            <MaterialCommunityIcons name="camera-flip-outline" size={27} color="#FFFFFF" />
          </TouchableOpacity>
        </View>

        {/* LINHA PRINCIPAL: MINIATURA · DISPARO · CÂMERA */}
        <View style={styles.controlsRow}>
          <View style={[styles.controlsSide, styles.controlsSideLeft]}>
            <TouchableOpacity
              style={[styles.thumbButton, rotate]}
              onPress={onOpenGallery}
              accessibilityLabel="Abrir galeria"
            >
              {lastPhotoUri ? (
                <Image
                  source={{ uri: lastPhotoUri }}
                  style={styles.thumbImage}
                  onError={() => setLastPhotoUri(null)}
                />
              ) : (
                <MaterialCommunityIcons name="image-outline" size={24} color="#FFFFFF" />
              )}
            </TouchableOpacity>
          </View>

          <TouchableOpacity
            style={[
              styles.shutterOuter,
              (!cameraReady || isCapturing) && styles.disabled,
            ]}
            onPress={handleShutterPress}
            disabled={!cameraReady || isCapturing}
            activeOpacity={0.7}
            accessibilityLabel="Tirar foto"
          >
            {isCapturing ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : countdown !== null ? (
              <View style={styles.shutterCancel} />
            ) : (
              <View style={styles.shutterInner} />
            )}
          </TouchableOpacity>

          <View style={[styles.controlsSide, styles.controlsSideRight]}>
            <TouchableOpacity
              style={[styles.cameraButton, rotate]}
              onPress={() => setCameraPickerOpen((open) => !open)}
              disabled={isCapturing}
              accessibilityLabel="Escolher câmera"
            >
              <CameraIcon camera={activeCamera} size={54} />
            </TouchableOpacity>
          </View>
        </View>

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
    borderRadius: 24,
    position: 'absolute',
    zIndex: 1,
    overflow: 'hidden',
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
    borderRadius: 24,
    position: 'absolute',
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.9)',
    zIndex: 2,
  },

    header: {
    position: 'absolute',
    top: 56,
    left: 22,
    right: 22,
    zIndex: 5,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    minHeight: 48,
    },

    headerLandscape: {
    top: 28,
    left: 22,
    right: 120,
    minHeight: 48,
    },

    headerText: {
    color: '#FFFFFF',
    fontFamily: 'GeistMono',
    fontSize: 12,
    letterSpacing: 1.7,
    },

    headerTitle: {
        position: 'absolute',
        left: 0,
        right: 0,
        alignItems: 'center',
        zIndex: -1,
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
    backgroundColor: BRAND.cream,
    borderColor: BRAND.cream,
  },

  editButtonText: {
    color: BRAND.ink,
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
    borderColor: BRAND.cream,
    backgroundColor: 'rgba(245,240,234,0.2)',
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
    backgroundColor: BRAND.cream,
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 30,
  },

  confirmButtonText: {
    color: BRAND.ink,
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
    height: 184,
    backgroundColor: '#000000',
    zIndex: 10,
    justifyContent: 'center',
    gap: 22,
    paddingBottom: 8,
    },

    toolsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    paddingHorizontal: 12,
    },

    toolButton: {
    width: 52,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    },

    timerValue: {
    color: BRAND.cream,
    fontFamily: 'GeistMedium',
    fontSize: 16,
    },

    controlsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 28,
    },

    controlsSide: {
    width: 64,
    height: 64,
    justifyContent: 'center',
    },

    controlsSideLeft: {
    alignItems: 'flex-start',
    },

    controlsSideRight: {
    alignItems: 'flex-end',
    },

    thumbButton: {
    width: 52,
    height: 52,
    borderRadius: 14,
    overflow: 'hidden',
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.85)',
    backgroundColor: 'rgba(255,255,255,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
    },

    thumbImage: {
    width: '100%',
    height: '100%',
    },

    cameraButton: {
    width: 60,
    height: 60,
    alignItems: 'center',
    justifyContent: 'center',
    },

    cameraPicker: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 184,
    zIndex: 9,
    backgroundColor: 'rgba(0,0,0,0.92)',
    paddingVertical: 12,
    },

    cameraPickerContent: {
    paddingHorizontal: 14,
    gap: 8,
    },

    cameraOption: {
    width: 86,
    alignItems: 'center',
    gap: 9,
    paddingVertical: 11,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: 'transparent',
    },

    cameraOptionSelected: {
    borderColor: BRAND.cream,
    backgroundColor: 'rgba(245,240,234,0.12)',
    },

    editBadge: {
    position: 'absolute',
    top: 5,
    right: 5,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: BRAND.cream,
    alignItems: 'center',
    justifyContent: 'center',
    },

    createCamera: {
    width: 60,
    height: 48,
    borderRadius: 12,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: 'rgba(255,255,255,0.6)',
    alignItems: 'center',
    justifyContent: 'center',
    },

    cameraName: {
    color: '#FFFFFF',
    fontFamily: 'GeistMedium',
    fontSize: 11,
    },

    temperatureButton: {
    position: 'absolute',
    zIndex: 8,
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: 'rgba(0,0,0,0.55)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.25)',
    alignItems: 'center',
    justifyContent: 'center',
    },

    temperaturePanel: {
    position: 'absolute',
    zIndex: 8,
    height: 48,
    borderRadius: 24,
    paddingLeft: 14,
    paddingRight: 6,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(0,0,0,0.65)',
    },

    temperatureSlider: {
    flex: 1,
    height: 40,
    },

    temperatureReset: {
    width: 46,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    },

    temperatureValue: {
    color: '#FFFFFF',
    fontFamily: 'GeistMono',
    fontSize: 12,
    },

    shutterCancel: {
    width: 26,
    height: 26,
    borderRadius: 6,
    backgroundColor: BRAND.cream,
    },

    headerBack: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    minWidth: 105,
    minHeight: 48,
    paddingHorizontal: 8,
    justifyContent: 'flex-start',
    },

    headerSpacer: {
    width: 56,
    },

    countdownOverlay: {
    ...StyleSheet.absoluteFill,
    zIndex: 9,
    alignItems: 'center',
    justifyContent: 'center',
    },

    countdownText: {
    color: '#FFFFFF',
    fontFamily: 'InstrumentSerif',
    fontSize: 140,
    textShadowColor: 'rgba(0,0,0,0.5)',
    textShadowRadius: 14,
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

    zoomSelector: {
    position: 'absolute',
    bottom: 205,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    zIndex: 8,
  },

  zoomButton: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: 'rgba(0,0,0,0.55)',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.25)',
  },

  zoomButtonSelected: {
    backgroundColor: 'rgba(255,255,255,0.95)',
    borderColor: '#FFFFFF',
  },

  zoomText: {
    color: '#FFFFFF',
    fontFamily: 'GeistMedium',
    fontSize: 12,
  },

  zoomTextSelected: {
    color: '#000000',
  },

  menuButton: { position: 'absolute', zIndex: 11, width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  menu: {
    position: 'absolute',
    top: 120,
    right: 22,
    zIndex: 11,
    backgroundColor: 'rgba(20,20,20,0.94)',
    borderRadius: 14,
    padding: 6,
  },
  stampOption: { height: 36, alignItems: 'center', justifyContent: 'center' },
  stampColor: { width: 20, height: 20, borderRadius: 10, opacity: 0.55 },
  stampColorSelected: { opacity: 1, borderWidth: 2.5, borderColor: '#FFFFFF', width: 26, height: 26, borderRadius: 13 },
  menuBackdrop: { ...StyleSheet.absoluteFill, zIndex: 11 },
  menuItem: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 10 },
  menuText: { color: '#FFFFFF', fontFamily: 'GeistMono', fontSize: 11 },
  grid: { position: 'absolute', zIndex: 2 },
  gridLine: { position: 'absolute', backgroundColor: 'rgba(255,255,255,0.5)' },
});