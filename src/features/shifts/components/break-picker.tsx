import { useState } from "react";
import { useTranslation } from "react-i18next";
import { View } from "react-native";

import { Text } from "@/shared/ui/app-text";
import { InputCard } from "@/shared/ui/form/cards";
import { ChipGroup, ChoiceChip } from "@/shared/ui/form/choice-chip";

const PRESETS = [0, 15, 30, 45, 60] as const;

/**
 * Break length in one tap: None, 15, 30, 45, 60 minutes, or "Other" to type
 * any number. The hint says whether the break is paid, so the user knows how
 * it affects their hours.
 */
export function BreakPicker({ value, isUnpaid, onChange }: { value: string; isUnpaid: boolean; onChange: (value: string) => void }) {
  const { t } = useTranslation();
  const current = Number(value);
  const isPreset = value.trim() !== "" && PRESETS.some((preset) => preset === current);
  const [isCustom, setIsCustom] = useState(!isPreset);
  const showInput = isCustom || !isPreset;

  return (
    <View className="gap-3">
      <View className="gap-0.5 px-1">
        <Text className="font-manrope-bold text-lg text-foreground">{t("shift.breakTitle")}</Text>
        <Text className="font-sans text-xs text-muted">{isUnpaid ? t("shift.breakUnpaidHint") : t("shift.breakPaidHint")}</Text>
      </View>
      <ChipGroup>
        {PRESETS.map((minutes) => (
          <ChoiceChip
            key={minutes}
            label={minutes === 0 ? t("shift.breakNone") : t("shift.breakMinutes", { minutes })}
            selected={!showInput && current === minutes}
            onPress={() => {
              setIsCustom(false);
              onChange(String(minutes));
            }}
          />
        ))}
        <ChoiceChip icon="edit-note" label={t("shift.breakOther")} selected={showInput} onPress={() => setIsCustom(true)} />
      </ChipGroup>
      {showInput ? (
        <InputCard
          keyboardType="number-pad"
          label={t("shift.breakLength")}
          trailing={<Text className="font-sans text-base text-muted">{t("units.minutesSuffix")}</Text>}
          value={value}
          onChangeText={onChange}
        />
      ) : null}
    </View>
  );
}
