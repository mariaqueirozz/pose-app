// CÂMERAS DA POSE
//
// Para mudar o visual de uma câmera, mexa só nestes números:
//   warmth      temperatura: -1 = bem azul, 0 = neutro, 1 = bem amarelo
//   tint        -1 = esverdeado, 1 = rosado
//   contrast    0 = normal, 1 = bem forte
//   saturation  1 = normal, 0 = preto e branco
//   brightness  0 = normal, 0.1 = um pouco mais claro
//   fade        0 = pretos fortes, 0.1 = pretos lavados
//   grain       0 = sem grão, 0.1 = grão leve (mais que isso piora a foto)
//   vignette    0 = sem borda escura, 0.5 = borda bem escura
//   leak        0 = sem vazamento de luz, 0.6 = forte
//
// preview é a cor mostrada por cima do visor antes da foto.
// A ordem da lista é a mesma dos desenhos em assets/cameras.png.

export const NORMAL = {
  exposure: 0,
  highlights: 0,
  shadows: 0,
  blackPoint: 0,
  sharpness: 0,
  warmth: 0,
  tint: 0,
  contrast: 0,
  saturation: 1,
  brightness: 0,
  fade: 0,
  grain: 0,
  vignette: 0,
  leak: 0,
};

export const CAMERAS = [
  {
    id: 'original',
    name: 'Original',
    picture: 0,
    preview: null,
    look: NORMAL,
  },
  {
    id: 'solar',
    name: 'Solar',
    picture: 1,
    preview: 'rgba(255,170,40,0.15)',
    look: {
      ...NORMAL,
      warmth: 0.6,
      contrast: 0.2,
      saturation: 1.12,
      vignette: 0.12,
    },
  },
  {
    id: 'ambar',
    name: 'Âmbar 35',
    picture: 2,
    preview: 'rgba(255,150,80,0.16)',
    look: {
      ...NORMAL,
      warmth: 0.38,
      tint: 0.2,
      contrast: 0.15,
      saturation: 1.04,
      fade: 0.035,
      grain: 0.07,
      vignette: 0.12,
      leak: 0.32,
    },
  },
  {
    id: 'digi',
    name: 'Digi 00',
    picture: 3,
    preview: 'rgba(80,150,255,0.13)',
    look: {
      ...NORMAL,
      warmth: -0.35,
      contrast: 0.35,
      saturation: 1.14,
      brightness: 0.06,
    },
  },
  {
    id: 'gelo',
    name: 'Gelo',
    picture: 4,
    preview: 'rgba(40,130,230,0.2)',
    look: {
      ...NORMAL,
      warmth: -0.75,
      tint: -0.1,
      contrast: 0.12,
      saturation: 0.86,
      fade: 0.02,
      vignette: 0.1,
    },
  },
  {
    id: 'noturna',
    name: 'Noturna',
    picture: 5,
    preview: 'rgba(0,0,0,0.16)',
    look: {
      ...NORMAL,
      contrast: 0.75,
      saturation: 0.92,
      brightness: -0.08,
      vignette: 0.32,
    },
  },
  {
    id: 'pastel',
    name: 'Pastel 120',
    picture: 6,
    preview: 'rgba(255,215,220,0.18)',
    look: {
      ...NORMAL,
      warmth: 0.1,
      tint: 0.4,
      saturation: 0.8,
      brightness: 0.18,
      fade: 0.05,
    },
  },
  {
    id: 'mono',
    name: 'Mono',
    picture: 7,
    preview: 'rgba(128,128,128,0.4)',
    look: {
      ...NORMAL,
      contrast: 0.55,
      saturation: 0,
      grain: 0.08,
      vignette: 0.2,
    },
  },
];

// customCameras são as câmeras criadas pela pessoa
export function getCamera(id, customCameras = []) {
  return (
    [...CAMERAS, ...customCameras].find((camera) => camera.id === id) ||
    CAMERAS[0]
  );
}

// Cor da temperatura no visor. value vai de -1 (frio) a 1 (quente).
export function temperatureColor(value) {
  if (value === 0) return null;

  const alpha = (Math.abs(value) * 0.2).toFixed(3);

  return value > 0
    ? `rgba(255,145,30,${alpha})`
    : `rgba(40,120,255,${alpha})`;
}