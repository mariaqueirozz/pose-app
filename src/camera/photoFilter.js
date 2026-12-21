import {
  BlendMode,
  FilterMode,
  ImageFormat,
  MipmapMode,
  Skia,
  TileMode,
} from '@shopify/react-native-skia';
import { File, Paths } from 'expo-file-system';

import { getCamera } from './cameras';

// Muda só a cor de cada pixel, sem perder nitidez.
// As curvas mantêm o branco e o preto no lugar, para nada estourar.
const COLOR_CODE = `
uniform shader photo;
uniform float3 gain;
uniform float saturation;
uniform float contrast;
uniform float brightness;
uniform float fade;

half4 main(float2 position) {
  float3 color = clamp(photo.eval(position).rgb, 0.0, 1.0);

  color = pow(color, float3(1.0 / (1.0 + brightness)));
  color = pow(color, 1.0 / gain);

  float strongest = max(gain.r, max(gain.g, gain.b));
  color *= mix(float3(1.0), gain / strongest, 0.55);

  float light = dot(color, float3(0.2126, 0.7152, 0.0722));
  color = clamp(mix(float3(light), color, saturation), 0.0, 1.0);

  float3 curve = color * color * (3.0 - 2.0 * color);
  color = mix(color, curve, contrast);
  color = color * (1.0 - fade) + fade;

  return half4(half3(clamp(color, 0.0, 1.0)), 1.0);
}
`;

let colorEffect = null;

function getColorEffect() {
  if (!colorEffect) {
    colorEffect = Skia.RuntimeEffect.Make(COLOR_CODE);
  }

  if (!colorEffect) throw new Error('Não foi possível criar o filtro.');

  return colorEffect;
}

function createColorShader(image, look, temperature) {
  const warmth = Math.max(-1.5, Math.min(1.5, look.warmth + temperature));

  const gain = [
    1 + 0.16 * warmth + 0.05 * look.tint,
    1 + 0.02 * warmth - 0.07 * look.tint,
    1 - 0.22 * warmth + 0.05 * look.tint,
  ];

  const photo = image.makeShaderOptions(
    TileMode.Clamp,
    TileMode.Clamp,
    FilterMode.Nearest,
    MipmapMode.None
  );

  return getColorEffect().makeShaderWithChildren(
    [
      ...gain,
      look.saturation,
      look.contrast,
      look.brightness,
      look.fade,
    ],
    [photo]
  );
}

// Desenha a foto com o visual da câmera escolhida
export function drawLook(canvas, image, look, temperature) {
  const width = image.width();
  const height = image.height();
  const longSide = Math.max(width, height);
  const area = Skia.XYWHRect(0, 0, width, height);
  const colorShader = createColorShader(image, look, temperature);

  const base = Skia.Paint();
  base.setShader(colorShader);
  canvas.drawRect(area, base);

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
    const frequency = 0.8;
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
    image.height(),
    { colorSpace: 'display-p3' } // mesmas cores da câmera do iPhone
  );

  if (!surface) throw new Error('Não foi possível preparar o filtro.');

  drawLook(surface.getCanvas(), image, look, temperature);
  surface.flush();

  const result = surface.makeImageSnapshot().makeNonTextureImage();
  const bytes = result.encodeToBytes(ImageFormat.JPEG, 100);

  const output = new File(Paths.cache, `pose-filtro-${Date.now()}.jpg`);
  await output.write(bytes);

  return output.uri;
}