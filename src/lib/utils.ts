import { platform } from "@tauri-apps/plugin-os"
import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}
export const wordCount = (value: string) => {
  const text = value.trim()
  return text ? text.split(/\s+/).length : 0
}
export function getErrorMessage(err: unknown){
  const stringErr = String(err);
  const fallback = stringErr.trim()==="" ? "Something went wrong" : stringErr
  return err instanceof Error ? err.message : String(err) ?? fallback
}
export const formatShortcut = (shortcut: string) => {
  const currPlatform = platform()
  return shortcut.split("+").map(val=>{
    const firstChar = val[0];
    if(!firstChar) return ""
    return firstChar.toUpperCase()+val.slice(1)
  }).join(" + ").trim().replace("Meta",currPlatform==="macos" ? "\u2318" : "Ctrl")
}