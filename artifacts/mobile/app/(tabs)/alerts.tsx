import { Feather } from "@expo/vector-icons";
import React, { useState } from "react";
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useGetMyAlerts } from "@workspace/api-client-react";
import { AlertCard } from "@/components/AlertCard";
import { useColors } from "@/hooks/useColors";

const FILTERS = ["All", "Open", "Investigating", "Resolved"] as const;
type Filter = (typeof FILTERS)[number];

export default function AlertsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const [filter, setFilter] = useState<Filter>("All");

  const { data: alerts, isLoading, refetch } = useGetMyAlerts();

  const filtered = (alerts ?? []).filter((a) => {
    if (filter === "All") return true;
    if (filter === "Open") return a.status === "open";
    if (filter === "Investigating") return a.status === "under_investigation";
    if (filter === "Resolved") return a.status === "resolved";
    return true;
  });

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
          refreshing={isLoading}
          onRefresh={refetch}
          tintColor={colors.primary}
        />
      }
    >
      <Text style={[styles.title, { color: colors.text }]}>Security Alerts</Text>
      <Text style={[styles.subtitle, { color: colors.mutedForeground }]}>
        Monitor suspicious activity on your account
      </Text>

      {/* Filter Tabs */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.filterScroll}
        contentContainerStyle={styles.filterRow}
      >
        {FILTERS.map((f) => (
          <TouchableOpacity
            key={f}
            style={[
              styles.filterBtn,
              {
                backgroundColor:
                  filter === f ? colors.primary : colors.secondary,
                borderColor: filter === f ? colors.primary : colors.border,
              },
            ]}
            onPress={() => setFilter(f)}
          >
            <Text
              style={[
                styles.filterText,
                { color: filter === f ? "#fff" : colors.mutedForeground },
              ]}
            >
              {f}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {isLoading ? (
        <ActivityIndicator
          color={colors.primary}
          size="large"
          style={{ marginTop: 40 }}
        />
      ) : filtered.length === 0 ? (
        <View style={styles.empty}>
          <View
            style={[styles.emptyIcon, { backgroundColor: colors.successLight }]}
          >
            <Feather name="shield" size={32} color={colors.success} />
          </View>
          <Text style={[styles.emptyTitle, { color: colors.text }]}>
            No alerts found
          </Text>
          <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>
            {filter === "All"
              ? "Your account looks clean!"
              : `No ${filter.toLowerCase()} alerts at this time.`}
          </Text>
        </View>
      ) : (
        <View style={styles.list}>
          {filtered.map((a) => (
            <AlertCard key={a.id} alert={a as any} />
          ))}
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { padding: 16, gap: 16 },
  title: { fontSize: 24, fontWeight: "800" },
  subtitle: { fontSize: 14, marginTop: -8 },
  filterScroll: { marginHorizontal: -16 },
  filterRow: { paddingHorizontal: 16, gap: 8 },
  filterBtn: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
  },
  filterText: { fontSize: 13, fontWeight: "600" },
  list: { gap: 2 },
  empty: { alignItems: "center", gap: 12, paddingVertical: 48 },
  emptyIcon: {
    width: 72,
    height: 72,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  emptyTitle: { fontSize: 18, fontWeight: "700" },
  emptyText: { fontSize: 14, textAlign: "center" },
});
