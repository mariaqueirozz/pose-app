import { useEffect, useRef } from 'react';
import { StyleSheet } from 'react-native';
import { GLView } from 'expo-gl';

import {
  getLookValues,
  LOOK_FUNCTION,
  LOOK_UNIFORMS,
} from '../camera/lookShader';

export const VERTEX_CODE = `#version 300 es
precision highp float;

in vec2 position;
out vec2 uv;

void main() {
  uv = position;
  gl_Position = vec4(1.0 - 2.0 * position, 0.0, 1.0);
}
`;

export const FRAGMENT_CODE = `#version 300 es
precision highp float;

in vec2 uv;
out vec4 result;

uniform sampler2D photo;
uniform vec2 view;
uniform float mirror;
uniform float vignette;
uniform float leak;
uniform float grain;
uniform float seed;
${LOOK_UNIFORMS}

${LOOK_FUNCTION}

float noise(vec2 point) {
  return fract(sin(dot(point, vec2(12.9898, 78.233)) + seed) * 43758.5453);
}

void main() {
  vec2 size = vec2(textureSize(photo, 0));

  // Enquanto a câmera não entrega imagem, fica transparente
  if (size.x < 2.0 || size.y < 2.0) {
    result = vec4(0.0);
    return;
  }

  // Preenche o quadro inteiro sem esticar a imagem
  float photoRatio = size.x / size.y;
  float viewRatio = view.x / view.y;
  vec2 fit = photoRatio > viewRatio
    ? vec2(viewRatio / photoRatio, 1.0)
    : vec2(1.0, photoRatio / viewRatio);

  vec2 point = uv;
  if (mirror > 0.5) point.x = 1.0 - point.x;
  point = (point - 0.5) * fit + 0.5;

  vec3 color = texture(photo, point).rgb;
  vec3 around = color;

  if (sharpness > 0.0) {
    vec2 reach = 1.0 / size;
    around = (
      texture(photo, point + vec2(reach.x, 0.0)).rgb +
      texture(photo, point - vec2(reach.x, 0.0)).rgb +
      texture(photo, point + vec2(0.0, reach.y)).rgb +
      texture(photo, point - vec2(0.0, reach.y)).rgb
    ) * 0.25;
  }

  color = applyLook(color, around);

  // Posição na tela: esquerda para a direita, de cima para baixo
  vec2 pixel = vec2(1.0 - uv.x, uv.y) * view;

  if (leak > 0.0) {
    float reach = max(view.x, view.y) * 0.55;
    float distance = length(pixel - vec2(view.x, view.y * 0.2)) / reach;
    vec4 glow = distance < 0.45
      ? mix(
          vec4(1.0, 0.47, 0.16, leak),
          vec4(1.0, 0.27, 0.12, leak * 0.35),
          distance / 0.45
        )
      : mix(
          vec4(1.0, 0.27, 0.12, leak * 0.35),
          vec4(1.0, 0.24, 0.08, 0.0),
          min((distance - 0.45) / 0.55, 1.0)
        );
    color = 1.0 - (1.0 - color) * (1.0 - glow.rgb * glow.a);
  }

  float border = length(pixel - view * 0.5) / (length(view) * 0.5);
  color *= 1.0 - vignette * clamp((border - 0.3) / 0.7, 0.0, 1.0);

  color += (noise(floor(pixel)) - 0.5) * grain * 0.5;

  result = vec4(clamp(color, 0.0, 1.0), 1.0);
}
`;

const NUMBERS = [
  'saturation',
  'contrast',
  'brightness',
  'fade',
  'exposure',
  'highlights',
  'shadows',
  'blackPoint',
  'sharpness',
];

function compile(gl, type, code) {
  const shader = gl.createShader(type);

  gl.shaderSource(shader, code);
  gl.compileShader(shader);

  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    throw new Error(gl.getShaderInfoLog(shader));
  }

  return shader;
}

export function createProgram(gl) {
  const program = gl.createProgram();

  gl.attachShader(program, compile(gl, gl.VERTEX_SHADER, VERTEX_CODE));
  gl.attachShader(program, compile(gl, gl.FRAGMENT_SHADER, FRAGMENT_CODE));
  gl.linkProgram(program);

  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    throw new Error(gl.getProgramInfoLog(program));
  }

  gl.useProgram(program);

  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(
    gl.ARRAY_BUFFER,
    new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]),
    gl.STATIC_DRAW
  );

  const position = gl.getAttribLocation(program, 'position');
  gl.enableVertexAttribArray(position);
  gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);

  const places = {};

  [
    ...NUMBERS,
    'gain',
    'photo',
    'view',
    'mirror',
    'vignette',
    'leak',
    'grain',
    'seed',
  ].forEach((name) => {
    places[name] = gl.getUniformLocation(program, name);
  });

  return places;
}

export function drawFrame(gl, places, texture, options) {
  const { look, temperature, mirror, seed } = options;
  const values = getLookValues(look, temperature);
  const width = gl.drawingBufferWidth;
  const height = gl.drawingBufferHeight;

  gl.viewport(0, 0, width, height);
  gl.clearColor(0, 0, 0, 0);
  gl.clear(gl.COLOR_BUFFER_BIT);

  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

  gl.uniform1i(places.photo, 0);
  gl.uniform2f(places.view, width, height);
  gl.uniform1f(places.mirror, mirror ? 1 : 0);
  gl.uniform3f(places.gain, ...values.gain);
  NUMBERS.forEach((name) => gl.uniform1f(places[name], values[name]));
  gl.uniform1f(places.vignette, look.vignette);
  gl.uniform1f(places.leak, look.leak);
  gl.uniform1f(places.grain, look.grain);
  gl.uniform1f(places.seed, seed);

  gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
}

// Mostra a câmera ao vivo já com o filtro aplicado.
// Precisa ficar por cima de uma CameraView que já esteja pronta.
export default function LiveFilter({
  cameraRef,
  look,
  temperature = 0,
  mirror = false,
  style,
  onError,
}) {
  const viewRef = useRef(null);
  const textureRef = useRef(null);
  const frameRef = useRef(null);
  const mountedRef = useRef(true);
  const optionsRef = useRef(null);

  // O desenho sempre lê os ajustes mais recentes
  optionsRef.current = { look, temperature, mirror };

  useEffect(() => {
    mountedRef.current = true;
    const view = viewRef.current;

    return () => {
      mountedRef.current = false;
      cancelAnimationFrame(frameRef.current);

      if (textureRef.current) {
        view?.destroyObjectAsync(textureRef.current).catch(() => {});
        textureRef.current = null;
      }
    };
  }, []);

  async function handleContextCreate(gl) {
    const view = viewRef.current;

    try {
      const places = createProgram(gl);
      const texture = await view.createCameraTextureAsync(cameraRef.current);

      // A tela pode ter fechado enquanto a câmera respondia
      if (!mountedRef.current) {
        view.destroyObjectAsync(texture).catch(() => {});
        return;
      }

      textureRef.current = texture;
      let count = 0;

      const loop = () => {
        if (!mountedRef.current) return;

        frameRef.current = requestAnimationFrame(loop);

        // A câmera entrega cerca de 30 imagens por segundo
        count += 1;
        if (count % 2 === 1) return;

        drawFrame(gl, places, texture, {
          ...optionsRef.current,
          seed: count % 97,
        });
        gl.endFrameEXP();
      };

      loop();
    } catch (error) {
      console.log('Erro no filtro ao vivo:', error);
      if (mountedRef.current) onError?.();
    }
  }

  return (
    <GLView
      ref={viewRef}
      style={[styles.view, style]}
      pointerEvents="none"
      onContextCreate={handleContextCreate}
    />
  );
}

const styles = StyleSheet.create({
  view: {
    overflow: 'hidden',
  },
});