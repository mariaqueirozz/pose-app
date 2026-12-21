// CÂMERAS DA POSE
//
// Para mudar o visual de uma câmera, mexa só nestes números:
//   warmth      temperatura: -1 = bem azul, 0 = neutro, 1 = bem amarelo
//   tint        -1 = esverdeado, 1 = rosado
//   contrast    1 = normal
//   saturation  1 = normal, 0 = preto e branco
//   brightness  0 = normal, 0.05 = um pouco mais claro
//   fade        0 = pretos fortes, 0.1 = pretos lavados
//   glow        0 = sem brilho, 0.4 = brilho sonhador
//   grain       0 = sem grão, 0.5 = bastante grão
//   vignette    0 = sem borda escura, 0.6 = borda bem escura
//   leak        0 = sem vazamento de luz, 0.6 = forte
//
// body e lens são as cores do desenho da camerazinha.
// preview é a cor mostrada por cima do visor antes da foto.

const NORMAL = {
  warmth: 0,
  tint: 0,
  contrast: 1,
  saturation: 1,
  brightness: 0,
  fade: 0,
  glow: 0,
  grain: 0,
  vignette: 0,
  leak: 0,
};

export const CAMERAS = [
  {
    id: 'original',
    name: 'Original',
    body: '#F5F0EA',
    lens: '#1B1B1B',
    preview: null,
    look: NORMAL,
  },
  {
    id: 'solar',
    name: 'Solar',
    body: '#E0A63A',
    lens: '#3A2A12',
    preview: 'rgba(255,170,40,0.15)',
    look: {
      ...NORMAL,
      warmth: 0.6,
      contrast: 1.08,
      saturation: 1.1,
      fade: 0.03,
      grain: 0.22,
      vignette: 0.25,
    },
  },
  {
    id: 'ambar',
    name: 'Âmbar 35',
    body: '#B5532E',
    lens: '#2B1710',
    preview: 'rgba(255,150,80,0.16)',
    look: {
      ...NORMAL,
      warmth: 0.35,
      tint: 0.15,
      contrast: 0.98,
      saturation: 1.02,
      fade: 0.07,
      glow: 0.35,
      grain: 0.32,
      vignette: 0.2,
      leak: 0.5,
    },
  },
  {
    id: 'digi',
    name: 'Digi 00',
    body: '#9DB4CC',
    lens: '#22303F',
    preview: 'rgba(80,150,255,0.13)',
    look: {
      ...NORMAL,
      warmth: -0.4,
      contrast: 1.16,
      saturation: 1.08,
      brightness: 0.03,
      grain: 0.12,
    },
  },
  {
    id: 'gelo',
    name: 'Gelo',
    body: '#5E8FB0',
    lens: '#12212C',
    preview: 'rgba(40,130,230,0.2)',
    look: {
      ...NORMAL,
      warmth: -0.75,
      tint: -0.1,
      contrast: 1.02,
      saturation: 0.8,
      fade: 0.06,
      grain: 0.2,
      vignette: 0.2,
    },
  },
  {
    id: 'noturna',
    name: 'Noturna',
    body: '#3A3A3C',
    lens: '#0C0C0D',
    preview: 'rgba(0,0,0,0.16)',
    look: {
      ...NORMAL,
      contrast: 1.32,
      saturation: 0.88,
      brightness: -0.03,
      grain: 0.24,
      vignette: 0.42,
    },
  },
  {
    id: 'pastel',
    name: 'Pastel 120',
    body: '#E7B9BE',
    lens: '#5C3B42',
    preview: 'rgba(255,215,220,0.18)',
    look: {
      ...NORMAL,
      warmth: 0.08,
      tint: 0.25,
      contrast: 0.86,
      saturation: 0.82,
      brightness: 0.05,
      fade: 0.09,
      glow: 0.3,
      grain: 0.12,
    },
  },
  {
    id: 'mono',
    name: 'Mono',
    body: '#8B8B8B',
    lens: '#1B1B1B',
    preview: 'rgba(128,128,128,0.4)',
    look: {
      ...NORMAL,
      saturation: 0,
      contrast: 1.24,
      grain: 0.34,
      vignette: 0.35,
    },
  },
];

export function getCamera(id) {
  return CAMERAS.find((camera) => camera.id === id) || CAMERAS[0];
}

// Cor da temperatura no visor. value vai de -1 (frio) a 1 (quente).
export function temperatureColor(value) {
  if (value === 0) return null;

  const alpha = (Math.abs(value) * 0.2).toFixed(3);

  return value > 0
    ? `rgba(255,145,30,${alpha})`
    : `rgba(40,120,255,${alpha})`;
}