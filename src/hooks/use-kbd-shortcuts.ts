import { useEditor } from "@/context/editor";
import { useSettings } from "@/context/settings";
import { useAppTranslation } from "@/context/translation";
import { KBD_SHORTCUTS } from "@/lib/constants/kbd-shortcuts";
import { AvailableShortcuts } from "@/lib/types/shortcuts";
import { useCallback, useEffect } from "react";
import { useTranslation } from "react-i18next";
import useDialogFilters from "./use-dialog-filter";
import { platform } from "@tauri-apps/plugin-os";

export default function useKeyboardShortcuts(){
     const {t} = useTranslation("validation")
     const filters = useDialogFilters(true)
     const {settings} = useSettings()
     const {table, files, setIsDirty, langs} = useAppTranslation()
     const {setSelectedKeys, setOpenCommand} = useEditor()
     const handleExecuteShortcut = useCallback((event: KeyboardEvent) => {
          const key = event.key==="Escape" ? "esc" : event.key.toLowerCase()
          const parts: string[] = []
          if (event.ctrlKey || event.metaKey) parts.push("meta")
          if (event.shiftKey) parts.push("shift")
          if (event.altKey) parts.push("alt")
          parts.push(key)
          const action = KBD_SHORTCUTS[parts.join("+") as AvailableShortcuts]
          if (!action) return
          event.preventDefault()
          action({
               table,
               targetPath: files.targetPath,
               setIsDirty,
               setSelectedKeys,
               langs,
               settings,
               t,
               filters,
               setOpenCommand
          })
     },[table, files.targetPath, t])
     useEffect(() => {
          window.addEventListener("keydown", handleExecuteShortcut);
          return () => {
               window.removeEventListener("keydown", handleExecuteShortcut);
          };
     }, [handleExecuteShortcut]);
}

export function useCtrlView(){
     const currPlatform = platform()
     return currPlatform==="macos" ? "\u2318" : "Ctrl"
}