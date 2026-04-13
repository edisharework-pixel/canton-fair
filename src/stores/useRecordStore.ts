import { create } from 'zustand';
import {
  getAllRecords,
  getRecord,
  createRecord,
  updateRecord,
  deleteRecord as deleteRecordFromDB,
  addPhoto,
  updatePhotoOCR as updatePhotoOCRInDB,
  addVoiceClip,
  deleteVoiceClip,
  type FullRecord,
  type RecordRow,
  type PhotoRow,
  type VoiceClipRow,
} from '../services/database';
import { generateId } from '../utils/id';
import { getToday, formatTime } from '../utils/date';

interface RecordStore {
  records: FullRecord[];
  currentRecord: FullRecord | null;
  isLoading: boolean;
  searchQuery: string;
  filterCategory: string;
  filterMinRating: number;

  loadRecords: () => Promise<void>;
  createNewRecord: () => Promise<string>;
  loadRecord: (id: string) => Promise<void>;
  updateCurrentRecord: (updates: Partial<RecordRow>) => Promise<void>;
  deleteRecord: (id: string) => Promise<void>;
  saveAndClose: () => Promise<void>;

  addPhotoToRecord: (recordId: string, photo: PhotoRow) => Promise<void>;
  updatePhotoOCR: (photoId: string, status: string, result?: string) => Promise<void>;

  addVoiceClipToRecord: (recordId: string, clip: VoiceClipRow) => Promise<void>;
  removeVoiceClip: (clipId: string) => Promise<void>;

  setSearchQuery: (query: string) => void;
  setFilterCategory: (category: string) => void;
  setFilterMinRating: (rating: number) => void;

  getFilteredRecords: () => FullRecord[];
  getRecordsByDate: () => Map<string, FullRecord[]>;
}

export const useRecordStore = create<RecordStore>((set, get) => ({
  records: [],
  currentRecord: null,
  isLoading: false,
  searchQuery: '',
  filterCategory: '',
  filterMinRating: 0,

  loadRecords: async () => {
    set({ isLoading: true });
    const records = await getAllRecords();
    set({ records, isLoading: false });
  },

  createNewRecord: async () => {
    const now = new Date();
    const id = generateId();
    const record: RecordRow = {
      id,
      createdAt: now.toISOString(),
      updatedAt: now.toISOString(),
      date: getToday(),
      time: formatTime(now),
      company: '',
      booth: '',
      contact: '',
      phone: '',
      email: '',
      wechat: '',
      website: '',
      address: '',
      products: '',
      category: '',
      memo: '',
      rating: 0,
      catalogUrl: '',
      tags: '',
    };
    await createRecord(record);
    const full: FullRecord = { ...record, photos: [], voiceClips: [] };
    set({ currentRecord: full });
    return id;
  },

  loadRecord: async (id: string) => {
    const record = await getRecord(id);
    if (record) {
      set({ currentRecord: record });
    }
  },

  updateCurrentRecord: async (updates: Partial<RecordRow>) => {
    const { currentRecord } = get();
    if (!currentRecord) return;
    await updateRecord(currentRecord.id, updates);
    set({
      currentRecord: { ...currentRecord, ...updates, updatedAt: new Date().toISOString() },
    });
  },

  deleteRecord: async (id: string) => {
    await deleteRecordFromDB(id);
    set((state) => ({
      records: state.records.filter((r) => r.id !== id),
      currentRecord: state.currentRecord?.id === id ? null : state.currentRecord,
    }));
  },

  saveAndClose: async () => {
    const { currentRecord } = get();
    if (!currentRecord) return;
    await updateRecord(currentRecord.id, {
      updatedAt: new Date().toISOString(),
    });
    set({ currentRecord: null });
    await get().loadRecords();
  },

  addPhotoToRecord: async (recordId: string, photo: PhotoRow) => {
    await addPhoto(photo);
    set((state) => {
      if (state.currentRecord?.id === recordId) {
        return {
          currentRecord: {
            ...state.currentRecord,
            photos: [...state.currentRecord.photos, photo],
          },
        };
      }
      return state;
    });
  },

  updatePhotoOCR: async (photoId: string, status: string, result?: string) => {
    await updatePhotoOCRInDB(photoId, status, result);
    set((state) => {
      if (!state.currentRecord) return state;
      return {
        currentRecord: {
          ...state.currentRecord,
          photos: state.currentRecord.photos.map((p) =>
            p.id === photoId ? { ...p, ocrStatus: status, ...(result !== undefined ? { ocrResult: result } : {}) } : p,
          ),
        },
      };
    });
  },

  addVoiceClipToRecord: async (recordId: string, clip: VoiceClipRow) => {
    await addVoiceClip(clip);
    set((state) => {
      if (state.currentRecord?.id === recordId) {
        return {
          currentRecord: {
            ...state.currentRecord,
            voiceClips: [...state.currentRecord.voiceClips, clip],
          },
        };
      }
      return state;
    });
  },

  removeVoiceClip: async (clipId: string) => {
    await deleteVoiceClip(clipId);
    set((state) => {
      if (!state.currentRecord) return state;
      return {
        currentRecord: {
          ...state.currentRecord,
          voiceClips: state.currentRecord.voiceClips.filter((c) => c.id !== clipId),
        },
      };
    });
  },

  setSearchQuery: (query: string) => set({ searchQuery: query }),
  setFilterCategory: (category: string) => set({ filterCategory: category }),
  setFilterMinRating: (rating: number) => set({ filterMinRating: rating }),

  getFilteredRecords: () => {
    const { records, searchQuery, filterCategory, filterMinRating } = get();
    let filtered = records;

    if (searchQuery) {
      // 공백으로 분리하여 모든 키워드가 매칭되어야 함 (AND 검색)
      const keywords = searchQuery.toLowerCase().split(/\s+/).filter(Boolean);
      filtered = filtered.filter((r) => {
        // 모든 필드를 하나의 검색 대상 문자열로 합침
        const searchable = [
          r.company,
          r.products,
          r.booth,
          r.contact,
          r.phone,
          r.email,
          r.wechat,
          r.website,
          r.address,
          r.category,
          r.memo,
          r.tags ?? '',
          r.catalogUrl ?? '',
          r.date,
        ].join(' ').toLowerCase();

        return keywords.every((kw) => searchable.includes(kw));
      });
    }

    if (filterCategory) {
      filtered = filtered.filter((r) => r.category === filterCategory);
    }

    if (filterMinRating > 0) {
      filtered = filtered.filter((r) => r.rating >= filterMinRating);
    }

    return filtered;
  },

  getRecordsByDate: () => {
    const filtered = get().getFilteredRecords();
    const grouped = new Map<string, FullRecord[]>();

    for (const record of filtered) {
      const existing = grouped.get(record.date);
      if (existing) {
        existing.push(record);
      } else {
        grouped.set(record.date, [record]);
      }
    }

    // Sort within each date by time
    for (const [, records] of grouped) {
      records.sort((a, b) => a.time.localeCompare(b.time));
    }

    return grouped;
  },
}));
