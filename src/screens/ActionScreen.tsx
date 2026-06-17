// src/screens/ActionScreen.tsx
import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Alert,
  ActivityIndicator,
  Linking,
} from 'react-native';
import { apiFetch } from '../api';
import { getSocket } from '../socket';
import { ProviderBadge } from '../components/ProviderBadge';
import { detectOperator } from '../utils/detectOperator';
import { USSD_FALLBACK } from '../utils/ussdFallback';
import { colors, spacing, borderRadius, commonStyles } from '../theme';

// ─── Types ────────────────────────────────────────────────────────────────────

interface Grossiste {
  id: string;
  name: string;
  mmo_provider: string;
  phone_number?: string;
  currency?: string;
}

interface ActionScreenProps {
  route: any;
  navigation: any;
}

// ─── Component ────────────────────────────────────────────────────────────────

export function ActionScreen({ route, navigation }: ActionScreenProps) {
  const {
    mode,
    boutiquierId,
    creditId,
    creditAmount,
    boutiquierPhone,
  } = route.params;

  const [amount, setAmount] = useState(creditAmount ? String(creditAmount) : '');
  const [grossistes, setGrossistes] = useState<Grossiste[]>([]);
  const [selectedGrossiste, setSelectedGrossiste] = useState<Grossiste | null>(null);
  const [grossistesLoading, setGrossistesLoading] = useState(false);
  const [loading, setLoading] = useState(false);
  const [showUSSDFallback, setShowUSSDFallback] = useState(false);
  const [ussdTimeout, setUssdTimeout] = useState<ReturnType<typeof setTimeout> | null>(null);

  // ── Fetch ─────────────────────────────────────────────────────────────────

  useEffect(() => {
    // Charger les grossistes pour les modes dépôt et crédit
    if (mode !== 'deposit' && mode !== 'credit') return;

    let cancelled = false;
    setGrossistesLoading(true);

    apiFetch('/grossistes')
      .then((data) => {
        if (!cancelled && Array.isArray(data)) {
          setGrossistes(data);
        }
      })
      .catch((err) => console.error('Erreur grossistes:', err))
      .finally(() => {
        if (!cancelled) setGrossistesLoading(false);
      });

    return () => {
      cancelled = true;
      if (ussdTimeout) clearTimeout(ussdTimeout);
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode]);

  // ── Helpers ───────────────────────────────────────────────────────────────

  /**
   * Currency derived from client-side operator detection.
   * The backend uses its own active-conf cache — we just need to send the correct
   * currency string so it can validate the amount format (NONE vs TWO decimals).
   * XAF/XOF are always integer amounts; GHS/KES use 2 decimals.
   */
  const getCurrency = (phone: string): string => {
    return detectOperator(phone)?.currency ?? 'XAF';
  };

  const formatAmount = (raw: string, phone: string): number => {
    const parsed = parseFloat(raw);
    const currency = getCurrency(phone);
    // XAF, XOF, RWF, UGX, TZS, CDF, MWK, SLE = integer; GHS, KES, MZN, ZMW = 2 decimals
    const integerCurrencies = ['XAF', 'XOF', 'RWF', 'UGX', 'TZS', 'CDF', 'MWK', 'SLE'];
    return integerCurrencies.includes(currency) ? Math.round(parsed) : parsed;
  };

  const formatError = (error: any): string => {
    if (!error) return 'Une erreur est survenue';
    if (typeof error.message === 'string' && !error.message.includes('[object')) {
      return error.message;
    }
    if (error.data?.error) return String(error.data.error);
    if (error.data?.message) return String(error.data.message);
    if (error.data?.failureReason?.failureMessage) {
      return String(error.data.failureReason.failureMessage);
    }
    return 'Une erreur est survenue. Veuillez réessayer.';
  };

  // ── Handlers ──────────────────────────────────────────────────────────────

  const handleDeposit = async () => {
    if (!amount) {
      Alert.alert('Erreur', 'Veuillez entrer un montant');
      return;
    }
    if (!selectedGrossiste) {
      Alert.alert('Erreur', 'Sélectionnez un fournisseur');
      return;
    }
    const phone = boutiquierPhone;
    if (!phone) {
      Alert.alert('Erreur', 'Numéro introuvable. Reconnectez-vous.');
      return;
    }
    const currency = getCurrency(phone);
    setLoading(true);
    try {
      const res = await apiFetch('/deposits', {
        method: 'POST',
        body: JSON.stringify({
          boutiquierId,
          phoneRaw: phone,
          amount: formatAmount(amount, phone),
          currency,
          // Indiquer le fournisseur concerné pour traçabilité côté backend
          grossisteId: selectedGrossiste.id,
        }),
      });

      if (res.status === 'ACCEPTED') {
        Alert.alert(
          'Dépôt initié ✓',
          `Commande de ${amount} ${currency} passée à ${selectedGrossiste.name}.\nValidez votre PIN sur votre téléphone.`,
          [{
            text: 'OK',
            onPress: () => {
              const timeout = setTimeout(() => setShowUSSDFallback(true), 30000);
              setUssdTimeout(timeout);
              navigation.goBack();
            },
          }]
        );
      } else if (res.status === 'REJECTED') {
        const reason = res.failureReason?.failureMessage ?? res.message ?? 'Dépôt rejeté';
        Alert.alert('Dépôt rejeté', String(reason));
      }
    } catch (error: any) {
      Alert.alert('Erreur', formatError(error));
    } finally {
      setLoading(false);
    }
  };

  const handleCredit = async () => {
    if (!amount || !selectedGrossiste) {
      Alert.alert('Erreur', 'Sélectionnez un fournisseur et entrez un montant');
      return;
    }
    const currency = selectedGrossiste.currency ?? 'XAF';
    setLoading(true);
    try {
      const res = await apiFetch('/payouts', {
        method: 'POST',
        body: JSON.stringify({
          boutiquierId,
          grossisteId: selectedGrossiste.id,
          amount: Math.round(parseFloat(amount)),
          currency,
        }),
      });

      if (res.status === 'ACCEPTED') {
        Alert.alert(
          'Crédit accordé ✓',
          `Le paiement de ${amount} ${currency} est en cours de transfert vers ${selectedGrossiste.name}. La livraison sera déclenchée dès confirmation.`,
          [{ text: 'OK', onPress: () => navigation.goBack() }]
        );
      } else {
        Alert.alert('Erreur', formatError(res));
      }
    } catch (error: any) {
      Alert.alert('Erreur', formatError(error));
    } finally {
      setLoading(false);
    }
  };

  const handleRepayment = async () => {
    const phone = boutiquierPhone;
    if (!phone) {
      Alert.alert('Erreur', 'Numéro introuvable. Reconnectez-vous.');
      return;
    }
    const currency = getCurrency(phone);
    setLoading(true);
    try {
      const res = await apiFetch('/repayments', {
        method: 'POST',
        body: JSON.stringify({
          boutiquierId,
          creditId,
          amount: formatAmount(amount, phone),
          currency,
          phoneRaw: phone,
        }),
      });

      if (res.status === 'ACCEPTED') {
        const socket = getSocket();
        socket.once('score:updated', () => {
          Alert.alert('Crédit remboursé ✓', 'Votre score a été recalculé.');
        });
        Alert.alert(
          'Remboursement initié ✓',
          'Validez votre PIN sur votre téléphone pour finaliser.',
          [{ text: 'OK', onPress: () => navigation.goBack() }]
        );
      } else {
        Alert.alert('Erreur', formatError(res));
      }
    } catch (error: any) {
      const isInsufficientBalance =
        error?.data?.failureCode === 'INSUFFICIENT_BALANCE' ||
        error?.message?.includes('INSUFFICIENT_BALANCE');
      if (isInsufficientBalance) {
        const op = detectOperator(phone);
        const cur = op?.currency ?? 'XAF';
        Alert.alert(
          'Solde insuffisant',
          `Votre compte ${op?.name ?? 'Mobile Money'} ne dispose pas des ${amount} ${cur} nécessaires. Rechargez et réessayez.`
        );
      } else {
        Alert.alert('Erreur', formatError(error));
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = () => {
    if (mode === 'deposit') handleDeposit();
    else if (mode === 'credit') handleCredit();
    else if (mode === 'repayment') handleRepayment();
  };

  // ── Derived UI ─────────────────────────────────────────────────────────────

  const getTitle = () => {
    if (mode === 'deposit') return 'Acheter du Stock';
    if (mode === 'credit') return 'Crédit Urgence';
    if (mode === 'repayment') return 'Rembourser le Crédit';
    return '';
  };

  const repaymentOp = detectOperator(boutiquierPhone ?? '');
  const repaymentCurrency = repaymentOp?.currency ?? 'XAF';

  // ── Render ─────────────────────────────────────────────────────────────────

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Text style={styles.backButton}>← Retour</Text>
        </TouchableOpacity>
        <Text style={styles.title}>{getTitle()}</Text>
      </View>

      <View style={styles.form}>

        {/* ── MODE CRÉDIT ── */}
        {mode === 'credit' && (
          <>
            <Text style={styles.label}>Sélectionner un fournisseur</Text>
            {grossistesLoading ? (
              <ActivityIndicator color={colors.primary} style={{ marginBottom: spacing.lg }} />
            ) : grossistes.length === 0 ? (
              <Text style={styles.emptyText}>Aucun fournisseur disponible</Text>
            ) : (
              <View style={styles.grossisteListContainer}>
                {grossistes.map((g) => (
                  <TouchableOpacity
                    key={g.id}
                    style={[
                      styles.grossisteCard,
                      selectedGrossiste?.id === g.id && styles.grossisteCardSelected,
                    ]}
                    onPress={() => setSelectedGrossiste(g)}
                    activeOpacity={0.7}
                  >
                    <Text style={[
                      styles.grossisteName,
                      selectedGrossiste?.id === g.id && styles.grossisteNameSelected,
                    ]}>
                      {g.name}
                    </Text>
                    {g.currency ? (
                      <Text style={[
                        styles.grossisteCurrency,
                        selectedGrossiste?.id === g.id && styles.grossisteNameSelected,
                      ]}>
                        {g.currency}
                      </Text>
                    ) : null}
                  </TouchableOpacity>
                ))}
              </View>
            )}

            <Text style={styles.label}>
              Montant ({selectedGrossiste?.currency ?? 'XAF'})
            </Text>
            <TextInput
              style={styles.input}
              placeholder="Entrez le montant"
              placeholderTextColor={colors.textLight}
              value={amount}
              onChangeText={setAmount}
              keyboardType="numeric"
              editable={!loading}
            />
          </>
        )}

        {/* ── MODE DÉPÔT ── */}
        {mode === 'deposit' && (
          <>
            <View style={styles.autoCard}>
              <Text style={styles.autoTitle}>Achat de stock — paiement automatique</Text>
              <Text style={styles.autoDescription}>
                Le prélèvement sera effectué sur votre compte{' '}
                {detectOperator(boutiquierPhone ?? '')?.name ?? 'Mobile Money'} ({boutiquierPhone}).{'\n'}
                Validez simplement le PIN sur votre téléphone après confirmation.
              </Text>
            </View>

            {/* Compte débité */}
            {(() => {
              const op = detectOperator(boutiquierPhone ?? '');
              return op ? (
                <View style={styles.operatorInfo}>
                  <ProviderBadge phoneNumber={boutiquierPhone ?? ''} />
                  <Text style={styles.operatorPhone}>{boutiquierPhone}</Text>
                </View>
              ) : null;
            })()}

            {/* Sélecteur de fournisseur */}
            <Text style={styles.label}>Sélectionner un fournisseur</Text>
            {grossistesLoading ? (
              <ActivityIndicator color={colors.primary} style={{ marginBottom: spacing.lg }} />
            ) : grossistes.length === 0 ? (
              <Text style={styles.emptyText}>Aucun fournisseur disponible</Text>
            ) : (
              <View style={styles.grossisteListContainer}>
                {grossistes.map((g) => (
                  <TouchableOpacity
                    key={g.id}
                    style={[
                      styles.grossisteCard,
                      selectedGrossiste?.id === g.id && styles.grossisteCardSelected,
                    ]}
                    onPress={() => setSelectedGrossiste(g)}
                    activeOpacity={0.7}
                  >
                    <Text style={[
                      styles.grossisteName,
                      selectedGrossiste?.id === g.id && styles.grossisteNameSelected,
                    ]}>
                      {g.name}
                    </Text>
                    <Text style={[
                      styles.grossisteCurrency,
                      selectedGrossiste?.id === g.id && styles.grossisteNameSelected,
                    ]}>
                      {g.mmo_provider?.includes('MTN') ? 'MTN MoMo' : g.mmo_provider?.includes('ORANGE') ? 'Orange Money' : g.mmo_provider ?? ''}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            )}

            <Text style={styles.label}>
              Montant ({getCurrency(boutiquierPhone ?? '')})
            </Text>
            <TextInput
              style={styles.input}
              placeholder="Entrez le montant"
              placeholderTextColor={colors.textLight}
              value={amount}
              onChangeText={setAmount}
              keyboardType="numeric"
              editable={!loading}
            />

            {/* USSD fallback après 30s */}
            {showUSSDFallback && (() => {
              const op = detectOperator(boutiquierPhone ?? '');
              const fallback = op?.provider
                ? USSD_FALLBACK[op.provider as keyof typeof USSD_FALLBACK]
                : null;
              return fallback ? (
                <TouchableOpacity
                  style={styles.ussdFallback}
                  onPress={() =>
                    Linking.openURL(`tel:${fallback.code.replace(/#/g, '%23')}`)
                  }
                >
                  <Text style={styles.ussdText}>📞 {fallback.label}</Text>
                  <Text style={styles.ussdSubtext}>Appuyez pour composer automatiquement</Text>
                </TouchableOpacity>
              ) : null;
            })()}
          </>
        )}

        {/* ── MODE REMBOURSEMENT ── */}
        {mode === 'repayment' && (
          <>
            <View style={styles.autoCard}>
              <Text style={styles.autoTitle}>Remboursement automatique</Text>
              <Text style={styles.autoDescription}>
                Le prélèvement sera effectué directement sur votre compte{' '}
                {repaymentOp?.name ?? 'Mobile Money'} ({boutiquierPhone}).{'\n'}
                Aucune saisie requise — validez simplement le PIN sur votre téléphone.
              </Text>
            </View>

            <Text style={styles.label}>Montant à rembourser</Text>
            <Text style={styles.readOnlyValue}>
              {parseFloat(amount).toLocaleString('fr-CM')} {repaymentCurrency}
            </Text>

            {repaymentOp ? (
              <View style={styles.operatorInfo}>
                <ProviderBadge phoneNumber={boutiquierPhone ?? ''} />
                <Text style={styles.operatorPhone}>{boutiquierPhone}</Text>
              </View>
            ) : null}

            <View style={styles.balanceWarning}>
              <Text style={styles.balanceWarningText}>
                ⚠️ Assurez-vous d'avoir au moins{' '}
                {parseFloat(amount).toLocaleString('fr-CM')} {repaymentCurrency}{' '}
                disponibles avant de valider.
              </Text>
            </View>
          </>
        )}

        <TouchableOpacity
          style={[styles.button, loading && styles.buttonDisabled]}
          onPress={handleSubmit}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color={colors.white} />
          ) : (
            <Text style={styles.buttonText}>
              {mode === 'deposit'
                ? 'Initier le dépôt'
                : mode === 'credit'
                ? 'Demander le crédit'
                : 'Confirmer le remboursement'}
            </Text>
          )}
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: colors.grayLight,
  },
  backButton: {
    fontSize: 16,
    fontWeight: '400' as const,
    color: colors.primary,
    marginRight: spacing.md,
  },
  title: {
    fontSize: 20,
    fontWeight: '600' as const,
    color: colors.primary,
  },
  form: {
    padding: spacing.lg,
  },
  label: {
    fontSize: 16,
    fontWeight: '400' as const,
    color: colors.text,
    marginBottom: spacing.sm,
  },
  input: {
    ...commonStyles.input,
    marginBottom: spacing.lg,
  },
  grossisteListContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginBottom: spacing.lg,
  },
  emptyText: {
    fontSize: 14,
    fontWeight: '400' as const,
    color: colors.textLight,
    marginBottom: spacing.lg,
    textAlign: 'center',
  },
  grossisteCard: {
    ...commonStyles.card,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.grayLight,
    alignItems: 'center',
    minWidth: 140,
    flex: 1,
  },
  grossisteCardSelected: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  grossisteName: {
    fontSize: 16,
    fontWeight: '500' as const,
    color: colors.text,
    textAlign: 'center',
  },
  grossisteCurrency: {
    fontSize: 12,
    fontWeight: '400' as const,
    color: colors.textLight,
    marginTop: 2,
  },
  grossisteNameSelected: {
    color: colors.white,
  },
  autoCard: {
    backgroundColor: '#F0FDF4',
    borderRadius: borderRadius.md,
    borderLeftWidth: 4,
    borderLeftColor: colors.success,
    padding: spacing.md,
    marginBottom: spacing.lg,
  },
  autoTitle: {
    fontSize: 16,
    fontWeight: '600' as const,
    color: '#166534',
    marginBottom: spacing.xs,
  },
  autoDescription: {
    fontSize: 14,
    fontWeight: '400' as const,
    color: '#166534',
    lineHeight: 20,
  },
  readOnlyValue: {
    fontSize: 28,
    fontWeight: '700' as const,
    color: colors.primary,
    marginBottom: spacing.lg,
  },
  operatorInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.lg,
    gap: spacing.sm,
  },
  operatorPhone: {
    fontSize: 16,
    fontWeight: '400' as const,
    color: colors.textLight,
  },
  balanceWarning: {
    backgroundColor: '#FEF3C7',
    borderLeftWidth: 3,
    borderLeftColor: colors.warning,
    padding: spacing.sm,
    borderRadius: borderRadius.sm,
    marginBottom: spacing.lg,
  },
  balanceWarningText: {
    fontSize: 14,
    fontWeight: '400' as const,
    color: '#92400E',
  },
  ussdFallback: {
    backgroundColor: colors.warning,
    padding: spacing.md,
    borderRadius: borderRadius.md,
    marginBottom: spacing.lg,
  },
  ussdText: {
    fontSize: 16,
    fontWeight: '600' as const,
    color: colors.white,
    textAlign: 'center',
  },
  ussdSubtext: {
    fontSize: 14,
    fontWeight: '400' as const,
    color: colors.white,
    textAlign: 'center',
    marginTop: spacing.xs,
    opacity: 0.85,
  },
  button: {
    ...commonStyles.button,
    backgroundColor: colors.primary,
    marginTop: spacing.md,
  },
  buttonDisabled: {
    backgroundColor: colors.grayLight,
  },
  buttonText: {
    ...commonStyles.buttonText,
  },
});
