
import { View, Text, StyleSheet, TouchableOpacity, Alert } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { COLORS } from '../theme/colors';

export default function HomeScreen({ onStart }) {
    function handleStart() {
        if (onStart) {
            onStart();
        }
    }

  return (
    <View style={styles.container}>
      <StatusBar style="dark" />

      {/* Cabeçalho */}
      <View style={styles.header}>
        <Text style={styles.headerLabel}>
          PHOTOGRAPHY, REIMAGINED.
        </Text>

        <Text style={styles.headerNumber}>001</Text>
      </View>

      {/* Conteúdo principal */}
      <View style={styles.content}>

        {/* Símbolo da POSEL */}
        <View style={styles.symbolContainer}>
            <View style={styles.circleLeft} />
            <View style={styles.circleRight} />

            <View style={styles.intersection}>
               <View style={styles.lensCenter} />
            </View>
        </View>

        {/* Nome */}
        <Text style={styles.logo}>POSEL</Text>

        <Text style={styles.subtitle}>
          YOUR POSE. YOUR MOMENT.
        </Text>

        <View style={styles.separator} />

        <Text style={styles.description}>
          A reference. A moment.
          {'\n'}
          Your own perspective.
        </Text>

        {/* Botão */}
        <TouchableOpacity
          style={styles.button}
          activeOpacity={0.8}
          onPress={handleStart}
        >
          <Text style={styles.buttonText}>COMEÇAR</Text>
        </TouchableOpacity>

      </View>

      {/* Rodapé */}
      <View style={styles.footer}>
        <Text style={styles.footerText}>
          INSPIRE · ALIGN · CAPTURE
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.bone,
    paddingHorizontal: 28,
    paddingTop: 65,
    paddingBottom: 35,
  },

  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },

  headerLabel: {
    fontFamily: 'GeistMono',
    fontSize: 9,
    letterSpacing: 1.5,
    color: COLORS.stone,
  },

  headerNumber: {
    fontFamily: 'GeistMono',
    fontSize: 10,
    color: COLORS.stone,
  },

  content: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: -15,
  },

  symbolContainer: {
    width: 100,
    height: 65,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 22,
  },

  circleLeft: {
    position: 'absolute',
    width: 54,
    height: 54,
    borderRadius: 27,
    borderWidth: 1.2,
    borderColor: COLORS.ink,
    left: 12,
  },

  circleRight: {
    position: 'absolute',
    width: 54,
    height: 54,
    borderRadius: 27,
    borderWidth: 1.2,
    borderColor: COLORS.ink,
    right: 12,
  },

  symbolContainer: {
  width: 130,
  height: 95,
  justifyContent: 'center',
  alignItems: 'center',
  marginBottom: 22,
},

circleLeft: {
  position: 'absolute',
  width: 78,
  height: 78,
  borderRadius: 39,
  borderWidth: 2.5,
  borderColor: COLORS.ink,
  left: 10,
},

circleRight: {
  position: 'absolute',
  width: 78,
  height: 78,
  borderRadius: 39,
  borderWidth: 2.5,
  borderColor: COLORS.ink,
  right: 10,
},

intersection: {
  position: 'absolute',
  width: 27,
  height: 27,
  borderRadius: 14,
  backgroundColor: COLORS.blue,
  borderWidth: 2,
  borderColor: COLORS.bone,
  justifyContent: 'center',
  alignItems: 'center',
},

lensCenter: {
  width: 11,
  height: 11,
  borderRadius: 6,
  borderWidth: 1.5,
  borderColor: COLORS.bone,
  backgroundColor: COLORS.blue,
},

 logo: {
  fontFamily: 'System',
  fontSize: 49,
  letterSpacing: 9,
  color: COLORS.ink,
},

  subtitle: {
    fontFamily: 'GeistMono',
    fontSize: 9,
    letterSpacing: 2,
    color: COLORS.stone,
    marginTop: 5,
  },

  separator: {
    width: 32,
    height: 1,
    backgroundColor: COLORS.sand,
    marginTop: 35,
    marginBottom: 25,
  },

  description: {
    fontFamily: 'Geist',
    fontSize: 15,
    lineHeight: 25,
    textAlign: 'center',
    color: COLORS.stone,
  },

  button: {
    width: 190,
    height: 48,
    backgroundColor: COLORS.ink,
    borderRadius: 40,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 45,
  },

  buttonText: {
    fontFamily: 'GeistMedium',
    fontSize: 10,
    letterSpacing: 2,
    color: COLORS.bone,
  },

  footer: {
    alignItems: 'center',
  },

  footerText: {
    fontFamily: 'GeistMono',
    fontSize: 9,
    letterSpacing: 1.5,
    color: COLORS.stone,
  },
});
