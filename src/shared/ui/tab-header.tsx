import { useTranslation } from "react-i18next";
import { Pressable, View } from "react-native";

import { useAppLocalization } from "@/localization/localization-provider";

import { Text } from "./app-text";
import { ProfileAvatar } from "./profile-avatar";
import { useScreenSize } from "./use-screen-size";

/**
 * The header above every tab: the active job's name and the profile button
 * (the job's avatar) that opens the profile hub, as in Plutus. The tab shell
 * renders it once, so it stays in place while the user switches tabs.
 */
export function TabHeader({
  profile,
  onOpenProfile,
}: {
  /** The active job; the header stays empty until it has loaded. */
  profile: { name: string; color: string } | null | undefined;
  onOpenProfile: () => void;
}) {
  const { t } = useTranslation();
  const { direction } = useAppLocalization();
  const { size } = useScreenSize();
  // The header sits outside the tab screens, so it takes the reading direction itself.
  return (
    <View className={`min-h-11 flex-row items-center justify-between gap-3 ${size === "small" ? "px-4" : "px-5"}`} style={{ direction }}>
      {profile ? (
        <Pressable
          accessibilityHint={profile.name}
          accessibilityLabel={`${profile.name}, ${t("profiles.open")}`}
          accessibilityRole="button"
          className="min-w-0 flex-1 flex-row items-center justify-between gap-3"
          hitSlop={6}
          style={({ pressed }) => ({ opacity: pressed ? 0.68 : 1 })}
          onPress={onOpenProfile}
        >
          <Text
            className="min-w-0 flex-1 font-manrope-semibold text-xs uppercase tracking-widest text-muted"
            maxFontSizeMultiplier={1.2}
            numberOfLines={1}
          >
            {profile.name}
          </Text>
          <ProfileAvatar color={profile.color} name={profile.name} size={size === "small" ? 38 : 42} />
        </Pressable>
      ) : null}
    </View>
  );
}
