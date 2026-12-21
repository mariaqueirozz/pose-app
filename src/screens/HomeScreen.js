import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { MaterialCommunityIcons } from '@expo/vector-icons';

import { useTheme } from '../theme/ThemeContext';
import PoseLogo from '../components/PoseLogo';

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
        {/* LOGO DENTRO DO VISOR */}
        <View style={styles.viewfinder}>
          <View style={[styles.corner, styles.cornerTopLeft]} />
          <View style={[styles.corner, styles.cornerTopRight]} />
          <View style={[styles.corner, styles.cornerBottomLeft]} />
          <View style={[styles.corner, styles.cornerBottomRight]} />

          <PoseLogo width={232} color={colors.ink} />

          <Text style={styles.subtitle}>
            YOUR POSE. YOUR MOMENT.
          </Text>
        </View>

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

    viewfinder: {
      width: 300,
      height: 230,
      justifyContent: 'center',
      alignItems: 'center',
    },

    corner: {
      position: 'absolute',
      width: 34,
      height: 34,
      borderColor: colors.ink,
    },

    cornerTopLeft: {
      top: 0,
      left: 0,
      borderTopWidth: 2,
      borderLeftWidth: 2,
    },

    cornerTopRight: {
      top: 0,
      right: 0,
      borderTopWidth: 2,
      borderRightWidth: 2,
    },

    cornerBottomLeft: {
      bottom: 0,
      left: 0,
      borderBottomWidth: 2,
      borderLeftWidth: 2,
    },

    cornerBottomRight: {
      bottom: 0,
      right: 0,
      borderBottomWidth: 2,
      borderRightWidth: 2,
    },

    subtitle: {
      fontFamily: 'GeistMono',
      fontSize: 9,
      letterSpacing: 2,
      color: colors.stone,
      marginTop: 18,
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
      backgroundColor: colors.accent,
      borderRadius: 40,
      justifyContent: 'center',
      alignItems: 'center',
      marginTop: 45,
    },

    buttonText: {
      fontFamily: 'GeistMedium',
      fontSize: 10,
      letterSpacing: 2,
      color: colors.onAccent,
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