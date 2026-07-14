import {
  View, Text, FlatList, StyleSheet, TouchableOpacity,
  ActivityIndicator, RefreshControl, Platform,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useColors } from '@/hooks/useColors';
import { useGetMe, useListPayments } from '@workspace/api-client-react';

const formatRs = (n: number) => `Rs. ${Math.round(n).toLocaleString('en-PK')}`;

const METHOD_CONFIG: Record<string, { icon: string; label: string; color: string }> = {
  cash: { icon: 'cash-outline', label: 'Cash', color: '#22c55e' },
  bank: { icon: 'card-outline', label: 'Bank Transfer', color: '#0ea5e9' },
  jazzcash: { icon: 'phone-portrait-outline', label: 'JazzCash', color: '#f97316' },
  easypaisa: { icon: 'phone-portrait-outline', label: 'EasyPaisa', color: '#10b981' },
};

export default function PaymentsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { data: me } = useGetMe();
  const distributorId = me?.distributorId ?? undefined;
  const webTop = Platform.OS === 'web' ? 67 : 0;

  const { data: payments, isLoading, isError, refetch } = useListPayments(
    distributorId ? { distributorId } : undefined,
  );

  const sortedPayments = [...(payments ?? [])].reverse();

  const renderItem = ({ item }: { item: NonNullable<typeof payments>[0] }) => {
    const cfg = METHOD_CONFIG[item.method] ?? { icon: 'card-outline', label: item.method, color: '#64748b' };
    return (
      <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <View style={[styles.methodIcon, { backgroundColor: cfg.color + '18' }]}>
          <Ionicons name={cfg.icon as any} size={22} color={cfg.color} />
        </View>
        <View style={styles.cardBody}>
          <View style={styles.cardTop}>
            <Text style={[styles.methodLabel, { color: colors.foreground }]}>{cfg.label}</Text>
            <Text style={[styles.amount, { color: '#22c55e' }]}>+ {formatRs(item.amount)}</Text>
          </View>
          <View style={styles.cardBottom}>
            <Text style={[styles.date, { color: colors.mutedForeground }]}>{item.date}</Text>
            {item.referenceNumber ? (
              <Text style={[styles.ref, { color: colors.mutedForeground }]}>Ref: {item.referenceNumber}</Text>
            ) : null}
          </View>
          {/* Running balance */}
          <View style={[styles.balanceRow, { borderTopColor: colors.border }]}>
            <Text style={[styles.balanceLabel, { color: colors.mutedForeground }]}>Balance after</Text>
            <Text style={[styles.balanceVal, { color: item.runningBalance > 0 ? colors.warning : '#22c55e' }]}>
              {formatRs(item.runningBalance)}
            </Text>
          </View>
        </View>
      </View>
    );
  };

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { paddingTop: insets.top + webTop + 16, borderBottomColor: colors.border }]}>
        <Text style={[styles.title, { color: colors.foreground }]}>Payments</Text>
        <Text style={[styles.subtitle, { color: colors.mutedForeground }]}>
          {sortedPayments.length} record{sortedPayments.length !== 1 ? 's' : ''}
        </Text>
      </View>

      {isLoading ? (
        <View style={styles.center}>
          <ActivityIndicator color={colors.primary} size="large" />
        </View>
      ) : isError ? (
        <View style={styles.center}>
          <Ionicons name="cloud-offline-outline" size={40} color={colors.mutedForeground} />
          <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>Could not load payments</Text>
          <TouchableOpacity onPress={() => refetch()} style={[styles.retryBtn, { backgroundColor: colors.primary }]}>
            <Text style={{ color: '#fff', fontFamily: 'Inter_500Medium', fontSize: 14 }}>Retry</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={sortedPayments}
          keyExtractor={item => String(item.id)}
          renderItem={renderItem}
          contentContainerStyle={[
            styles.list,
            { paddingBottom: insets.bottom + (Platform.OS === 'web' ? 84 : 100) },
          ]}
          scrollEnabled={sortedPayments.length > 0}
          showsVerticalScrollIndicator={false}
          refreshControl={<RefreshControl refreshing={false} onRefresh={() => refetch()} tintColor={colors.primary} />}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Ionicons name="wallet-outline" size={48} color={colors.mutedForeground} />
              <Text style={[styles.emptyTitle, { color: colors.foreground }]}>No payments yet</Text>
              <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>Your payment history will appear here</Text>
            </View>
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  header: { paddingHorizontal: 20, paddingBottom: 16, borderBottomWidth: 1 },
  title: { fontFamily: 'Inter_700Bold', fontSize: 26 },
  subtitle: { fontFamily: 'Inter_400Regular', fontSize: 13, marginTop: 2 },
  list: { paddingHorizontal: 16, paddingTop: 12, gap: 10 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12 },
  card: { borderRadius: 12, borderWidth: 1, padding: 14, flexDirection: 'row', gap: 12 },
  methodIcon: { width: 44, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center', marginTop: 2 },
  cardBody: { flex: 1 },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 },
  methodLabel: { fontFamily: 'Inter_600SemiBold', fontSize: 15 },
  amount: { fontFamily: 'Inter_700Bold', fontSize: 16 },
  cardBottom: { flexDirection: 'row', gap: 12, marginBottom: 10 },
  date: { fontFamily: 'Inter_400Regular', fontSize: 12 },
  ref: { fontFamily: 'Inter_400Regular', fontSize: 12 },
  balanceRow: { flexDirection: 'row', justifyContent: 'space-between', paddingTop: 8, borderTopWidth: 1 },
  balanceLabel: { fontFamily: 'Inter_400Regular', fontSize: 12 },
  balanceVal: { fontFamily: 'Inter_600SemiBold', fontSize: 13 },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingTop: 80, gap: 8 },
  emptyTitle: { fontFamily: 'Inter_600SemiBold', fontSize: 16, marginTop: 4 },
  emptyText: { fontFamily: 'Inter_400Regular', fontSize: 13, textAlign: 'center' },
  retryBtn: { paddingHorizontal: 20, paddingVertical: 10, borderRadius: 8, marginTop: 4 },
  warning: { color: '#f59e0b' },
});
