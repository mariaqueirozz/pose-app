
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
} from 'react-native';

import { StatusBar } from 'expo-status-bar';
import { COLORS } from '../theme/colors';
import { useTheme } from '../theme/ThemeContext';

export default function ProfileScreen({
  session,
  onBack,
  onSignOut,
}) {
  const {
    colors,
    themeMode,
    setThemeMode,
    isDark,
  } = useTheme();

  const styles = createStyles(colors);

  const user = session?.user;
  const name = user?.user_metadata?.full_name || 'Usuário POSEL';
  const email = user?.email || '';

  function confirmSignOut() {
    Alert.alert(
      'Sair da conta',
      'Tem certeza de que deseja sair do POSEL?',
      [
        {
          text: 'Cancelar',
          style: 'cancel',
        },
        {
          text: 'Sair',
          style: 'destructive',
          onPress: onSignOut,
        },
      ]
    );
  }

  const themeOptions = [
    { value: 'claro', label: 'Claro', icon: '☀' },
    { value: 'escuro', label: 'Escuro', icon: '☾' },
    { value: 'automatico', label: 'Automático', icon: '◐' },
  ];

  return (
    <View style={styles.container}>
      <StatusBar style={isDark ? 'light' : 'dark'} />

      <View style={styles.header}>
        <TouchableOpacity
            style={styles.backButton}
            onPress={onBack}
            activeOpacity={0.7}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
            <Text style={styles.backText}>← VOLTAR</Text>
            </TouchableOpacity>

        <Text style={styles.headerLabel}>MY ACCOUNT</Text>
      </View>

      <View style={styles.content}>
        <Text style={styles.eyebrow}>YOUR SPACE</Text>

        <Text style={styles.title}>Meu perfil.</Text>

        <View style={styles.avatar}>
          <Text style={styles.avatarText}>
            {name.charAt(0).toUpperCase()}
          </Text>
        </View>

        <Text style={styles.name}>{name}</Text>
        <Text style={styles.email}>{email}</Text>

        <View style={styles.separator} />

        <View style={styles.infoSection}>
          <Text style={styles.sectionLabel}>CONTA</Text>

          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Nome</Text>
            <Text style={styles.infoValue}>{name}</Text>
          </View>

          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>E-mail</Text>
            <Text style={styles.infoValue}>{email}</Text>
          </View>
        </View>

        <View style={styles.separator} />

        <View style={styles.settingsSection}>
          <Text style={styles.sectionLabel}>APARÊNCIA</Text>

          <Text style={styles.settingsDescription}>
            Escolha como o POSEL deve aparecer.
          </Text>

          <View style={styles.themeOptions}>
            {themeOptions.map((option) => {
              const selected = themeMode === option.value;

              return (
                <TouchableOpacity
                  key={option.value}
                  style={[
                    styles.themeOption,
                    selected && styles.themeOptionSelected,
                  ]}
                  onPress={() => setThemeMode(option.value)}
                  activeOpacity={0.75}
                >
                  <Text
                    style={[
                      styles.themeIcon,
                      selected && styles.themeTextSelected,
                    ]}
                  >
                    {option.icon}
                  </Text>

                  <Text
                    style={[
                      styles.themeLabel,
                      selected && styles.themeTextSelected,
                    ]}
                  >
                    {option.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        <TouchableOpacity
          style={styles.logoutButton}
          onPress={confirmSignOut}
          activeOpacity={0.8}
        >
          <Text style={styles.logoutText}>SAIR DA CONTA</Text>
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

    backButton: {
        minWidth: 105,
        minHeight: 48,
        paddingHorizontal: 8,
        justifyContent: 'center',
        alignItems: 'flex-start',
    },

    backText: {
    fontFamily: 'GeistMono',
    fontSize: 12,
    letterSpacing: 1.5,
    color: colors.ink,
    },

    headerLabel: {
      fontFamily: 'GeistMono',
      fontSize: 9,
      letterSpacing: 1.5,
      color: colors.stone,
    },

    content: {
      flex: 1,
      justifyContent: 'center',
    },

    eyebrow: {
      fontFamily: 'GeistMono',
      fontSize: 10,
      letterSpacing: 2,
      color: colors.blue,
      marginBottom: 8,
    },

    title: {
      fontFamily: 'InstrumentSerif',
      fontSize: 42,
      color: colors.ink,
      marginBottom: 25,
    },

    avatar: {
      width: 76,
      height: 76,
      borderRadius: 38,
      backgroundColor: colors.sand,
      alignItems: 'center',
      justifyContent: 'center',
      alignSelf: 'center',
      marginBottom: 15,
    },

    avatarText: {
      fontFamily: 'InstrumentSerif',
      fontSize: 38,
      color: colors.ink,
    },

    name: {
      fontFamily: 'GeistMedium',
      fontSize: 17,
      color: colors.ink,
      textAlign: 'center',
    },

    email: {
      fontFamily: 'Geist',
      fontSize: 12,
      color: colors.stone,
      textAlign: 'center',
      marginTop: 5,
    },

    separator: {
      height: 1,
      backgroundColor: colors.sand,
      marginVertical: 20,
    },

    infoSection: {
      gap: 14,
    },

    sectionLabel: {
      fontFamily: 'GeistMono',
      fontSize: 9,
      letterSpacing: 1.5,
      color: colors.blue,
      marginBottom: 3,
    },

    infoRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      gap: 15,
    },

    infoLabel: {
      fontFamily: 'Geist',
      fontSize: 13,
      color: colors.stone,
    },

    infoValue: {
      fontFamily: 'Geist',
      fontSize: 13,
      color: colors.ink,
      flexShrink: 1,
      textAlign: 'right',
    },

    settingsSection: {
      gap: 10,
    },

    settingsDescription: {
      fontFamily: 'Geist',
      fontSize: 12,
      lineHeight: 19,
      color: colors.stone,
    },

    themeOptions: {
      flexDirection: 'row',
      gap: 8,
      marginTop: 5,
    },

    themeOption: {
      flex: 1,
      minHeight: 65,
      borderWidth: 1,
      borderColor: colors.sand,
      borderRadius: 12,
      alignItems: 'center',
      justifyContent: 'center',
      gap: 5,
    },

    themeOptionSelected: {
      backgroundColor: colors.sand,
      borderColor: colors.blue,
    },

    themeIcon: {
      fontSize: 18,
      color: colors.stone,
    },

    themeLabel: {
      fontFamily: 'Geist',
      fontSize: 11,
      color: colors.ink,
    },

    themeTextSelected: {
      color: colors.ink,
      fontFamily: 'GeistMedium',
    },

    logoutButton: {
      height: 49,
      borderWidth: 1,
      borderColor: '#B85C50',
      borderRadius: 40,
      justifyContent: 'center',
      alignItems: 'center',
      marginTop: 22,
    },

    logoutText: {
      fontFamily: 'GeistMedium',
      fontSize: 10,
      letterSpacing: 1.5,
      color: '#B85C50',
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
