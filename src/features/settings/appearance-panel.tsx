/**
 * @file The Appearance section of Settings: the mode, the theme and the accent, each applied as soon
 * as it is chosen and saved on this device.
 */

import { Monitor, Moon, Sun } from "lucide-react";
import { useId } from "react";

import { ChoiceCard } from "@/components/ui/choice-card/choice-card";
import {
  SegmentedControl,
  type SegmentedOption,
} from "@/components/ui/segmented-control/segmented-control";
import { Section } from "@/components/ui/section/section";
import { Swatch } from "@/components/ui/swatch/swatch";
import { ThemePreview } from "@/features/settings/theme-preview";
import type { AppearanceState } from "@/hooks/use-appearance";
import { ACCENTS, THEMES, type Mode, type Width } from "@/lib/theme/appearance";

const MODES: readonly SegmentedOption<Mode>[] = [
  { value: "system", label: "System", icon: Monitor },
  { value: "light", label: "Light", icon: Sun },
  { value: "dark", label: "Dark", icon: Moon },
];

const WIDTHS: readonly SegmentedOption<Width>[] = [
  { value: "comfortable", label: "Comfortable" },
  { value: "wide", label: "Wide" },
  { value: "full", label: "Full" },
];

const THEME_TEXT: Record<(typeof THEMES)[number], { title: string; description: string }> = {
  paper: { title: "Paper", description: "Warm, with a serif for writing." },
  studio: { title: "Studio", description: "Cool and crisp, all sans." },
};

/**
 * Makes an accent's name readable.
 * @param accent - The accent's name, such as "terracotta".
 * @returns The name with a capital letter.
 */
const title = (accent: string): string => accent.charAt(0).toUpperCase() + accent.slice(1);

/**
 * Renders the Appearance section.
 * @param props - The component props.
 * @param props.appearance - What `useAppearance` gives, or made-up values for a screenshot.
 * @returns The section.
 */
export const AppearancePanel = ({ appearance }: { appearance: AppearanceState }) => {
  const { mode, theme, accent, dark, width, setMode, setTheme, setAccent, setWidth } = appearance;
  const themeName = useId();
  const accentName = useId();
  return (
    <Section title="Appearance" description="Saved on this device and applied straight away." card>
      <div className="flex flex-col gap-6">
        <SegmentedControl label="Mode" value={mode} options={MODES} onChange={setMode} />
        <SegmentedControl
          label="Content width"
          value={width}
          options={WIDTHS}
          onChange={setWidth}
        />
        <fieldset className="flex flex-col gap-3">
          <legend className="text-muted-foreground mb-3 text-[13px] font-medium">Theme</legend>
          <div className="grid gap-3 sm:grid-cols-2">
            {THEMES.map((name) => (
              <ChoiceCard
                key={name}
                name={themeName}
                value={name}
                checked={theme === name}
                onChange={() => setTheme(name)}
                title={THEME_TEXT[name].title}
                description={THEME_TEXT[name].description}
                preview={<ThemePreview theme={name} dark={dark} />}
              />
            ))}
          </div>
        </fieldset>
        <fieldset className="flex flex-col gap-3">
          <legend className="text-muted-foreground mb-3 text-[13px] font-medium">Accent</legend>
          <div className="flex flex-wrap gap-3 px-1 py-1">
            {ACCENTS.map((name) => (
              <Swatch
                key={name}
                name={accentName}
                accent={name}
                label={title(name)}
                checked={accent === name}
                onChange={() => setAccent(name)}
              />
            ))}
          </div>
        </fieldset>
      </div>
    </Section>
  );
};
