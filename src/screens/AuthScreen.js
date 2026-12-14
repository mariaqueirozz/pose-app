
import { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  ActivityIndicator,
} from 'react-native';

import { COLORS } from '../theme/colors';
import { supabase } from '../lib/supabase';

export default function AuthScreen() {
  const [mode, setMode] = useState('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);

  const isRegister = mode === 'register';

  async function handleSubmit() {
    setMessage('');

    const cleanEmail = email.trim().toLowerCase();

    if (!cleanEmail || !password) {
      setMessage('Preencha o e-mail e a senha.');
      return;
    }

    if (isRegister && !name.trim()) {
      setMessage('Informe seu nome.');
      return;
    }

    if (isRegister && password.length < 6) {
      setMessage('A senha precisa ter pelo menos 6 caracteres.');
      return;
    }

    try {
      setLoading(true);

      if (isRegister) {
        const { data, error } = await supabase.auth.signUp({
          email: cleanEmail,
          password,
          options: {
            data: {
              full_name: name.trim(),
            },
          },
        });

        if (error) throw error;

        if (data.session) {
          setMessage('Conta criada! Bem-vindo ao POSEL.');
        } else {
          setMessage(
            'Cadastro realizado! Confira seu e-mail para confirmar a conta antes de entrar.'
          );
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email: cleanEmail,
          password,
        });

        if (error) throw error;
      }
    } catch (error) {
      setMessage(error.message || 'Não foi possível realizar a operação.');
    } finally {
      setLoading(false);
    }
  }

  async function handleForgotPassword() {
    setMessage('');

    const cleanEmail = email.trim().toLowerCase();

    if (!cleanEmail) {
      setMessage('Digite seu e-mail para recuperar a senha.');
      return;
    }

    try {
      setLoading(true);

      const { error } = await supabase.auth.resetPasswordForEmail(
        cleanEmail
      );

      if (error) throw error;

      setMessage('Enviamos as instruções de recuperação para seu e-mail.');
    } catch (error) {
      setMessage(error.message || 'Não foi possível enviar o e-mail.');
    } finally {
      setLoading(false);
    }
  }

  function changeMode(nextMode) {
    setMode(nextMode);
    setMessage('');
    setPassword('');
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        contentContainerStyle={styles.scroll}
        keyboardShouldPersistTaps="handled"
      >
        <Text style={styles.topLabel}>PHOTOGRAPHY, REIMAGINED.</Text>

        <View style={styles.content}>
          <Text style={styles.logo}>POSEL</Text>

          <Text style={styles.subtitle}>
            YOUR POSE. YOUR MOMENT.
          </Text>

          <View style={styles.separator} />

          <Text style={styles.title}>
            {isRegister ? 'Crie sua conta.' : 'Bem-vindo de volta.'}
          </Text>

          <Text style={styles.description}>
            {isRegister
              ? 'Comece a registrar seus momentos.'
              : 'Entre para continuar sua experiência.'}
          </Text>

          {isRegister && (
            <View style={styles.field}>
              <Text style={styles.label}>NOME</Text>
              <TextInput
                style={styles.input}
                placeholder="Seu nome"
                placeholderTextColor={COLORS.stone}
                value={name}
                onChangeText={setName}
                autoCapitalize="words"
                editable={!loading}
              />
            </View>
          )}

          <View style={styles.field}>
            <Text style={styles.label}>E-MAIL</Text>
            <TextInput
              style={styles.input}
              placeholder="seu@email.com"
              placeholderTextColor={COLORS.stone}
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              editable={!loading}
            />
          </View>

          <View style={styles.field}>
            <Text style={styles.label}>SENHA</Text>
            <TextInput
              style={styles.input}
              placeholder="Sua senha"
              placeholderTextColor={COLORS.stone}
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              autoCapitalize="none"
              editable={!loading}
            />
          </View>

          {!isRegister && (
            <TouchableOpacity
              style={styles.forgotButton}
              onPress={handleForgotPassword}
              disabled={loading}
            >
              <Text style={styles.forgotText}>
                Esqueci minha senha
              </Text>
            </TouchableOpacity>
          )}

          {!!message && (
            <Text style={styles.message}>
              {message}
            </Text>
          )}

          <TouchableOpacity
            style={[styles.button, loading && styles.disabled]}
            onPress={handleSubmit}
            disabled={loading}
            activeOpacity={0.8}
          >
            {loading ? (
              <ActivityIndicator color={COLORS.bone} />
            ) : (
              <Text style={styles.buttonText}>
                {isRegister ? 'CRIAR CONTA' : 'ENTRAR'}
              </Text>
            )}
          </TouchableOpacity>

          <View style={styles.switchContainer}>
            <Text style={styles.switchText}>
              {isRegister
                ? 'Já possui uma conta? '
                : 'Ainda não tem uma conta? '}
            </Text>

            <TouchableOpacity
              onPress={() =>
                changeMode(isRegister ? 'login' : 'register')
              }
              disabled={loading}
            >
              <Text style={styles.switchAction}>
                {isRegister ? 'Entrar' : 'Cadastre-se'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        <Text style={styles.footer}>
          INSPIRE · ALIGN · CAPTURE
        </Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.bone,
  },

  scroll: {
    flexGrow: 1,
    paddingHorizontal: 28,
    paddingTop: 65,
    paddingBottom: 30,
    justifyContent: 'space-between',
  },

  topLabel: {
    fontFamily: 'GeistMono',
    fontSize: 9,
    letterSpacing: 1.5,
    color: COLORS.stone,
  },

  content: {
    width: '100%',
    alignItems: 'center',
    paddingVertical: 35,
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
    marginTop: 30,
    marginBottom: 28,
  },

  title: {
    fontFamily: 'Geist',
    fontSize: 23,
    color: COLORS.ink,
    marginBottom: 8,
  },

  description: {
    fontFamily: 'Geist',
    fontSize: 13,
    color: COLORS.stone,
    marginBottom: 28,
    textAlign: 'center',
  },

  field: {
    width: '100%',
    marginBottom: 17,
  },

  label: {
    fontFamily: 'GeistMono',
    fontSize: 9,
    letterSpacing: 1.5,
    color: COLORS.stone,
    marginBottom: 8,
  },

  input: {
    width: '100%',
    height: 49,
    borderWidth: 1,
    borderColor: COLORS.sand,
    borderRadius: 8,
    paddingHorizontal: 15,
    color: COLORS.ink,
    fontFamily: 'Geist',
    fontSize: 14,
  },

  forgotButton: {
    alignSelf: 'flex-end',
    paddingVertical: 8,
  },

  forgotText: {
    fontFamily: 'Geist',
    fontSize: 12,
    color: COLORS.blue,
  },

  message: {
    width: '100%',
    fontFamily: 'Geist',
    fontSize: 12,
    color: COLORS.blue,
    textAlign: 'center',
    marginVertical: 12,
  },

  button: {
    width: '100%',
    height: 50,
    backgroundColor: COLORS.ink,
    borderRadius: 40,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 22,
  },

  disabled: {
    opacity: 0.6,
  },

  buttonText: {
    fontFamily: 'GeistMedium',
    fontSize: 10,
    letterSpacing: 2,
    color: COLORS.bone,
  },

  switchContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 25,
    flexWrap: 'wrap',
  },

  switchText: {
    fontFamily: 'Geist',
    fontSize: 12,
    color: COLORS.stone,
  },

  switchAction: {
    fontFamily: 'GeistMedium',
    fontSize: 12,
    color: COLORS.blue,
  },

  footer: {
    fontFamily: 'GeistMono',
    fontSize: 9,
    letterSpacing: 1.5,
    color: COLORS.stone,
    textAlign: 'center',
  },
});
