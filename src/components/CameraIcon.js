import { Image, View } from 'react-native';

// assets/cameras.png tem os 8 desenhos lado a lado
const TOTAL = 8;
const RATIO = 300 / 240;

// Mostra só o desenho da câmera escolhida
export default function CameraIcon({ camera, size = 52 }) {
  const width = size * 1.2;
  const height = width / RATIO;

  return (
    <View style={{ width, height, overflow: 'hidden' }}>
      <Image
        source={require('../../assets/cameras.png')}
        style={{
          position: 'absolute',
          left: -width * camera.picture,
          width: width * TOTAL,
          height,
        }}
        resizeMode="stretch"
      />
    </View>
  );
}