import { LazyStore } from '@tauri-apps/plugin-store';
import { DEFAULT_BACKEND_SETTINGS } from '@/lib/constants/settings';
import { toast } from 'sonner';
import { IBackendSettings } from '../types/settings';
import { getErrorMessage } from '../utils';

const store = new LazyStore('settings.json',{
     autoSave: true,
     defaults: DEFAULT_BACKEND_SETTINGS as unknown as {
          [key: string]: unknown
     }
});

export default class BackendSettings{
     public static async getSettingsBySection<S extends keyof IBackendSettings,K extends keyof IBackendSettings[S]>(
          section: S,
          key: K
     ): Promise<IBackendSettings[S][K] | undefined>{
          const data = await store.get<IBackendSettings[S]>(section);
          return data?.[key];
     }
     public static async fetchSettingsbySection<S extends keyof IBackendSettings>(section: S): Promise<IBackendSettings[S] | undefined> {
          const data = await store.get<IBackendSettings[S]>(section);
          return data;
     }
     public static async setSettingsbySection<S extends keyof IBackendSettings,K extends keyof IBackendSettings[S]>(
          section: S,
          key: K,
          value: IBackendSettings[S][K]
     ) {
          try{
               const current = (await store.get<IBackendSettings[S]>(section)) ?? {};
               await store.set(section, {
                    ...current,
                    [key]: value,
               });
          } catch(err){
               toast.error("Failed to save settings",{
                    description: getErrorMessage(err)
               });
          }
     }
     public static async getSettingsByKey<K extends keyof IBackendSettings>(key: K): Promise<IBackendSettings[K] | undefined>{
          const data = await store.get<IBackendSettings[K]>(key);
          return data;
     }
     public static async setSettingsbyKey<K extends keyof IBackendSettings>(key: K,value: IBackendSettings[K]) {
          try{
               const current = await store.get<IBackendSettings[K]>(key)
               await store.set(key,!value ? current : value);
          } catch(err){
               toast.error("Failed to save settings",{
                    description: getErrorMessage(err)
               });
          }
     }
}