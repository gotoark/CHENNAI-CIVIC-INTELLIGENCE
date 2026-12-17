import { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { ComplaintRecord, ISSUE_CATEGORIES, IssueCategory, UrgencyLevel } from '../../shared/civic';
import { Select } from '@/components/ui/input';
import { formatCategoryLabel, formatStatusLabel } from '@/lib/utils';

const URGENCY_COLORS: Record<UrgencyLevel, string> = {
  LOW: '#16A34A',
  MEDIUM: '#1769AA',
  HIGH: '#EA580C',
  CRITICAL: '#DC2626',
};

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function ChennaiMap({
  complaints,
  heightClass = 'h-[420px]',
  showCategoryFilter = true,
  onSelectComplaint,
}: {
  complaints: ComplaintRecord[];
  heightClass?: string;
  showCategoryFilter?: boolean;
  onSelectComplaint?: (referenceNumber: string) => void;
}) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);
  const [categoryFilter, setCategoryFilter] = useState<'ALL' | IssueCategory>('ALL');

  const mappableComplaints = useMemo(() => {
    return complaints.filter((c) => {
      if (typeof c.latitude !== 'number' || typeof c.longitude !== 'number') return false;
      if (categoryFilter !== 'ALL' && c.issue_category !== categoryFilter) return false;
      return true;
    });
  }, [complaints, categoryFilter]);

  const areaCounts = useMemo(() => {
    const counts = new Map<string, { lat: number; lng: number; count: number }>();
    for (const c of mappableComplaints) {
      if (!c.location || typeof c.latitude !== 'number' || typeof c.longitude !== 'number') continue;
      const prev = counts.get(c.location);
      if (prev) {
        prev.count += 1;
      } else {
        counts.set(c.location, { lat: c.latitude, lng: c.longitude, count: 1 });
      }
    }
    return Array.from(counts.entries());
  }, [mappableComplaints]);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: [13.035, 80.22],
      zoom: 11,
      scrollWheelZoom: false,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 18,
    }).addTo(map);

    const group = L.layerGroup().addTo(map);
    mapRef.current = map;
    layerGroupRef.current = group;

    return () => {
      map.remove();
      mapRef.current = null;
      layerGroupRef.current = null;
    };
  }, []);

  useEffect(() => {
    const group = layerGroupRef.current;
    if (!group) return;
    group.clearLayers();

    // Subtle area density halo circles
    for (const [areaName, info] of areaCounts) {
      L.circle([info.lat, info.lng], {
        radius: 500 + info.count * 260,
        color: '#1769AA',
        weight: 1,
        opacity: 0.3,
        fillColor: '#1769AA',
        fillOpacity: 0.08,
      })
        .bindTooltip(`${areaName}: ${info.count} mapped issue(s)`, { direction: 'top' })
        .addTo(group);
    }

    // Individual complaint markers colored by urgency
    for (const item of mappableComplaints) {
      if (typeof item.latitude !== 'number' || typeof item.longitude !== 'number') continue;
      const color = URGENCY_COLORS[item.urgency] || '#1769AA';

      const marker = L.circleMarker([item.latitude, item.longitude], {
        radius: item.urgency === 'CRITICAL' ? 9 : 7,
        color: '#FFFFFF',
        weight: 2,
        fillColor: color,
        fillOpacity: 0.92,
      });

      const coordTag =
        item.coordinate_source === 'gps' ? 'User-provided GPS' : 'Illustrative neighborhood centroid';

      const popupHtml = `
        <div style="min-width:220px;font-family:inherit;">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:4px;">
            <strong style="color:#142B4A;font-size:12px;">${escapeHtml(item.reference_number)}</strong>
            <span style="background:${color};color:#fff;padding:2px 7px;border-radius:999px;font-size:10px;font-weight:700;">${escapeHtml(item.urgency)}</span>
          </div>
          <div style="font-size:12px;font-weight:600;color:#1769AA;margin-bottom:4px;">${escapeHtml(formatCategoryLabel(item.issue_category))}</div>
          <p style="font-size:12px;color:#334155;margin:0 0 6px 0;line-height:1.35;">${escapeHtml(item.complaint_text.slice(0, 110))}${item.complaint_text.length > 110 ? '…' : ''}</p>
          <div style="font-size:11px;color:#64748b;margin-bottom:4px;">
            <div><strong>Area:</strong> ${escapeHtml(item.location || 'Unspecified')}</div>
            <div><strong>Dept:</strong> ${escapeHtml(item.department)}</div>
            <div><strong>Status:</strong> ${escapeHtml(formatStatusLabel(item.status))}</div>
            <div><strong>Location basis:</strong> ${escapeHtml(coordTag)}</div>
          </div>
        </div>
      `;

      marker.bindPopup(popupHtml);
      if (onSelectComplaint) {
        marker.on('click', () => onSelectComplaint(item.reference_number));
      }
      marker.addTo(group);
    }
  }, [mappableComplaints, areaCounts, onSelectComplaint]);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600">
          {(['CRITICAL', 'HIGH', 'MEDIUM', 'LOW'] as UrgencyLevel[]).map((level) => (
            <span key={level} className="inline-flex items-center gap-1.5 font-medium">
              <span
                className="h-2.5 w-2.5 rounded-full border border-white shadow-sm"
                style={{ backgroundColor: URGENCY_COLORS[level] }}
              />
              {level}
            </span>
          ))}
          <span className="text-slate-400">|</span>
          <span className="text-slate-500">
            Showing {mappableComplaints.length} mapped issue(s) across {areaCounts.length} Chennai area(s)
          </span>
        </div>

        {showCategoryFilter && (
          <div className="w-full sm:w-56">
            <Select
              aria-label="Filter map by issue category"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value as 'ALL' | IssueCategory)}
              className="h-9 text-xs"
            >
              <option value="ALL">All Categories ({complaints.length})</option>
              {ISSUE_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {formatCategoryLabel(cat)}
                </option>
              ))}
            </Select>
          </div>
        )}
      </div>

      <div
        ref={containerRef}
        className={`w-full overflow-hidden rounded-xl border border-slate-200 bg-slate-100 ${heightClass}`}
      />

      <p className="text-xs text-slate-500">
        Map data &copy; OpenStreetMap. Markers reflect real user-provided GPS coordinates when supplied, or
        illustrative Chennai neighborhood centroids for demo and text-only reports.
      </p>
    </div>
  );
}
