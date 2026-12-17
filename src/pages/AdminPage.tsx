import { useMemo, useState } from 'react';
import { Download, Save, ShieldCheck, ShieldAlert } from 'lucide-react';
import {
  COMPLAINT_STATUSES,
  ComplaintRecord,
  ComplaintStatus,
  DEPARTMENT_MAPPING,
  ISSUE_CATEGORIES,
  IssueCategory,
  URGENCY_LEVELS,
  UrgencyLevel,
  resolveDepartmentForCategory,
} from '../../shared/civic';
import { useComplaints } from '@/context/ComplaintsContext';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input, Select, Textarea } from '@/components/ui/input';
import { Alert } from '@/components/ui/alert';
import { PriorityBadge, RecordSourceBadge, StatusBadge } from '@/components/CivicBadges';
import { formatCategoryLabel, formatDateTime } from '@/lib/utils';

export function AdminPage() {
  const { complaints, updateComplaint } = useComplaints();

  // Simulated hackathon role toggle — explicitly labeled as non-secure UI separation
  const [adminSessionActive, setAdminSessionActive] = useState(true);
  const [adminRole, setAdminRole] = useState<'ZONAL_OFFICER' | 'TRIAGE_REVIEWER'>('ZONAL_OFFICER');

  const [statusFilter, setStatusFilter] = useState<'ALL' | ComplaintStatus>('ALL');
  const [urgencyFilter, setUrgencyFilter] = useState<'ALL' | UrgencyLevel | 'HIGH_PLUS'>('ALL');
  const [search, setSearch] = useState('');

  const [selectedRef, setSelectedRef] = useState<string | null>(complaints[0]?.reference_number ?? null);
  const selectedComplaint: ComplaintRecord | undefined = useMemo(
    () => complaints.find((c) => c.reference_number === selectedRef) ?? complaints[0],
    [complaints, selectedRef]
  );

  const [editCategory, setEditCategory] = useState<IssueCategory>(selectedComplaint?.issue_category || 'OTHER');
  const [editLocation, setEditLocation] = useState(selectedComplaint?.location || '');
  const [editDepartment, setEditDepartment] = useState(selectedComplaint?.department || '');
  const [editUrgency, setEditUrgency] = useState<UrgencyLevel>(selectedComplaint?.urgency || 'MEDIUM');
  const [editStatus, setEditStatus] = useState<ComplaintStatus>(selectedComplaint?.status || 'REVIEW_PENDING');
  const [adminNote, setAdminNote] = useState('');
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);

  const loadIntoEditor = (record: ComplaintRecord) => {
    setSelectedRef(record.reference_number);
    setEditCategory(record.issue_category);
    setEditLocation(record.location || '');
    setEditDepartment(record.department);
    setEditUrgency(record.urgency);
    setEditStatus(record.status);
    setAdminNote('');
    setSaveMessage(null);
  };

  const filtered = useMemo(() => {
    return complaints.filter((c) => {
      if (statusFilter !== 'ALL' && c.status !== statusFilter) return false;
      if (urgencyFilter === 'HIGH_PLUS' && c.urgency !== 'HIGH' && c.urgency !== 'CRITICAL') return false;
      if (urgencyFilter !== 'ALL' && urgencyFilter !== 'HIGH_PLUS' && c.urgency !== urgencyFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        const hit =
          c.reference_number.toLowerCase().includes(q) ||
          c.complaint_text.toLowerCase().includes(q) ||
          (c.location || '').toLowerCase().includes(q);
        if (!hit) return false;
      }
      return true;
    });
  }, [complaints, statusFilter, urgencyFilter, search]);

  const deptStats = useMemo(() => {
    const map = new Map<string, { total: number; open: number; highCritical: number }>();
    Object.values(DEPARTMENT_MAPPING).forEach((d) => {
      if (!map.has(d.department)) {
        map.set(d.department, { total: 0, open: 0, highCritical: 0 });
      }
    });
    for (const c of complaints) {
      const entry = map.get(c.department) || { total: 0, open: 0, highCritical: 0 };
      entry.total += 1;
      if (c.status !== 'RESOLVED') entry.open += 1;
      if (c.urgency === 'HIGH' || c.urgency === 'CRITICAL') entry.highCritical += 1;
      map.set(c.department, entry);
    }
    return Array.from(map.entries()).map(([department, counts]) => ({ department, ...counts }));
  }, [complaints]);

  const handleSaveChanges = async () => {
    if (!selectedComplaint) return;
    setSaving(true);
    setSaveMessage(null);
    await updateComplaint(selectedComplaint.reference_number, {
      issue_category: editCategory,
      location: editLocation.trim() || null,
      department: editDepartment.trim() || resolveDepartmentForCategory(editCategory),
      urgency: editUrgency,
      status: editStatus,
      notes: adminNote.trim() || undefined,
    });
    setSaving(false);
    setAdminNote('');
    setSaveMessage(`Saved updates for ${selectedComplaint.reference_number}.`);
  };

  const exportCsv = () => {
    const headers = [
      'reference_number',
      'complaint_text',
      'language',
      'issue_category',
      'location',
      'department',
      'urgency',
      'sentiment',
      'confidence',
      'status',
      'is_demo',
      'created_at',
    ];
    const escapeCsv = (val: unknown) => {
      const str = String(val ?? '');
      return `"${str.replace(/"/g, '""')}"`;
    };
    const rows = [
      headers.join(','),
      ...filtered.map((item) =>
        [
          item.reference_number,
          item.complaint_text,
          item.language,
          item.issue_category,
          item.location || '',
          item.department,
          item.urgency,
          item.sentiment,
          item.confidence,
          item.status,
          item.is_demo,
          item.created_at,
        ]
          .map(escapeCsv)
          .join(',')
      ),
    ];

    const blob = new Blob([rows.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'chennai-civic-complaints.csv';
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6 pb-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-[#142B4A] sm:text-3xl">Administration Panel</h1>
          <p className="mt-1 text-sm text-slate-600">
            Inspect AI predictions, correct metadata, update statuses, and export complaint logs.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Select
            aria-label="Simulated Admin Role"
            value={adminRole}
            onChange={(e) => setAdminRole(e.target.value as 'ZONAL_OFFICER' | 'TRIAGE_REVIEWER')}
            className="h-9 w-48 text-xs"
          >
            <option value="ZONAL_OFFICER">Role: Zonal Officer (Sim)</option>
            <option value="TRIAGE_REVIEWER">Role: Triage Reviewer (Sim)</option>
          </Select>
          <Button variant="outline" size="sm" onClick={() => setAdminSessionActive((v) => !v)}>
            {adminSessionActive ? 'Lock Console' : 'Enter Simulated Admin'}
          </Button>
          <Button variant="secondary" size="sm" onClick={exportCsv}>
            <Download className="h-3.5 w-3.5" />
            Export CSV ({filtered.length})
          </Button>
        </div>
      </div>

      <Alert variant="warning" className="flex items-start gap-2.5 text-xs">
        <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
        <div>
          <p className="font-bold">Simulated Prototype Authentication Notice</p>
          <p>
            This administration console uses simulated frontend role separation for hackathon demonstration. Do not
            treat client-side UI role toggles as production authentication; connect Supabase Auth + RLS policies for
            production deployments.
          </p>
        </div>
      </Alert>

      {!adminSessionActive ? (
        <Card>
          <CardContent className="flex flex-col items-center gap-3 py-12 text-center">
            <ShieldCheck className="h-10 w-10 text-[#1769AA]" />
            <CardTitle>Administration Console Locked</CardTitle>
            <CardDescription>Click below to resume simulated prototype administration mode.</CardDescription>
            <Button onClick={() => setAdminSessionActive(true)}>Enter Simulated Admin View</Button>
          </CardContent>
        </Card>
      ) : (
        <>
          {/* Department Statistics */}
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {deptStats.slice(0, 4).map((d) => (
              <Card key={d.department}>
                <CardContent className="p-4">
                  <p className="truncate text-xs font-bold text-[#142B4A]" title={d.department}>
                    {d.department}
                  </p>
                  <div className="mt-2 flex items-baseline justify-between text-xs text-slate-600">
                    <span>
                      Total: <strong className="text-[#142B4A]">{d.total}</strong>
                    </span>
                    <span>
                      Open: <strong className="text-[#1769AA]">{d.open}</strong>
                    </span>
                    <span>
                      High+: <strong className="text-red-600">{d.highCritical}</strong>
                    </span>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          <div className="grid gap-6 lg:grid-cols-12">
            {/* Queue List */}
            <Card className="lg:col-span-7">
              <CardHeader>
                <CardTitle>Complaint Review Queue ({filtered.length})</CardTitle>
                <div className="grid gap-2 pt-2 sm:grid-cols-3">
                  <Input
                    placeholder="Filter ID or text..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="h-9 text-xs"
                  />
                  <Select
                    value={urgencyFilter}
                    onChange={(e) => setUrgencyFilter(e.target.value as 'ALL' | UrgencyLevel | 'HIGH_PLUS')}
                    className="h-9 text-xs"
                  >
                    <option value="ALL">All Priorities</option>
                    <option value="HIGH_PLUS">High &amp; Critical Only</option>
                    {URGENCY_LEVELS.map((u) => (
                      <option key={u} value={u}>
                        {u}
                      </option>
                    ))}
                  </Select>
                  <Select
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value as 'ALL' | ComplaintStatus)}
                    className="h-9 text-xs"
                  >
                    <option value="ALL">All Statuses</option>
                    {COMPLAINT_STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </Select>
                </div>
              </CardHeader>

              <CardContent className="max-h-[540px] space-y-2.5 overflow-y-auto">
                {filtered.map((item) => {
                  const active = selectedComplaint?.reference_number === item.reference_number;
                  return (
                    <button
                      key={item.reference_number}
                      type="button"
                      onClick={() => loadIntoEditor(item)}
                      className={`w-full rounded-xl border p-3.5 text-left transition ${
                        active
                          ? 'border-[#1769AA] bg-blue-50/70 ring-1 ring-[#1769AA]'
                          : 'border-slate-200 bg-white hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-mono text-xs font-bold text-[#142B4A]">{item.reference_number}</span>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <PriorityBadge urgency={item.urgency} />
                          <StatusBadge status={item.status} />
                          <RecordSourceBadge isDemo={item.is_demo} />
                        </div>
                      </div>
                      <p className="mt-1.5 line-clamp-2 text-xs text-slate-700">{item.complaint_text}</p>
                      <p className="mt-1 text-[11px] text-slate-500">
                        {formatCategoryLabel(item.issue_category)} · {item.location || 'No location'} · Confidence:{' '}
                        {Math.round(item.confidence * 100)}%
                      </p>
                    </button>
                  );
                })}
              </CardContent>
            </Card>

            {/* Inspector & Editor */}
            <Card className="lg:col-span-5">
              <CardHeader>
                <CardTitle>AI Inspection &amp; Metadata Editor</CardTitle>
                <CardDescription>
                  {selectedComplaint
                    ? `Editing ${selectedComplaint.reference_number} (${adminRole})`
                    : 'Select a complaint from the queue.'}
                </CardDescription>
              </CardHeader>

              {selectedComplaint && (
                <CardContent className="space-y-4">
                  <div className="rounded-lg border border-slate-200 bg-[#F7F9FC] p-3 text-xs">
                    <div className="flex items-center justify-between text-slate-500">
                      <span>AI Source: {selectedComplaint.ai_source}</span>
                      <span>Confidence: {Math.round(selectedComplaint.confidence * 100)}%</span>
                    </div>
                    <p className="mt-1.5 font-medium text-slate-800">{selectedComplaint.complaint_text}</p>
                    <p className="mt-1 text-[11px] text-slate-500">
                      Sentiment: {selectedComplaint.sentiment} · Created: {formatDateTime(selectedComplaint.created_at)}
                    </p>
                  </div>

                  <div className="space-y-3">
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-[#142B4A]">Category</label>
                      <Select
                        value={editCategory}
                        onChange={(e) => {
                          const cat = e.target.value as IssueCategory;
                          setEditCategory(cat);
                          setEditDepartment(resolveDepartmentForCategory(cat));
                        }}
                      >
                        {ISSUE_CATEGORIES.map((c) => (
                          <option key={c} value={c}>
                            {formatCategoryLabel(c)}
                          </option>
                        ))}
                      </Select>
                    </div>

                    <div>
                      <label className="mb-1 block text-xs font-semibold text-[#142B4A]">Locality</label>
                      <Input value={editLocation} onChange={(e) => setEditLocation(e.target.value)} />
                    </div>

                    <div>
                      <label className="mb-1 block text-xs font-semibold text-[#142B4A]">Department</label>
                      <Input value={editDepartment} onChange={(e) => setEditDepartment(e.target.value)} />
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="mb-1 block text-xs font-semibold text-[#142B4A]">Priority</label>
                        <Select value={editUrgency} onChange={(e) => setEditUrgency(e.target.value as UrgencyLevel)}>
                          {URGENCY_LEVELS.map((u) => (
                            <option key={u} value={u}>
                              {u}
                            </option>
                          ))}
                        </Select>
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-semibold text-[#142B4A]">Status</label>
                        <Select value={editStatus} onChange={(e) => setEditStatus(e.target.value as ComplaintStatus)}>
                          {COMPLAINT_STATUSES.map((s) => (
                            <option key={s} value={s}>
                              {s}
                            </option>
                          ))}
                        </Select>
                      </div>
                    </div>

                    <div>
                      <label className="mb-1 block text-xs font-semibold text-[#142B4A]">Administrative Note</label>
                      <Textarea
                        rows={3}
                        value={adminNote}
                        onChange={(e) => setAdminNote(e.target.value)}
                        placeholder="Add field inspection note or correction rationale..."
                      />
                    </div>
                  </div>

                  {saveMessage && <Alert variant="success">{saveMessage}</Alert>}

                  <Button onClick={handleSaveChanges} disabled={saving} className="w-full">
                    <Save className="h-4 w-4" />
                    {saving ? 'Saving...' : 'Save Administrative Update'}
                  </Button>
                </CardContent>
              )}
            </Card>
          </div>
        </>
      )}
    </div>
  );
}
