import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  Building2,
  CheckCircle2,
  Clock,
  Cpu,
  FileText,
  Globe2,
  Layers,
  MapPin,
  Mic,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import { DEPARTMENT_MAPPING, ISSUE_CATEGORIES } from '../../shared/civic';
import { useComplaints } from '@/context/ComplaintsContext';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { AnimatedCounter } from '@/components/AnimatedCounter';
import { PriorityBadge, RecordSourceBadge, StatusBadge } from '@/components/CivicBadges';
import { formatCategoryLabel, formatShortDate } from '@/lib/utils';

export function HomePage() {
  const { complaints, submittedComplaints } = useComplaints();

  const stats = useMemo(() => {
    const total = complaints.length;
    const resolved = complaints.filter((c) => c.status === 'RESOLVED').length;
    const pending = total - resolved;
    const highPriority = complaints.filter((c) => c.urgency === 'HIGH' || c.urgency === 'CRITICAL').length;
    const departments = new Set(Object.values(DEPARTMENT_MAPPING).map((d) => d.department)).size;
    return { total, resolved, pending, highPriority, departments };
  }, [complaints]);

  const deptBreakdown = useMemo(() => {
    const counts = new Map<string, { total: number; resolved: number }>();
    for (const c of complaints) {
      const prev = counts.get(c.department) || { total: 0, resolved: 0 };
      prev.total += 1;
      if (c.status === 'RESOLVED') prev.resolved += 1;
      counts.set(c.department, prev);
    }
    return Array.from(counts.entries())
      .map(([department, val]) => ({ department, ...val }))
      .sort((a, b) => b.total - a.total);
  }, [complaints]);

  const recentIssues = useMemo(() => complaints.slice(0, 5), [complaints]);

  return (
    <div className="space-y-12 pb-6">
      {/* Hero Section */}
      <section className="relative overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-card">
        <div className="grid gap-8 p-6 sm:p-10 lg:grid-cols-12 lg:items-center">
          <div className="space-y-6 lg:col-span-7">
            <div className="inline-flex items-center gap-2 rounded-full border border-blue-200 bg-blue-50 px-3 py-1 text-xs font-semibold text-[#1769AA]">
              <Sparkles className="h-3.5 w-3.5 text-[#F2A900]" />
              <span>Powered by Adaption Labs AI · Qwen 3.5 397B</span>
            </div>

            <div className="space-y-3">
              <h1 className="text-3xl font-extrabold tracking-tight text-[#142B4A] sm:text-4xl lg:text-[42px] lg:leading-[1.14]">
                Your Voice. Our City. Smarter Governance.
              </h1>
              <p className="max-w-2xl text-base leading-relaxed text-slate-600 sm:text-lg">
                Report civic issues in your own language. Let AI understand the problem, identify the responsible
                department and help build a better Chennai.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link to="/report">
                <Button size="lg" variant="default">
                  Report a Complaint
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <Link to="/dashboard">
                <Button size="lg" variant="outline">
                  Explore Civic Dashboard
                </Button>
              </Link>
            </div>

            <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-2 text-xs font-medium text-slate-500">
              <span className="inline-flex items-center gap-1.5">
                <Globe2 className="h-4 w-4 text-[#1769AA]" /> Tamil, English &amp; Tanglish
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Mic className="h-4 w-4 text-[#1769AA]" /> Voice &amp; Photo Evidence
              </span>
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="h-4 w-4 text-[#F2A900]" /> Chennai Geospatial Insights
              </span>
            </div>
          </div>

          {/* Chennai Civic Infrastructure Visual Card */}
          <div className="lg:col-span-5">
            <div className="relative overflow-hidden rounded-xl border border-slate-200 bg-[#142B4A] p-5 text-white shadow-elevated">
              {/* Subtle Chennai coastal grid SVG backdrop */}
              <svg
                className="pointer-events-none absolute inset-0 h-full w-full opacity-15"
                viewBox="0 0 400 320"
                fill="none"
                aria-hidden="true"
              >
                <path d="M0 70H400M0 140H400M0 210H400M0 280H400" stroke="#64AFE9" strokeWidth="0.8" />
                <path d="M70 0V320M150 0V320M230 0V320M310 0V320" stroke="#64AFE9" strokeWidth="0.8" />
                <path d="M330 0C315 85 340 165 295 320" stroke="#F2A900" strokeWidth="2.5" strokeDasharray="5 5" />
                <circle cx="150" cy="140" r="6" fill="#F2A900" />
                <circle cx="230" cy="210" r="5" fill="#64AFE9" />
                <circle cx="110" cy="220" r="5" fill="#34D399" />
              </svg>

              <div className="relative space-y-4">
                <div className="flex items-center justify-between border-b border-white/15 pb-3">
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-blue-200">
                      AI Triage Preview
                    </p>
                    <p className="text-sm font-bold">Tanglish → Structured Civic Record</p>
                  </div>
                  <span className="rounded-full bg-[#F2A900] px-2.5 py-0.5 text-[11px] font-bold text-[#142B4A]">
                    94% Confidence
                  </span>
                </div>

                <div className="rounded-lg bg-white/10 p-3 text-xs leading-relaxed text-blue-50">
                  <span className="block text-[10px] font-semibold uppercase tracking-wider text-amber-300">
                    Citizen Input (Tanglish)
                  </span>
                  “Anna Nagar la road full ah potholes irukku.”
                </div>

                <div className="grid grid-cols-2 gap-2.5 text-xs">
                  <div className="rounded-lg bg-white/10 p-2.5">
                    <span className="block text-[10px] text-blue-200">Category</span>
                    <span className="font-semibold text-white">ROAD_DAMAGE / POTHOLE</span>
                  </div>
                  <div className="rounded-lg bg-white/10 p-2.5">
                    <span className="block text-[10px] text-blue-200">Locality</span>
                    <span className="font-semibold text-white">Anna Nagar</span>
                  </div>
                  <div className="rounded-lg bg-white/10 p-2.5">
                    <span className="block text-[10px] text-blue-200">Department</span>
                    <span className="font-semibold text-white">Roads Department</span>
                  </div>
                  <div className="rounded-lg bg-white/10 p-2.5">
                    <span className="block text-[10px] text-blue-200">Urgency</span>
                    <span className="inline-flex items-center gap-1 font-bold text-orange-300">
                      ● HIGH
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Live Statistics */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-bold text-[#142B4A]">Citywide Complaint Snapshot</h2>
          <span className="text-xs text-slate-500">
            Showing {complaints.length} records ({submittedComplaints.length} citizen submitted +{' '}
            {complaints.length - submittedComplaints.length} clearly marked demo records)
          </span>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {[
            {
              label: 'Total Complaints',
              value: stats.total,
              icon: FileText,
              accent: 'text-[#142B4A] bg-slate-100',
            },
            {
              label: 'Resolved Complaints',
              value: stats.resolved,
              icon: CheckCircle2,
              accent: 'text-emerald-700 bg-emerald-50',
            },
            {
              label: 'Pending Complaints',
              value: stats.pending,
              icon: Clock,
              accent: 'text-[#1769AA] bg-blue-50',
            },
            {
              label: 'High Priority Issues',
              value: stats.highPriority,
              icon: AlertTriangle,
              accent: 'text-orange-700 bg-orange-50',
            },
            {
              label: 'Departments Covered',
              value: stats.departments,
              icon: Building2,
              accent: 'text-[#9B6800] bg-[#FFF9E6]',
            },
          ].map((kpi) => {
            const Icon = kpi.icon;
            return (
              <Card key={kpi.label}>
                <CardContent className="flex items-center justify-between p-5">
                  <div>
                    <p className="text-xs font-medium text-slate-500">{kpi.label}</p>
                    <p className="mt-1 text-2xl font-extrabold text-[#142B4A]">
                      <AnimatedCounter value={kpi.value} />
                    </p>
                  </div>
                  <div className={`rounded-xl p-2.5 ${kpi.accent}`}>
                    <Icon className="h-5 w-5" />
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </section>

      {/* How It Works */}
      <section className="space-y-5">
        <div>
          <h2 className="text-2xl font-bold text-[#142B4A]">How It Works</h2>
          <p className="text-sm text-slate-600">
            Four transparent steps from citizen voice to structured municipal triage.
          </p>
        </div>

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {[
            {
              step: '01',
              title: 'Speak or Type Naturally',
              desc: 'Describe civic problems in Tamil, English, or Tanglish, attach photos, and pin your Chennai area.',
            },
            {
              step: '02',
              title: 'Adaption Labs AI Extraction',
              desc: 'Qwen 3.5 397B extracts issue category, locality, urgency, sentiment, and missing info in JSON.',
            },
            {
              step: '03',
              title: 'Citizen Review & Edit',
              desc: 'Verify AI predictions, inspect confidence, edit any field, and confirm portal registration.',
            },
            {
              step: '04',
              title: 'Track & Analyze',
              desc: 'Receive a CCI reference ID, follow the status timeline, and explore live civic heatmaps.',
            },
          ].map((item) => (
            <Card key={item.step} className="relative overflow-hidden">
              <CardHeader className="pb-3">
                <span className="font-mono text-xs font-bold text-[#1769AA]">STEP {item.step}</span>
                <CardTitle className="text-base">{item.title}</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm leading-relaxed text-slate-600">{item.desc}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      {/* AI-Powered Complaint Analysis Highlight */}
      <section className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <CardHeader>
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#1769AA]">
              <Cpu className="h-4 w-4" />
              <span>AI-Powered Complaint Analysis</span>
            </div>
            <CardTitle>Multilingual Civic Understanding Without Rigid Forms</CardTitle>
            <CardDescription>
              Citizens do not need to know municipal department codes. Our Adaption Labs inference stack converts
              everyday Chennai speech into validated department routing.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {[
              {
                lang: 'Tanglish',
                sample: '“Velachery la rain water stagnation.”',
                meta: 'WATERLOGGING · Storm Water Drain Dept · HIGH/CRITICAL',
              },
              {
                lang: 'Tamil',
                sample: '“அடையாறு காந்தி நகர் 3வது தெருவில் குப்பை அள்ளப்படவில்லை.”',
                meta: 'GARBAGE_COLLECTION · Solid Waste Management Dept · MEDIUM',
              },
              {
                lang: 'English',
                sample: '“Street light not working near T Nagar.”',
                meta: 'STREETLIGHT · Electrical & Street Lighting Dept · HIGH',
              },
            ].map((ex) => (
              <div key={ex.lang} className="rounded-xl border border-slate-200 bg-[#F7F9FC] p-3.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded bg-[#142B4A] px-2 py-0.5 text-[11px] font-semibold text-white">
                    {ex.lang}
                  </span>
                  <span className="font-mono text-[11px] text-[#1769AA]">{ex.meta}</span>
                </div>
                <p className="mt-2 text-sm font-medium text-slate-800">{ex.sample}</p>
              </div>
            ))}
          </CardContent>
        </Card>

        {/* Department-wise Statistics */}
        <Card className="lg:col-span-5">
          <CardHeader>
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#1769AA]">
              <Layers className="h-4 w-4" />
              <span>Department-Wise Statistics</span>
            </div>
            <CardTitle>Active Routing Distribution</CardTitle>
            <CardDescription>Breakdown across verified municipal departments (demo + portal).</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {deptBreakdown.slice(0, 6).map((row) => {
              const pct = Math.round((row.total / Math.max(1, complaints.length)) * 100);
              return (
                <div key={row.department} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-700 truncate pr-2">{row.department}</span>
                    <span className="shrink-0 font-mono text-slate-500">
                      {row.total} ({row.resolved} resolved)
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                    <div className="h-full rounded-full bg-[#1769AA]" style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </CardContent>
        </Card>
      </section>

      {/* Supported Civic Categories */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="text-2xl font-bold text-[#142B4A]">Supported Civic Categories</h2>
            <p className="text-sm text-slate-600">
              Verified mapping from 11 civic issue classes to responsible Chennai departments.
            </p>
          </div>
          <Link to="/report" className="text-sm font-semibold text-[#1769AA] hover:underline">
            Report an issue now →
          </Link>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {ISSUE_CATEGORIES.map((cat) => {
            const cfg = DEPARTMENT_MAPPING[cat];
            return (
              <div
                key={cat}
                className="rounded-xl border border-slate-200 bg-white p-4 shadow-card transition-colors hover:border-[#1769AA]/40"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-bold text-[#142B4A]">{cfg.label}</span>
                  <span className="font-mono text-[10px] text-slate-400">{cat}</span>
                </div>
                <p className="mt-1 text-xs font-semibold text-[#1769AA]">{cfg.department}</p>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-500">{cfg.description}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Recently Reported Issues */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-2xl font-bold text-[#142B4A]">Recently Reported Issues</h2>
            <p className="text-sm text-slate-600">
              Real portal submissions appear at the top alongside labeled demonstration records.
            </p>
          </div>
          <Link to="/track">
            <Button variant="outline" size="sm">
              Track Any Reference ID
            </Button>
          </Link>
        </div>

        <div className="grid gap-3">
          {recentIssues.map((item) => (
            <Card key={item.reference_number}>
              <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-bold text-[#142B4A]">{item.reference_number}</span>
                    <PriorityBadge urgency={item.urgency} />
                    <StatusBadge status={item.status} />
                    <RecordSourceBadge isDemo={item.is_demo} />
                  </div>
                  <p className="text-sm font-medium text-slate-800">{item.complaint_text}</p>
                  <p className="text-xs text-slate-500">
                    {formatCategoryLabel(item.issue_category)} · {item.location || 'Location pending'} ·{' '}
                    {item.department} · {formatShortDate(item.created_at)}
                  </p>
                </div>
                <Link to={`/track/${encodeURIComponent(item.reference_number)}`} className="shrink-0">
                  <Button variant="outline" size="sm">
                    View Timeline
                  </Button>
                </Link>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      {/* Why Chennai Civic Intelligence */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-card sm:p-8">
        <div className="max-w-2xl">
          <h2 className="text-2xl font-bold text-[#142B4A]">Why Chennai Civic Intelligence?</h2>
          <p className="mt-1 text-sm text-slate-600">
            Designed around transparency, multilingual inclusion, and verifiable AI assistance.
          </p>
        </div>
        <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {[
            {
              icon: Globe2,
              title: 'Zero Language Barrier',
              desc: 'Citizens report issues naturally in Tamil, Tanglish, or English without hunting for English form labels.',
            },
            {
              icon: ShieldAlert,
              title: 'No Hallucinated Details',
              desc: 'If a locality is missing, AI explicitly returns null and asks the citizen rather than guessing.',
            },
            {
              icon: CheckCircle2,
              title: 'Human-in-the-Loop Verification',
              desc: 'Citizens review AI confidence scores and edit metadata before portal registration.',
            },
          ].map((pillar) => {
            const Icon = pillar.icon;
            return (
              <div key={pillar.title} className="rounded-xl bg-[#F7F9FC] p-4">
                <Icon className="h-5 w-5 text-[#1769AA]" />
                <h3 className="mt-2.5 text-sm font-bold text-[#142B4A]">{pillar.title}</h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">{pillar.desc}</p>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
