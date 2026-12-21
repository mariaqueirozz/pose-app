import { StyleSheet, View } from 'react-native';

// Desenho da camerazinha, com as cores de cada câmera
export default function CameraIcon({ camera, size = 52 }) {
  const height = size * 0.66;
  const lens = size * 0.44;

  return (
    <View style={{ width: size, height: size * 0.78, justifyContent: 'flex-end' }}>
      <View
        style={{
          position: 'absolute',
          top: 0,
          left: size * 0.32,
          width: size * 0.36,
          height: size * 0.2,
          borderTopLeftRadius: size * 0.06,
          borderTopRightRadius: size * 0.06,
          backgroundColor: camera.body,
        }}
      />

      <View
        style={[
          styles.center,
          {
            width: size,
            height,
            borderRadius: size * 0.12,
            backgroundColor: camera.body,
          },
        ]}
      >
        <View
          style={{
            position: 'absolute',
            top: size * 0.07,
            right: size * 0.08,
            width: size * 0.12,
            height: size * 0.07,
            borderRadius: 2,
            backgroundColor: 'rgba(255,255,255,0.75)',
          }}
        />

        <View
          style={[
            styles.center,
            {
              width: lens,
              height: lens,
              borderRadius: lens / 2,
              backgroundColor: camera.lens,
            },
          ]}
        >
          <View
            style={{
              width: lens * 0.62,
              height: lens * 0.62,
              borderRadius: lens,
              borderWidth: 1.5,
              borderColor: 'rgba(255,255,255,0.65)',
            }}
          />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  center: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});