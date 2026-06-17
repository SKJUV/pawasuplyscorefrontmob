// src/screens/DashboardScreen.tsx
import React, { useEffect, useRef, useState, useCallback } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, RefreshControl } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { apiFetch } from '../api';
import { getSocket, joinBoutiquier } from '../socket';
import { ScoreGauge } from '../components/ScoreGauge';
import { ScoreHistoryChart } from '../components/ScoreHistoryChart';
import { colors, spacing, borderRadius, commonStyles } from '../theme';

interface Boutiquier {
  id: string;
  name: string;
  phone_number: string;
  category: string;
  credit_limit: string;
  current_score: string;
  activeCredit?: {
    id: string;
    amount: string;
    status: string;
    due_date: string;
    grossiste_name: string;
  };
}

interface ScoreHistoryEntry {
  score: number;
  category: string;
  recorded_at: string;
}

interface DashboardScreenProps {
  route: any;
  navigation: any;
}

export function DashboardScreen({ route, navigation }: DashboardScreenProps) {
  const { boutiquierId } = route.params;
  const [boutiquier, setBoutiquier] = useState<Boutiquier | null>(null);
  const [scoreHistory, setScoreHistory] = useState<ScoreHistoryEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Ref to keep latest boutiquier value accessible inside socket handler without stale closure
  const boutiquierRef = useRef<Boutiquier | null>(null);
  boutiquierRef.current = boutiquier;

  const fetchBoutiquier = async () => {
    try {
      const [data, history] = await Promise.all([
        apiFetch(`/boutiquiers/${boutiquierId}`),
        apiFetch(`/boutiquiers/${boutiquierId}/score-history?limit=10`).catch(() => []),
      ]);
      setBoutiquier(data);
      if (Array.isArray(history)) {
        setScoreHistory(history.map((h: any) => ({
          score: parseFloat(h.score),
          category: h.category,
          recorded_at: h.recorded_at,
        })));
      }
    } catch (error) {
      console.error('Error fetching boutiquier:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      fetchBoutiquier();
    }, [boutiquierId])
  );

  useEffect(() => {
    const socket = getSocket();
    joinBoutiquier(boutiquierId);

    const handleScoreUpdate = ({ finalScore, category, creditLimit }: { finalScore: number; category: string; creditLimit: number }) => {
      const current = boutiquierRef.current;
      if (current) {
        setBoutiquier({
          ...current,
          current_score: finalScore.toString(),
          category,
          credit_limit: creditLimit.toString(),
        });
        // Append new score point to history chart for live update
        setScoreHistory(prev => [
          ...prev,
          { score: finalScore, category, recorded_at: new Date().toISOString() },
        ]);
      }
    };

    socket.on('score:updated', handleScoreUpdate);

    return () => {
      socket.off('score:updated', handleScoreUpdate);
    };
  }, [boutiquierId]); // no longer depends on boutiquier — uses ref instead

  const onRefresh = () => {
    setRefreshing(true);
    fetchBoutiquier();
  };

  const handleLogout = async () => {
    await AsyncStorage.removeItem('boutiquier');
    navigation.replace('Login');
  };

  const getCreditStatus = () => {
    if (!boutiquier?.activeCredit) return null;
    const { status, due_date } = boutiquier.activeCredit;
    const dueDate = new Date(due_date);
    const today = new Date();
    const isOverdue = dueDate < today;

    if (status === 'ACTIVE' && isOverdue) {
      return { text: 'En retard !', color: colors.error };
    }
    if (status === 'ACTIVE') {
      return { text: 'Crédit actif', color: colors.success };
    }
    if (status === 'PENDING_DELIVERY') {
      return { text: 'En cours de livraison', color: colors.warning };
    }
    if (status === 'REPAID') {
      return { text: 'Remboursé', color: colors.success };
    }
    return null;
  };

  const creditStatus = getCreditStatus();

  if (loading) {
    return (
      <View style={styles.container}>
        <Text style={styles.loadingText}>Chargement...</Text>
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.container}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
    >
      <View style={styles.header}>
        <Text style={styles.welcomeText}>Bonjour,</Text>
        <Text style={styles.nameText}>{boutiquier?.name}</Text>
      </View>

      <View style={styles.scoreSection}>
        <ScoreGauge score={parseFloat(boutiquier?.current_score || '0')} size={200} />
        <View style={styles.categoryBadge}>
          <Text style={styles.categoryText}>{boutiquier?.category}</Text>
        </View>
      </View>

      {scoreHistory.length > 1 && (
        <View style={styles.chartCard}>
          <Text style={styles.chartTitle}>Évolution du score (30 jours)</Text>
          <ScoreHistoryChart data={scoreHistory} />
        </View>
      )}

      <View style={styles.infoCard}>
        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Limite de crédit</Text>
          <Text style={styles.infoValue}>
            {parseFloat(boutiquier?.credit_limit || '0').toLocaleString()} XAF
          </Text>
        </View>
        {creditStatus && (
          <View style={styles.creditStatus}>
            <Text style={[styles.creditStatusText, { color: creditStatus.color }]}>
              {creditStatus.text}
            </Text>
          </View>
        )}
      </View>

      {boutiquier?.activeCredit && (
        <View style={styles.creditCard}>
          <Text style={styles.cardTitle}>Crédit en cours</Text>
          <View style={styles.creditRow}>
            <Text style={styles.creditLabel}>Montant</Text>
            <Text style={styles.creditAmount}>
              {parseFloat(boutiquier.activeCredit.amount).toLocaleString()} XAF
            </Text>
          </View>
          <View style={styles.creditRow}>
            <Text style={styles.creditLabel}>Grossiste</Text>
            <Text style={styles.creditValue}>{boutiquier.activeCredit.grossiste_name}</Text>
          </View>
          <View style={styles.creditRow}>
            <Text style={styles.creditLabel}>Échéance</Text>
            <Text style={styles.creditValue}>
              {new Date(boutiquier.activeCredit.due_date).toLocaleDateString('fr-FR')}
            </Text>
          </View>
        </View>
      )}

      <View style={styles.actionsSection}>
        <TouchableOpacity
          style={styles.actionButton}
          onPress={() => navigation.navigate('Action', {
            mode: 'deposit',
            boutiquierId,
            boutiquierPhone: boutiquier?.phone_number, // numéro stocké — pas de saisie
          })}
        >
          <Text style={styles.actionButtonText}>Acheter du Stock</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.actionButton,
            boutiquier?.activeCredit && styles.actionButtonDisabled,
          ]}
          onPress={() => navigation.navigate('Action', {
            mode: 'credit',
            boutiquierId,
            boutiquierPhone: boutiquier?.phone_number,
          })}
          disabled={!!boutiquier?.activeCredit}
        >
          <Text style={styles.actionButtonText}>Crédit Urgence</Text>
        </TouchableOpacity>

        {boutiquier?.activeCredit?.status === 'ACTIVE' && (
          <TouchableOpacity
            style={[styles.actionButton, styles.repaymentButton]}
            onPress={() =>
              navigation.navigate('Action', {
                mode: 'repayment',
                boutiquierId,
                creditId: boutiquier.activeCredit?.id,
                creditAmount: boutiquier.activeCredit?.amount,
                // Passer le numéro du boutiquier directement — pas besoin de le ressaisir
                boutiquierPhone: boutiquier.phone_number,
              })
            }
          >
            <Text style={styles.actionButtonText}>Rembourser</Text>
          </TouchableOpacity>
        )}
      </View>

      <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
        <Text style={styles.logoutButtonText}>Déconnexion</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  loadingText: {
    fontSize: 16,
    fontWeight: '400' as const,
    color: colors.text,
    textAlign: 'center',
    marginTop: spacing.xxl,
  },
  header: {
    padding: spacing.xl,
    alignItems: 'center',
  },
  welcomeText: {
    fontSize: 18,
    fontWeight: '400' as const,
    color: colors.textLight,
  },
  nameText: {
    fontSize: 24,
    fontWeight: '600' as const,
    color: colors.primary,
  },
  scoreSection: {
    alignItems: 'center',
    paddingVertical: spacing.xl,
  },
  categoryBadge: {
    marginTop: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    backgroundColor: colors.primaryLight,
    borderRadius: borderRadius.xl,
  },
  categoryText: {
    fontSize: 20,
    fontWeight: '600' as const,
    color: colors.white,
  },
  infoCard: {
    ...commonStyles.card,
    marginHorizontal: spacing.lg,
    marginBottom: spacing.lg,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  infoLabel: {
    fontSize: 16,
    fontWeight: '400' as const,
    color: colors.textLight,
  },
  infoValue: {
    fontSize: 16,
    fontWeight: '600' as const,
    color: colors.primary,
  },
  creditStatus: {
    marginTop: spacing.md,
    alignItems: 'center',
  },
  creditStatusText: {
    fontSize: 16,
    fontWeight: '600' as const,
    color: colors.text,
  },
  creditCard: {
    ...commonStyles.card,
    marginHorizontal: spacing.lg,
    marginBottom: spacing.lg,
    backgroundColor: colors.primaryLight,
  },
  cardTitle: {
    fontSize: 20,
    fontWeight: '600' as const,
    color: colors.white,
    marginBottom: spacing.md,
  },
  creditRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: spacing.sm,
  },
  creditLabel: {
    fontSize: 16,
    fontWeight: '400' as const,
    color: colors.white,
  },
  creditAmount: {
    fontSize: 16,
    fontWeight: '600' as const,
    color: colors.white,
  },
  creditValue: {
    fontSize: 16,
    fontWeight: '400' as const,
    color: colors.white,
  },
  actionsSection: {
    paddingHorizontal: spacing.lg,
    marginBottom: spacing.xl,
  },
  actionButton: {
    ...commonStyles.button,
    marginBottom: spacing.md,
    backgroundColor: colors.primary,
  },
  actionButtonDisabled: {
    backgroundColor: colors.grayLight,
  },
  repaymentButton: {
    backgroundColor: colors.success,
  },
  actionButtonText: {
    ...commonStyles.buttonText,
  },
  logoutButton: {
    marginHorizontal: spacing.lg,
    marginBottom: spacing.xxl,
    paddingVertical: spacing.md,
    borderWidth: 1,
    borderColor: colors.error,
    borderRadius: borderRadius.md,
    alignItems: 'center',
  },
  logoutButtonText: {
    color: colors.error,
    fontSize: 16,
    fontWeight: '600' as const,
  },
  chartCard: {
    ...commonStyles.card,
    marginHorizontal: spacing.lg,
    marginBottom: spacing.lg,
  },
  chartTitle: {
    fontSize: 16,
    fontWeight: '600' as const,
    color: colors.text,
    marginBottom: spacing.md,
  },
});
