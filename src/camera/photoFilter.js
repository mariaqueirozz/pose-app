import {
  BlendMode,
  FilterMode,
  ImageFormat,
  MipmapMode,
  Skia,
  TileMode,
} from '@shopify/react-native-skia';
import { File, Paths } from 'expo-file-system';

import { drawDateStamp } from './dateStamp';
import {
  getLookValues,
  LOOK_FUNCTION,
  LOOK_UNIFORMS,
} from './lookShader';

// Muda só a cor de cada pixel, sem perder nitidez
const COLOR_CODE = `
uniform shader photo;
${LOOK_UNIFORMS}
uniform float reach;

${LOOK_FUNCTION}

half4 main(float2 position) {
  float3 color = photo.eval(position).rgb;
  float3 around = color;

  if (sharpness > 0.0) {
    around = (
      photo.eval(position + float2(reach, 0.0)).rgb +
      photo.eval(position - float2(reach, 0.0)).rgb +
      photo.eval(position + float2(0.0, reach)).rgb +
      photo.eval(position - float2(0.0, reach)).rgb
    ) * 0.25;
  }

  return half4(half3(applyLook(color, around)), 1.0);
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
  const values = getLookValues(look, temperature);

  const photo = image.makeShaderOptions(
    TileMode.Clamp,
    TileMode.Clamp,
    FilterMode.Nearest,
    MipmapMode.None
  );

  return getColorEffect().makeShaderWithChildren(
    [
      ...values.gain,
      values.saturation,
      values.contrast,
      values.brightness,
      values.fade,
      values.exposure,
      values.highlights,
      values.shadows,
      values.blackPoint,
      values.sharpness,
      Math.max(1, Math.max(image.width(), image.height()) / 2400),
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

// Abre uma versão menor da foto, para a prévia ficar rápida
export async function loadPreviewImage(uri) {
  const data = await Skia.Data.fromURI(uri);
  const image = Skia.Image.MakeImageFromEncoded(data);

  if (!image) throw new Error('Não foi possível abrir a foto.');

  const scale = Math.min(
    1,
    1200 / Math.max(image.width(), image.height())
  );

  const width = Math.round(image.width() * scale);
  const height = Math.round(image.height() * scale);
  const surface = Skia.Surface.MakeOffscreen(width, height);

  if (!surface) throw new Error('Não foi possível preparar a prévia.');

  surface
    .getCanvas()
    .drawImageRectOptions(
      image,
      Skia.XYWHRect(0, 0, image.width(), image.height()),
      Skia.XYWHRect(0, 0, width, height),
      FilterMode.Linear,
      MipmapMode.Linear
    );

  surface.flush();

  return surface.makeImageSnapshot().makeNonTextureImage();
}

// Desenha a prévia centralizada na área disponível
export function createPreview(image, look, areaWidth, areaHeight) {
  const scale = Math.min(
    areaWidth / image.width(),
    areaHeight / image.height()
  );

  const recorder = Skia.PictureRecorder();
  const canvas = recorder.beginRecording(
    Skia.XYWHRect(0, 0, areaWidth, areaHeight)
  );

  canvas.translate(
    (areaWidth - image.width() * scale) / 2,
    (areaHeight - image.height() * scale) / 2
  );
  canvas.scale(scale, scale);

  drawLook(canvas, image, look, 0);

  return recorder.finishRecordingAsPicture();
}

// Aplica a câmera na foto e devolve o endereço da foto pronta
// stamp = { color, date } escreve a data e a hora na foto
export async function applyCamera(uri, camera, temperature = 0, stamp = null) {
  if (camera.id === 'original' && temperature === 0 && !stamp) return uri;

  const { look } = camera;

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

  if (stamp) {
    drawDateStamp(
      surface.getCanvas(),
      image.width(),
      image.height(),
      stamp.date,
      stamp.color
    );
  }

  surface.flush();

  const result = surface.makeImageSnapshot().makeNonTextureImage();
  const bytes = result.encodeToBytes(ImageFormat.JPEG, 100);

  const output = new File(Paths.cache, `pose-filtro-${Date.now()}.jpg`);
  await output.write(bytes);

  return output.uri;
}