import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AlertOctagon, CheckCircle2, Clock, FileText, FolderOpen, RotateCcw } from 'lucide-react';
import {
  COMPLAINT_STATUSES,
  ComplaintStatus,
  DEPARTMENT_MAPPING,
  ISSUE_CATEGORIES,
  IssueCategory,
  URGENCY_LEVELS,
  UrgencyLevel,
} from '../../shared/civic';
import { useComplaints } from '@/context/ComplaintsContext';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input, Select } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { PriorityBadge, RecordSourceBadge, StatusBadge } from '@/components/CivicBadges';
import { ChennaiMap } from '@/components/ChennaiMap';
import { formatCategoryLabel, formatShortDate } from '@/lib/utils';

const CATEGORY_COLORS = [
  '#142B4A',
  '#1769AA',
  '#F2A900',
  '#0E7490',
  '#16A34A',
  '#EA580C',
  '#DC2626',
  '#6366F1',
  '#0284C7',
  '#059669',
  '#64748B',
];

const URGENCY_CHART_COLORS: Record<UrgencyLevel, string> = {
  LOW: '#16A34A',
  MEDIUM: '#1769AA',
  HIGH: '#EA580C',
  CRITICAL: '#DC2626',
};

export function DashboardPage() {
  const { complaints } = useComplaints();
  const navigate = useNavigate();

  const [dateRange, setDateRange] = useState<'ALL' | '7d' | '30d'>('ALL');
  const [locationFilter, setLocationFilter] = useState<string>('ALL');
  const [categoryFilter, setCategoryFilter] = useState<'ALL' | IssueCategory>('ALL');
  const [urgencyFilter, setUrgencyFilter] = useState<'ALL' | UrgencyLevel>('ALL');
  const [departmentFilter, setDepartmentFilter] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | ComplaintStatus>('ALL');
  const [sourceFilter, setSourceFilter] = useState<'ALL' | 'SUBMITTED' | 'DEMO'>('ALL');
  const [searchText, setSearchText] = useState('');

  const availableLocations = useMemo(() => {
    const locs = new Set<string>();
    complaints.forEach((c) => {
      if (c.location) locs.add(c.location);
    });
    return Array.from(locs).sort();
  }, [complaints]);

  const availableDepartments = useMemo(() => {
    const depts = new Set<string>(Object.values(DEPARTMENT_MAPPING).map((d) => d.department));
    complaints.forEach((c) => depts.add(c.department));
    return Array.from(depts).sort();
  }, [complaints]);

  const filtered = useMemo(() => {
    const now = Date.now();
    return complaints.filter((c) => {
      if (sourceFilter === 'SUBMITTED' && c.is_demo) return false;
      if (sourceFilter === 'DEMO' && !c.is_demo) return false;
      if (locationFilter !== 'ALL' && c.location !== locationFilter) return false;
      if (categoryFilter !== 'ALL' && c.issue_category !== categoryFilter) return false;
      if (urgencyFilter !== 'ALL' && c.urgency !== urgencyFilter) return false;
      if (departmentFilter !== 'ALL' && c.department !== departmentFilter) return false;
      if (statusFilter !== 'ALL' && c.status !== statusFilter) return false;
      if (dateRange !== 'ALL') {
        const days = dateRange === '7d' ? 7 : 30;
        const ageMs = now - new Date(c.created_at).getTime();
        if (ageMs > days * 24 * 60 * 60 * 1000) return false;
      }
      if (searchText.trim()) {
        const q = searchText.toLowerCase();
        const hit =
          c.reference_number.toLowerCase().includes(q) ||
          c.complaint_text.toLowerCase().includes(q) ||
          (c.location || '').toLowerCase().includes(q);
        if (!hit) return false;
      }
      return true;
    });
  }, [
    complaints,
    sourceFilter,
    locationFilter,
    categoryFilter,
    urgencyFilter,
    departmentFilter,
    statusFilter,
    dateRange,
    searchText,
  ]);

  const kpis = useMemo(() => {
    const total = filtered.length;
    const resolvedItems = filtered.filter((c) => c.status === 'RESOLVED');
    const resolved = resolvedItems.length;
    const open = total - resolved;
    const critical = filtered.filter((c) => c.urgency === 'CRITICAL').length;

    let avgResolutionHours: string = 'N/A';
    if (resolvedItems.length > 0) {
      const totalHours = resolvedItems.reduce((acc, item) => {
        const diffMs = Math.max(0, new Date(item.updated_at).getTime() - new Date(item.created_at).getTime());
        return acc + diffMs / (1000 * 60 * 60);
      }, 0);
      avgResolutionHours = `${Math.round(totalHours / resolvedItems.length)} hrs`;
    }

    return { total, open, resolved, critical, avgResolutionHours };
  }, [filtered]);

  // 1. Category Donut
  const categoryData = useMemo(() => {
    const map = new Map<string, number>();
    filtered.forEach((c) => {
      const label = formatCategoryLabel(c.issue_category);
      map.set(label, (map.get(label) || 0) + 1);
    });
    return Array.from(map.entries()).map(([name, value]) => ({ name, value }));
  }, [filtered]);

  // 2. Urgency Bar
  const urgencyData = useMemo(() => {
    return URGENCY_LEVELS.map((u) => ({
      urgency: u,
      count: filtered.filter((c) => c.urgency === u).length,
      fill: URGENCY_CHART_COLORS[u],
    }));
  }, [filtered]);

  // 3 & 6. Complaints Over Time & Resolution Trends
  const timeSeriesData = useMemo(() => {
    const map = new Map<string, { dateKey: string; label: string; reported: number; resolved: number }>();
    const sorted = [...filtered].sort(
      (a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
    );
    for (const c of sorted) {
      const key = c.created_at.slice(0, 10);
      const entry = map.get(key) || {
        dateKey: key,
        label: formatShortDate(c.created_at),
        reported: 0,
        resolved: 0,
      };
      entry.reported += 1;
      if (c.status === 'RESOLVED') entry.resolved += 1;
      map.set(key, entry);
    }
    return Array.from(map.values());
  }, [filtered]);

  // 4. Area-wise Horizontal Bar
  const areaData = useMemo(() => {
    const map = new Map<string, number>();
    filtered.forEach((c) => {
      const loc = c.location || 'Unspecified';
      map.set(loc, (map.get(loc) || 0) + 1);
    });
    return Array.from(map.entries())
      .map(([area, count]) => ({ area, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 8);
  }, [filtered]);

  // 5. Department-wise Bar
  const departmentData = useMemo(() => {
    const map = new Map<string, number>();
    filtered.forEach((c) => {
      const shortDept = c.department
        .replace('Chennai Metro Water Supply & Sewerage Board (CMWSSB)', 'CMWSSB')
        .replace(' Department', '');
      map.set(shortDept, (map.get(shortDept) || 0) + 1);
    });
    return Array.from(map.entries())
      .map(([department, count]) => ({ department, count }))
      .sort((a, b) => b.count - a.count);
  }, [filtered]);

  const resetFilters = () => {
    setDateRange('ALL');
    setLocationFilter('ALL');
    setCategoryFilter('ALL');
    setUrgencyFilter('ALL');
    setDepartmentFilter('ALL');
    setStatusFilter('ALL');
    setSourceFilter('ALL');
    setSearchText('');
  };

  return (
    <div className="space-y-6 pb-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-[#142B4A] sm:text-3xl">Civic Intelligence Dashboard</h1>
          <p className="mt-1 text-sm text-slate-600">
            Interactive analytics and Chennai spatial overview combining portal submissions and labeled demo records.
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={resetFilters}>
          <RotateCcw className="h-3.5 w-3.5" />
          Reset Filters
        </Button>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-4">
          <Input
            placeholder="Search ID, text, or locality..."
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
          />
          <Select value={locationFilter} onChange={(e) => setLocationFilter(e.target.value)}>
            <option value="ALL">All Chennai Areas</option>
            {availableLocations.map((loc) => (
              <option key={loc} value={loc}>
                {loc}
              </option>
            ))}
          </Select>
          <Select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value as 'ALL' | IssueCategory)}>
            <option value="ALL">All Categories</option>
            {ISSUE_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {formatCategoryLabel(c)}
              </option>
            ))}
          </Select>
          <Select value={urgencyFilter} onChange={(e) => setUrgencyFilter(e.target.value as 'ALL' | UrgencyLevel)}>
            <option value="ALL">All Priorities</option>
            {URGENCY_LEVELS.map((u) => (
              <option key={u} value={u}>
                {u}
              </option>
            ))}
          </Select>
          <Select value={departmentFilter} onChange={(e) => setDepartmentFilter(e.target.value)}>
            <option value="ALL">All Departments</option>
            {availableDepartments.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </Select>
          <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value as 'ALL' | ComplaintStatus)}>
            <option value="ALL">All Statuses</option>
            {COMPLAINT_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s.replace('_', ' ')}
              </option>
            ))}
          </Select>
          <Select value={dateRange} onChange={(e) => setDateRange(e.target.value as 'ALL' | '7d' | '30d')}>
            <option value="ALL">All Dates</option>
            <option value="7d">Last 7 Days</option>
            <option value="30d">Last 30 Days</option>
          </Select>
          <Select value={sourceFilter} onChange={(e) => setSourceFilter(e.target.value as 'ALL' | 'SUBMITTED' | 'DEMO')}>
            <option value="ALL">All Sources (Demo + Submitted)</option>
            <option value="SUBMITTED">Citizen Submitted Only</option>
            <option value="DEMO">Demo Dataset Only</option>
          </Select>
        </CardContent>
      </Card>

      {/* Summary KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {[
          { label: 'Total Complaints', value: kpis.total, icon: FileText, tone: 'text-[#142B4A] bg-slate-100' },
          { label: 'Open Complaints', value: kpis.open, icon: FolderOpen, tone: 'text-[#1769AA] bg-blue-50' },
          { label: 'Resolved Complaints', value: kpis.resolved, icon: CheckCircle2, tone: 'text-emerald-700 bg-emerald-50' },
          { label: 'Critical Complaints', value: kpis.critical, icon: AlertOctagon, tone: 'text-red-700 bg-red-50' },
          { label: 'Avg Resolution Time', value: kpis.avgResolutionHours, icon: Clock, tone: 'text-[#9B6800] bg-[#FFF9E6]' },
        ].map((card) => {
          const Icon = card.icon;
          return (
            <Card key={card.label}>
              <CardContent className="flex items-center justify-between p-4">
                <div>
                  <p className="text-xs font-medium text-slate-500">{card.label}</p>
                  <p className="mt-1 text-2xl font-extrabold text-[#142B4A]">{card.value}</p>
                </div>
                <div className={`rounded-xl p-2.5 ${card.tone}`}>
                  <Icon className="h-5 w-5" />
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Map Section */}
      <Card>
        <CardHeader>
          <CardTitle>Chennai Civic Issue Map</CardTitle>
          <CardDescription>
            Spatial distribution by urgency color. Click any marker to inspect details or jump to its tracking timeline.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ChennaiMap
            complaints={filtered}
            onSelectComplaint={(ref) => navigate(`/track/${encodeURIComponent(ref)}`)}
          />
        </CardContent>
      </Card>

      {/* 6 Recharts Visualizations */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* 1. Category Donut */}
        <Card>
          <CardHeader>
            <CardTitle>1. Complaints by Category</CardTitle>
            <CardDescription>Distribution across AI-classified civic issue classes.</CardDescription>
          </CardHeader>
          <CardContent className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={categoryData}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={55}
                  outerRadius={90}
                  paddingAngle={2}
                >
                  {categoryData.map((_, i) => (
                    <Cell key={i} fill={CATEGORY_COLORS[i % CATEGORY_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: '11px' }} />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* 2. Urgency Bar */}
        <Card>
          <CardHeader>
            <CardTitle>2. Complaints by Urgency</CardTitle>
            <CardDescription>Priority volume across LOW, MEDIUM, HIGH, and CRITICAL.</CardDescription>
          </CardHeader>
          <CardContent className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={urgencyData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="urgency" tick={{ fontSize: 12 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="count" radius={[6, 6, 0, 0]}>
                  {urgencyData.map((entry) => (
                    <Cell key={entry.urgency} fill={entry.fill} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* 3. Complaints Over Time */}
        <Card>
          <CardHeader>
            <CardTitle>3. Complaints Over Time</CardTitle>
            <CardDescription>Daily intake volume across the filtered timeframe.</CardDescription>
          </CardHeader>
          <CardContent className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={timeSeriesData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                <Tooltip />
                <Line
                  type="monotone"
                  dataKey="reported"
                  name="Reported"
                  stroke="#142B4A"
                  strokeWidth={2.5}
                  dot={{ r: 4 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* 4. Area-wise Horizontal Bar */}
        <Card>
          <CardHeader>
            <CardTitle>4. Area-Wise Complaints</CardTitle>
            <CardDescription>Top Chennai localities by reported issue count.</CardDescription>
          </CardHeader>
          <CardContent className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={areaData} layout="vertical" margin={{ left: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis type="number" allowDecimals={false} tick={{ fontSize: 12 }} />
                <YAxis type="category" dataKey="area" width={105} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="count" name="Complaints" fill="#1769AA" radius={[0, 6, 6, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* 5. Department-wise Distribution */}
        <Card>
          <CardHeader>
            <CardTitle>5. Department-Wise Distribution</CardTitle>
            <CardDescription>Recommended municipal and utility department workload.</CardDescription>
          </CardHeader>
          <CardContent className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={departmentData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="department" tick={{ fontSize: 10 }} interval={0} angle={-15} textAnchor="end" height={55} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="count" name="Complaints" fill="#F2A900" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* 6. Complaint Resolution Trends */}
        <Card>
          <CardHeader>
            <CardTitle>6. Complaint Resolution Trends</CardTitle>
            <CardDescription>Comparison of reported vs resolved issues over time.</CardDescription>
          </CardHeader>
          <CardContent className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={timeSeriesData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: '11px' }} />
                <Area
                  type="monotone"
                  dataKey="reported"
                  name="Reported"
                  stroke="#1769AA"
                  fill="#1769AA"
                  fillOpacity={0.18}
                />
                <Area
                  type="monotone"
                  dataKey="resolved"
                  name="Resolved"
                  stroke="#16A34A"
                  fill="#16A34A"
                  fillOpacity={0.22}
                />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Recent Complaints Table */}
      <Card>
        <CardHeader>
          <CardTitle>Filtered Complaints Table ({filtered.length})</CardTitle>
          <CardDescription>Click any reference number to open its tracking timeline.</CardDescription>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          <table className="w-full min-w-[780px] text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500">
                <th className="py-2.5 pr-3 font-semibold">Reference ID</th>
                <th className="py-2.5 pr-3 font-semibold">Complaint</th>
                <th className="py-2.5 pr-3 font-semibold">Category</th>
                <th className="py-2.5 pr-3 font-semibold">Locality</th>
                <th className="py-2.5 pr-3 font-semibold">Priority</th>
                <th className="py-2.5 pr-3 font-semibold">Status</th>
                <th className="py-2.5 font-semibold">Source</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((item) => (
                <tr key={item.reference_number} className="hover:bg-slate-50/70">
                  <td className="py-3 pr-3 font-mono font-bold">
                    <Link to={`/track/${encodeURIComponent(item.reference_number)}`} className="text-[#1769AA] hover:underline">
                      {item.reference_number}
                    </Link>
                  </td>
                  <td className="max-w-xs py-3 pr-3 text-slate-700">
                    <p className="line-clamp-2">{item.complaint_text}</p>
                  </td>
                  <td className="py-3 pr-3 font-medium text-[#142B4A]">
                    {formatCategoryLabel(item.issue_category)}
                  </td>
                  <td className="py-3 pr-3 text-slate-600">{item.location || 'Unspecified'}</td>
                  <td className="py-3 pr-3">
                    <PriorityBadge urgency={item.urgency} />
                  </td>
                  <td className="py-3 pr-3">
                    <StatusBadge status={item.status} />
                  </td>
                  <td className="py-3">
                    <RecordSourceBadge isDemo={item.is_demo} />
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-500">
                    No complaints match the current filter selection.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </CardContent>
      </Card>
    </div>
  );
}
