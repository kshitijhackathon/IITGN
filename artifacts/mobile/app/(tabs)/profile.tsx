import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import React from "react";
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useGetMyDevices, useGetMyLoginHistory } from "@workspace/api-client-react";
import { RiskBadge } from "@/components/RiskBadge";
import { useAuth } from "@/contexts/AuthContext";
import { useColors } from "@/hooks/useColors";

function InfoRow({ label, value, icon }: { label: string; value: string | null | undefined; icon: string }) {
  const colors = useColors();
  return (
    <View style={[styles.infoRow, { borderBottomColor: colors.separator }]}>
      <View style={[styles.infoIcon, { backgroundColor: colors.primaryLight }]}>
        <Feather name={icon as any} size={14} color={colors.primary} />
      </View>
      <View style={styles.infoContent}>
        <Text style={[styles.infoLabel, { color: colors.mutedForeground }]}>
          {label}
        </Text>
        <Text style={[styles.infoValue, { color: colors.text }]}>
          {value ?? "—"}
        </Text>
      </View>
    </View>
  );
}

export default function ProfileScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { user, logout } = useAuth();

  const { data: devices, isLoading: devLoading, refetch: refetchDev } = useGetMyDevices();
  const { data: loginHistory, isLoading: logLoading, refetch: refetchLog } = useGetMyLoginHistory();

  function handleRefresh() {
    refetchDev();
    refetchLog();
  }

  const recentLogins = (loginHistory ?? []).slice(0, 5);

  return (
    <ScrollView
      style={[styles.flex, { backgroundColor: colors.background }]}
      contentContainerStyle={[
        styles.content,
        { paddingTop: insets.top + 16, paddingBottom: insets.bottom + 100 },
      ]}
      showsVerticalScrollIndicator={false}
      refreshControl={
        <RefreshControl
          refreshing={devLoading || logLoading}
          onRefresh={handleRefresh}
          tintColor={colors.primary}
        />
      }
    >
      {/* Avatar & Name */}
      <View style={styles.avatarSection}>
        <View style={[styles.avatar, { backgroundColor: colors.navy }]}>
          <Text style={styles.avatarText}>
            {(user?.name ?? "U")
              .split(" ")
              .map((n) => n[0])
              .join("")
              .toUpperCase()
              .slice(0, 2)}
          </Text>
        </View>
        <Text style={[styles.name, { color: colors.text }]}>{user?.name}</Text>
        <Text style={[styles.email, { color: colors.mutedForeground }]}>
          {user?.email}
        </Text>
        <RiskBadge
          level={user?.riskLevel ?? "safe"}
          score={Number(user?.riskScore ?? 0)}
          size="md"
        />
      </View>

      {/* Account Info */}
      <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <Text style={[styles.cardTitle, { color: colors.text }]}>
          Account Details
        </Text>
        <InfoRow label="Mobile" value={user?.mobile} icon="phone" />
        <InfoRow label="Status" value={user?.status} icon="check-circle" />
        <InfoRow label="City" value={user?.city} icon="map-pin" />
        <InfoRow
          label="Member Since"
          value={user?.createdAt
            ? new Date(user.createdAt).toLocaleDateString("en-IN", {
                year: "numeric",
                month: "long",
                day: "numeric",
              })
            : null}
          icon="calendar"
        />
      </View>

      {/* Trusted Devices */}
      <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <Text style={[styles.cardTitle, { color: colors.text }]}>
          Registered Devices
        </Text>
        {devLoading ? (
          <ActivityIndicator color={colors.primary} style={{ marginTop: 8 }} />
        ) : (devices ?? []).length === 0 ? (
          <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>
            No devices registered
          </Text>
        ) : (
          (devices ?? []).map((d) => (
            <View
              key={d.id}
              style={[styles.deviceRow, { borderBottomColor: colors.separator }]}
            >
              <View style={[styles.deviceIcon, { backgroundColor: colors.primaryLight }]}>
                <Feather
                  name={
                    (d.deviceName ?? "").toLowerCase().includes("iphone") ||
                    (d.deviceName ?? "").toLowerCase().includes("samsung")
                      ? "smartphone"
                      : "monitor"
                  }
                  size={16}
                  color={colors.primary}
                />
              </View>
              <View style={styles.deviceInfo}>
                <Text style={[styles.deviceName, { color: colors.text }]}>
                  {d.deviceName ?? d.deviceId}
                </Text>
                <Text style={[styles.deviceMeta, { color: colors.mutedForeground }]}>
                  {d.browser} · {d.os}
                </Text>
              </View>
              <View
                style={[
                  styles.trustBadge,
                  {
                    backgroundColor: d.isTrusted
                      ? colors.successLight
                      : colors.dangerLight,
                  },
                ]}
              >
                <Feather
                  name={d.isTrusted ? "check" : "x"}
                  size={12}
                  color={d.isTrusted ? colors.success : colors.danger}
                />
              </View>
            </View>
          ))
        )}
      </View>

      {/* Recent Logins */}
      <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <Text style={[styles.cardTitle, { color: colors.text }]}>
          Recent Login Activity
        </Text>
        {logLoading ? (
          <ActivityIndicator color={colors.primary} style={{ marginTop: 8 }} />
        ) : recentLogins.length === 0 ? (
          <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>
            No login history
          </Text>
        ) : (
          recentLogins.map((log) => (
            <View
              key={log.id}
              style={[styles.loginRow, { borderBottomColor: colors.separator }]}
            >
              <View
                style={[
                  styles.loginStatus,
                  {
                    backgroundColor:
                      log.status === "success"
                        ? colors.successLight
                        : colors.dangerLight,
                  },
                ]}
              >
                <Feather
                  name={log.status === "success" ? "check" : "x"}
                  size={12}
                  color={
                    log.status === "success" ? colors.success : colors.danger
                  }
                />
              </View>
              <View style={styles.loginInfo}>
                <Text style={[styles.loginLocation, { color: colors.text }]}>
                  {log.location ?? log.ip}
                </Text>
                <Text style={[styles.loginMeta, { color: colors.mutedForeground }]}>
                  {log.browser} · {log.os} ·{" "}
                  {new Date(log.createdAt).toLocaleDateString("en-IN", {
                    day: "numeric",
                    month: "short",
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </Text>
              </View>
            </View>
          ))
        )}
      </View>

      {/* Sign Out */}
      <Pressable
        style={({ pressed }) => [
          styles.signOutBtn,
          {
            backgroundColor: colors.dangerLight,
            borderColor: colors.danger + "40",
            opacity: pressed ? 0.8 : 1,
          },
        ]}
        onPress={() => {
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
          logout();
        }}
      >
        <Feather name="log-out" size={18} color={colors.danger} />
        <Text style={[styles.signOutText, { color: colors.danger }]}>
          Sign Out
        </Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { padding: 16, gap: 16 },
  avatarSection: { alignItems: "center", gap: 8, paddingVertical: 8 },
  avatar: {
    width: 80,
    height: 80,
    borderRadius: 24,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: { color: "#fff", fontSize: 26, fontWeight: "800" },
  name: { fontSize: 22, fontWeight: "800" },
  email: { fontSize: 14 },
  card: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 16,
    gap: 0,
  },
  cardTitle: { fontSize: 16, fontWeight: "700", marginBottom: 12 },
  infoRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 10,
    borderBottomWidth: 1,
    gap: 12,
  },
  infoIcon: {
    width: 32,
    height: 32,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  infoContent: { flex: 1 },
  infoLabel: { fontSize: 11, fontWeight: "500", marginBottom: 1 },
  infoValue: { fontSize: 14, fontWeight: "600", textTransform: "capitalize" },
  deviceRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 10,
    borderBottomWidth: 1,
    gap: 12,
  },
  deviceIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  deviceInfo: { flex: 1 },
  deviceName: { fontSize: 14, fontWeight: "600" },
  deviceMeta: { fontSize: 12, marginTop: 1 },
  trustBadge: {
    width: 26,
    height: 26,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  loginRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 10,
    borderBottomWidth: 1,
    gap: 12,
  },
  loginStatus: {
    width: 28,
    height: 28,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  loginInfo: { flex: 1 },
  loginLocation: { fontSize: 13, fontWeight: "600" },
  loginMeta: { fontSize: 11, marginTop: 1 },
  emptyText: { fontSize: 14, paddingVertical: 8 },
  signOutBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    height: 52,
    borderRadius: 14,
    borderWidth: 1,
    marginTop: 4,
  },
  signOutText: { fontSize: 16, fontWeight: "700" },
});
