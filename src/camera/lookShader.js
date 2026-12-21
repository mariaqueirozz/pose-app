import { Platform } from 'react-native';

// A MESMA conta de cor é usada no visor ao vivo e na foto pronta.
// Assim, o que a pessoa vê é o que ela recebe.

export const LOOK_UNIFORMS = `
uniform vec3 gain;
uniform float saturation;
uniform float contrast;
uniform float brightness;
uniform float fade;
uniform float exposure;
uniform float highlights;
uniform float shadows;
uniform float blackPoint;
uniform float sharpness;
`;

// color é o pixel, around é a média dos vizinhos (usada na nitidez)
export const LOOK_FUNCTION = `
vec3 applyLook(vec3 color, vec3 around) {
  color += (color - around) * sharpness * 1.4;
  color = clamp(color, 0.0, 1.0);

  // Exposição
  float power = pow(2.0, exposure * 1.4);
  color = color * power / (1.0 + color * (power - 1.0));
  color *= pow(2.0, min(exposure, 0.0) * 0.4);

  // Sombras e altas luzes
  vec3 weights = vec3(0.2126, 0.7152, 0.0722);
  float tone = dot(color, weights);
  float dark = 1.0 - smoothstep(0.0, 0.6, tone);
  float bright = smoothstep(0.35, 1.0, tone);

  color *= 1.0 + shadows * dark * (shadows > 0.0 ? 1.1 : 0.7);

  if (highlights > 0.0) {
    color = 1.0 - (1.0 - color) * (1.0 - 0.7 * highlights * bright);
  } else {
    color *= 1.0 + 0.17 * highlights * bright;
  }

  // Ponto preto
  if (blackPoint > 0.0) {
    color = (color - 0.16 * blackPoint) / (1.0 - 0.16 * blackPoint);
  } else {
    color = color * (1.0 + 0.14 * blackPoint) - 0.14 * blackPoint;
  }

  color = clamp(color, 0.0, 1.0);

  // Brilho, temperatura e tonalidade
  color = pow(color, vec3(1.0 / (1.0 + brightness)));
  color = pow(color, 1.0 / gain);

  float strongest = max(gain.r, max(gain.g, gain.b));
  color *= mix(vec3(1.0), gain / strongest, 0.55);

  // Saturação
  float light = dot(color, weights);
  color = clamp(mix(vec3(light), color, saturation), 0.0, 1.0);

  // Contraste, sem estourar o branco nem o preto
  vec3 curve = color * color * (3.0 - 2.0 * color);
  color = mix(color, curve, contrast);
  color = color * (1.0 - fade) + fade;

  return clamp(color, 0.0, 1.0);
}
`;

// Números enviados para as contas acima
export function getLookValues(look, temperature = 0) {
  const warmth = Math.max(-1.5, Math.min(1.5, look.warmth + temperature));

  return {
    gain: [
      1 + 0.16 * warmth + 0.05 * look.tint,
      1 + 0.02 * warmth - 0.07 * look.tint,
      1 - 0.22 * warmth + 0.05 * look.tint,
    ],
    saturation: look.saturation,
    contrast: look.contrast,
    brightness: look.brightness,
    fade: look.fade,
    exposure: look.exposure,
    highlights: look.highlights,
    shadows: look.shadows,
    blackPoint: look.blackPoint,
    sharpness: look.sharpness,
  };
}

// O visor ao vivo com filtro funciona no iPhone.
// No Android, o app continua usando a prévia simples.
export const LIVE_FILTER_AVAILABLE = Platform.OS === 'ios';