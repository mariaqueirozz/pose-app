import { useEffect, useMemo, useState } from 'react';

import {
  ActivityIndicator,
  Alert,
  Keyboard,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';

import Slider from '@react-native-community/slider';
import { Canvas, Picture } from '@shopify/react-native-skia';
import * as ImagePicker from 'expo-image-picker';
import { MaterialCommunityIcons } from '@expo/vector-icons';

import { BRAND } from '../theme/colors';
import { createPreview, loadPreviewImage } from '../camera/photoFilter';
import {
  ADJUSTMENTS,
  CAMERA_COLORS,
  EMPTY_SETTINGS,
  MAX_NAME_LENGTH,
  settingsToLook,
} from '../camera/customCameras';

import CameraIcon from './CameraIcon';
import LiveFilter from './LiveFilter';

// Tela de criar ou editar uma câmera.
// camera = null cria uma nova.
export default function CameraEditor({
  camera,
  suggestedName,
  photoUri,
  liveAvailable,
  cameraRef,
  mirror,
  onLiveError,
  onCancel,
  onSave,
  onDelete,
}) {
  const [name, setName] = useState(camera?.name || suggestedName);
  const [color, setColor] = useState(camera?.color || CAMERA_COLORS[1]);
  const [settings, setSettings] = useState({
    ...EMPTY_SETTINGS,
    ...camera?.settings,
  });
  const [activeId, setActiveId] = useState(ADJUSTMENTS[0].id);
  const [saving, setSaving] = useState(false);

  // 'live' = câmera ao vivo, 'photo' = foto da galeria
  const [source, setSource] = useState(liveAvailable ? 'live' : 'photo');
  const live = source === 'live' && liveAvailable;

  const [samplePhoto, setSamplePhoto] = useState(
    liveAvailable ? null : photoUri
  );
  const [image, setImage] = useState(null);
  const [loadingImage, setLoadingImage] = useState(false);
  const [showOriginal, setShowOriginal] = useState(false);
  const [area, setArea] = useState({ width: 0, height: 0 });

  const active = ADJUSTMENTS.find((item) => item.id === activeId);

  // Abre a foto usada de exemplo
  useEffect(() => {
    let mounted = true;

    async function load() {
      if (!samplePhoto) return;

      setLoadingImage(true);

      try {
        const loaded = await loadPreviewImage(samplePhoto);
        if (mounted) setImage(loaded);
      } catch (error) {
        console.log('Erro ao abrir a foto de exemplo:', error);
        if (mounted) setImage(null);
      } finally {
        if (mounted) setLoadingImage(false);
      }
    }

    load();

    return () => {
      mounted = false;
    };
  }, [samplePhoto]);

  // Segurar o dedo na imagem mostra sem os ajustes
  const look = useMemo(
    () => settingsToLook(showOriginal ? EMPTY_SETTINGS : settings),
    [settings, showOriginal]
  );

  // Refaz a prévia da foto sempre que um ajuste muda
  const preview = useMemo(() => {
    if (live || !image || !area.width || !area.height) return null;

    return createPreview(
      image,
      look,
      area.width,
      area.height
    );
  }, [live, image, look, area.width, area.height]);

  function changeSetting(value) {
    setSettings((current) => ({ ...current, [activeId]: value }));
  }

  async function choosePhoto() {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: false,
        quality: 1,
      });

      if (!result.canceled) {
        setSamplePhoto(result.assets[0].uri);
        setSource('photo');
      }
    } catch (error) {
      Alert.alert('Ops!', 'Não foi possível abrir essa foto.');
    }
  }

  async function handleSave() {
    const cleanName = name.trim();

    if (!cleanName) {
      Alert.alert('Falta o nome', 'Dê um nome para a sua câmera.');
      return;
    }

    Keyboard.dismiss();
    setSaving(true);

    try {
      await onSave({ id: camera?.id, name: cleanName, color, settings });
    } catch (error) {
      console.log('Erro ao salvar câmera:', error);
      Alert.alert('Ops!', 'Não foi possível salvar sua câmera.');
      setSaving(false);
    }
  }

  function confirmDelete() {
    Alert.alert(
      'Apagar câmera',
      `Quer mesmo apagar a câmera ${camera.name}? As fotos tiradas com ela continuam salvas.`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Apagar',
          style: 'destructive',
          onPress: async () => {
            try {
              await onDelete(camera.id);
            } catch (error) {
              Alert.alert('Ops!', 'Não foi possível apagar a câmera.');
            }
          },
        },
      ]
    );
  }

  // O slider nunca usa 0, porque ele trata 0 como vazio
  const sliderValue = settings[activeId] - active.min + 1;

  return (
    <View style={styles.container}>
      {/* CABEÇALHO */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.headerButton} onPress={onCancel}>
          <Text style={styles.headerText}>CANCELAR</Text>
        </TouchableOpacity>

        <Text style={styles.title}>
          {camera ? 'Editar câmera' : 'Criar câmera'}
        </Text>

        <TouchableOpacity
          style={[styles.headerButton, styles.headerButtonRight]}
          onPress={handleSave}
          disabled={saving}
        >
          <Text style={[styles.headerText, styles.saveText]}>SALVAR</Text>
        </TouchableOpacity>
      </View>

      {/* DESENHO E NOME */}
      <View style={styles.identity}>
        <CameraIcon camera={{ color }} size={54} />

        <TextInput
          style={styles.nameInput}
          value={name}
          onChangeText={setName}
          maxLength={MAX_NAME_LENGTH}
          placeholder="Nome da câmera"
          placeholderTextColor={BRAND.gray}
          returnKeyType="done"
          selectTextOnFocus
          accessibilityLabel="Nome da câmera"
        />

        {camera && (
          <TouchableOpacity
            style={styles.deleteButton}
            onPress={confirmDelete}
            accessibilityLabel="Apagar câmera"
          >
            <MaterialCommunityIcons
              name="trash-can-outline"
              size={24}
              color="#E58A7F"
            />
          </TouchableOpacity>
        )}
      </View>

      {/* COR DA CÂMERA */}
      <View>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.colors}
        >
          {CAMERA_COLORS.map((option) => (
            <TouchableOpacity
              key={option}
              style={[
                styles.colorRing,
                option === color && styles.colorRingSelected,
              ]}
              onPress={() => setColor(option)}
              accessibilityLabel={`Cor ${option}`}
            >
              <View style={[styles.color, { backgroundColor: option }]} />
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {/* PRÉVIA */}
      <View
        style={styles.preview}
        onLayout={({ nativeEvent }) =>
          setArea({
            width: nativeEvent.layout.width,
            height: nativeEvent.layout.height,
          })
        }
      >
        {live ? (
          <>
            <ActivityIndicator color="#FFFFFF" />
            <LiveFilter
              cameraRef={cameraRef}
              look={look}
              mirror={mirror}
              style={StyleSheet.absoluteFill}
              onError={onLiveError}
            />
          </>
        ) : loadingImage ? (
          <ActivityIndicator color="#FFFFFF" />
        ) : preview ? (
          <Canvas style={StyleSheet.absoluteFill}>
            <Picture picture={preview} />
          </Canvas>
        ) : null}

        {live || preview ? (
          <>
            <TouchableOpacity
              style={StyleSheet.absoluteFill}
              activeOpacity={1}
              onPressIn={() => {
                Keyboard.dismiss();
                setShowOriginal(true);
              }}
              onPressOut={() => setShowOriginal(false)}
              accessibilityLabel="Segure para ver sem os ajustes"
            />

            <TouchableOpacity
              style={styles.changePhoto}
              onPress={choosePhoto}
              accessibilityLabel="Usar foto da galeria"
            >
              <MaterialCommunityIcons name="image-plus" size={20} color="#FFFFFF" />
            </TouchableOpacity>

            {!live && liveAvailable && (
              <TouchableOpacity
                style={[styles.changePhoto, styles.backToLive]}
                onPress={() => setSource('live')}
                accessibilityLabel="Voltar para a câmera ao vivo"
              >
                <MaterialCommunityIcons name="camera-outline" size={21} color="#FFFFFF" />
              </TouchableOpacity>
            )}
          </>
        ) : loadingImage ? null : (
          <TouchableOpacity style={styles.emptyPreview} onPress={choosePhoto}>
            <MaterialCommunityIcons name="image-plus" size={34} color="#FFFFFF" />
            <Text style={styles.emptyText}>
              Escolha uma foto para ver os ajustes
            </Text>
          </TouchableOpacity>
        )}
      </View>

      {/* AJUSTE ESCOLHIDO */}
      <TouchableOpacity
        style={styles.valueRow}
        onPress={() => changeSetting(0)}
        accessibilityLabel={`Zerar ${active.label}`}
      >
        <Text style={styles.valueLabel}>{active.label}</Text>
        <Text style={styles.value}>
          {settings[activeId] > 0 ? '+' : ''}
          {settings[activeId]}
        </Text>
      </TouchableOpacity>

      <Slider
        key={activeId}
        style={styles.slider}
        minimumValue={1}
        maximumValue={active.max - active.min + 1}
        step={1}
        value={sliderValue}
        onValueChange={(value) =>
          changeSetting(Math.round(value) + active.min - 1)
        }
        minimumTrackTintColor={BRAND.cream}
        maximumTrackTintColor="#555555"
        thumbTintColor="#FFFFFF"
      />

      {/* LISTA DE AJUSTES */}
      <View>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.adjustments}
        >
          {ADJUSTMENTS.map((item) => {
            const selected = item.id === activeId;
            const changed = settings[item.id] !== 0;

            return (
              <TouchableOpacity
                key={item.id}
                style={styles.adjustment}
                onPress={() => setActiveId(item.id)}
                accessibilityLabel={item.label}
              >
                <View
                  style={[
                    styles.adjustmentIcon,
                    changed && styles.adjustmentChanged,
                    selected && styles.adjustmentSelected,
                  ]}
                >
                  <MaterialCommunityIcons
                    name={item.icon}
                    size={23}
                    color={selected ? BRAND.ink : '#FFFFFF'}
                  />
                </View>

                <Text
                  style={[
                    styles.adjustmentLabel,
                    selected && styles.adjustmentLabelSelected,
                  ]}
                  numberOfLines={1}
                >
                  {item.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    ...StyleSheet.absoluteFill,
    zIndex: 30,
    elevation: 30,
    backgroundColor: '#000000',
    paddingTop: 56,
    paddingBottom: 34,
  },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
  },

  headerButton: {
    width: 96,
    height: 48,
    justifyContent: 'center',
  },

  headerButtonRight: {
    alignItems: 'flex-end',
  },

  headerText: {
    color: '#FFFFFF',
    fontFamily: 'GeistMono',
    fontSize: 12,
    letterSpacing: 1,
  },

  saveText: {
    fontFamily: 'GeistMedium',
    fontSize: 13,
  },

  title: {
    flex: 1,
    color: BRAND.cream,
    fontFamily: 'InstrumentSerif',
    fontSize: 25,
    textAlign: 'center',
  },

  identity: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    marginTop: 6,
  },

  nameInput: {
    flex: 1,
    height: 46,
    paddingHorizontal: 14,
    borderRadius: 12,
    backgroundColor: '#1F1F1F',
    color: '#FFFFFF',
    fontFamily: 'Geist',
    fontSize: 16,
  },

  deleteButton: {
    width: 44,
    height: 46,
    alignItems: 'center',
    justifyContent: 'center',
  },

  colors: {
    paddingHorizontal: 14,
    paddingVertical: 12,
    gap: 4,
  },

  colorRing: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 2,
    borderColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
  },

  colorRingSelected: {
    borderColor: '#FFFFFF',
  },

  color: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.3)',
  },

  preview: {
    flex: 1,
    marginHorizontal: 16,
    borderRadius: 20,
    overflow: 'hidden',
    backgroundColor: '#141414',
    alignItems: 'center',
    justifyContent: 'center',
  },

  changePhoto: {
    position: 'absolute',
    right: 10,
    bottom: 10,
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: 'rgba(0,0,0,0.6)',
    alignItems: 'center',
    justifyContent: 'center',
  },

  backToLive: {
    right: 60,
  },

  emptyPreview: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },

  emptyText: {
    color: '#CFCCC6',
    fontFamily: 'Geist',
    fontSize: 13,
  },

  valueRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    height: 44,
    marginTop: 6,
  },

  valueLabel: {
    color: '#FFFFFF',
    fontFamily: 'GeistMedium',
    fontSize: 14,
  },

  value: {
    minWidth: 40,
    color: BRAND.cream,
    fontFamily: 'GeistMono',
    fontSize: 14,
  },

  slider: {
    height: 40,
    marginHorizontal: 24,
  },

  adjustments: {
    paddingHorizontal: 10,
    paddingTop: 8,
  },

  adjustment: {
    width: 78,
    alignItems: 'center',
    gap: 7,
  },

  adjustmentIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.25)',
    alignItems: 'center',
    justifyContent: 'center',
  },

  adjustmentChanged: {
    borderColor: BRAND.cream,
  },

  adjustmentSelected: {
    backgroundColor: BRAND.cream,
    borderColor: BRAND.cream,
  },

  adjustmentLabel: {
    color: '#A9A7A2',
    fontFamily: 'Geist',
    fontSize: 11,
  },

  adjustmentLabelSelected: {
    color: '#FFFFFF',
  },
});