import AsyncStorage from '@react-native-async-storage/async-storage';
import { BlendMode, BlurStyle, Skia } from '@shopify/react-native-skia';

const STORAGE_KEY = '@pose:data-na-foto';

// Cores do letreiro
export const STAMP_COLORS = ['#FF3B2E', '#FF9A2E', '#4DFF7C', '#FFFFFF'];

// Segmentos de cada número, como em um painel de LED:
//    a
//  f   b
//    g
//  e   c
//    d
const DIGITS = {
  0: 'abcdef',
  1: 'bc',
  2: 'abged',
  3: 'abgcd',
  4: 'fgbc',
  5: 'afgcd',
  6: 'afgedc',
  7: 'abc',
  8: 'abcdefg',
  9: 'abcdfg',
};

const WIDTHS = { ':': 0.24, ' ': 0.36 };
const DIGIT_WIDTH = 0.54;
const SPACE = 0.17;

function two(number) {
  return String(number).padStart(2, '0');
}

// Exemplo: 21 12 2026  15:39
export function formatStamp(date) {
  return (
    `${two(date.getDate())} ${two(date.getMonth() + 1)} ${date.getFullYear()}  ` +
    `${two(date.getHours())}:${two(date.getMinutes())}`
  );
}

function polygon(points) {
  return `M${points.map(([x, y]) => `${x} ${y}`).join('L')}Z`;
}

// Cada segmento é uma barrinha com as pontas em bico
function bar(x1, y1, x2, y2) {
  const half = 0.058;
  const gap = 0.022;

  if (y1 === y2) {
    const a = x1 + gap;
    const b = x2 - gap;
    return polygon([
      [a, y1],
      [a + half, y1 - half],
      [b - half, y1 - half],
      [b, y1],
      [b - half, y1 + half],
      [a + half, y1 + half],
    ]);
  }

  const a = y1 + gap;
  const b = y2 - gap;
  return polygon([
    [x1, a],
    [x1 + half, a + half],
    [x1 + half, b - half],
    [x1, b],
    [x1 - half, b - half],
    [x1 - half, a + half],
  ]);
}

function dot(x, y) {
  const half = 0.065;
  return polygon([
    [x - half, y - half],
    [x + half, y - half],
    [x + half, y + half],
    [x - half, y + half],
  ]);
}

function drawCharacter(character, x) {
  if (character === ' ') return '';

  if (character === ':') return dot(x + 0.12, 0.32) + dot(x + 0.12, 0.7);

  const left = x + 0.058;
  const right = x + DIGIT_WIDTH - 0.058;
  const top = 0.058;
  const middle = 0.5;
  const bottom = 0.942;

  const segments = {
    a: [left, top, right, top],
    b: [right, top, right, middle],
    c: [right, middle, right, bottom],
    d: [left, bottom, right, bottom],
    e: [left, middle, left, bottom],
    f: [left, top, left, middle],
    g: [left, middle, right, middle],
  };

  return [...DIGITS[character]]
    .map((segment) => bar(...segments[segment]))
    .join('');
}

// Escreve a data de pé, na margem esquerda, de baixo para cima.
// inset é a distância das bordas, em pixels.
export function drawDateStamp(canvas, width, height, date, color, inset) {
  const text = formatStamp(date);
  const shortSide = Math.min(width, height);
  const size = shortSide * 0.034;
  const margin = inset || { x: shortSide * 0.055, y: shortSide * 0.055 };

  let x = 0;
  let shape = '';

  [...text].forEach((character) => {
    shape += drawCharacter(character, x);
    x += (WIDTHS[character] ?? DIGIT_WIDTH) + SPACE;
  });

  const path = Skia.Path.MakeFromSVGString(shape);
  if (!path) return;

  canvas.save();
  canvas.translate(
    margin.x + size,
    height - margin.y - (x - SPACE) * size
  );
  canvas.rotate(90, 0, 0);
  canvas.scale(size, size);

  // Sombra leve, para aparecer também em fundo claro
  const shadow = Skia.Paint();
  shadow.setColor(Skia.Color('rgba(0,0,0,0.45)'));
  shadow.setMaskFilter(
    Skia.MaskFilter.MakeBlur(BlurStyle.Normal, 0.09, true)
  );
  canvas.drawPath(path, shadow);

  // Brilho do LED
  const glow = Skia.Paint();
  glow.setColor(Skia.Color(color));
  glow.setAlphaf(0.75);
  glow.setBlendMode(BlendMode.Screen);
  glow.setMaskFilter(
    Skia.MaskFilter.MakeBlur(BlurStyle.Normal, 0.16, true)
  );
  canvas.drawPath(path, glow);

  const light = Skia.Paint();
  light.setAntiAlias(true);
  light.setColor(Skia.Color(color));
  canvas.drawPath(path, light);

  canvas.restore();
}

// Prévia da data no visor, já virada para o lado em que o celular está
export function createStampPreview(width, height, angle, date, color) {
  const recorder = Skia.PictureRecorder();
  const canvas = recorder.beginRecording(Skia.XYWHRect(0, 0, width, height));

  if (angle === 90) {
    canvas.translate(width, 0);
    canvas.rotate(90, 0, 0);
  } else if (angle === -90) {
    canvas.translate(0, height);
    canvas.rotate(-90, 0, 0);
  }

  const sideways = angle !== 0;

  // No visor, a data desvia dos botões que ficam embaixo
  const insets = {
    0: { x: 18, y: 70 },
    90: { x: 18, y: 18 },
    '-90': { x: 70, y: 18 },
  };

  drawDateStamp(
    canvas,
    sideways ? height : width,
    sideways ? width : height,
    date,
    color,
    insets[angle]
  );

  return recorder.finishRecordingAsPicture();
}

// Guarda a escolha para a próxima vez que abrir o app
export async function loadStampColor() {
  const saved = await AsyncStorage.getItem(STORAGE_KEY);
  return STAMP_COLORS.includes(saved) ? saved : null;
}

export async function saveStampColor(color) {
  if (color) await AsyncStorage.setItem(STORAGE_KEY, color);
  else await AsyncStorage.removeItem(STORAGE_KEY);
}