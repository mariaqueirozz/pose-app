
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { MaterialCommunityIcons } from '@expo/vector-icons';

import { useTheme } from '../theme/ThemeContext';

export default function HomeScreen({ onStart, onOpenProfile }) {
  const { colors, isDark } = useTheme();
  const styles = createStyles(colors);

  return (
    <View style={styles.container}>
      <StatusBar style={isDark ? 'light' : 'dark'} />

      <View style={styles.header}>
        <Text style={styles.headerLabel}>
          PHOTOGRAPHY, REIMAGINED.
        </Text>

        <TouchableOpacity
          style={styles.profileButton}
          onPress={onOpenProfile}
          activeOpacity={0.7}
          accessibilityLabel="Abrir perfil"
        >
          <MaterialCommunityIcons
            name="account-circle-outline"
            size={35}
            color={colors.ink}
          />
        </TouchableOpacity>
      </View>

      <View style={styles.content}>
        <View style={styles.symbolContainer}>
          <View style={styles.circleLeft} />
          <View style={styles.circleRight} />

          <View style={styles.intersection}>
            <View style={styles.lensCenter} />
          </View>
        </View>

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

        <TouchableOpacity
          style={styles.button}
          activeOpacity={0.8}
          onPress={onStart}
        >
          <Text style={styles.buttonText}>COMEÇAR</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.footer}>
        <Text style={styles.footerText}>
          INSPIRE · ALIGN · CAPTURE
        </Text>
      </View>
    </View>
  );
}

function createStyles(colors) {
  return StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: colors.bone,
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
      color: colors.stone,
    },

    profileButton: {
      width: 38,
      height: 38,
      alignItems: 'center',
      justifyContent: 'center',
    },

    content: {
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
      marginTop: -15,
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
      borderColor: colors.ink,
      left: 10,
    },

    circleRight: {
      position: 'absolute',
      width: 78,
      height: 78,
      borderRadius: 39,
      borderWidth: 2.5,
      borderColor: colors.ink,
      right: 10,
    },

    intersection: {
      position: 'absolute',
      width: 27,
      height: 27,
      borderRadius: 14,
      backgroundColor: colors.blue,
      borderWidth: 2,
      borderColor: colors.bone,
      justifyContent: 'center',
      alignItems: 'center',
    },

    lensCenter: {
      width: 11,
      height: 11,
      borderRadius: 6,
      borderWidth: 1.5,
      borderColor: colors.bone,
      backgroundColor: colors.blue,
    },

    logo: {
      fontFamily: 'System',
      fontSize: 49,
      letterSpacing: 9,
      color: colors.ink,
    },

    subtitle: {
      fontFamily: 'GeistMono',
      fontSize: 9,
      letterSpacing: 2,
      color: colors.stone,
      marginTop: 5,
    },

    separator: {
      width: 32,
      height: 1,
      backgroundColor: colors.sand,
      marginTop: 35,
      marginBottom: 25,
    },

    description: {
      fontFamily: 'Geist',
      fontSize: 15,
      lineHeight: 25,
      textAlign: 'center',
      color: colors.stone,
    },

    button: {
      width: 190,
      height: 48,
      backgroundColor: colors.ink,
      borderRadius: 40,
      justifyContent: 'center',
      alignItems: 'center',
      marginTop: 45,
    },

    buttonText: {
      fontFamily: 'GeistMedium',
      fontSize: 10,
      letterSpacing: 2,
      color: colors.bone,
    },

    footer: {
      alignItems: 'center',
    },

    footerText: {
      fontFamily: 'GeistMono',
      fontSize: 9,
      letterSpacing: 1.5,
      color: colors.stone,
    },
  });
}
