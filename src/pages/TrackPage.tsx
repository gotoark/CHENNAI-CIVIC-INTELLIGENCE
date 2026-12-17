import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { CheckCircle2, Clock, FileSearch, MapPin, Search } from 'lucide-react';
import { COMPLAINT_STATUSES, ComplaintRecord } from '../../shared/civic';
import { useComplaints } from '@/context/ComplaintsContext';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Alert } from '@/components/ui/alert';
import { PriorityBadge, RecordSourceBadge, StatusBadge } from '@/components/CivicBadges';
import { formatCategoryLabel, formatDateTime, formatStatusLabel } from '@/lib/utils';

export function TrackPage() {
  const { refId } = useParams<{ refId?: string }>();
  const navigate = useNavigate();
  const { complaints, findComplaintByRef, storageMode } = useComplaints();

  const [query, setQuery] = useState(refId || 'CCI-2026-000123');
  const [remoteRecord, setRemoteRecord] = useState<ComplaintRecord | null>(null);
  const [notFound, setNotFound] = useState(false);

  const activeRef = refId || query;
  const localMatch = findComplaintByRef(activeRef);
  const record = localMatch || remoteRecord;

  useEffect(() => {
    if (refId) {
      setQuery(refId);
    }
  }, [refId]);

  useEffect(() => {
    setNotFound(false);
    setRemoteRecord(null);
    if (localMatch || !activeRef.trim() || storageMode !== 'supabase') {
      return;
    }

    let cancelled = false;
    fetch(`/api/complaints/${encodeURIComponent(activeRef.trim())}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (cancelled) return;
        if (data?.complaint) {
          setRemoteRecord(data.complaint as ComplaintRecord);
        } else {
          setNotFound(true);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [activeRef, localMatch, storageMode]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;
    navigate(`/track/${encodeURIComponent(query.trim())}`);
  };

  const currentStageIndex = record ? COMPLAINT_STATUSES.indexOf(record.status) : -1;

  return (
    <div className="mx-auto max-w-5xl space-y-6 pb-8">
      <div>
        <h1 className="text-2xl font-extrabold text-[#142B4A] sm:text-3xl">Track Complaint Status</h1>
        <p className="mt-1 text-sm text-slate-600">
          Enter your Chennai Civic Intelligence reference number to inspect AI triage and resolution progress.
        </p>
      </div>

      {/* Search Form */}
      <Card>
        <CardContent className="space-y-4 p-5">
          <form onSubmit={handleSearch} className="flex flex-col gap-3 sm:flex-row">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
              <Input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Enter Reference ID (e.g., CCI-2026-000123)"
                className="pl-9 font-mono"
              />
            </div>
            <Button type="submit" variant="default">
              Track Complaint
            </Button>
          </form>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="font-semibold text-slate-500">Quick inspect:</span>
            {complaints.slice(0, 5).map((item) => (
              <button
                key={item.reference_number}
                type="button"
                onClick={() => {
                  setQuery(item.reference_number);
                  navigate(`/track/${encodeURIComponent(item.reference_number)}`);
                }}
                className={`rounded-md border px-2.5 py-1 font-mono transition ${
                  record?.reference_number === item.reference_number
                    ? 'border-[#142B4A] bg-[#142B4A] text-white'
                    : 'border-slate-200 bg-[#F7F9FC] text-slate-700 hover:border-[#1769AA]'
                }`}
              >
                {item.reference_number} {item.is_demo ? '(Demo)' : '(Yours)'}
              </button>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Result View */}
      {record ? (
        <div className="space-y-6">
          <Card>
            <CardHeader className="flex flex-col gap-3 border-b border-slate-100 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-lg font-extrabold text-[#142B4A]">{record.reference_number}</span>
                  <PriorityBadge urgency={record.urgency} />
                  <StatusBadge status={record.status} />
                  <RecordSourceBadge isDemo={record.is_demo} />
                </div>
                <CardDescription className="mt-1">
                  Submitted on {formatDateTime(record.created_at)} · Language: {record.language}
                </CardDescription>
              </div>
              <div className="text-left sm:text-right">
                <p className="text-xs text-slate-500">Recommended Department</p>
                <p className="text-sm font-bold text-[#1769AA]">{record.department}</p>
              </div>
            </CardHeader>

            <CardContent className="space-y-6 pt-6">
              {/* Visual 6-Stage Timeline */}
              <div>
                <h2 className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-500">
                  Resolution Pipeline
                </h2>
                <div className="grid gap-2 sm:grid-cols-6">
                  {COMPLAINT_STATUSES.map((stage, index) => {
                    const completed = index <= currentStageIndex;
                    const current = index === currentStageIndex;
                    return (
                      <div
                        key={stage}
                        className={`rounded-xl border p-3 text-center transition ${
                          current
                            ? 'border-[#1769AA] bg-blue-50/90 ring-1 ring-[#1769AA]'
                            : completed
                              ? 'border-emerald-200 bg-emerald-50/70'
                              : 'border-slate-200 bg-slate-50 text-slate-400'
                        }`}
                      >
                        <div className="mx-auto mb-1.5 flex h-6 w-6 items-center justify-center rounded-full">
                          {completed ? (
                            <CheckCircle2
                              className={`h-5 w-5 ${current ? 'text-[#1769AA]' : 'text-emerald-600'}`}
                            />
                          ) : (
                            <Clock className="h-4 w-4 text-slate-400" />
                          )}
                        </div>
                        <p
                          className={`text-[11px] font-bold leading-tight ${
                            completed ? 'text-[#142B4A]' : 'text-slate-400'
                          }`}
                        >
                          {formatStatusLabel(stage)}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Complaint Metadata */}
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="rounded-xl border border-slate-200 bg-[#F7F9FC] p-4 sm:col-span-2">
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Original Complaint</p>
                  <p className="mt-1.5 text-sm font-medium text-slate-900">{record.complaint_text}</p>
                </div>

                <div className="rounded-xl border border-slate-200 p-4 text-sm">
                  <p className="text-xs text-slate-500">Issue Category</p>
                  <p className="mt-0.5 font-bold text-[#142B4A]">{formatCategoryLabel(record.issue_category)}</p>
                  <p className="mt-2 text-xs text-slate-500">Recommended Action</p>
                  <p className="mt-0.5 text-xs text-slate-700">{record.recommended_action}</p>
                </div>

                <div className="rounded-xl border border-slate-200 p-4 text-sm">
                  <p className="text-xs text-slate-500">Location Details</p>
                  <p className="mt-0.5 inline-flex items-center gap-1 font-bold text-[#142B4A]">
                    <MapPin className="h-3.5 w-3.5 text-[#1769AA]" />
                    {record.location || 'Not specified'}
                  </p>
                  {(record.street_name || record.landmark) && (
                    <p className="mt-1 text-xs text-slate-600">
                      {[record.street_name, record.landmark].filter(Boolean).join(' · ')}
                    </p>
                  )}
                  <p className="mt-2 text-xs text-slate-500">
                    AI Confidence: <span className="font-mono font-semibold">{Math.round(record.confidence * 100)}%</span>
                  </p>
                </div>
              </div>

              {record.images.length > 0 && (
                <div className="space-y-2">
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Attached Evidence</p>
                  <div className="flex flex-wrap gap-3">
                    {record.images.map((img) => (
                      <img
                        key={img.id}
                        src={img.image_url}
                        alt={img.file_name || 'Complaint evidence'}
                        className="h-24 w-32 rounded-lg border border-slate-200 object-cover"
                      />
                    ))}
                  </div>
                </div>
              )}

              {/* Updates Timeline */}
              <div className="space-y-3">
                <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">Activity &amp; Updates</h2>
                <div className="space-y-2.5 border-l-2 border-slate-200 pl-4">
                  {record.updates.map((upd) => (
                    <div key={upd.id} className="relative rounded-lg border border-slate-200 bg-white p-3">
                      <span className="absolute -left-[23px] top-4 h-3 w-3 rounded-full border-2 border-white bg-[#1769AA]" />
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <span className="font-bold text-[#142B4A]">{formatStatusLabel(upd.status)}</span>
                        <span className="text-slate-400">
                          {upd.updated_by} · {formatDateTime(upd.created_at)}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-slate-600">{upd.notes}</p>
                    </div>
                  ))}
                </div>
              </div>

              <Alert variant="info" className="text-xs">
                {record.is_demo
                  ? 'This is a demonstration record illustrating the tracking timeline. Live status transitions on submitted complaints only occur when updated by an authorized administrator.'
                  : 'Portal tracking reflects administrative updates recorded inside Chennai Civic Intelligence. Official GCC/CMWSSB field assignment requires an authorized government API integration.'}
              </Alert>
            </CardContent>
          </Card>
        </div>
      ) : (
        <Card>
          <CardContent className="flex flex-col items-center gap-3 py-12 text-center">
            <FileSearch className="h-10 w-10 text-slate-400" />
            <CardTitle>{notFound ? 'Complaint Not Found' : 'No Matching Reference ID'}</CardTitle>
            <CardDescription>
              Check the reference format (e.g., <span className="font-mono">CCI-2026-000123</span>) or submit a new
              complaint.
            </CardDescription>
            <Link to="/report">
              <Button variant="default" size="sm">
                Report a New Complaint
              </Button>
            </Link>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
