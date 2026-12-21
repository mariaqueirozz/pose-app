import { Image, StyleSheet, View } from 'react-native';

// assets/cameras.png tem os 8 desenhos lado a lado
const TOTAL = 8;
const RATIO = 300 / 240;

// Mostra o desenho da câmera. As câmeras criadas pela pessoa
// usam um desenho simples, na cor que ela escolheu.
export default function CameraIcon({ camera, size = 52 }) {
  const width = size * 1.2;
  const height = width / RATIO;

  if (camera.color) {
    return <SimpleCamera color={camera.color} width={width} height={height} />;
  }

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

function SimpleCamera({ color, width, height }) {
  const lens = height * 0.46;

  return (
    <View style={{ width, height }}>
      <View
        style={{
          position: 'absolute',
          top: height * 0.17,
          left: width * 0.36,
          width: width * 0.28,
          height: height * 0.14,
          borderTopLeftRadius: 5,
          borderTopRightRadius: 5,
          backgroundColor: color,
        }}
      />

      <View
        style={[
          styles.body,
          {
            top: height * 0.26,
            left: width * 0.1,
            width: width * 0.8,
            height: height * 0.58,
            borderRadius: height * 0.12,
            backgroundColor: color,
          },
        ]}
      >
        <View
          style={[
            styles.lens,
            { width: lens, height: lens, borderRadius: lens / 2 },
          ]}
        >
          <View
            style={{
              width: lens * 0.58,
              height: lens * 0.58,
              borderRadius: lens,
              borderWidth: 1.5,
              borderColor: 'rgba(255,255,255,0.7)',
            }}
          />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  body: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.35)',
  },

  lens: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#1B1B1B',
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.85)',
  },
});