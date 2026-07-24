import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { Music2, User } from "lucide-react-native";
import { StyleSheet, View } from "react-native";
import { gradientColorsFor } from "@/lib/placeholder";

export function CoverArt({
  seed,
  imageUrl,
  size = 48,
  shape = "square",
  icon = "music",
}: {
  seed: string;
  imageUrl?: string;
  size?: number;
  shape?: "square" | "circle";
  icon?: "music" | "person";
}) {
  const borderRadius = shape === "circle" ? size / 2 : size * 0.18;
  const Icon = icon === "person" ? User : Music2;

  if (imageUrl) {
    return (
      <Image
        source={{ uri: imageUrl }}
        style={{ width: size, height: size, borderRadius }}
        contentFit="cover"
      />
    );
  }

  const [from, to] = gradientColorsFor(seed);
  return (
    <LinearGradient
      colors={[from, to]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={[styles.gradient, { width: size, height: size, borderRadius }]}
    >
      <Icon color="rgba(255,255,255,0.7)" size={size * 0.4} strokeWidth={1.5} />
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  gradient: {
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
});
