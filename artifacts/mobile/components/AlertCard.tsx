import { Feather } from "@expo/vector-icons";
import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { useColors } from "@/hooks/useColors";

interface Alert {
  id: number;
  type: string;
  severity: string;
  message: string;
  status: string;
  createdAt: string;
}

interface Props {
  alert: Alert;
}

export function AlertCard({ alert }: Props) {
  const colors = useColors();

  const severityColor =
    alert.severity === "critical"
      ? colors.riskCritical
      : alert.severity === "high"
        ? colors.riskHigh
        : alert.severity === "medium"
          ? colors.riskMedium
          : colors.riskSafe;

  const iconName =
    alert.severity === "critical" || alert.severity === "high"
      ? "alert-triangle"
      : "alert-circle";

  const date = new Date(alert.createdAt);
  const dateStr = date.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });

  const isResolved = alert.status === "resolved";

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: colors.card,
          borderColor: isResolved ? colors.border : severityColor + "40",
          borderLeftWidth: 3,
          borderLeftColor: isResolved ? colors.border : severityColor,
        },
      ]}
    >
      <View style={[styles.icon, { backgroundColor: severityColor + "15" }]}>
        <Feather
          name={iconName as any}
          size={18}
          color={isResolved ? colors.mutedForeground : severityColor}
        />
      </View>
      <View style={styles.info}>
        <View style={styles.header}>
          <Text
            style={[
              styles.message,
              { color: isResolved ? colors.mutedForeground : colors.text },
            ]}
            numberOfLines={2}
          >
            {alert.message}
          </Text>
          <View
            style={[
              styles.severityBadge,
              { backgroundColor: severityColor + "20" },
            ]}
          >
            <Text style={[styles.severityText, { color: severityColor }]}>
              {alert.severity}
            </Text>
          </View>
        </View>
        <View style={styles.footer}>
          <Text style={[styles.date, { color: colors.mutedForeground }]}>
            {dateStr}
          </Text>
          <View
            style={[
              styles.statusBadge,
              {
                backgroundColor:
                  alert.status === "resolved"
                    ? colors.successLight
                    : alert.status === "under_investigation"
                      ? colors.infoLight
                      : colors.warningLight,
              },
            ]}
          >
            <Text
              style={[
                styles.statusText,
                {
                  color:
                    alert.status === "resolved"
                      ? colors.success
                      : alert.status === "under_investigation"
                        ? colors.info
                        : colors.warning,
                },
              ]}
            >
              {alert.status === "under_investigation"
                ? "Investigating"
                : alert.status}
            </Text>
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: "row",
    borderRadius: 14,
    borderWidth: 1,
    padding: 14,
    gap: 12,
    marginBottom: 10,
  },
  icon: {
    width: 38,
    height: 38,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  info: {
    flex: 1,
    gap: 6,
  },
  header: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
  },
  message: {
    flex: 1,
    fontSize: 13,
    fontWeight: "500",
    lineHeight: 18,
  },
  severityBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 999,
    flexShrink: 0,
  },
  severityText: {
    fontSize: 10,
    fontWeight: "700",
    textTransform: "capitalize",
  },
  footer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  date: {
    fontSize: 11,
  },
  statusBadge: {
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
