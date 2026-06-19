import { Feather } from "@expo/vector-icons";
import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { useColors } from "@/hooks/useColors";

interface Transaction {
  id: number;
  amount: string;
  currency: string;
  type: string;
  merchantName: string | null;
  merchantCategory: string | null;
  location: string | null;
  riskScore: string | null;
  status: string;
  createdAt: string;
}

interface Props {
  tx: Transaction;
}

export function TransactionCard({ tx }: Props) {
  const colors = useColors();

  const statusColor =
    tx.status === "completed"
      ? colors.success
      : tx.status === "flagged"
        ? colors.danger
        : colors.warning;

  const riskNum = Number(tx.riskScore ?? 0);
  const riskColor =
    riskNum >= 80
      ? colors.riskCritical
      : riskNum >= 60
        ? colors.riskHigh
        : riskNum >= 40
          ? colors.riskMedium
          : colors.riskSafe;

  const iconName =
    tx.type === "UPI"
      ? "smartphone"
      : tx.type === "ATM"
        ? "credit-card"
        : tx.type === "NEFT" || tx.type === "RTGS" || tx.type === "IMPS"
          ? "send"
          : "shopping-bag";

  const date = new Date(tx.createdAt);
  const dateStr = date.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });

  return (
    <View
      style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}
    >
      <View
        style={[styles.icon, { backgroundColor: colors.primaryLight }]}
      >
        <Feather name={iconName as any} size={18} color={colors.primary} />
      </View>
      <View style={styles.info}>
        <Text style={[styles.merchant, { color: colors.text }]}>
          {tx.merchantName ?? tx.type}
        </Text>
        <Text style={[styles.meta, { color: colors.mutedForeground }]}>
          {tx.type} · {dateStr}
        </Text>
      </View>
      <View style={styles.right}>
        <Text style={[styles.amount, { color: colors.text }]}>
          ₹{Number(tx.amount).toLocaleString("en-IN")}
        </Text>
        <View style={styles.badges}>
          <View style={[styles.status, { backgroundColor: statusColor + "20" }]}>
            <Text style={[styles.statusText, { color: statusColor }]}>
              {tx.status}
            </Text>
          </View>
          {riskNum > 40 && (
            <View style={[styles.status, { backgroundColor: riskColor + "20" }]}>
              <Text style={[styles.statusText, { color: riskColor }]}>
                Risk {riskNum}
              </Text>
            </View>
          )}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 14,
    borderWidth: 1,
    padding: 14,
    gap: 12,
    marginBottom: 10,
  },
  icon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  info: {
    flex: 1,
    gap: 3,
  },
  merchant: {
    fontSize: 14,
    fontWeight: "600",
  },
  meta: {
    fontSize: 12,
  },
  right: {
    alignItems: "flex-end",
    gap: 4,
  },
  amount: {
    fontSize: 15,
    fontWeight: "700",
  },
  badges: {
    flexDirection: "row",
    gap: 4,
  },
  status: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 999,
  },
  statusText: {
    fontSize: 10,
    fontWeight: "600",
    textTransform: "capitalize",
  },
});
