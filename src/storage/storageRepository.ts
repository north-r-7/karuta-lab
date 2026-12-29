import type { AppStorageStateV3, ProfileData } from '../types/models';

export const STORAGE_KEY_V3 = 'karuta_lab_state_v3';
export const STORAGE_KEY_V2 = 'karuta_lab_state_v2';
export const STORAGE_KEY_V1 = 'karuta_lab_state_v1';

export interface KeyValueStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export interface StorageRepository {
  loadState(): AppStorageStateV3;
  saveState(state: AppStorageStateV3): void;
  getActiveProfile(): ProfileData;
  updateActiveProfile(updater: (profile: ProfileData) => ProfileData): AppStorageStateV3;
  resetProfileStats(profileId?: string): AppStorageStateV3;
  resetAllData(): AppStorageStateV3;
}
