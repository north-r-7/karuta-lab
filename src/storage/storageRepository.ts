import type { AppStorageStateV3, ProfileData } from '../types/models';

export const STORAGE_KEY_V3 = 'karuta_lab_state_v3';
export const STORAGE_KEY_V2 = 'karuta_lab_state_v2';
export const STORAGE_KEY_V1 = 'karuta_lab_state_v1';

export interface KeyValueStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export interface CreateProfileInput {
  name: string;
  partnerPoemId?: number;
}

export interface UpdateProfileMetaInput {
  name?: string;
  partnerPoemId?: number;
}

export type SingleProfileImportMode = 'add' | 'overwrite-active';

export interface StorageRepository {
  loadState(): AppStorageStateV3;
  saveState(state: AppStorageStateV3): void;
  getActiveProfile(): ProfileData;
  updateActiveProfile(updater: (profile: ProfileData) => ProfileData): AppStorageStateV3;
  createProfile(input: CreateProfileInput): AppStorageStateV3;
  updateProfileMeta(profileId: string, patch: UpdateProfileMetaInput): AppStorageStateV3;
  switchProfile(profileId: string): AppStorageStateV3;
  deleteProfile(profileId: string): AppStorageStateV3;
  replaceAllProfiles(nextState: AppStorageStateV3): AppStorageStateV3;
  importSingleProfile(profile: ProfileData, mode: SingleProfileImportMode): AppStorageStateV3;
  resetProfileStats(profileId?: string): AppStorageStateV3;
  resetAllData(): AppStorageStateV3;
}
