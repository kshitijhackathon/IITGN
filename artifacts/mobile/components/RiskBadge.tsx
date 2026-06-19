import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { useColors } from "@/hooks/useColors";

interface Props {
  level: string;
  score?: number | string | null;
  size?: "sm" | "md" | "lg";
}

export function RiskBadge({ level, score, size = "md" }: Props) {
  const colors = useColors();

  const riskColor = {
    safe: colors.riskSafe,
    medium: colors.riskMedium,
    high: colors.riskHigh,
    critical: colors.riskCritical,
  }[level?.toLowerCase()] ?? colors.mutedForeground;

  const riskLabel = {
    safe: "Safe",
    medium: "Medium",
    high: "High",
    critical: "Critical",
  }[level?.toLowerCase()] ?? level;

  const fontSize = size === "sm" ? 10 : size === "lg" ? 14 : 12;
  const px = size === "sm" ? 6 : size === "lg" ? 12 : 8;
  const py = size === "sm" ? 2 : size === "lg" ? 5 : 3;

  return (
    <View
      style={[
        styles.badge,
        {
          backgroundColor: riskColor + "20",
          borderColor: riskColor + "50",
          paddingHorizontal: px,
          paddingVertical: py,
        },
      ]}
    >
      <View style={[styles.dot, { backgroundColor: riskColor }]} />
      <Text style={[styles.text, { color: riskColor, fontSize }]}>
        {riskLabel}
        {score != null ? ` · ${score}` : ""}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 999,
    borderWidth: 1,
    gap: 4,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  text: {
    fontWeight: "600",
  },
});
