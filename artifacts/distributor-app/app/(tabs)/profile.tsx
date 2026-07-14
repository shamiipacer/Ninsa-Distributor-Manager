import {
  View, Text, StyleSheet, TouchableOpacity, ScrollView,
  TextInput, ActivityIndicator, Alert, Platform,
} from 'react-native';
import { useState } from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useColors } from '@/hooks/useColors';
import { useAuth } from '@/contexts/AuthContext';
import { useGetMe, useChangePassword } from '@workspace/api-client-react';
import { useRouter } from 'expo-router';

export default function ProfileScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { logout } = useAuth();
  const router = useRouter();
  const webTop = Platform.OS === 'web' ? 67 : 0;

  const { data: me, isLoading } = useGetMe();
  const changePasswordMutation = useChangePassword();

  const [showPwForm, setShowPwForm] = useState(false);
  const [currentPw, setCurrentPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [confirmPw, setConfirmPw] = useState('');
  const [pwError, setPwError] = useState('');
  const [pwSuccess, setPwSuccess] = useState(false);

  const handleLogout = async () => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
    await logout();
    router.replace('/login');
  };

  const handleChangePassword = async () => {
    setPwError('');
    setPwSuccess(false);
    if (!currentPw || !newPw || !confirmPw) {
      setPwError('Please fill in all fields.');
      return;
    }
    if (newPw !== confirmPw) {
      setPwError('New passwords do not match.');
      return;
    }
    if (newPw.length < 6) {
      setPwError('Password must be at least 6 characters.');
      return;
    }
    try {
      await changePasswordMutation.mutateAsync({ data: { currentPassword: currentPw, newPassword: newPw } });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setPwSuccess(true);
      setCurrentPw('');
      setNewPw('');
      setConfirmPw('');
      setShowPwForm(false);
    } catch {
      setPwError('Incorrect current password. Please try again.');
    }
  };

  if (isLoading) {
    return (
      <View style={[styles.center, { backgroundColor: colors.background }]}>
        <ActivityIndicator color={colors.primary} size="large" />
      </View>
    );
  }

  const initials = (me?.name ?? 'D').split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2);

  return (
    <ScrollView
      style={[styles.root, { backgroundColor: colors.background }]}
      contentContainerStyle={{ paddingTop: insets.top + webTop + 16, paddingBottom: insets.bottom + (Platform.OS === 'web' ? 84 : 100), paddingHorizontal: 20 }}
      showsVerticalScrollIndicator={false}
    >
      <Text style={[styles.pageTitle, { color: colors.foreground }]}>Profile</Text>

      {/* Avatar + name */}
      <View style={styles.avatarSection}>
        <View style={[styles.avatarCircle, { backgroundColor: '#0f172a' }]}>
          <Text style={styles.avatarInitials}>{initials}</Text>
        </View>
        <Text style={[styles.userName, { color: colors.foreground }]}>{me?.name ?? '—'}</Text>
        <Text style={[styles.userRole, { color: colors.mutedForeground }]}>Distributor</Text>
      </View>

      {/* Info card */}
      <View style={[styles.infoCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <InfoRow icon="call-outline" label="Phone" value={me?.phone ?? '—'} colors={colors} />
        <View style={[styles.rowDivider, { backgroundColor: colors.border }]} />
        <InfoRow icon="mail-outline" label="Email" value={me?.email ?? 'Not set'} colors={colors} />
        <View style={[styles.rowDivider, { backgroundColor: colors.border }]} />
        <InfoRow icon="person-outline" label="Role" value="Distributor" colors={colors} />
      </View>

      {/* Change password */}
      <TouchableOpacity
        style={[styles.sectionHeader, { backgroundColor: colors.card, borderColor: colors.border }]}
        onPress={() => setShowPwForm(v => !v)}
        activeOpacity={0.75}
      >
        <View style={styles.sectionHeaderLeft}>
          <View style={[styles.sectionIcon, { backgroundColor: colors.primary + '18' }]}>
            <Ionicons name="lock-closed-outline" size={18} color={colors.primary} />
          </View>
          <Text style={[styles.sectionHeaderText, { color: colors.foreground }]}>Change Password</Text>
        </View>
        <Ionicons
          name={showPwForm ? 'chevron-up' : 'chevron-down'}
          size={18}
          color={colors.mutedForeground}
        />
      </TouchableOpacity>

      {showPwForm && (
        <View style={[styles.pwForm, { backgroundColor: colors.card, borderColor: colors.border }]}>
          {!!pwError && (
            <View style={styles.pwErrorBox}>
              <Ionicons name="alert-circle" size={14} color="#ef4444" />
              <Text style={styles.pwErrorText}>{pwError}</Text>
            </View>
          )}
          {pwSuccess && (
            <View style={styles.pwSuccessBox}>
              <Ionicons name="checkmark-circle" size={14} color="#22c55e" />
              <Text style={styles.pwSuccessText}>Password changed successfully!</Text>
            </View>
          )}
          <PwInput label="Current Password" value={currentPw} onChange={setCurrentPw} colors={colors} />
          <PwInput label="New Password" value={newPw} onChange={setNewPw} colors={colors} />
          <PwInput label="Confirm New Password" value={confirmPw} onChange={setConfirmPw} colors={colors} />
          <TouchableOpacity
            style={[styles.saveBtn, { backgroundColor: colors.primary }, changePasswordMutation.isPending && { opacity: 0.7 }]}
            onPress={handleChangePassword}
            disabled={changePasswordMutation.isPending}
            activeOpacity={0.8}
          >
            {changePasswordMutation.isPending
              ? <ActivityIndicator color="#fff" size="small" />
              : <Text style={styles.saveBtnText}>Save Password</Text>}
          </TouchableOpacity>
        </View>
      )}

      {/* Logout */}
      <TouchableOpacity
        style={[styles.logoutBtn, { borderColor: '#ef4444' + '40' }]}
        onPress={handleLogout}
        activeOpacity={0.75}
      >
        <Ionicons name="log-out-outline" size={20} color="#ef4444" />
        <Text style={styles.logoutText}>Sign Out</Text>
      </TouchableOpacity>

      <Text style={[styles.version, { color: colors.mutedForeground }]}>Ninsa Distributor App v1.0</Text>
    </ScrollView>
  );
}

function InfoRow({ icon, label, value, colors }: { icon: string; label: string; value: string; colors: any }) {
  return (
    <View style={styles.infoRow}>
      <View style={[styles.infoIcon, { backgroundColor: colors.muted }]}>
        <Ionicons name={icon as any} size={16} color={colors.mutedForeground} />
      </View>
      <View style={styles.infoText}>
        <Text style={[styles.infoLabel, { color: colors.mutedForeground }]}>{label}</Text>
        <Text style={[styles.infoValue, { color: colors.foreground }]}>{value}</Text>
      </View>
    </View>
  );
}

function PwInput({ label, value, onChange, colors }: { label: string; value: string; onChange: (v: string) => void; colors: any }) {
  return (
    <View style={{ marginBottom: 12 }}>
      <Text style={[styles.pwLabel, { color: colors.mutedForeground }]}>{label}</Text>
      <TextInput
        style={[styles.pwInput, { backgroundColor: colors.background, borderColor: colors.border, color: colors.foreground }]}
        value={value}
        onChangeText={onChange}
        secureTextEntry
        placeholder="••••••"
        placeholderTextColor={colors.mutedForeground}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  pageTitle: { fontFamily: 'Inter_700Bold', fontSize: 26, marginBottom: 24 },
  avatarSection: { alignItems: 'center', marginBottom: 28 },
  avatarCircle: {
    width: 80, height: 80, borderRadius: 40,
    alignItems: 'center', justifyContent: 'center', marginBottom: 12,
    shadowColor: '#000', shadowOpacity: 0.2, shadowRadius: 8, shadowOffset: { width: 0, height: 3 },
  },
  avatarInitials: { fontFamily: 'Inter_700Bold', fontSize: 28, color: '#f8fafc' },
  userName: { fontFamily: 'Inter_700Bold', fontSize: 20, marginBottom: 4 },
  userRole: { fontFamily: 'Inter_400Regular', fontSize: 13 },
  infoCard: { borderRadius: 12, borderWidth: 1, overflow: 'hidden', marginBottom: 16 },
  infoRow: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16 },
  infoIcon: { width: 36, height: 36, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  infoText: { flex: 1 },
  infoLabel: { fontFamily: 'Inter_400Regular', fontSize: 11, marginBottom: 2 },
  infoValue: { fontFamily: 'Inter_500Medium', fontSize: 14 },
  rowDivider: { height: 1, marginHorizontal: 16 },
  sectionHeader: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    padding: 16, borderRadius: 12, borderWidth: 1, marginBottom: 4,
  },
  sectionHeaderLeft: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  sectionIcon: { width: 36, height: 36, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  sectionHeaderText: { fontFamily: 'Inter_500Medium', fontSize: 15 },
  pwForm: { borderRadius: 12, borderWidth: 1, padding: 16, marginBottom: 16 },
  pwErrorBox: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: '#fef2f2', borderRadius: 8, padding: 10, marginBottom: 12 },
  pwErrorText: { fontFamily: 'Inter_400Regular', fontSize: 13, color: '#ef4444', flex: 1 },
  pwSuccessBox: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: '#f0fdf4', borderRadius: 8, padding: 10, marginBottom: 12 },
  pwSuccessText: { fontFamily: 'Inter_400Regular', fontSize: 13, color: '#22c55e' },
  pwLabel: { fontFamily: 'Inter_400Regular', fontSize: 12, marginBottom: 6 },
  pwInput: { borderWidth: 1, borderRadius: 8, paddingHorizontal: 12, paddingVertical: 10, fontSize: 14, fontFamily: 'Inter_400Regular' },
  saveBtn: { borderRadius: 8, paddingVertical: 12, alignItems: 'center', marginTop: 4 },
  saveBtnText: { fontFamily: 'Inter_600SemiBold', fontSize: 14, color: '#fff' },
  logoutBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
    borderWidth: 1, borderRadius: 12, paddingVertical: 14, marginTop: 8, marginBottom: 8,
  },
  logoutText: { fontFamily: 'Inter_600SemiBold', fontSize: 15, color: '#ef4444' },
  version: { textAlign: 'center', fontFamily: 'Inter_400Regular', fontSize: 12, marginTop: 8 },
});
