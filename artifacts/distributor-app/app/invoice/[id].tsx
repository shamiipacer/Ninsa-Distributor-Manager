import {
  View, Text, ScrollView, StyleSheet, TouchableOpacity,
  ActivityIndicator, Platform,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useColors } from '@/hooks/useColors';
import { useGetInvoice, useListPayments } from '@workspace/api-client-react';

const formatRs = (n: number) => `Rs. ${Math.round(n).toLocaleString('en-PK')}`;

const STATUS_CONFIG = {
  paid: { color: '#22c55e', label: 'Paid', icon: 'checkmark-circle' },
  partial: { color: '#f59e0b', label: 'Partial Paid', icon: 'time' },
  pending: { color: '#ef4444', label: 'Pending', icon: 'alert-circle' },
} as const;

const METHOD_ICONS: Record<string, string> = {
  cash: 'cash-outline',
  bank: 'card-outline',
  jazzcash: 'phone-portrait-outline',
  easypaisa: 'phone-portrait-outline',
};

export default function InvoiceDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const webTop = Platform.OS === 'web' ? 67 : 0;

  const invoiceId = Number(id);
  const { data: invoice, isLoading, isError, refetch } = useGetInvoice(invoiceId, {
    query: { refetchInterval: 30000 },
  });
  const { data: payments, refetch: refetchPayments } = useListPayments(
    { invoiceId } as any,
    { query: { refetchInterval: 30000 } }
  );

  const handleRefresh = () => {
    refetch();
    refetchPayments();
  };

  if (isLoading) {
    return (
      <View style={[styles.center, { backgroundColor: colors.background }]}>
        <ActivityIndicator color={colors.primary} size="large" />
      </View>
    );
  }

  if (isError || !invoice) {
    return (
      <View style={[styles.center, { backgroundColor: colors.background }]}>
        <Ionicons name="cloud-offline-outline" size={40} color={colors.mutedForeground} />
        <Text style={[styles.errorText, { color: colors.mutedForeground }]}>Could not load invoice</Text>
        <TouchableOpacity onPress={handleRefresh} style={[styles.retryBtn, { backgroundColor: colors.primary }]}>
          <Text style={{ color: '#fff', fontFamily: 'Inter_500Medium', fontSize: 14 }}>Retry</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const cfg = STATUS_CONFIG[invoice.status] ?? STATUS_CONFIG.pending;
  const paidAmount = invoice.paidAmount ?? 0;
  const remainingAmount = invoice.remainingAmount ?? invoice.totalAmount;
  const products = [
    { label: '10s Washing Powder', qty: invoice.qty10s, price: invoice.price10s ?? 0 },
    { label: '50s Washing Powder', qty: invoice.qty50s, price: invoice.price50s ?? 0 },
    { label: 'Half KG Washing Powder', qty: invoice.qtyHalfKg, price: invoice.priceHalfKg ?? 0 },
    { label: '1 KG Washing Powder', qty: invoice.qty1Kg, price: invoice.price1Kg ?? 0 },
  ].filter(p => p.qty > 0);

  return (
    <ScrollView
      style={[styles.root, { backgroundColor: colors.background }]}
      contentContainerStyle={{ paddingBottom: insets.bottom + 40 }}
      showsVerticalScrollIndicator={false}
    >
      {/* Header */}
      <View style={[styles.navBar, {
        paddingTop: insets.top + webTop + 8,
        backgroundColor: '#0f172a',
      }]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn} activeOpacity={0.7}>
          <Ionicons name="arrow-back" size={22} color="#f8fafc" />
        </TouchableOpacity>
        <View style={styles.navTitle}>
          <Text style={styles.navTitleText}>{invoice.invoiceNumber}</Text>
          <Text style={styles.navSubText}>{invoice.date}</Text>
        </View>
        <View style={[styles.statusBadge, { backgroundColor: cfg.color + '22', borderColor: cfg.color + '44' }]}>
          <Ionicons name={cfg.icon as any} size={13} color={cfg.color} />
          <Text style={[styles.statusBadgeText, { color: cfg.color }]}>{cfg.label}</Text>
        </View>
      </View>

      <View style={styles.content}>
        {/* Summary Cards */}
        <View style={styles.summaryRow}>
          <View style={[styles.summaryCard, { backgroundColor: '#0f172a' }]}>
            <Text style={styles.summaryCardLabel}>Invoice Total</Text>
            <Text style={styles.summaryCardValue}>{formatRs(invoice.totalAmount)}</Text>
            <Text style={styles.summaryCardSub}>{invoice.totalPackets} packets</Text>
          </View>
          <View style={[styles.summaryCard, { backgroundColor: '#16a34a' }]}>
            <Text style={styles.summaryCardLabel}>Paid</Text>
            <Text style={styles.summaryCardValue}>{formatRs(paidAmount)}</Text>
            <Text style={styles.summaryCardSub}>
              {invoice.totalAmount > 0 ? Math.round((paidAmount / invoice.totalAmount) * 100) : 0}%
            </Text>
          </View>
          <View style={[styles.summaryCard, { backgroundColor: remainingAmount > 0 ? '#dc2626' : '#16a34a' }]}>
            <Text style={styles.summaryCardLabel}>Remaining</Text>
            <Text style={styles.summaryCardValue}>{formatRs(remainingAmount)}</Text>
            <Text style={styles.summaryCardSub}>{remainingAmount === 0 ? 'Settled' : 'Due'}</Text>
          </View>
        </View>

        {/* Invoice Info */}
        <View style={[styles.section, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Invoice Details</Text>
          <View style={styles.infoGrid}>
            <InfoRow label="Distributor" value={invoice.distributorName ?? '—'} colors={colors} />
            <InfoRow label="Branch" value={invoice.branchName ?? '—'} colors={colors} />
            <InfoRow label="Date" value={invoice.date} colors={colors} />
            <InfoRow label="Status" value={cfg.label} valueColor={cfg.color} colors={colors} />
            {invoice.remarks ? <InfoRow label="Remarks" value={invoice.remarks} colors={colors} fullWidth /> : null}
          </View>
        </View>

        {/* Products */}
        <View style={[styles.section, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Products</Text>
          {products.map(prod => (
            <View key={prod.label} style={[styles.productRow, { borderBottomColor: colors.border }]}>
              <View style={styles.productLeft}>
                <Text style={[styles.productLabel, { color: colors.foreground }]}>{prod.label}</Text>
                <Text style={[styles.productSub, { color: colors.mutedForeground }]}>
                  {formatRs(prod.price)} × {prod.qty}
                </Text>
              </View>
              <Text style={[styles.productAmount, { color: colors.foreground }]}>
                {formatRs(prod.qty * prod.price)}
              </Text>
            </View>
          ))}
          <View style={[styles.totalRow, { borderTopColor: colors.border }]}>
            <Text style={[styles.totalLabel, { color: colors.foreground }]}>Total ({invoice.totalPackets} pkts)</Text>
            <Text style={[styles.totalValue, { color: colors.primary }]}>{formatRs(invoice.totalAmount)}</Text>
          </View>
        </View>

        {/* Payment History */}
        <View style={[styles.section, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Payment History</Text>
          {!payments?.length ? (
            <View style={styles.emptyPayments}>
              <Ionicons name="wallet-outline" size={28} color={colors.mutedForeground} />
              <Text style={[styles.emptyPayText, { color: colors.mutedForeground }]}>No payments recorded yet</Text>
            </View>
          ) : (
            payments.map((pay, idx) => (
              <View
                key={pay.id}
                style={[
                  styles.paymentRow,
                  idx < payments.length - 1 && { borderBottomWidth: 1, borderBottomColor: colors.border },
                ]}
              >
                <View style={[styles.payIconBox, { backgroundColor: colors.primary + '18' }]}>
                  <Ionicons name={(METHOD_ICONS[pay.method] ?? 'card-outline') as any} size={18} color={colors.primary} />
                </View>
                <View style={styles.payBody}>
                  <View style={styles.payTop}>
                    <Text style={[styles.payMethod, { color: colors.foreground }]}>
                      {pay.method.charAt(0).toUpperCase() + pay.method.slice(1)}
                    </Text>
                    <Text style={[styles.payAmount, { color: '#22c55e' }]}>+{formatRs(pay.amount)}</Text>
                  </View>
                  <View style={styles.payBottom}>
                    <Text style={[styles.payDate, { color: colors.mutedForeground }]}>{pay.date}</Text>
                    {pay.referenceNumber ? (
                      <Text style={[styles.payRef, { color: colors.mutedForeground }]}>Ref: {pay.referenceNumber}</Text>
                    ) : null}
                  </View>
                </View>
              </View>
            ))
          )}
        </View>
      </View>
    </ScrollView>
  );
}

function InfoRow({ label, value, colors, valueColor, fullWidth }: {
  label: string; value: string; colors: any; valueColor?: string; fullWidth?: boolean;
}) {
  return (
    <View style={[styles.infoRow, fullWidth && { width: '100%' }]}>
      <Text style={[styles.infoLabel, { color: colors.mutedForeground }]}>{label}</Text>
      <Text style={[styles.infoValue, { color: valueColor ?? colors.foreground }]}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12 },
  errorText: { fontFamily: 'Inter_400Regular', fontSize: 14 },
  retryBtn: { paddingHorizontal: 20, paddingVertical: 10, borderRadius: 8 },
  navBar: {
    flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingBottom: 16, gap: 12,
  },
  backBtn: { padding: 4 },
  navTitle: { flex: 1 },
  navTitleText: { fontFamily: 'Inter_700Bold', fontSize: 18, color: '#f8fafc' },
  navSubText: { fontFamily: 'Inter_400Regular', fontSize: 12, color: '#94a3b8', marginTop: 1 },
  statusBadge: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20, borderWidth: 1,
  },
  statusBadgeText: { fontFamily: 'Inter_500Medium', fontSize: 12 },
  content: { padding: 16, gap: 12 },
  summaryRow: { flexDirection: 'row', gap: 8 },
  summaryCard: {
    flex: 1, borderRadius: 12, padding: 12,
    shadowColor: '#000', shadowOpacity: 0.15, shadowRadius: 8, shadowOffset: { width: 0, height: 2 },
  },
  summaryCardLabel: { fontFamily: 'Inter_400Regular', fontSize: 10, color: 'rgba(255,255,255,0.7)', textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 4 },
  summaryCardValue: { fontFamily: 'Inter_700Bold', fontSize: 16, color: '#ffffff' },
  summaryCardSub: { fontFamily: 'Inter_400Regular', fontSize: 11, color: 'rgba(255,255,255,0.6)', marginTop: 2 },
  section: { borderRadius: 12, borderWidth: 1, padding: 16 },
  sectionTitle: { fontFamily: 'Inter_600SemiBold', fontSize: 15, marginBottom: 14 },
  infoGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  infoRow: { width: '47%' },
  infoLabel: { fontFamily: 'Inter_400Regular', fontSize: 11, marginBottom: 2 },
  infoValue: { fontFamily: 'Inter_500Medium', fontSize: 14 },
  productRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 10, borderBottomWidth: 1 },
  productLeft: { flex: 1 },
  productLabel: { fontFamily: 'Inter_500Medium', fontSize: 14 },
  productSub: { fontFamily: 'Inter_400Regular', fontSize: 12, marginTop: 1 },
  productAmount: { fontFamily: 'Inter_600SemiBold', fontSize: 14 },
  totalRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingTop: 10, borderTopWidth: 2, marginTop: 4 },
  totalLabel: { fontFamily: 'Inter_600SemiBold', fontSize: 14 },
  totalValue: { fontFamily: 'Inter_700Bold', fontSize: 18 },
  emptyPayments: { alignItems: 'center', paddingVertical: 20, gap: 8 },
  emptyPayText: { fontFamily: 'Inter_400Regular', fontSize: 13 },
  paymentRow: { flexDirection: 'row', gap: 12, paddingVertical: 12 },
  payIconBox: { width: 40, height: 40, borderRadius: 10, alignItems: 'center', justifyContent: 'center', marginTop: 2 },
  payBody: { flex: 1 },
  payTop: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 3 },
  payMethod: { fontFamily: 'Inter_600SemiBold', fontSize: 14 },
  payAmount: { fontFamily: 'Inter_700Bold', fontSize: 14 },
  payBottom: { flexDirection: 'row', gap: 12 },
  payDate: { fontFamily: 'Inter_400Regular', fontSize: 12 },
  payRef: { fontFamily: 'Inter_400Regular', fontSize: 12 },
});
