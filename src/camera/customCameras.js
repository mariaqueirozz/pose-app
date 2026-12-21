import AsyncStorage from '@react-native-async-storage/async-storage';

import { NORMAL, temperatureColor } from './cameras';

const STORAGE_KEY = '@pose:minhas-cameras';

export const MAX_NAME_LENGTH = 12;

// Cores que a pessoa pode escolher para a câmera dela
export const CAMERA_COLORS = [
  '#F5F0EA',
  '#E9B44C',
  '#E07A3F',
  '#C8434A',
  '#E9A3B4',
  '#A88BD0',
  '#5B8FD1',
  '#6FC3C7',
  '#6FA36B',
  '#8A5A3C',
  '#8B8B8B',
  '#3A3A3D',
];

// Ajustes que aparecem na tela de criar câmera
export const ADJUSTMENTS = [
  { id: 'exposure', label: 'Exposição', icon: 'plus-minus-variant', min: -100, max: 100 },
  { id: 'highlights', label: 'Altas luzes', icon: 'white-balance-sunny', min: -100, max: 100 },
  { id: 'shadows', label: 'Sombras', icon: 'weather-night', min: -100, max: 100 },
  { id: 'contrast', label: 'Contraste', icon: 'contrast-circle', min: -100, max: 100 },
  { id: 'blackPoint', label: 'Ponto preto', icon: 'circle-slice-8', min: -100, max: 100 },
  { id: 'saturation', label: 'Saturação', icon: 'palette-outline', min: -100, max: 100 },
  { id: 'warmth', label: 'Calidez', icon: 'thermometer', min: -100, max: 100 },
  { id: 'tint', label: 'Tonalidade', icon: 'water-outline', min: -100, max: 100 },
  { id: 'sharpness', label: 'Nitidez', icon: 'triangle-outline', min: 0, max: 100 },
  { id: 'vignette', label: 'Vinheta', icon: 'blur-radial', min: 0, max: 100 },
];

export const EMPTY_SETTINGS = Object.fromEntries(
  ADJUSTMENTS.map((adjustment) => [adjustment.id, 0])
);

// Transforma os números da tela no visual usado pelo filtro
export function settingsToLook(settings) {
  const value = (id) => (settings[id] || 0) / 100;

  return {
    ...NORMAL,
    exposure: value('exposure'),
    highlights: value('highlights'),
    shadows: value('shadows'),
    contrast: value('contrast'),
    blackPoint: value('blackPoint'),
    saturation: 1 + value('saturation'),
    warmth: value('warmth'),
    tint: value('tint') * 1.2,
    sharpness: value('sharpness'),
    vignette: value('vignette') * 0.7,
  };
}

// Completa a câmera salva com o que o app precisa para usá-la
function prepareCamera({ id, name, color, settings }) {
  const look = settingsToLook(settings);

  return {
    id,
    name,
    color,
    settings,
    look,
    custom: true,
    preview:
      look.saturation < 0.3
        ? 'rgba(128,128,128,0.35)'
        : temperatureColor(look.warmth),
  };
}

export async function loadCustomCameras() {
  const saved = await AsyncStorage.getItem(STORAGE_KEY);
  return saved ? JSON.parse(saved).map(prepareCamera) : [];
}

async function store(cameras) {
  await AsyncStorage.setItem(
    STORAGE_KEY,
    JSON.stringify(
      cameras.map(({ id, name, color, settings }) => ({
        id,
        name,
        color,
        settings,
      }))
    )
  );
}

// Cria uma câmera nova ou atualiza uma que já existe
export async function saveCustomCamera(cameras, data) {
  const camera = prepareCamera({
    ...data,
    id: data.id || `minha-${Date.now()}`,
  });

  const exists = cameras.some((item) => item.id === camera.id);

  const next = exists
    ? cameras.map((item) => (item.id === camera.id ? camera : item))
    : [...cameras, camera];

  await store(next);
  return { cameras: next, camera };
}

export async function deleteCustomCamera(cameras, id) {
  const next = cameras.filter((camera) => camera.id !== id);

  await store(next);
  return next;
}