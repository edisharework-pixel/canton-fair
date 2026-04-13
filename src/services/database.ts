import Dexie, { type Table } from 'dexie';

// Row types matching IndexedDB schema
export interface RecordRow {
  id: string;
  createdAt: string;
  updatedAt: string;
  date: string;
  time: string;
  company: string;
  booth: string;
  contact: string;
  phone: string;
  email: string;
  wechat: string;
  website: string;
  address: string;
  products: string;
  category: string;
  memo: string;
  rating: number;
  catalogUrl: string;
  tags: string;
}

export interface PhotoRow {
  id: string;
  recordId: string;
  filename: string;
  type: string;
  ocrStatus: string;
  ocrResult: string;
  createdAt: string;
}

export interface VoiceClipRow {
  id: string;
  recordId: string;
  filename: string;
  duration: number;
  transcript: string;
  createdAt: string;
}

// Full record with media
export interface FullRecord extends RecordRow {
  photos: PhotoRow[];
  voiceClips: VoiceClipRow[];
}

class CantonDB extends Dexie {
  records!: Table<RecordRow, string>;
  photos!: Table<PhotoRow, string>;
  voiceClips!: Table<VoiceClipRow, string>;

  constructor() {
    super('cantonsourcer');
    this.version(1).stores({
      records: 'id, date, company, category, rating',
      photos: 'id, recordId',
      voiceClips: 'id, recordId',
    });
    this.version(2).stores({
      records: 'id, date, company, category, rating',
      photos: 'id, recordId',
      voiceClips: 'id, recordId',
    }).upgrade((tx) => {
      return tx.table('records').toCollection().modify((record) => {
        if (record.catalogUrl === undefined) record.catalogUrl = '';
      });
    });
    this.version(3).stores({
      records: 'id, date, company, category, rating, tags',
      photos: 'id, recordId',
      voiceClips: 'id, recordId',
    }).upgrade((tx) => {
      return tx.table('records').toCollection().modify((record) => {
        if (record.tags === undefined) record.tags = '';
      });
    });
  }
}

export const db = new CantonDB();

// Record CRUD
export const createRecord = async (record: RecordRow): Promise<void> => {
  await db.records.add(record);
};

export const getRecord = async (id: string): Promise<FullRecord | undefined> => {
  const record = await db.records.get(id);
  if (!record) return undefined;
  const photos = await db.photos.where('recordId').equals(id).toArray();
  const voiceClips = await db.voiceClips.where('recordId').equals(id).toArray();
  return { ...record, photos, voiceClips };
};

export const getAllRecords = async (): Promise<FullRecord[]> => {
  const records = await db.records.orderBy('date').reverse().toArray();
  const allPhotos = await db.photos.toArray();
  const allClips = await db.voiceClips.toArray();

  return records.map((r) => ({
    ...r,
    photos: allPhotos.filter((p) => p.recordId === r.id),
    voiceClips: allClips.filter((c) => c.recordId === r.id),
  }));
};

export const updateRecord = async (
  id: string,
  updates: Partial<RecordRow>,
): Promise<void> => {
  await db.records.update(id, {
    ...updates,
    updatedAt: new Date().toISOString(),
  });
};

export const deleteRecord = async (id: string): Promise<void> => {
  await db.transaction('rw', [db.records, db.photos, db.voiceClips], async () => {
    await db.photos.where('recordId').equals(id).delete();
    await db.voiceClips.where('recordId').equals(id).delete();
    await db.records.delete(id);
  });
};

// Photo CRUD
export const addPhoto = async (photo: PhotoRow): Promise<void> => {
  await db.photos.add(photo);
};

export const getPhotosByRecord = async (recordId: string): Promise<PhotoRow[]> => {
  return db.photos.where('recordId').equals(recordId).toArray();
};

export const updatePhotoOCR = async (
  photoId: string,
  status: string,
  result?: string,
): Promise<void> => {
  const updates: Partial<PhotoRow> = { ocrStatus: status };
  if (result !== undefined) updates.ocrResult = result;
  await db.photos.update(photoId, updates);
};

export const renamePhoto = async (photoId: string, filename: string): Promise<void> => {
  await db.photos.update(photoId, { filename });
};

export const deletePhoto = async (photoId: string): Promise<void> => {
  await db.photos.delete(photoId);
};

// VoiceClip CRUD
export const addVoiceClip = async (clip: VoiceClipRow): Promise<void> => {
  await db.voiceClips.add(clip);
};

export const getVoiceClipsByRecord = async (recordId: string): Promise<VoiceClipRow[]> => {
  return db.voiceClips.where('recordId').equals(recordId).toArray();
};

export const deleteVoiceClip = async (clipId: string): Promise<void> => {
  await db.voiceClips.delete(clipId);
};

// Search & filter
export const searchRecords = async (query: string): Promise<FullRecord[]> => {
  const q = query.toLowerCase();
  const all = await getAllRecords();
  return all.filter(
    (r) =>
      r.company.toLowerCase().includes(q) ||
      r.products.toLowerCase().includes(q) ||
      r.booth.toLowerCase().includes(q) ||
      r.memo.toLowerCase().includes(q) ||
      r.contact.toLowerCase().includes(q),
  );
};

export const filterRecords = async (options: {
  category?: string;
  minRating?: number;
}): Promise<FullRecord[]> => {
  const all = await getAllRecords();
  return all.filter((r) => {
    if (options.category && r.category !== options.category) return false;
    if (options.minRating && r.rating < options.minRating) return false;
    return true;
  });
};
