import { StudyEntry, ObsidianNote } from '../types';
import { getSupabaseClient } from './supabase';

const ENTRIES_KEY = 'study_session_entries';
const NOTES_KEY = 'study_session_notes';
const DRAFT_FORM_KEY = 'study_session_form_draft';
const PASSCODE_KEY = 'study_session_passcode';
const AUTH_KEY = 'study_session_authenticated';

// Seed initial mock data: empty by default to prevent any dummy data
const initialMockEntries: StudyEntry[] = [];
const initialMockNotes: ObsidianNote[] = [];

// Helper: Local Storage Get/Set
function getLocal<T>(key: string, defaultValue: T): T {
  const data = localStorage.getItem(key);
  if (!data) return defaultValue;
  try {
    const parsed = JSON.parse(data);
    if (Array.isArray(parsed)) {
      // Filter out mock entries & notes from cached local storage
      return parsed.filter((item: any) => {
        if (!item || !item.id) return true;
        return !['1', '2', '3', 'note-1', 'note-2'].includes(item.id);
      }) as unknown as T;
    }
    return parsed as T;
  } catch {
    return defaultValue;
  }
}

function setLocal<T>(key: string, value: T): void {
  localStorage.setItem(key, JSON.stringify(value));
}

function mergeById<T extends { id: string; created_at?: string; updated_at?: string }>(localItems: T[], remoteItems: T[]): T[] {
  const byId = new Map<string, T>();

  [...localItems, ...remoteItems].forEach((item) => {
    if (!item?.id) return;

    const existing = byId.get(item.id);
    if (!existing) {
      byId.set(item.id, item);
      return;
    }

    const existingTime = new Date(existing.updated_at || existing.created_at || 0).getTime();
    const incomingTime = new Date(item.updated_at || item.created_at || 0).getTime();

    if (incomingTime > existingTime) {
      byId.set(item.id, item);
    }
  });

  return Array.from(byId.values()).sort((a, b) => {
    const timeA = new Date(a.updated_at || a.created_at || 0).getTime();
    const timeB = new Date(b.updated_at || b.created_at || 0).getTime();
    return timeB - timeA;
  });
}

// Passcode and Auth Stores
export function getStoredPasscode(): string {
  return localStorage.getItem(PASSCODE_KEY) || '0753'; // Default passcode
}

export function setStoredPasscode(passcode: string): void {
  localStorage.setItem(PASSCODE_KEY, passcode);
}

export function isUserAuthenticated(): boolean {
  return sessionStorage.getItem(AUTH_KEY) === 'true' || localStorage.getItem(AUTH_KEY) === 'true';
}

export function setUserAuthenticated(authenticated: boolean, rememberMe = false): void {
  if (authenticated) {
    if (rememberMe) {
      localStorage.setItem(AUTH_KEY, 'true');
    } else {
      sessionStorage.setItem(AUTH_KEY, 'true');
    }
  } else {
    sessionStorage.removeItem(AUTH_KEY);
    localStorage.removeItem(AUTH_KEY);
  }
}

// Form Draft persistence
export function getFormDraft(): Partial<StudyEntry> {
  return getLocal<Partial<StudyEntry>>(DRAFT_FORM_KEY, {});
}

export function saveFormDraft(draft: Partial<StudyEntry>): void {
  setLocal(DRAFT_FORM_KEY, draft);
}

export function clearFormDraft(): void {
  localStorage.removeItem(DRAFT_FORM_KEY);
}

// STUDY ENTRIES STORE
export async function getEntries(): Promise<StudyEntry[]> {
  const supabase = getSupabaseClient();
  const cachedEntries = getLocal<StudyEntry[]>(ENTRIES_KEY, []);
  if (typeof window !== 'undefined') console.debug('[store] getEntries - supabase client', !!supabase, 'cachedCount', cachedEntries.length);

  if (supabase) {
    try {
      const { data, error } = await supabase
        .from('study_entries')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;

      if (data && data.length > 0) {
        if (typeof window !== 'undefined') console.debug('[store] getEntries - fetched from supabase rows:', data.length);
        const formattedData: StudyEntry[] = data.map((item: any) => ({
          id: item.id,
          date: item.date,
          start_time: item.start_time,
          end_time: item.end_time || '',
          day: item.day,
          course: item.course,
          subject: item.subject,
          topic: item.topic,
          brain_function: item.brain_function || '',
          getting_other_thoughts: item.getting_other_thoughts || '',
          environment_disturbance: item.environment_disturbance || '',
          mood: item.mood || '',
          body_status: item.body_status || '',
          writing_practice: item.writing_practice || '',
          laptop_book: item.laptop_book || '',
          motivated: item.motivated || '',
          target_achieved: item.target_achieved || '',
          remarks: item.remarks || '',
          created_at: item.created_at,
        }));

        const mergedEntries = mergeById(cachedEntries, formattedData);
        if (typeof window !== 'undefined') console.debug('[store] getEntries - merged entries count', mergedEntries.length);
        setLocal(ENTRIES_KEY, mergedEntries);
        return mergedEntries;
      }
    } catch (err) {
      console.warn('Supabase fetch failed, loading local entries:', err);
    }
  }

  if (typeof window !== 'undefined') console.debug('[store] getEntries - returning cached entries count', cachedEntries.length);
  return cachedEntries;
}

export async function saveEntry(entry: StudyEntry): Promise<StudyEntry> {
  const supabase = getSupabaseClient();
  
  // Clean empty values to null for DB compliance
  const dbPayload = {
    id: entry.id,
    date: entry.date,
    start_time: entry.start_time,
    end_time: entry.end_time || null,
    day: entry.day,
    course: entry.course,
    subject: entry.subject,
    topic: entry.topic,
    brain_function: entry.brain_function || null,
    getting_other_thoughts: entry.getting_other_thoughts || null,
    environment_disturbance: entry.environment_disturbance || null,
    mood: entry.mood || null,
    body_status: entry.body_status || null,
    writing_practice: entry.writing_practice || null,
    laptop_book: entry.laptop_book || null,
    motivated: entry.motivated || null,
    target_achieved: entry.target_achieved || null,
    remarks: entry.remarks || '',
    created_at: entry.created_at || new Date().toISOString(),
  };

  if (supabase) {
    try {
      // Request Supabase to upsert and return the affected row(s).
      const { data: upsertedData, error } = await supabase
        .from('study_entries')
        .upsert(dbPayload, { onConflict: 'id' })
        .select();

      if (error) throw error;

      // If Supabase returned the upserted row, merge returned timestamps into our local entry
      if (Array.isArray(upsertedData) && upsertedData.length > 0) {
        const returned = upsertedData[0] as any;
        // Prefer server-generated created_at/updated_at if present
        if (returned.created_at) entry.created_at = returned.created_at;
        if (returned.updated_at) (entry as any).updated_at = returned.updated_at;
      }
    } catch (err) {
      console.error('Supabase write failed, keeping in local cache:', err);
    }
  }

  // Always update local cache immediately (avoid nested getEntries() network dependency)
  const localEntries = getLocal<StudyEntry[]>(ENTRIES_KEY, []);
  const index = localEntries.findIndex(e => e.id === entry.id);
  const updated = [...localEntries];
  if (index >= 0) {
    updated[index] = entry;
  } else {
    updated.unshift(entry);
  }
  setLocal(ENTRIES_KEY, updated);
  return entry;
}

export async function deleteEntry(id: string): Promise<boolean> {
  const supabase = getSupabaseClient();
  let deletedFromSupabase = false;

  if (supabase) {
    try {
      const { error } = await supabase
        .from('study_entries')
        .delete()
        .eq('id', id);

      if (error) throw error;
      deletedFromSupabase = true;
    } catch (err) {
      console.error('Supabase delete failed:', err);
    }
  }

  // Always update local cache immediately (avoid nested getEntries() network dependency)
  const localEntries = getLocal<StudyEntry[]>(ENTRIES_KEY, []);
  const filtered = localEntries.filter(e => e.id !== id);
  setLocal(ENTRIES_KEY, filtered);
  return deletedFromSupabase || true;
}


// OBSIDIAN NOTES STORE
export async function getNotes(): Promise<ObsidianNote[]> {
  const supabase = getSupabaseClient();
  const cachedNotes = getLocal<ObsidianNote[]>(NOTES_KEY, []);

  if (supabase) {
    try {
      const { data, error } = await supabase
        .from('obsidian_notes')
        .select('*')
        .order('updated_at', { ascending: false });

      if (error) throw error;

      if (data && data.length > 0) {
        const formattedNotes: ObsidianNote[] = data.map((item: any) => ({
          id: item.id,
          title: item.title,
          content: item.content || '',
          tags: item.tags || [],
          backlinks: item.backlinks || [],
          created_at: item.created_at,
          updated_at: item.updated_at,
        }));

        const mergedNotes = mergeById(cachedNotes, formattedNotes);
        setLocal(NOTES_KEY, mergedNotes);
        return mergedNotes;
      }
    } catch (err) {
      console.warn('Supabase fetch notes failed, using cached notes:', err);
    }
  }

  return cachedNotes;
}

export async function saveNote(note: ObsidianNote): Promise<ObsidianNote> {
  const supabase = getSupabaseClient();
  
  if (supabase) {
    try {
      const { data: upserted, error } = await supabase
        .from('obsidian_notes')
        .upsert({
          id: note.id,
          title: note.title,
          content: note.content,
          tags: note.tags,
          backlinks: note.backlinks,
          created_at: note.created_at || new Date().toISOString(),
          updated_at: new Date().toISOString(),
        })
        .select();

      if (error) throw error;

      if (Array.isArray(upserted) && upserted.length > 0) {
        const returned = upserted[0] as any;
        note.created_at = returned.created_at || note.created_at;
        note.updated_at = returned.updated_at || note.updated_at;
      }
    } catch (err) {
      console.error('Supabase write note failed:', err);
    }
  }

  // Update local cache immediately (avoid nested getNotes() network dependency)
  const localNotes = getLocal<ObsidianNote[]>(NOTES_KEY, []);
  const index = localNotes.findIndex(n => n.id === note.id);
  note.updated_at = new Date().toISOString();
  const updated = [...localNotes];
  if (index >= 0) {
    updated[index] = note;
  } else {
    updated.unshift(note);
  }
  setLocal(NOTES_KEY, updated);
  return note;
}

export async function deleteNote(id: string): Promise<boolean> {
  const supabase = getSupabaseClient();

  if (supabase) {
    try {
      const { error } = await supabase
        .from('obsidian_notes')
        .delete()
        .eq('id', id);

      if (error) throw error;
    } catch (err) {
      console.error('Supabase delete note failed:', err);
    }
  }

  // Always update local cache immediately (avoid nested getNotes() network dependency)
  const localNotes = getLocal<ObsidianNote[]>(NOTES_KEY, []);
  const filtered = localNotes.filter(n => n.id !== id);
  setLocal(NOTES_KEY, filtered);
  return true;
}
