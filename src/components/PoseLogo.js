import { Image } from 'react-native';

// Proporção original do arquivo assets/pose-logo.png
const RATIO = 418 / 114;

// Logo da POSE. A cor muda com a propriedade "color".
export default function PoseLogo({ width = 240, color, style }) {
  return (
    <Image
      source={require('../../assets/pose-logo.png')}
      style={[
        { width, height: width / RATIO, tintColor: color },
        style,
      ]}
      resizeMode="contain"
      accessibilityLabel="POSE"
    />
  );
}