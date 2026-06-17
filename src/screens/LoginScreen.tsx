// src/screens/LoginScreen.tsx
import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Alert, KeyboardAvoidingView, Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { apiFetch } from '../api';
import { API_URL } from '../config';
import { colors, spacing, borderRadius, typography, commonStyles } from '../theme';
import { normalizePhone } from '../utils/normalizePhone';

interface LoginScreenProps {
  navigation: any;
}

export function LoginScreen({ navigation }: LoginScreenProps) {
  const [phoneNumber, setPhoneNumber] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleLogin = async () => {
    if (!phoneNumber || phoneNumber.length < 9) {
      setError('Veuillez entrer un numéro de téléphone valide');
      return;
    }

    const phone = normalizePhone(phoneNumber);
    if (phone.length < 12) {
      setError('Veuillez entrer un numéro de téléphone valide');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const boutiquier = await apiFetch(`/boutiquiers/${phone}`);
      await AsyncStorage.setItem('boutiquier', JSON.stringify(boutiquier));
      navigation.replace('Dashboard', { boutiquierId: boutiquier.id });
    } catch (err: any) {
      if (err.status === 404) {
        setError('Numéro non trouvé. Contactez votre grossiste.');
      } else if (err.network || err.status === 0) {
        const details = err.message ? ` ${err.message}` : '';
        setError(`Serveur inaccessible (${API_URL}). Vérifiez que le backend tourne.${details}`);
      } else {
        setError('Erreur de connexion. Veuillez réessayer.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={styles.container}
    >
      <View style={styles.content}>
        <View style={styles.header}>
          <Text style={styles.title}>PawaSupply</Text>
          <Text style={styles.subtitle}>Score</Text>
        </View>

        <View style={styles.form}>
          <Text style={styles.label}>Numéro de téléphone</Text>
          <TextInput
            style={[styles.input, error && styles.inputError]}
            placeholder="+237 6XX XXX XXX"
            placeholderTextColor={colors.textLight}
            value={phoneNumber}
            onChangeText={setPhoneNumber}
            keyboardType="phone-pad"
            maxLength={15}
            editable={!loading}
          />
          {error ? <Text style={styles.error}>{error}</Text> : null}

          <TouchableOpacity
            style={[styles.button, loading && styles.buttonDisabled]}
            onPress={handleLogin}
            disabled={loading}
          >
            <Text style={styles.buttonText}>
              {loading ? 'Connexion...' : 'Se connecter'}
            </Text>
          </TouchableOpacity>
        </View>

        <View style={styles.footer}>
          <Text style={styles.footerText}>
            Entrez votre numéro de téléphone pour accéder à votre compte
          </Text>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: spacing.xl,
  },
  header: {
    alignItems: 'center',
    marginBottom: spacing.xxl,
  },
  title: {
    ...typography.h1,
    color: colors.primary,
    marginBottom: spacing.xs,
  },
  subtitle: {
    ...typography.h2,
    color: colors.primaryDark,
  },
  form: {
    marginBottom: spacing.xxl,
  },
  label: {
    ...typography.body,
    marginBottom: spacing.sm,
    color: colors.text,
  },
  input: {
    ...commonStyles.input,
    marginBottom: spacing.md,
    fontSize: 18,
  },
  inputError: {
    borderColor: colors.error,
  },
  error: {
    ...typography.small,
    color: colors.error,
    marginBottom: spacing.md,
  },
  button: {
    ...commonStyles.button,
    backgroundColor: colors.primary,
  },
  buttonDisabled: {
    backgroundColor: colors.grayLight,
  },
  buttonText: {
    ...commonStyles.buttonText,
  },
  footer: {
    alignItems: 'center',
  },
  footerText: {
    ...typography.small,
    textAlign: 'center',
    color: colors.textLight,
  },
});
