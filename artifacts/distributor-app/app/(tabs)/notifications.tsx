import {
  View, Text, FlatList, StyleSheet, TouchableOpacity,
  ActivityIndicator, RefreshControl, Platform,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useColors } from '@/hooks/useColors';
import { useListNotifications, useMarkAllNotificationsRead, useMarkNotificationRead } from '@workspace/api-client-react';
import { useQueryClient } from '@tanstack/react-query';

const TYPE_CONFIG: Record<string, { icon: string; color: string }> = {
  invoice_added: { icon: 'document-text', color: '#0ea5e9' },
  payment_received: { icon: 'checkmark-circle', color: '#22c55e' },
  reminder: { icon: 'alarm', color: '#f59e0b' },
  announcement: { icon: 'megaphone', color: '#8b5cf6' },
};

function timeAgo(dateStr: string): string {
  const now = Date.now();
  const then = new Date(dateStr).getTime();
  const diff = Math.floor((now - then) / 1000);
  if (diff < 60) return 'Just now';
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  return `${Math.floor(diff / 86400)}d ago`;
}

export default function NotificationsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const queryClient = useQueryClient();
  const webTop = Platform.OS === 'web' ? 67 : 0;

  const { data: notifications, isLoading, isError, refetch } = useListNotifications();
  const markAll = useMarkAllNotificationsRead();
  const markOne = useMarkNotificationRead();

  const sorted = [...(notifications ?? [])].reverse();
  const unreadCount = sorted.filter(n => !n.isRead).length;

  const handleMarkAll = async () => {
    await markAll.mutateAsync();
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    refetch();
  };

  const handleMarkOne = async (id: number) => {
    try {
      await markOne.mutateAsync(id as any);
      refetch();
    } catch {
      // fallback - just refetch
      refetch();
    }
  };

  const renderItem = ({ item }: { item: NonNullable<typeof notifications>[0] }) => {
    const cfg = TYPE_CONFIG[item.type] ?? { icon: 'notifications', color: '#64748b' };
    return (
      <TouchableOpacity
        style={[
          styles.card,
          {
            backgroundColor: item.isRead ? colors.card : colors.primary + '0a',
            borderColor: item.isRead ? colors.border : colors.primary + '40',
          },
        ]}
        onPress={() => !item.isRead && handleMarkOne(item.id)}
        activeOpacity={item.isRead ? 1 : 0.7}
      >
        <View style={[styles.iconBox, { backgroundColor: cfg.color + '18' }]}>
          <Ionicons name={cfg.icon as any} size={20} color={cfg.color} />
        </View>
        <View style={styles.body}>
          <View style={styles.topRow}>
            <Text style={[styles.notifTitle, { color: colors.foreground }]} numberOfLines={1}>{item.title}</Text>
            {!item.isRead && <View style={[styles.unreadDot, { backgroundColor: colors.primary }]} />}
          </View>
          <Text style={[styles.message, { color: colors.mutedForeground }]} numberOfLines={2}>{item.message}</Text>
          <Text style={[styles.time, { color: colors.mutedForeground }]}>{timeAgo(item.createdAt)}</Text>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { paddingTop: insets.top + webTop + 16, borderBottomColor: colors.border }]}>
        <View>
          <Text style={[styles.title, { color: colors.foreground }]}>Notifications</Text>
          {unreadCount > 0 && (
            <Text style={[styles.subtitle, { color: colors.mutedForeground }]}>{unreadCount} unread</Text>
          )}
        </View>
        {unreadCount > 0 && (
          <TouchableOpacity
            onPress={handleMarkAll}
            disabled={markAll.isPending}
            style={[styles.markAllBtn, { borderColor: colors.border }]}
            activeOpacity={0.75}
          >
            {markAll.isPending
              ? <ActivityIndicator size="small" color={colors.primary} />
              : <Text style={[styles.markAllText, { color: colors.primary }]}>Mark all read</Text>}
          </TouchableOpacity>
        )}
      </View>

      {isLoading ? (
        <View style={styles.center}>
          <ActivityIndicator color={colors.primary} size="large" />
        </View>
      ) : isError ? (
        <View style={styles.center}>
          <Ionicons name="cloud-offline-outline" size={40} color={colors.mutedForeground} />
          <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>Could not load notifications</Text>
          <TouchableOpacity onPress={() => refetch()} style={[styles.retryBtn, { backgroundColor: colors.primary }]}>
            <Text style={{ color: '#fff', fontFamily: 'Inter_500Medium', fontSize: 14 }}>Retry</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={sorted}
          keyExtractor={item => String(item.id)}
          renderItem={renderItem}
          contentContainerStyle={[
            styles.list,
            { paddingBottom: insets.bottom + (Platform.OS === 'web' ? 84 : 100) },
          ]}
          scrollEnabled={sorted.length > 0}
          showsVerticalScrollIndicator={false}
          refreshControl={<RefreshControl refreshing={false} onRefresh={() => refetch()} tintColor={colors.primary} />}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Ionicons name="notifications-off-outline" size={48} color={colors.mutedForeground} />
              <Text style={[styles.emptyTitle, { color: colors.foreground }]}>All clear</Text>
              <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>No notifications yet</Text>
            </View>
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  header: {
    paddingHorizontal: 20, paddingBottom: 14, borderBottomWidth: 1,
    flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between',
  },
  title: { fontFamily: 'Inter_700Bold', fontSize: 26 },
  subtitle: { fontFamily: 'Inter_400Regular', fontSize: 13, marginTop: 2 },
  markAllBtn: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, borderWidth: 1, marginTop: 4 },
  markAllText: { fontFamily: 'Inter_500Medium', fontSize: 13 },
  list: { paddingHorizontal: 16, paddingTop: 12, gap: 8 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12 },
  card: { borderRadius: 12, borderWidth: 1, padding: 14, flexDirection: 'row', gap: 12 },
  iconBox: { width: 42, height: 42, borderRadius: 10, alignItems: 'center', justifyContent: 'center', marginTop: 2 },
  body: { flex: 1 },
  topRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 3 },
  notifTitle: { fontFamily: 'Inter_600SemiBold', fontSize: 14, flex: 1 },
  unreadDot: { width: 8, height: 8, borderRadius: 4 },
  message: { fontFamily: 'Inter_400Regular', fontSize: 13, lineHeight: 18, marginBottom: 6 },
  time: { fontFamily: 'Inter_400Regular', fontSize: 11 },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingTop: 80, gap: 8 },
  emptyTitle: { fontFamily: 'Inter_600SemiBold', fontSize: 16, marginTop: 4 },
  emptyText: { fontFamily: 'Inter_400Regular', fontSize: 13, textAlign: 'center' },
  retryBtn: { paddingHorizontal: 20, paddingVertical: 10, borderRadius: 8, marginTop: 4 },
});
