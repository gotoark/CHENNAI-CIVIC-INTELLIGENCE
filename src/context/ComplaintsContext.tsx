import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  ComplaintRecord,
  ComplaintStatus,
  IssueCategory,
  UrgencyLevel,
  findLocalityCoordinates,
  resolveDepartmentForCategory,
} from '../../shared/civic';
import { DEMO_COMPLAINTS } from '@/data/demoComplaints';

const LOCAL_STORAGE_KEY = 'cci_user_complaints_v1';

interface SystemHealth {
  aiConfigured: boolean;
  aiModel: string;
  supabaseConfigured: boolean;
  checked: boolean;
}

interface AdminUpdatePayload {
  issue_category?: IssueCategory;
  location?: string | null;
  department?: string;
  urgency?: UrgencyLevel;
  status?: ComplaintStatus;
  notes?: string;
}

interface ComplaintsContextValue {
  complaints: ComplaintRecord[];
  demoComplaints: ComplaintRecord[];
  submittedComplaints: ComplaintRecord[];
  loading: boolean;
  storageMode: 'supabase' | 'client-demo';
  health: SystemHealth;
  addComplaint: (record: ComplaintRecord) => void;
  updateComplaint: (referenceNumber: string, patch: AdminUpdatePayload) => Promise<ComplaintRecord | null>;
  findComplaintByRef: (referenceNumber: string) => ComplaintRecord | undefined;
  findPotentialDuplicates: (category: IssueCategory, location: string | null) => ComplaintRecord[];
  refreshComplaints: () => Promise<void>;
}

const ComplaintsContext = createContext<ComplaintsContextValue | undefined>(undefined);

function loadLocalSubmittedComplaints(): ComplaintRecord[] {
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveLocalSubmittedComplaints(records: ComplaintRecord[]) {
  try {
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(records));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

function ensureMapCoordinates(record: ComplaintRecord): ComplaintRecord {
  if (typeof record.latitude === 'number' && typeof record.longitude === 'number') {
    return {
      ...record,
      coordinate_source: record.coordinate_source || 'gps',
    };
  }
  const centroid = findLocalityCoordinates(record.location);
  if (centroid) {
    return {
      ...record,
      latitude: centroid.lat,
      longitude: centroid.lng,
      coordinate_source: 'illustrative_centroid',
    };
  }
  return {
    ...record,
    coordinate_source: 'none',
  };
}

export function ComplaintsProvider({ children }: { children: React.ReactNode }) {
  const [submittedComplaints, setSubmittedComplaints] = useState<ComplaintRecord[]>(() =>
    loadLocalSubmittedComplaints().map(ensureMapCoordinates)
  );
  const [demoOverrides, setDemoOverrides] = useState<Record<string, ComplaintRecord>>({});
  const [loading, setLoading] = useState(true);
  const [storageMode, setStorageMode] = useState<'supabase' | 'client-demo'>('client-demo');
  const [health, setHealth] = useState<SystemHealth>({
    aiConfigured: false,
    aiModel: 'stack/qwen3-5-397b-1',
    supabaseConfigured: false,
    checked: false,
  });

  const refreshComplaints = useCallback(async () => {
    setLoading(true);
    try {
      const [healthRes, listRes] = await Promise.all([
        fetch('/api/health').catch(() => null),
        fetch('/api/complaints').catch(() => null),
      ]);

      if (healthRes && healthRes.ok) {
        const h = await healthRes.json();
        setHealth({
          aiConfigured: Boolean(h.aiConfigured),
          aiModel: h.aiModel || 'stack/qwen3-5-397b-1',
          supabaseConfigured: Boolean(h.supabaseConfigured),
          checked: true,
        });
      } else {
        setHealth((prev) => ({ ...prev, checked: true }));
      }

      if (listRes && listRes.ok) {
        const data = await listRes.json();
        if (data.storageMode === 'supabase' && Array.isArray(data.complaints)) {
          setStorageMode('supabase');
          const remoteRecords = (data.complaints as ComplaintRecord[]).map(ensureMapCoordinates);
          setSubmittedComplaints(remoteRecords);
        } else {
          setStorageMode('client-demo');
        }
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshComplaints();
  }, [refreshComplaints]);

  const demoComplaints = useMemo(
    () => DEMO_COMPLAINTS.map((item) => demoOverrides[item.reference_number] ?? item),
    [demoOverrides]
  );

  const complaints = useMemo(() => {
    const merged = [...submittedComplaints, ...demoComplaints];
    return merged.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  }, [submittedComplaints, demoComplaints]);

  const addComplaint = useCallback(
    (record: ComplaintRecord) => {
      const enriched = ensureMapCoordinates(record);
      setSubmittedComplaints((prev) => {
        const next = [enriched, ...prev.filter((c) => c.reference_number !== enriched.reference_number)];
        if (storageMode === 'client-demo') {
          saveLocalSubmittedComplaints(next);
        }
        return next;
      });
    },
    [storageMode]
  );

  const updateComplaint = useCallback(
    async (referenceNumber: string, patch: AdminUpdatePayload): Promise<ComplaintRecord | null> => {
      const targetRef = referenceNumber.trim().toUpperCase();
      const now = new Date().toISOString();

      // If Supabase is active and record is not a local demo record, persist to /api/complaints/[ref]
      const isDemoRecord = DEMO_COMPLAINTS.some((d) => d.reference_number.toUpperCase() === targetRef);
      if (storageMode === 'supabase' && !isDemoRecord) {
        const res = await fetch(`/api/complaints/${encodeURIComponent(referenceNumber)}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ...patch, updated_by: 'Prototype Admin' }),
        });
        if (res.ok) {
          const data = await res.json();
          if (data.complaint) {
            const updated = ensureMapCoordinates(data.complaint as ComplaintRecord);
            setSubmittedComplaints((prev) =>
              prev.map((c) => (c.reference_number.toUpperCase() === targetRef ? updated : c))
            );
            return updated;
          }
        }
      }

      // Local update for client-demo mode or demo records
      let updatedResult: ComplaintRecord | null = null;
      const applyPatch = (item: ComplaintRecord): ComplaintRecord => {
        const nextCategory = patch.issue_category ?? item.issue_category;
        const nextDepartment =
          patch.department ??
          (patch.issue_category ? resolveDepartmentForCategory(patch.issue_category) : item.department);
        const nextStatus = patch.status ?? item.status;
        const nextUpdates = [...item.updates];
        if (patch.notes || (patch.status && patch.status !== item.status)) {
          nextUpdates.push({
            id: crypto.randomUUID(),
            status: nextStatus,
            notes: patch.notes?.trim() || `Prototype admin updated status to ${nextStatus}.`,
            updated_by: 'Prototype Admin (Simulated)',
            created_at: now,
          });
        }
        const merged = ensureMapCoordinates({
          ...item,
          issue_category: nextCategory,
          location: patch.location !== undefined ? patch.location : item.location,
          department: nextDepartment,
          urgency: patch.urgency ?? item.urgency,
          status: nextStatus,
          updates: nextUpdates,
          updated_at: now,
        });
        updatedResult = merged;
        return merged;
      };

      if (isDemoRecord) {
        const base = demoOverrides[referenceNumber] ?? DEMO_COMPLAINTS.find((d) => d.reference_number.toUpperCase() === targetRef);
        if (base) {
          const updated = applyPatch(base);
          setDemoOverrides((prev) => ({ ...prev, [base.reference_number]: updated }));
        }
      } else {
        setSubmittedComplaints((prev) => {
          const next = prev.map((c) => (c.reference_number.toUpperCase() === targetRef ? applyPatch(c) : c));
          if (storageMode === 'client-demo') {
            saveLocalSubmittedComplaints(next);
          }
          return next;
        });
      }

      return updatedResult;
    },
    [demoOverrides, storageMode]
  );

  const findComplaintByRef = useCallback(
    (referenceNumber: string) => {
      const normalized = referenceNumber.trim().toUpperCase();
      return complaints.find((c) => c.reference_number.toUpperCase() === normalized);
    },
    [complaints]
  );

  const findPotentialDuplicates = useCallback(
    (category: IssueCategory, location: string | null) => {
      if (!location) return [];
      const locLower = location.toLowerCase().trim();
      return complaints.filter(
        (c) =>
          c.status !== 'RESOLVED' &&
          c.issue_category === category &&
          c.location &&
          c.location.toLowerCase().includes(locLower)
      );
    },
    [complaints]
  );

  const value = useMemo<ComplaintsContextValue>(
    () => ({
      complaints,
      demoComplaints,
      submittedComplaints,
      loading,
      storageMode,
      health,
      addComplaint,
      updateComplaint,
      findComplaintByRef,
      findPotentialDuplicates,
      refreshComplaints,
    }),
    [
      complaints,
      demoComplaints,
      submittedComplaints,
      loading,
      storageMode,
      health,
      addComplaint,
      updateComplaint,
      findComplaintByRef,
      findPotentialDuplicates,
      refreshComplaints,
    ]
  );

  return <ComplaintsContext.Provider value={value}>{children}</ComplaintsContext.Provider>;
}

export function useComplaints(): ComplaintsContextValue {
  const ctx = useContext(ComplaintsContext);
  if (!ctx) {
    throw new Error('useComplaints must be used within a ComplaintsProvider');
  }
  return ctx;
}
