import { useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Keyboard, Pressable, type StyleProp, type ViewStyle } from "react-native";

import { DateTimePickerOverlay } from "../controls/date-time-picker-overlay";

/**
 * Any custom-looking element that opens the native date / time picker
 * (SwiftUI popover on iOS, Material dialog on Android). The picker anchors to
 * this element. `PickerCard` is built on it; use it directly only when a
 * screen needs its own look (e.g. the big times on the shift editor).
 */
export function PickerPressable({
  mode,
  label,
  accessibilityValue,
  value,
  onChange,
  minimumDate,
  maximumDate,
  className,
  style,
  children,
}: {
  mode: "date" | "time";
  /** Field name: the picker title and the accessibility label. */
  label: string;
  /** The current value, read by screen readers. */
  accessibilityValue: string;
  value: Date;
  onChange: (value: Date) => void;
  minimumDate?: Date;
  maximumDate?: Date;
  className?: string;
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
}) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  return (
    <Pressable
      accessibilityHint={t("common.change", { field: label })}
      accessibilityLabel={`${label}: ${accessibilityValue}`}
      accessibilityRole="button"
      className={className}
      style={({ pressed }) => [{ opacity: pressed ? 0.68 : 1 }, style]}
      onPress={() => {
        Keyboard.dismiss();
        setOpen(true);
      }}
    >
      {children}
      <DateTimePickerOverlay
        isPresented={open}
        maximumDate={maximumDate}
        minimumDate={minimumDate}
        mode={mode}
        title={label}
        value={value}
        onChange={onChange}
        onDismiss={() => setOpen(false)}
      />
    </Pressable>
  );
}
