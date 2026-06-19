import { Feather } from "@expo/vector-icons";
import { router } from "expo-router";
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
import { useGetMyAlerts, useGetMyTransactions, useGetUserDashboard } from "@workspace/api-client-react";
import { AlertCard } from "@/components/AlertCard";
import { RiskBadge } from "@/components/RiskBadge";
import { TransactionCard } from "@/components/TransactionCard";
import { useAuth } from "@/contexts/AuthContext";
import { useColors } from "@/hooks/useColors";

function RiskGauge({ score }: { score: number }) {
  const colors = useColors();
  const pct = Math.min(100, Math.max(0, score));
  const color =
    pct >= 80
      ? colors.riskCritical
      : pct >= 60
        ? colors.riskHigh
        : pct >= 40
          ? colors.riskMedium
          : colors.riskSafe;

  return (
    <View style={styles.gaugeWrap}>
      <View style={[styles.gaugeTrack, { backgroundColor: colors.border }]}>
        <View
          style={[
            styles.gaugeFill,
            { width: `${pct}%` as any, backgroundColor: color },
          ]}
        />
      </View>
      <View style={styles.gaugeLabels}>
        <Text style={[styles.gaugeLabel, { color: colors.mutedForeground }]}>
          Safe
        </Text>
        <Text style={[styles.gaugeLabel, { color: colors.mutedForeground }]}>
          Critical
        </Text>
      </View>
    </View>
  );
}

export default function HomeScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { user, logout } = useAuth();

  const {
    data: dashboard,
    isLoading: dashLoading,
    refetch: refetchDash,
  } = useGetUserDashboard();

  const {
    data: txs,
    isLoading: txLoading,
    refetch: refetchTx,
  } = useGetMyTransactions();

  const {
    data: alertsData,
    isLoading: alertsLoading,
    refetch: refetchAlerts,
  } = useGetMyAlerts();

  const isLoading = dashLoading || txLoading || alertsLoading;

  function handleRefresh() {
    refetchDash();
    refetchTx();
    refetchAlerts();
  }

  const riskScore = Number(user?.riskScore ?? 0);
  const riskLevel = user?.riskLevel ?? "safe";

  const recentTxs = (txs ?? []).slice(0, 3);
  const recentAlerts = (alertsData ?? []).filter((a) => a.status !== "resolved").slice(0, 2);

  return (
    <ScrollView
      style={[styles.flex, { backgroundColor: colors.background }]}
      contentContainerStyle={[
        styles.content,
        { paddingBottom: insets.bottom + 100 },
      ]}
      showsVerticalScrollIndicator={false}
      refreshControl={
        <RefreshControl
          refreshing={isLoading}
          onRefresh={handleRefresh}
          tintColor={colors.primary}
        />
      }
    >
      {/* Greeting Header */}
      <View style={[styles.header, { paddingTop: insets.top + 16, backgroundColor: colors.navy }]}>
        <View>
          <Text style={[styles.greeting, { color: "rgba(255,255,255,0.7)" }]}>
            Good morning 👋
          </Text>
          <Text style={[styles.userName, { color: "#fff" }]}>
            {user?.name?.split(" ")[0] ?? "User"}
          </Text>
        </View>
        <Pressable
          style={[styles.logoutBtn, { backgroundColor: "rgba(255,255,255,0.12)" }]}
          onPress={logout}
        >
          <Feather name="log-out" size={18} color="#fff" />
        </Pressable>
      </View>

      <View style={styles.body}>
        {/* Risk Score Card */}
        <View
          style={[
            styles.riskCard,
            { backgroundColor: colors.card, borderColor: colors.border },
          ]}
        >
          <View style={styles.riskHeader}>
            <View>
              <Text style={[styles.riskLabel, { color: colors.mutedForeground }]}>
                Your Risk Score
              </Text>
              <Text style={[styles.riskScore, { color: colors.text }]}>
                {riskScore}
                <Text style={[styles.riskMax, { color: colors.mutedForeground }]}>
                  {" "}/ 100
                </Text>
              </Text>
            </View>
            <RiskBadge level={riskLevel} size="lg" />
          </View>
          <RiskGauge score={riskScore} />
          <Text style={[styles.riskNote, { color: colors.mutedForeground }]}>
            {riskScore < 40
              ? "Your account is secure. Keep it up!"
              : riskScore < 60
                ? "Some unusual activity detected. Review recent logins."
                : riskScore < 80
                  ? "Elevated risk. Please review flagged transactions."
                  : "Critical risk! Contact your bank immediately."}
          </Text>
        </View>

        {/* Stats Row */}
        {dashboard && (
          <View style={styles.statsRow}>
            {[
              {
                icon: "bell",
                label: "Open Alerts",
                value: (alertsData ?? []).filter((a) => a.status === "open").length,
                color: colors.danger,
              },
              {
                icon: "repeat",
                label: "Transactions",
                value: (txs ?? []).length,
                color: colors.primary,
              },
              {
                icon: "smartphone",
                label: "Devices",
                value: 2,
                color: colors.info,
              },
            ].map((s) => (
              <View
                key={s.label}
                style={[styles.statCard, { backgroundColor: colors.card, borderColor: colors.border }]}
              >
                <View style={[styles.statIcon, { backgroundColor: s.color + "18" }]}>
                  <Feather name={s.icon as any} size={16} color={s.color} />
                </View>
                <Text style={[styles.statValue, { color: colors.text }]}>
                  {s.value}
                </Text>
                <Text style={[styles.statLabel, { color: colors.mutedForeground }]}>
                  {s.label}
                </Text>
              </View>
            ))}
          </View>
        )}

        {/* Active Alerts */}
        {recentAlerts.length > 0 && (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={[styles.sectionTitle, { color: colors.text }]}>
                Active Alerts
              </Text>
              <Pressable onPress={() => router.push("/(tabs)/alerts")}>
                <Text style={[styles.seeAll, { color: colors.primary }]}>
                  See all
                </Text>
              </Pressable>
            </View>
            {recentAlerts.map((a) => (
              <AlertCard key={a.id} alert={a as any} />
            ))}
          </View>
        )}

        {/* Recent Transactions */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>
              Recent Transactions
            </Text>
            <Pressable onPress={() => router.push("/(tabs)/transactions")}>
              <Text style={[styles.seeAll, { color: colors.primary }]}>
                See all
              </Text>
            </Pressable>
          </View>
          {txLoading ? (
            <ActivityIndicator color={colors.primary} style={{ marginTop: 16 }} />
          ) : recentTxs.length === 0 ? (
            <View style={styles.empty}>
              <Feather name="inbox" size={32} color={colors.mutedForeground} />
              <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>
                No transactions yet
              </Text>
            </View>
          ) : (
            recentTxs.map((tx) => (
              <TransactionCard key={tx.id} tx={tx as any} />
            ))
          )}
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingBottom: 24,
  },
  greeting: { fontSize: 13, fontWeight: "500" },
  userName: { fontSize: 22, fontWeight: "800" },
  logoutBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  body: { padding: 16, gap: 16 },
  content: {},
  riskCard: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 20,
    gap: 12,
  },
  riskHeader: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
  },
  riskLabel: { fontSize: 13, fontWeight: "500", marginBottom: 4 },
  riskScore: { fontSize: 40, fontWeight: "800", lineHeight: 44 },
  riskMax: { fontSize: 16, fontWeight: "400" },
  gaugeWrap: { gap: 4 },
  gaugeTrack: {
    height: 8,
    borderRadius: 999,
    overflow: "hidden",
  },
  gaugeFill: {
    height: 8,
    borderRadius: 999,
  },
  gaugeLabels: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  gaugeLabel: { fontSize: 10 },
  riskNote: { fontSize: 13, lineHeight: 18 },
  statsRow: { flexDirection: "row", gap: 10 },
  statCard: {
    flex: 1,
    borderRadius: 14,
    borderWidth: 1,
    padding: 14,
    alignItems: "center",
    gap: 6,
  },
  statIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  statValue: { fontSize: 20, fontWeight: "800" },
  statLabel: { fontSize: 11, textAlign: "center" },
  section: { gap: 12 },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  sectionTitle: { fontSize: 16, fontWeight: "700" },
  seeAll: { fontSize: 13, fontWeight: "600" },
  empty: { alignItems: "center", gap: 8, paddingVertical: 24 },
  emptyText: { fontSize: 14 },
});
