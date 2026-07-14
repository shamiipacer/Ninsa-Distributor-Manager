import {
  View, Text, ScrollView, StyleSheet, RefreshControl,
  ActivityIndicator, TouchableOpacity, Platform,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useColors } from '@/hooks/useColors';
import { useGetMe, useGetDistributorDashboardSummary, useListInvoices, useListPayments } from '@workspace/api-client-react';

const formatRs = (n: number) =>
  `Rs. ${Math.round(n).toLocaleString('en-PK')}`;

const STATUS_COLORS: Record<string, string> = {
  paid: '#22c55e',
  partial: '#f59e0b',
  pending: '#ef4444',
};

const METHOD_ICONS: Record<string, string> = {
  cash: 'cash-outline',
  bank: 'card-outline',
  jazzcash: 'phone-portrait-outline',
  easypaisa: 'phone-portrait-outline',
};

export default function HomeScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { data: me, isLoading: meLoading } = useGetMe();
  const distributorId = me?.distributorId ?? undefined;

  const {
    data: summary,
    isLoading: summaryLoading,
    isError: summaryError,
    refetch: refetchSummary,
  } = useGetDistributorDashboardSummary();

  const { data: invoices, isLoading: invLoading, refetch: refetchInv } = useListInvoices(
    distributorId ? { distributorId } : undefined,
  );

  const { data: payments, isLoading: payLoading, refetch: refetchPay } = useListPayments(
    distributorId ? { distributorId } : undefined,
  );

  const isRefreshing = false;
  const onRefresh = () => {
    refetchSummary();
    refetchInv();
    refetchPay();
  };

  const isLoading = meLoading || summaryLoading;
  const webTop = Platform.OS === 'web' ? 67 : 0;

  if (isLoading) {
    return (
      <View style={[styles.center, { backgroundColor: colors.background }]}>
        <ActivityIndicator color={colors.primary} size="large" />
      </View>
    );
  }

  if (summaryError) {
    return (
      <View style={[styles.center, { backgroundColor: colors.background }]}>
        <Ionicons name="cloud-offline-outline" size={40} color={colors.mutedForeground} />
        <Text style={[styles.errorMsg, { color: colors.mutedForeground }]}>Could not load data</Text>
        <TouchableOpacity onPress={onRefresh} style={[styles.retryBtn, { backgroundColor: colors.primary }]}>
          <Text style={{ color: '#fff', fontFamily: 'Inter_500Medium', fontSize: 14 }}>Retry</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const recentInvoices = (invoices ?? []).slice(-3).reverse();
  const recentPayments = (payments ?? []).slice(-3).reverse();

  const now = new Date();
  const hour = now.getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';

  return (
    <ScrollView
      style={[styles.root, { backgroundColor: colors.background }]}
      contentContainerStyle={{ paddingTop: insets.top + webTop + 16, paddingBottom: insets.bottom + 100, paddingHorizontal: 20 }}
      showsVerticalScrollIndicator={false}
      refreshControl={<RefreshControl refreshing={isRefreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
    >
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={[styles.greeting, { color: colors.mutedForeground }]}>{greeting}</Text>
          <Text style={[styles.name, { color: colors.foreground }]}>{summary?.distributorName ?? me?.name ?? 'Distributor'}</Text>
        </View>
        <View style={[styles.avatar, { backgroundColor: colors.primary }]}>
          <Text style={styles.avatarText}>
            {(summary?.distributorName ?? me?.name ?? 'D').charAt(0).toUpperCase()}
          </Text>
        </View>
      </View>

      {/* Balance Hero Card */}
      <View style={[styles.heroCard, { backgroundColor: '#0f172a' }]}>
        <View style={styles.heroInner}>
          <Text style={styles.heroLabel}>Outstanding Balance</Text>
          <Text style={styles.heroAmount}>{formatRs(summary?.outstanding ?? 0)}</Text>
          <View style={styles.heroDivider} />
          <View style={styles.heroRow}>
            <View style={styles.heroStat}>
              <Text style={styles.heroStatLabel}>Total Purchase</Text>
              <Text style={styles.heroStatVal}>{formatRs(summary?.totalPurchase ?? 0)}</Text>
            </View>
            <View style={styles.heroSeparator} />
            <View style={styles.heroStat}>
              <Text style={styles.heroStatLabel}>Total Paid</Text>
              <Text style={[styles.heroStatVal, { color: '#22c55e' }]}>{formatRs(summary?.totalPaid ?? 0)}</Text>
            </View>
          </View>
        </View>
        {/* Decorative circles */}
        <View style={styles.decCircle1} />
        <View style={styles.decCircle2} />
      </View>

      {/* Last transaction */}
      {summary?.lastTransaction && (
        <View style={[styles.lastTxCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Ionicons name="time-outline" size={16} color={colors.mutedForeground} />
          <Text style={[styles.lastTxText, { color: colors.mutedForeground }]}>
            Last payment:{' '}
            <Text style={{ color: colors.foreground, fontFamily: 'Inter_500Medium' }}>
              {formatRs(summary.lastTransactionAmount ?? 0)}
            </Text>
            {' on '}
            <Text style={{ color: colors.foreground, fontFamily: 'Inter_500Medium' }}>
              {summary.lastTransaction}
            </Text>
          </Text>
        </View>
      )}

      {/* Recent Invoices */}
      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Recent Invoices</Text>
        {invLoading ? (
          <ActivityIndicator color={colors.primary} style={{ marginTop: 12 }} />
        ) : recentInvoices.length === 0 ? (
          <View style={[styles.emptySmall, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Ionicons name="document-outline" size={22} color={colors.mutedForeground} />
            <Text style={[styles.emptySmallText, { color: colors.mutedForeground }]}>No invoices yet</Text>
          </View>
        ) : (
          recentInvoices.map(inv => (
            <View key={inv.id} style={[styles.itemCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <View style={styles.itemLeft}>
                <Text style={[styles.itemTitle, { color: colors.foreground }]}>{inv.invoiceNumber}</Text>
                <Text style={[styles.itemSub, { color: colors.mutedForeground }]}>{inv.date} · {inv.totalPackets} pkts</Text>
              </View>
              <View style={styles.itemRight}>
                <Text style={[styles.itemAmount, { color: colors.foreground }]}>{formatRs(inv.totalAmount)}</Text>
                <View style={[styles.badge, { backgroundColor: (STATUS_COLORS[inv.status] ?? '#64748b') + '22' }]}>
                  <Text style={[styles.badgeText, { color: STATUS_COLORS[inv.status] ?? '#64748b' }]}>
                    {inv.status.charAt(0).toUpperCase() + inv.status.slice(1)}
                  </Text>
                </View>
              </View>
            </View>
          ))
        )}
      </View>

      {/* Recent Payments */}
      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Recent Payments</Text>
        {payLoading ? (
          <ActivityIndicator color={colors.primary} style={{ marginTop: 12 }} />
        ) : recentPayments.length === 0 ? (
          <View style={[styles.emptySmall, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Ionicons name="wallet-outline" size={22} color={colors.mutedForeground} />
            <Text style={[styles.emptySmallText, { color: colors.mutedForeground }]}>No payments yet</Text>
          </View>
        ) : (
          recentPayments.map(pay => (
            <View key={pay.id} style={[styles.itemCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <View style={[styles.payIconBox, { backgroundColor: colors.primary + '18' }]}>
                <Ionicons name={(METHOD_ICONS[pay.method] ?? 'card-outline') as any} size={18} color={colors.primary} />
              </View>
              <View style={[styles.itemLeft, { flex: 1, marginLeft: 12 }]}>
                <Text style={[styles.itemTitle, { color: colors.foreground }]}>
                  {pay.method.charAt(0).toUpperCase() + pay.method.slice(1)}
                </Text>
                <Text style={[styles.itemSub, { color: colors.mutedForeground }]}>{pay.date}</Text>
              </View>
              <Text style={[styles.itemAmount, { color: '#22c55e' }]}>{formatRs(pay.amount)}</Text>
            </View>
          ))
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12 },
  errorMsg: { fontFamily: 'Inter_400Regular', fontSize: 14, marginTop: 8 },
  retryBtn: { paddingHorizontal: 20, paddingVertical: 10, borderRadius: 8, marginTop: 8 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 },
  greeting: { fontFamily: 'Inter_400Regular', fontSize: 13, marginBottom: 2 },
  name: { fontFamily: 'Inter_700Bold', fontSize: 22 },
  avatar: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  avatarText: { fontFamily: 'Inter_700Bold', fontSize: 18, color: '#fff' },
  heroCard: {
    borderRadius: 16,
    padding: 24,
    marginBottom: 12,
    overflow: 'hidden',
    position: 'relative',
    shadowColor: '#0f172a',
    shadowOpacity: 0.3,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
    elevation: 8,
  },
  heroInner: { zIndex: 2 },
  heroLabel: { fontFamily: 'Inter_400Regular', fontSize: 12, color: '#94a3b8', letterSpacing: 0.5, textTransform: 'uppercase' },
  heroAmount: { fontFamily: 'Inter_700Bold', fontSize: 36, color: '#f8fafc', marginTop: 4, marginBottom: 16 },
  heroDivider: { height: 1, backgroundColor: '#1e293b', marginBottom: 16 },
  heroRow: { flexDirection: 'row', alignItems: 'center' },
  heroStat: { flex: 1 },
  heroStatLabel: { fontFamily: 'Inter_400Regular', fontSize: 11, color: '#94a3b8', marginBottom: 2 },
  heroStatVal: { fontFamily: 'Inter_600SemiBold', fontSize: 16, color: '#f8fafc' },
  heroSeparator: { width: 1, height: 32, backgroundColor: '#1e293b', marginHorizontal: 16 },
  decCircle1: { position: 'absolute', width: 140, height: 140, borderRadius: 70, backgroundColor: '#1a5aff22', top: -40, right: -20 },
  decCircle2: { position: 'absolute', width: 80, height: 80, borderRadius: 40, backgroundColor: '#1a5aff18', bottom: -20, right: 60 },
  lastTxCard: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    borderRadius: 10, borderWidth: 1, padding: 12, marginBottom: 24,
  },
  lastTxText: { fontFamily: 'Inter_400Regular', fontSize: 13, flex: 1 },
  section: { marginBottom: 24 },
  sectionTitle: { fontFamily: 'Inter_600SemiBold', fontSize: 16, marginBottom: 12 },
  itemCard: {
    flexDirection: 'row', alignItems: 'center',
    borderRadius: 12, borderWidth: 1, padding: 14, marginBottom: 8,
  },
  itemLeft: { flex: 1 },
  itemRight: { alignItems: 'flex-end', gap: 4 },
  itemTitle: { fontFamily: 'Inter_500Medium', fontSize: 14, marginBottom: 2 },
  itemSub: { fontFamily: 'Inter_400Regular', fontSize: 12 },
  itemAmount: { fontFamily: 'Inter_600SemiBold', fontSize: 15 },
  badge: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 20 },
  badgeText: { fontFamily: 'Inter_500Medium', fontSize: 11 },
  payIconBox: { width: 40, height: 40, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  emptySmall: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    borderRadius: 10, borderWidth: 1, padding: 16,
  },
  emptySmallText: { fontFamily: 'Inter_400Regular', fontSize: 13 },
});
