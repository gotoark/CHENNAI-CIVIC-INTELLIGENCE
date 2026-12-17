import { z } from 'zod';

export const ISSUE_CATEGORIES = [
  'ROAD_DAMAGE',
  'POTHOLE',
  'WATERLOGGING',
  'GARBAGE_COLLECTION',
  'DRAINAGE',
  'SEWAGE',
  'STREETLIGHT',
  'WATER_SUPPLY',
  'PUBLIC_SANITATION',
  'PUBLIC_INFRASTRUCTURE',
  'OTHER',
] as const;

export type IssueCategory = (typeof ISSUE_CATEGORIES)[number];

export const URGENCY_LEVELS = ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'] as const;
export type UrgencyLevel = (typeof URGENCY_LEVELS)[number];

export const COMPLAINT_STATUSES = [
  'SUBMITTED',
  'AI_ANALYZED',
  'REVIEW_PENDING',
  'ASSIGNED',
  'IN_PROGRESS',
  'RESOLVED',
] as const;
export type ComplaintStatus = (typeof COMPLAINT_STATUSES)[number];

export const SUPPORTED_LANGUAGES = ['Auto-detect', 'Tanglish', 'English', 'Tamil'] as const;
export type SupportedLanguage = (typeof SUPPORTED_LANGUAGES)[number];

export interface DepartmentConfig {
  category: IssueCategory;
  label: string;
  department: string;
  description: string;
  defaultAction: string;
  slaHours: number;
}

/**
 * Verified and configurable mapping between civic issue categories and
 * responsible municipal/utility departments in Chennai.
 */
export const DEPARTMENT_MAPPING: Record<IssueCategory, DepartmentConfig> = {
  ROAD_DAMAGE: {
    category: 'ROAD_DAMAGE',
    label: 'Road Damage',
    department: 'Roads Department',
    description: 'Damaged road surface, broken asphalt, uneven carriageways, or road cave-ins.',
    defaultAction: 'Schedule field engineering road surface inspection and patching',
    slaHours: 72,
  },
  POTHOLE: {
    category: 'POTHOLE',
    label: 'Potholes',
    department: 'Roads Department',
    description: 'Potholes and craters posing traffic or two-wheeler safety hazards.',
    defaultAction: 'Dispatch rapid pothole repair team with cold-mix / hot-mix asphalt',
    slaHours: 48,
  },
  WATERLOGGING: {
    category: 'WATERLOGGING',
    label: 'Waterlogging',
    department: 'Storm Water Drain Department',
    description: 'Rainwater stagnation, flooded streets, or blocked roadside runoff.',
    defaultAction: 'Deploy dewatering pumps and inspect adjacent storm water inlets',
    slaHours: 12,
  },
  GARBAGE_COLLECTION: {
    category: 'GARBAGE_COLLECTION',
    label: 'Garbage Collection',
    department: 'Solid Waste Management Department',
    description: 'Uncollected household waste, overflowing bins, or illegal dumping.',
    defaultAction: 'Dispatch conservancy vehicle and clear accumulated solid waste',
    slaHours: 24,
  },
  DRAINAGE: {
    category: 'DRAINAGE',
    label: 'Storm Water Drainage',
    department: 'Storm Water Drain Department',
    description: 'Clogged, broken, or uncovered storm water drains and culverts.',
    defaultAction: 'Clear silt blockages and verify drain cover structural safety',
    slaHours: 36,
  },
  SEWAGE: {
    category: 'SEWAGE',
    label: 'Sewage Overflow',
    department: 'Chennai Metro Water Supply & Sewerage Board (CMWSSB)',
    description: 'Manhole overflow, sewer line leakage, or foul sewage backflow.',
    defaultAction: 'Dispatch super-sucker / jet-rodding unit for sewer line desilting',
    slaHours: 12,
  },
  STREETLIGHT: {
    category: 'STREETLIGHT',
    label: 'Streetlight Fault',
    department: 'Electrical & Street Lighting Department',
    description: 'Non-functional streetlights, flickering poles, or exposed wiring.',
    defaultAction: 'Assign electrical maintenance crew for luminaire and feeder check',
    slaHours: 24,
  },
  WATER_SUPPLY: {
    category: 'WATER_SUPPLY',
    label: 'Water Supply',
    department: 'Chennai Metro Water Supply & Sewerage Board (CMWSSB)',
    description: 'No piped drinking water, low pressure, or contaminated water supply.',
    defaultAction: 'Inspect distribution valve line and test water quality/pressure',
    slaHours: 24,
  },
  PUBLIC_SANITATION: {
    category: 'PUBLIC_SANITATION',
    label: 'Public Sanitation',
    department: 'Public Health & Sanitation Department',
    description: 'Unclean public toilets, mosquito breeding stagnation, or hygiene hazards.',
    defaultAction: 'Schedule sanitation cleaning crew and vector-control inspection',
    slaHours: 24,
  },
  PUBLIC_INFRASTRUCTURE: {
    category: 'PUBLIC_INFRASTRUCTURE',
    label: 'Public Infrastructure',
    department: 'Public Works & Civic Infrastructure Wing',
    description: 'Damaged footpaths, bus shelters, parks, medians, or public signage.',
    defaultAction: 'Conduct civic asset condition assessment and schedule repair',
    slaHours: 72,
  },
  OTHER: {
    category: 'OTHER',
    label: 'Other Civic Issue',
    department: 'Central Grievance Triage Desk',
    description: 'General civic grievances requiring manual departmental routing.',
    defaultAction: 'Review grievance details and route to appropriate zonal officer',
    slaHours: 72,
  },
};

export interface ChennaiLocality {
  name: string;
  zone: string;
  lat: number;
  lng: number;
  aliases?: string[];
}

/**
 * Illustrative neighborhood centroid coordinates for Chennai areas.
 * Used strictly for map visualization when user-provided GPS coordinates are unavailable.
 */
export const CHENNAI_LOCALITIES: ChennaiLocality[] = [
  { name: 'Anna Nagar', zone: 'Zone 8 (Anna Nagar)', lat: 13.085, lng: 80.2101, aliases: ['anna nagar', 'annanagar'] },
  { name: 'T. Nagar', zone: 'Zone 10 (Kodambakkam)', lat: 13.0418, lng: 80.2341, aliases: ['t nagar', 't. nagar', 'tnagar', 'thyagaraya nagar'] },
  { name: 'Velachery', zone: 'Zone 13 (Adyar)', lat: 12.9815, lng: 80.218, aliases: ['velachery'] },
  { name: 'Adyar', zone: 'Zone 13 (Adyar)', lat: 13.0012, lng: 80.2565, aliases: ['adyar'] },
  { name: 'Mylapore', zone: 'Zone 9 (Teynampet)', lat: 13.0368, lng: 80.2676, aliases: ['mylapore'] },
  { name: 'Guindy', zone: 'Zone 13 (Adyar)', lat: 13.0067, lng: 80.2206, aliases: ['guindy'] },
  { name: 'Tambaram', zone: 'Tambaram Municipal Corp', lat: 12.9249, lng: 80.1, aliases: ['tambaram'] },
  { name: 'Porur', zone: 'Zone 11 (Valasaravakkam)', lat: 13.0382, lng: 80.1565, aliases: ['porur'] },
  { name: 'Ambattur', zone: 'Zone 7 (Ambattur)', lat: 13.1143, lng: 80.1548, aliases: ['ambattur'] },
  { name: 'Thiruvanmiyur', zone: 'Zone 13 (Adyar)', lat: 12.983, lng: 80.2594, aliases: ['thiruvanmiyur'] },
  { name: 'Kodambakkam', zone: 'Zone 10 (Kodambakkam)', lat: 13.0521, lng: 80.2255, aliases: ['kodambakkam'] },
  { name: 'Nungambakkam', zone: 'Zone 9 (Teynampet)', lat: 13.0569, lng: 80.2425, aliases: ['nungambakkam'] },
  { name: 'Royapettah', zone: 'Zone 9 (Teynampet)', lat: 13.0537, lng: 80.264, aliases: ['royapettah'] },
  { name: 'Perambur', zone: 'Zone 6 (Thiru-Vi-Ka Nagar)', lat: 13.118, lng: 80.2337, aliases: ['perambur'] },
  { name: 'Sholinganallur', zone: 'Zone 15 (Sholinganallur)', lat: 12.901, lng: 80.2279, aliases: ['sholinganallur', 'omr'] },
  { name: 'Chromepet', zone: 'Tambaram Municipal Corp', lat: 12.9516, lng: 80.1462, aliases: ['chromepet'] },
  { name: 'Vadapalani', zone: 'Zone 10 (Kodambakkam)', lat: 13.05, lng: 80.2121, aliases: ['vadapalani'] },
  { name: 'Besant Nagar', zone: 'Zone 13 (Adyar)', lat: 13.0003, lng: 80.2667, aliases: ['besant nagar'] },
  { name: 'Egmore', zone: 'Zone 5 (Royapuram)', lat: 13.0732, lng: 80.2609, aliases: ['egmore'] },
  { name: 'Mylapore / Luz', zone: 'Zone 9 (Teynampet)', lat: 13.0389, lng: 80.2617, aliases: ['luz'] },
];

export const SAMPLE_COMPLAINTS: Array<{ text: string; language: SupportedLanguage; hint: string }> = [
  {
    text: 'Anna Nagar la road full ah potholes irukku.',
    language: 'Tanglish',
    hint: 'Road damage / potholes in Tanglish',
  },
  {
    text: 'Velachery la rain water stagnation.',
    language: 'Tanglish',
    hint: 'Monsoon waterlogging in Tanglish',
  },
  {
    text: 'Street light not working near T Nagar.',
    language: 'English',
    hint: 'Streetlight outage in English',
  },
  {
    text: 'Garbage has not been collected for three days.',
    language: 'English',
    hint: 'Solid waste delay (missing location)',
  },
  {
    text: 'Water supply is not available in our area.',
    language: 'English',
    hint: 'Water disruption (missing location)',
  },
];

export const AIAnalysisSchema = z.object({
  issue_category: z.enum(ISSUE_CATEGORIES),
  location: z.string().nullable(),
  responsible_department: z.string().min(1),
  urgency: z.enum(URGENCY_LEVELS),
  sentiment: z.string().min(1),
  recommended_action: z.string().min(1),
  confidence: z.number().min(0).max(1),
  missing_information: z.array(z.string()),
  reasoning: z.string().optional().nullable(),
});

export type AIAnalysisResult = z.infer<typeof AIAnalysisSchema>;

export const AnalyzeRequestSchema = z.object({
  complaintText: z.string().trim().min(5, 'Please enter at least 5 characters describing the issue.').max(2500),
  language: z.string().optional(),
  locality: z.string().optional(),
  streetName: z.string().optional(),
  landmark: z.string().optional(),
  hasImages: z.boolean().optional(),
});

export type AnalyzeRequest = z.infer<typeof AnalyzeRequestSchema>;

export interface ComplaintImage {
  id: string;
  image_url: string;
  file_name?: string;
}

export interface ComplaintUpdate {
  id: string;
  status: ComplaintStatus;
  notes: string;
  updated_by: string;
  created_at: string;
}

export interface ComplaintRecord {
  id: string;
  reference_number: string;
  complaint_text: string;
  language: string;
  issue_category: IssueCategory;
  location: string | null;
  street_name?: string | null;
  landmark?: string | null;
  department: string;
  urgency: UrgencyLevel;
  sentiment: string;
  recommended_action: string;
  confidence: number;
  model_reasoning?: string | null;
  status: ComplaintStatus;
  latitude?: number | null;
  longitude?: number | null;
  coordinate_source?: 'gps' | 'illustrative_centroid' | 'none';
  contact_name?: string | null;
  contact_phone?: string | null;
  is_demo: boolean;
  ai_source: 'adaption-labs' | 'manual-edited' | 'offline-preview' | 'demo-dataset';
  images: ComplaintImage[];
  updates: ComplaintUpdate[];
  created_at: string;
  updated_at: string;
}

export function resolveDepartmentForCategory(category: IssueCategory): string {
  return DEPARTMENT_MAPPING[category]?.department ?? DEPARTMENT_MAPPING.OTHER.department;
}

export function findLocalityCoordinates(locationName: string | null | undefined): ChennaiLocality | null {
  if (!locationName) return null;
  const normalized = locationName.toLowerCase().trim();
  for (const loc of CHENNAI_LOCALITIES) {
    if (loc.name.toLowerCase() === normalized) return loc;
    if (loc.aliases?.some((alias) => normalized.includes(alias))) return loc;
  }
  return null;
}
