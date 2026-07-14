import {
  View, Text, FlatList, StyleSheet, TouchableOpacity,
  ActivityIndicator, RefreshControl, Platform,
} from 'react-native';
import { useState } from 'react';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useColors } from '@/hooks/useColors';
import { useGetMe, useListInvoices } from '@workspace/api-client-react';

const formatRs = (n: number) => `Rs. ${Math.round(n).toLocaleString('en-PK')}`;

const STATUS_CONFIG: Record<string, { color: string; label: string; icon: string }> = {
  paid: { color: '#22c55e', label: 'Paid', icon: 'checkmark-circle' },
  partial: { color: '#f59e0b', label: 'Partial Paid', icon: 'time' },
  pending: { color: '#ef4444', label: 'Pending', icon: 'alert-circle' },
};

const FILTERS = ['all', 'pending', 'partial', 'paid'] as const;
type Filter = typeof FILTERS[number];

export default function InvoicesScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { data: me } = useGetMe();
  const distributorId = me?.distributorId ?? undefined;
  const [filter, setFilter] = useState<Filter>('all');
  const webTop = Platform.OS === 'web' ? 67 : 0;

  const { data: invoices, isLoading, isError, refetch } = useListInvoices(
    distributorId ? { distributorId, ...(filter !== 'all' ? { status: filter as any } : {}) } : undefined,
    { query: { refetchInterval: 30000 } },
  );

  const renderItem = ({ item }: { item: NonNullable<typeof invoices>[0] }) => {
    const cfg = STATUS_CONFIG[item.status] ?? STATUS_CONFIG.pending;
    const paid = item.paidAmount ?? 0;
    const remaining = item.remainingAmount ?? item.totalAmount;
    return (
      <TouchableOpacity
        style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}
        onPress={() => router.push(`/invoice/${item.id}` as any)}
        activeOpacity={0.7}
      >
        {/* Top row */}
        <View style={styles.cardTop}>
          <View style={styles.invoiceNumRow}>
            <View style={[styles.docIcon, { backgroundColor: colors.primary + '18' }]}>
              <Ionicons name="document-text-outline" size={16} color={colors.primary} />
            </View>
            <View>
              <Text style={[styles.invNum, { color: colors.foreground }]}>{item.invoiceNumber}</Text>
              <Text style={[styles.invDate, { color: colors.mutedForeground }]}>{item.date}</Text>
            </View>
          </View>
          <View style={[styles.badge, { backgroundColor: cfg.color + '1a' }]}>
            <Ionicons name={cfg.icon as any} size={12} color={cfg.color} />
            <Text style={[styles.badgeText, { color: cfg.color }]}>{cfg.label}</Text>
          </View>
        </View>

        {/* Amount row */}
        <View style={[styles.amountRow, { borderTopColor: colors.border }]}>
          <View style={styles.amountCell}>
            <Text style={[styles.amountLabel, { color: colors.mutedForeground }]}>Invoice Total</Text>
            <Text style={[styles.amountVal, { color: colors.foreground }]}>{formatRs(item.totalAmount)}</Text>
          </View>
          <View style={[styles.amountDivider, { backgroundColor: colors.border }]} />
          <View style={styles.amountCell}>
            <Text style={[styles.amountLabel, { color: colors.mutedForeground }]}>Paid</Text>
            <Text style={[styles.amountVal, { color: '#22c55e' }]}>{formatRs(paid)}</Text>
          </View>
          <View style={[styles.amountDivider, { backgroundColor: colors.border }]} />
          <View style={styles.amountCell}>
            <Text style={[styles.amountLabel, { color: colors.mutedForeground }]}>Remaining</Text>
            <Text style={[styles.amountVal, { color: remaining > 0 ? '#ef4444' : '#22c55e' }]}>
              {formatRs(remaining)}
            </Text>
          </View>
        </View>

        {/* Branch + packets */}
        <View style={styles.cardBottom}>
          <Text style={[styles.metaText, { color: colors.mutedForeground }]}>
            {item.branchName || '—'} · {item.totalPackets} pkts
          </Text>
          <Ionicons name="chevron-forward" size={14} color={colors.mutedForeground} />
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      {/* Header */}
      <View style={[styles.header, { paddingTop: insets.top + webTop + 16, borderBottomColor: colors.border }]}>
        <Text style={[styles.title, { color: colors.foreground }]}>Invoices</Text>
        {/* Filter chips */}
        <View style={styles.chips}>
          {FILTERS.map(f => (
            <TouchableOpacity
              key={f}
              onPress={() => setFilter(f)}
              style={[
                styles.chip,
                {
                  backgroundColor: filter === f ? colors.primary : colors.secondary,
                  borderColor: filter === f ? colors.primary : colors.border,
                },
              ]}
              activeOpacity={0.75}
            >
              <Text style={[styles.chipText, { color: filter === f ? '#fff' : colors.mutedForeground }]}>
                {f === 'partial' ? 'Partial' : f.charAt(0).toUpperCase() + f.slice(1)}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {isLoading ? (
        <View style={styles.center}>
          <ActivityIndicator color={colors.primary} size="large" />
        </View>
      ) : isError ? (
        <View style={styles.center}>
          <Ionicons name="cloud-offline-outline" size={40} color={colors.mutedForeground} />
          <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>Could not load invoices</Text>
          <TouchableOpacity onPress={() => refetch()} style={[styles.retryBtn, { backgroundColor: colors.primary }]}>
            <Text style={{ color: '#fff', fontFamily: 'Inter_500Medium', fontSize: 14 }}>Retry</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={[...(invoices ?? [])].reverse()}
          keyExtractor={item => String(item.id)}
          renderItem={renderItem}
          contentContainerStyle={[
            styles.list,
            { paddingBottom: insets.bottom + (Platform.OS === 'web' ? 84 : 100) },
          ]}
          scrollEnabled={!!(invoices && invoices.length > 0)}
          showsVerticalScrollIndicator={false}
          refreshControl={<RefreshControl refreshing={false} onRefresh={() => refetch()} tintColor={colors.primary} />}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Ionicons name="document-outline" size={48} color={colors.mutedForeground} />
              <Text style={[styles.emptyTitle, { color: colors.foreground }]}>No invoices found</Text>
              <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>
                {filter !== 'all' ? `No ${filter} invoices` : 'Your invoices will appear here'}
              </Text>
            </View>
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  header: { paddingHorizontal: 20, paddingBottom: 12, borderBottomWidth: 1 },
  title: { fontFamily: 'Inter_700Bold', fontSize: 26, marginBottom: 12 },
  chips: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  chip: { paddingHorizontal: 14, paddingVertical: 6, borderRadius: 20, borderWidth: 1 },
  chipText: { fontFamily: 'Inter_500Medium', fontSize: 13 },
  list: { paddingHorizontal: 16, paddingTop: 12, gap: 10 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12 },
  card: { borderRadius: 12, borderWidth: 1, overflow: 'hidden' },
  cardTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 14 },
  invoiceNumRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  docIcon: { width: 36, height: 36, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  invNum: { fontFamily: 'Inter_600SemiBold', fontSize: 14 },
  invDate: { fontFamily: 'Inter_400Regular', fontSize: 12, marginTop: 1 },
  badge: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20 },
  badgeText: { fontFamily: 'Inter_500Medium', fontSize: 12 },
  amountRow: { flexDirection: 'row', borderTopWidth: 1, paddingHorizontal: 14, paddingVertical: 10 },
  amountCell: { flex: 1, alignItems: 'center' },
  amountLabel: { fontFamily: 'Inter_400Regular', fontSize: 10, textTransform: 'uppercase', letterSpacing: 0.3, marginBottom: 3 },
  amountVal: { fontFamily: 'Inter_600SemiBold', fontSize: 13 },
  amountDivider: { width: 1, marginVertical: 4 },
  cardBottom: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 14, paddingBottom: 10 },
  metaText: { fontFamily: 'Inter_400Regular', fontSize: 12 },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingTop: 80, gap: 8 },
  emptyTitle: { fontFamily: 'Inter_600SemiBold', fontSize: 16, marginTop: 4 },
  emptyText: { fontFamily: 'Inter_400Regular', fontSize: 13, textAlign: 'center' },
  retryBtn: { paddingHorizontal: 20, paddingVertical: 10, borderRadius: 8, marginTop: 4 },
});
