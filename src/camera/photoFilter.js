import {
  BlendMode,
  ImageFormat,
  Skia,
  TileMode,
} from '@shopify/react-native-skia';
import { File, Paths } from 'expo-file-system';

import { getCamera } from './cameras';

// Junta cor, contraste, brilho e temperatura em uma única matriz
function buildColorMatrix(look, temperature) {
  const warmth = Math.max(-1.5, Math.min(1.5, look.warmth + temperature));

  const gains = [
    1 + 0.16 * warmth + 0.05 * look.tint,
    1 + 0.02 * warmth - 0.07 * look.tint,
    1 - 0.24 * warmth + 0.05 * look.tint,
  ];

  const luma = [0.2126, 0.7152, 0.0722];
  const s = look.saturation;
  const range = look.contrast * (1 - look.fade);
  const offset =
    (0.5 - 0.5 * look.contrast + look.brightness) * (1 - look.fade) +
    look.fade;

  const rows = gains.map((gain, row) => [
    ...luma.map(
      (weight, column) =>
        gain * range * (weight * (1 - s) + (row === column ? s : 0))
    ),
    0,
    offset,
  ]);

  return [...rows[0], ...rows[1], ...rows[2], 0, 0, 0, 1, 0];
}

// Desenha a foto com o visual da câmera escolhida
export function drawLook(canvas, image, look, temperature) {
  const width = image.width();
  const height = image.height();
  const longSide = Math.max(width, height);
  const area = Skia.XYWHRect(0, 0, width, height);

  const colorFilter = Skia.ColorFilter.MakeMatrix(
    buildColorMatrix(look, temperature)
  );

  const base = Skia.Paint();
  base.setColorFilter(colorFilter);
  canvas.drawImage(image, 0, 0, base);

  if (look.glow > 0) {
    const blur = longSide * 0.012;
    const glow = Skia.Paint();
    glow.setColorFilter(colorFilter);
    glow.setImageFilter(
      Skia.ImageFilter.MakeBlur(blur, blur, TileMode.Clamp, null)
    );
    glow.setBlendMode(BlendMode.Screen);
    glow.setAlphaf(look.glow);
    canvas.drawImage(image, 0, 0, glow);
  }

  if (look.leak > 0) {
    const leak = Skia.Paint();
    leak.setShader(
      Skia.Shader.MakeRadialGradient(
        { x: width, y: height * 0.2 },
        longSide * 0.55,
        [
          Skia.Color(`rgba(255,120,40,${look.leak})`),
          Skia.Color(`rgba(255,70,30,${look.leak * 0.35})`),
          Skia.Color('rgba(255,60,20,0)'),
        ],
        [0, 0.45, 1],
        TileMode.Clamp
      )
    );
    leak.setBlendMode(BlendMode.Screen);
    canvas.drawRect(area, leak);
  }

  if (look.vignette > 0) {
    const vignette = Skia.Paint();
    vignette.setShader(
      Skia.Shader.MakeRadialGradient(
        { x: width / 2, y: height / 2 },
        Math.hypot(width, height) / 2,
        [
          Skia.Color('rgba(0,0,0,0)'),
          Skia.Color('rgba(0,0,0,0)'),
          Skia.Color(`rgba(0,0,0,${look.vignette})`),
        ],
        [0, 0.3, 1],
        TileMode.Clamp
      )
    );
    canvas.drawRect(area, vignette);
  }

  if (look.grain > 0) {
    const frequency = Math.min(0.9, 1100 / longSide);
    const grain = Skia.Paint();
    grain.setShader(
      Skia.Shader.MakeFractalNoise(
        frequency,
        frequency,
        2,
        Math.floor(Math.random() * 1000),
        0,
        0
      )
    );
    // Transforma o ruído colorido em grão cinza
    grain.setColorFilter(
      Skia.ColorFilter.MakeMatrix([
        2.2, 0, 0, 0, -0.6,
        2.2, 0, 0, 0, -0.6,
        2.2, 0, 0, 0, -0.6,
        0, 0, 0, 0, look.grain,
      ])
    );
    grain.setBlendMode(BlendMode.Overlay);
    canvas.drawRect(area, grain);
  }
}

// Aplica a câmera na foto e devolve o endereço da foto pronta
export async function applyCamera(uri, cameraId, temperature = 0) {
  if (cameraId === 'original' && temperature === 0) return uri;

  const { look } = getCamera(cameraId);

  const data = await Skia.Data.fromURI(uri);
  const image = Skia.Image.MakeImageFromEncoded(data);

  if (!image) throw new Error('Não foi possível abrir a foto.');

  const surface = Skia.Surface.MakeOffscreen(
    image.width(),
    image.height()
  );

  if (!surface) throw new Error('Não foi possível preparar o filtro.');

  drawLook(surface.getCanvas(), image, look, temperature);
  surface.flush();

  const result = surface.makeImageSnapshot().makeNonTextureImage();
  const bytes = result.encodeToBytes(ImageFormat.JPEG, 95);

  const output = new File(Paths.cache, `pose-filtro-${Date.now()}.jpg`);
  await output.write(bytes);

  return output.uri;
}