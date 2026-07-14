import {
  View, Text, FlatList, StyleSheet, TouchableOpacity,
  ActivityIndicator, RefreshControl, Platform,
} from 'react-native';
import { useState } from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useColors } from '@/hooks/useColors';
import { useGetMe, useListInvoices } from '@workspace/api-client-react';

const formatRs = (n: number) => `Rs. ${Math.round(n).toLocaleString('en-PK')}`;

const STATUS_CONFIG: Record<string, { color: string; label: string }> = {
  paid: { color: '#22c55e', label: 'Paid' },
  partial: { color: '#f59e0b', label: 'Partial' },
  pending: { color: '#ef4444', label: 'Pending' },
};

const FILTERS = ['all', 'pending', 'partial', 'paid'] as const;
type Filter = typeof FILTERS[number];

export default function InvoicesScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { data: me } = useGetMe();
  const distributorId = me?.distributorId ?? undefined;
  const [filter, setFilter] = useState<Filter>('all');
  const webTop = Platform.OS === 'web' ? 67 : 0;

  const { data: invoices, isLoading, isError, refetch } = useListInvoices(
    distributorId ? { distributorId, ...(filter !== 'all' ? { status: filter } : {}) } : undefined,
  );

  const renderItem = ({ item }: { item: NonNullable<typeof invoices>[0] }) => {
    const cfg = STATUS_CONFIG[item.status] ?? { color: '#64748b', label: item.status };
    return (
      <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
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
          <View style={[styles.badge, { backgroundColor: cfg.color + '20' }]}>
            <View style={[styles.dot, { backgroundColor: cfg.color }]} />
            <Text style={[styles.badgeText, { color: cfg.color }]}>{cfg.label}</Text>
          </View>
        </View>

        {/* Divider */}
        <View style={[styles.divider, { backgroundColor: colors.border }]} />

        {/* Stats row */}
        <View style={styles.statsRow}>
          <View style={styles.stat}>
            <Text style={[styles.statLabel, { color: colors.mutedForeground }]}>Branch</Text>
            <Text style={[styles.statVal, { color: colors.foreground }]}>{item.branchName || '—'}</Text>
          </View>
          <View style={styles.stat}>
            <Text style={[styles.statLabel, { color: colors.mutedForeground }]}>Packets</Text>
            <Text style={[styles.statVal, { color: colors.foreground }]}>{item.totalPackets}</Text>
          </View>
          <View style={[styles.stat, { alignItems: 'flex-end' }]}>
            <Text style={[styles.statLabel, { color: colors.mutedForeground }]}>Amount</Text>
            <Text style={[styles.statVal, { color: colors.foreground, fontFamily: 'Inter_700Bold' }]}>{formatRs(item.totalAmount)}</Text>
          </View>
        </View>
      </View>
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
                {f.charAt(0).toUpperCase() + f.slice(1)}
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
          data={invoices ?? []}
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
  card: { borderRadius: 12, borderWidth: 1, padding: 16 },
  cardTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 },
  invoiceNumRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  docIcon: { width: 36, height: 36, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  invNum: { fontFamily: 'Inter_600SemiBold', fontSize: 14 },
  invDate: { fontFamily: 'Inter_400Regular', fontSize: 12, marginTop: 1 },
  badge: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20 },
  dot: { width: 6, height: 6, borderRadius: 3 },
  badgeText: { fontFamily: 'Inter_500Medium', fontSize: 12 },
  divider: { height: 1, marginBottom: 12 },
  statsRow: { flexDirection: 'row', justifyContent: 'space-between' },
  stat: { flex: 1 },
  statLabel: { fontFamily: 'Inter_400Regular', fontSize: 11, marginBottom: 2 },
  statVal: { fontFamily: 'Inter_500Medium', fontSize: 13 },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingTop: 80, gap: 8 },
  emptyTitle: { fontFamily: 'Inter_600SemiBold', fontSize: 16, marginTop: 4 },
  emptyText: { fontFamily: 'Inter_400Regular', fontSize: 13, textAlign: 'center' },
  retryBtn: { paddingHorizontal: 20, paddingVertical: 10, borderRadius: 8, marginTop: 4 },
});
