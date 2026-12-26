import SettingsItem from "@/components/settings-item";
import SettingsOption from "@/components/settings-item/settings-option";
import { Skeleton } from "@/components/ui/skeleton";
import { Cog, Palette } from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { lazy, Suspense } from "react";
import { useSettings } from "@/context/settings";
import { BrightnessSliderLoader } from "@/loaders/fields";
import { useTranslation } from "react-i18next";
import { TitlebarStyle } from "@/lib/types/string-unions";
import { ALL_TITLEBAR_STYLES } from "@/lib/constants/items";

const ThemeToggler = lazy(()=>import("@/components/themes"));
const LanguageSwitcher = lazy(()=>import("@/i18n/lang-selector"));
const BrightnessSlider = lazy(()=>import("@/components/fields/brightness-slider"));
const SelectorField = lazy(()=>import("@/components/fields/selector"))

export default function GeneralSettings(){
     const {t} = useTranslation("settings",{
          keyPrefix: "general"
     })
     const {settings, setSettings} = useSettings()
     return (
          <div className="space-y-2">
               <SettingsItem
                    Icon={Palette}
                    title={t("appearance.title")}
               >
                    <SettingsOption
                         title={t("appearance.theme.title")}
                         description={t("appearance.theme.desc")}
                    >
                         <Suspense fallback={<Skeleton className="h-8 w-32"/>}>
                              <ThemeToggler/>
                         </Suspense>
                    </SettingsOption>
                    <SettingsOption
                         title={t("appearance.brightness.title")}
                         description={t("appearance.brightness.desc")}
                    >
                         <Suspense fallback={<BrightnessSliderLoader/>}>
                              <BrightnessSlider/>
                         </Suspense>
                    </SettingsOption>
                    <SettingsOption
                         title={t("appearance.compact-toolbar.title")}
                         description={t("appearance.compact-toolbar.desc")}
                         id="compact-toolbar"
                    >
                         <Switch
                              id="compact-toolbar"
                              checked={settings.compactToolbar}
                              onCheckedChange={checked=>setSettings({compactToolbar: checked})}
                         />
                    </SettingsOption>
                    <SettingsOption
                         title={t("titlebar-style.title")}
                         description={t("titlebar-style.desc")}
                         id="titlebar-style"
                    >
                         <Suspense fallback={<Skeleton className="h-8 w-full max-w-32"/>}>
                              <SelectorField
                                   name="titlebar-style"
                                   items={ALL_TITLEBAR_STYLES.map(style=>({
                                        value: style,
                                        label: t(`titlebar-style.types.${style}`)
                                   }))}
                                   value={settings.titlebarStyle}
                                   onChange={val=>setSettings({titlebarStyle: val as TitlebarStyle})}
                              />
                         </Suspense>
                    </SettingsOption>
               </SettingsItem>
               <SettingsItem
                    Icon={Cog}
                    title={t("title")}
               >
                    <SettingsOption
                         title={t("lang.title")}
                         description={t("lang.desc")}
                    >
                         <Suspense fallback={<Skeleton className="h-8 w-28"/>}>
                              <LanguageSwitcher/>
                         </Suspense>
                    </SettingsOption>
                    <SettingsOption
                         title={t("auto-check-update.title")}
                         description={t("auto-check-update.desc")}
                         id="auto-check"
                    >
                         <Switch
                              id="auto-check"
                              checked={settings.checkUpdatesOnStartup}
                              onCheckedChange={checked=>setSettings({checkUpdatesOnStartup: checked})}
                         />
                    </SettingsOption>
               </SettingsItem>
          </div>
     )
}