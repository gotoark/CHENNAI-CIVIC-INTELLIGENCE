import React, { useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Copy,
  Cpu,
  Edit3,
  ImagePlus,
  Loader2,
  MapPin,
  Mic,
  MicOff,
  Navigation,
  RefreshCw,
  Send,
  Sparkles,
  Trash2,
} from 'lucide-react';
import {
  AIAnalysisResult,
  CHENNAI_LOCALITIES,
  ComplaintRecord,
  DEPARTMENT_MAPPING,
  ISSUE_CATEGORIES,
  IssueCategory,
  SAMPLE_COMPLAINTS,
  SUPPORTED_LANGUAGES,
  URGENCY_LEVELS,
  UrgencyLevel,
  resolveDepartmentForCategory,
} from '../../shared/civic';
import { useComplaints } from '@/context/ComplaintsContext';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input, Select, Textarea } from '@/components/ui/input';
import { Alert } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { PriorityBadge } from '@/components/CivicBadges';
import { formatCategoryLabel, formatDateTime } from '@/lib/utils';

const FormSchema = z.object({
  complaintText: z
    .string()
    .trim()
    .min(5, 'Please enter at least 5 characters describing the civic issue.')
    .max(2500, 'Complaint description cannot exceed 2,500 characters.'),
  language: z.string().default('Auto-detect'),
  locality: z.string().optional(),
  streetName: z.string().max(160).optional(),
  landmark: z.string().max(160).optional(),
  contactName: z.string().max(100).optional(),
  contactPhone: z.string().max(40).optional(),
});

type FormValues = z.infer<typeof FormSchema>;

interface UploadedImage {
  id: string;
  image_url: string;
  file_name: string;
  sizeBytes: number;
}

interface SpeechRecognitionInstance {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

function getSpeechRecognitionConstructor(): (new () => SpeechRecognitionInstance) | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as {
    SpeechRecognition?: new () => SpeechRecognitionInstance;
    webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
  };
  return win.SpeechRecognition || win.webkitSpeechRecognition || null;
}

/**
 * Explicit user-triggered offline UI preview helper (never called automatically on API failure).
 */
function buildExplicitOfflinePreview(text: string, locality?: string): AIAnalysisResult {
  const lower = text.toLowerCase();
  let category: IssueCategory = 'OTHER';
  let urgency: UrgencyLevel = 'MEDIUM';

  if (lower.includes('pothole')) {
    category = 'POTHOLE';
    urgency = 'HIGH';
  } else if (lower.includes('road')) {
    category = 'ROAD_DAMAGE';
    urgency = 'HIGH';
  } else if (lower.includes('rain water') || lower.includes('stagnation') || lower.includes('flood')) {
    category = 'WATERLOGGING';
    urgency = 'HIGH';
  } else if (lower.includes('street light') || lower.includes('streetlight')) {
    category = 'STREETLIGHT';
    urgency = 'HIGH';
  } else if (lower.includes('garbage') || lower.includes('waste') || lower.includes('kuppa')) {
    category = 'GARBAGE_COLLECTION';
    urgency = 'MEDIUM';
  } else if (lower.includes('water supply') || lower.includes('drinking water')) {
    category = 'WATER_SUPPLY';
    urgency = 'HIGH';
  } else if (lower.includes('sewage') || lower.includes('manhole')) {
    category = 'SEWAGE';
    urgency = 'CRITICAL';
  } else if (lower.includes('drain')) {
    category = 'DRAINAGE';
    urgency = 'HIGH';
  }

  let matchedLoc: string | null = locality?.trim() || null;
  if (!matchedLoc) {
    for (const loc of CHENNAI_LOCALITIES) {
      if (loc.aliases?.some((a) => lower.includes(a)) || lower.includes(loc.name.toLowerCase())) {
        matchedLoc = loc.name;
        break;
      }
    }
  }

  return {
    issue_category: category,
    location: matchedLoc,
    responsible_department: resolveDepartmentForCategory(category),
    urgency,
    sentiment: 'CONCERNED',
    recommended_action: DEPARTMENT_MAPPING[category].defaultAction,
    confidence: 0.65,
    missing_information: matchedLoc ? [] : ['location'],
    reasoning: 'Offline keyword preview generated locally (not Adaption Labs AI).',
  };
}

export function ReportPage() {
  const { addComplaint, findPotentialDuplicates, storageMode } = useComplaints();

  const [step, setStep] = useState<'form' | 'analysis' | 'success'>('form');
  const [analyzing, setAnalyzing] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [aiError, setAiError] = useState<{ message: string; code?: string } | null>(null);
  const [analysisMeta, setAnalysisMeta] = useState<{
    model: string;
    latencyMs?: number;
    source: 'adaption-labs' | 'offline-preview' | 'manual-edited';
  } | null>(null);

  const [analysis, setAnalysis] = useState<AIAnalysisResult | null>(null);
  const [isEditingResult, setIsEditingResult] = useState(false);
  const [editCategory, setEditCategory] = useState<IssueCategory>('OTHER');
  const [editLocation, setEditLocation] = useState('');
  const [editDepartment, setEditDepartment] = useState('');
  const [editUrgency, setEditUrgency] = useState<UrgencyLevel>('MEDIUM');
  const [editAction, setEditAction] = useState('');

  const [images, setImages] = useState<UploadedImage[]>([]);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [gpsCoords, setGpsCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [gpsStatus, setGpsStatus] = useState<string | null>(null);
  const [gpsLoading, setGpsLoading] = useState(false);

  const [listening, setListening] = useState(false);
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);

  const [submittedRecord, setSubmittedRecord] = useState<ComplaintRecord | null>(null);
  const [copiedRef, setCopiedRef] = useState(false);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    getValues,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(FormSchema),
    defaultValues: {
      complaintText: '',
      language: 'Auto-detect',
      locality: '',
      streetName: '',
      landmark: '',
      contactName: '',
      contactPhone: '',
    },
  });

  const watchedText = watch('complaintText');
  const watchedLanguage = watch('language');
  const speechSupported = useMemo(() => Boolean(getSpeechRecognitionConstructor()), []);

  const potentialDuplicates = useMemo(() => {
    if (!analysis) return [];
    const effectiveLoc = isEditingResult ? editLocation : analysis.location;
    const effectiveCat = isEditingResult ? editCategory : analysis.issue_category;
    return findPotentialDuplicates(effectiveCat, effectiveLoc);
  }, [analysis, isEditingResult, editLocation, editCategory, findPotentialDuplicates]);

  const applyAnalysisToEditor = (res: AIAnalysisResult) => {
    setEditCategory(res.issue_category);
    setEditLocation(res.location || '');
    setEditDepartment(res.responsible_department);
    setEditUrgency(res.urgency);
    setEditAction(res.recommended_action);
  };

  const runAIAnalysis = async (values: FormValues) => {
    setAiError(null);
    setAnalyzing(true);
    try {
      const response = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          complaintText: values.complaintText,
          language: values.language,
          locality: values.locality,
          streetName: values.streetName,
          landmark: values.landmark,
          hasImages: images.length > 0,
        }),
      });

      const payload = await response.json().catch(() => ({}));
      if (!response.ok || !payload.analysis) {
        setAiError({
          message: payload.error || `AI service failed with HTTP ${response.status}.`,
          code: payload.code,
        });
        return;
      }

      const result = payload.analysis as AIAnalysisResult;
      setAnalysis(result);
      applyAnalysisToEditor(result);
      setIsEditingResult(false);
      setAnalysisMeta({
        model: payload.meta?.model || 'stack/qwen3-5-397b-1',
        latencyMs: payload.meta?.latencyMs,
        source: 'adaption-labs',
      });
      setStep('analysis');
    } catch (err) {
      setAiError({
        message: `Network error calling /api/analyze: ${(err as Error).message}`,
        code: 'NETWORK_ERROR',
      });
    } finally {
      setAnalyzing(false);
    }
  };

  const handleExplicitOfflinePreview = () => {
    const values = getValues();
    if (!values.complaintText || values.complaintText.trim().length < 5) return;
    const preview = buildExplicitOfflinePreview(values.complaintText, values.locality);
    setAnalysis(preview);
    applyAnalysisToEditor(preview);
    setIsEditingResult(false);
    setAnalysisMeta({
      model: 'offline-keyword-preview',
      source: 'offline-preview',
    });
    setAiError(null);
    setStep('analysis');
  };

  const toggleVoiceInput = () => {
    setVoiceError(null);
    if (listening && recognitionRef.current) {
      recognitionRef.current.stop();
      setListening(false);
      return;
    }

    const SpeechCtor = getSpeechRecognitionConstructor();
    if (!SpeechCtor) {
      setVoiceError('Speech recognition is not supported in this browser. Try Chrome or Edge, or type directly.');
      return;
    }

    const recognition = new SpeechCtor();
    recognition.lang = watchedLanguage === 'Tamil' ? 'ta-IN' : 'en-IN';
    recognition.continuous = false;
    recognition.interimResults = false;

    recognition.onresult = (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript;
      if (transcript) {
        const current = getValues('complaintText');
        setValue('complaintText', current ? `${current.trim()} ${transcript}` : transcript, {
          shouldValidate: true,
        });
      }
    };
    recognition.onerror = (event) => {
      setVoiceError(`Voice input error: ${event.error}. Please type your complaint instead.`);
      setListening(false);
    };
    recognition.onend = () => {
      setListening(false);
    };

    recognitionRef.current = recognition;
    setListening(true);
    recognition.start();
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    setUploadError(null);
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    if (images.length + files.length > 3) {
      setUploadError('You can attach at most 3 supporting photographs.');
      return;
    }

    for (const file of files) {
      if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
        setUploadError(`Unsupported file type (${file.name}). Please upload JPG, PNG, or WEBP images.`);
        return;
      }
      if (file.size > 2 * 1024 * 1024) {
        setUploadError(`File "${file.name}" exceeds the 2 MB limit.`);
        return;
      }

      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          setImages((prev) => [
            ...prev,
            {
              id: crypto.randomUUID(),
              image_url: reader.result as string,
              file_name: file.name,
              sizeBytes: file.size,
            },
          ]);
        }
      };
      reader.readAsDataURL(file);
    }
    e.target.value = '';
  };

  const requestGpsLocation = () => {
    if (!navigator.geolocation) {
      setGpsStatus('Geolocation is not supported by your browser.');
      return;
    }
    setGpsLoading(true);
    setGpsStatus(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setGpsCoords({
          lat: Number(pos.coords.latitude.toFixed(6)),
          lng: Number(pos.coords.longitude.toFixed(6)),
        });
        setGpsStatus('GPS coordinates captured with your permission.');
        setGpsLoading(false);
      },
      (err) => {
        setGpsStatus(
          err.code === err.PERMISSION_DENIED
            ? 'Location permission denied. You can select your Chennai locality manually above.'
            : 'Unable to retrieve GPS coordinates. Please select your locality manually.'
        );
        setGpsLoading(false);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const handleConfirmAndSubmit = async () => {
    if (!analysis) return;
    setSubmitting(true);

    const values = getValues();
    const finalCategory = isEditingResult ? editCategory : analysis.issue_category;
    const finalLocation = (isEditingResult ? editLocation : analysis.location || values.locality || '').trim() || null;
    const finalDepartment = isEditingResult
      ? editDepartment || resolveDepartmentForCategory(finalCategory)
      : analysis.responsible_department;
    const finalUrgency = isEditingResult ? editUrgency : analysis.urgency;
    const finalAction = isEditingResult ? editAction || DEPARTMENT_MAPPING[finalCategory].defaultAction : analysis.recommended_action;

    const aiSource =
      analysisMeta?.source === 'offline-preview'
        ? 'offline-preview'
        : isEditingResult
          ? 'manual-edited'
          : 'adaption-labs';

    try {
      const response = await fetch('/api/complaints', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          complaint_text: values.complaintText,
          language: values.language,
          issue_category: finalCategory,
          location: finalLocation,
          street_name: values.streetName || null,
          landmark: values.landmark || null,
          department: finalDepartment,
          urgency: finalUrgency,
          sentiment: analysis.sentiment,
          recommended_action: finalAction,
          confidence: analysis.confidence,
          model_reasoning: analysis.reasoning ?? null,
          latitude: gpsCoords?.lat ?? null,
          longitude: gpsCoords?.lng ?? null,
          contact_name: values.contactName || null,
          contact_phone: values.contactPhone || null,
          ai_source: aiSource,
          images: images.map((img) => ({ image_url: img.image_url, file_name: img.file_name })),
        }),
      });

      const payload = await response.json();
      if (response.ok && payload.complaint) {
        setAiError(null);
        const saved = payload.complaint as ComplaintRecord;
        addComplaint(saved);
        setSubmittedRecord(saved);
        setStep('success');
      } else {
        setAiError({ message: payload.error || 'Failed to register complaint.', code: payload.code });
      }
    } catch (err) {
      setAiError({ message: `Registration error: ${(err as Error).message}` });
    } finally {
      setSubmitting(false);
    }
  };

  const copyReferenceId = async () => {
    if (!submittedRecord) return;
    await navigator.clipboard.writeText(submittedRecord.reference_number).catch(() => {});
    setCopiedRef(true);
    setTimeout(() => setCopiedRef(false), 2000);
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6 pb-8">
      {/* Header + Stepper */}
      <div className="space-y-4">
        <div>
          <h1 className="text-2xl font-extrabold text-[#142B4A] sm:text-3xl">Report a Civic Complaint</h1>
          <p className="mt-1 text-sm text-slate-600">
            Submit issues in Tamil, English, or Tanglish. Review AI-extracted details before registering.
          </p>
        </div>

        <div className="grid grid-cols-3 gap-2 rounded-xl border border-slate-200 bg-white p-2 shadow-card">
          {[
            { id: 'form', label: '1. Describe Issue' },
            { id: 'analysis', label: '2. AI Analysis & Review' },
            { id: 'success', label: '3. Portal Receipt' },
          ].map((item) => {
            const active = step === item.id;
            return (
              <div
                key={item.id}
                className={`rounded-lg px-3 py-2 text-center text-xs font-semibold sm:text-sm ${
                  active ? 'bg-[#142B4A] text-white' : 'text-slate-500'
                }`}
              >
                {item.label}
              </div>
            );
          })}
        </div>
      </div>

      {/* STEP 1: SUBMISSION FORM */}
      {step === 'form' && (
        <form onSubmit={handleSubmit(runAIAnalysis)} className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Sample Civic Complaints (Click to Test)</CardTitle>
              <CardDescription>
                Try Tanglish or English civic reports to see Adaption Labs Qwen 3.5 397B extraction.
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-wrap gap-2">
              {SAMPLE_COMPLAINTS.map((sample) => (
                <button
                  key={sample.text}
                  type="button"
                  onClick={() => {
                    setValue('complaintText', sample.text, { shouldValidate: true });
                    setValue('language', sample.language);
                  }}
                  className="rounded-lg border border-slate-200 bg-[#F7F9FC] px-3 py-1.5 text-left text-xs font-medium text-[#142B4A] transition hover:border-[#1769AA] hover:bg-blue-50"
                >
                  “{sample.text}”
                </button>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Complaint Details</CardTitle>
              <CardDescription>Provide natural language details and supporting location or photo evidence.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-5">
              <div className="grid gap-4 sm:grid-cols-3">
                <div className="sm:col-span-2">
                  <div className="mb-1.5 flex items-center justify-between">
                    <label htmlFor="complaintText" className="text-sm font-semibold text-[#142B4A]">
                      Complaint Description <span className="text-red-600">*</span>
                    </label>
                    <button
                      type="button"
                      onClick={toggleVoiceInput}
                      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold transition ${
                        listening
                          ? 'bg-red-100 text-red-700 ring-2 ring-red-300'
                          : 'bg-blue-50 text-[#1769AA] hover:bg-blue-100'
                      }`}
                    >
                      {listening ? <MicOff className="h-3.5 w-3.5" /> : <Mic className="h-3.5 w-3.5" />}
                      {listening ? 'Stop Listening' : 'Voice Input'}
                    </button>
                  </div>
                  <Textarea
                    id="complaintText"
                    rows={4}
                    placeholder="e.g., Anna Nagar la road full ah potholes irukku..."
                    {...register('complaintText')}
                  />
                  <div className="mt-1 flex items-center justify-between text-xs text-slate-400">
                    <span>{errors.complaintText ? <span className="text-red-600">{errors.complaintText.message}</span> : 'Supports Tamil, English & Tanglish'}</span>
                    <span>{watchedText?.length || 0}/2500</span>
                  </div>
                  {!speechSupported && (
                    <p className="mt-1 text-xs text-amber-700">
                      Browser speech recognition is unavailable here; text input works normally.
                    </p>
                  )}
                  {voiceError && <p className="mt-1 text-xs text-red-600">{voiceError}</p>}
                </div>

                <div>
                  <label htmlFor="language" className="mb-1.5 block text-sm font-semibold text-[#142B4A]">
                    Language
                  </label>
                  <Select id="language" {...register('language')}>
                    {SUPPORTED_LANGUAGES.map((lang) => (
                      <option key={lang} value={lang}>
                        {lang}
                      </option>
                    ))}
                  </Select>
                  <p className="mt-1.5 text-xs text-slate-500">
                    Voice input uses <span className="font-mono">ta-IN</span> when Tamil is selected, else{' '}
                    <span className="font-mono">en-IN</span>.
                  </p>
                </div>
              </div>

              {/* Location & GPS */}
              <div className="grid gap-4 border-t border-slate-100 pt-5 sm:grid-cols-3">
                <div>
                  <label htmlFor="locality" className="mb-1.5 block text-sm font-semibold text-[#142B4A]">
                    Locality / Area
                  </label>
                  <Select id="locality" {...register('locality')}>
                    <option value="">Let AI detect from text (optional)</option>
                    {CHENNAI_LOCALITIES.map((loc) => (
                      <option key={loc.name} value={loc.name}>
                        {loc.name} ({loc.zone})
                      </option>
                    ))}
                  </Select>
                </div>
                <div>
                  <label htmlFor="streetName" className="mb-1.5 block text-sm font-semibold text-[#142B4A]">
                    Street Name
                  </label>
                  <Input id="streetName" placeholder="e.g., 2nd Avenue" {...register('streetName')} />
                </div>
                <div>
                  <label htmlFor="landmark" className="mb-1.5 block text-sm font-semibold text-[#142B4A]">
                    Landmark
                  </label>
                  <Input id="landmark" placeholder="e.g., Near Roundtana" {...register('landmark')} />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-[#F7F9FC] p-3.5">
                <div className="flex items-center gap-2.5 text-xs text-slate-600">
                  <MapPin className="h-4 w-4 text-[#1769AA]" />
                  <div>
                    <p className="font-semibold text-[#142B4A]">Precise GPS Location (Optional)</p>
                    <p>
                      {gpsCoords
                        ? `Captured: ${gpsCoords.lat}, ${gpsCoords.lng}`
                        : gpsStatus || 'Share browser GPS only with your permission.'}
                    </p>
                  </div>
                </div>
                <Button type="button" variant="outline" size="sm" onClick={requestGpsLocation} disabled={gpsLoading}>
                  {gpsLoading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Navigation className="h-3.5 w-3.5" />}
                  {gpsCoords ? 'Update GPS' : 'Use Current GPS'}
                </Button>
              </div>

              {/* Photo Upload */}
              <div className="space-y-2 border-t border-slate-100 pt-5">
                <div className="flex items-center justify-between">
                  <label className="text-sm font-semibold text-[#142B4A]">
                    Supporting Photographs (Optional, max 3 · JPG/PNG/WEBP ≤ 2 MB)
                  </label>
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-[#142B4A] hover:bg-slate-50">
                    <ImagePlus className="h-3.5 w-3.5 text-[#1769AA]" />
                    Attach Photos
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      multiple
                      onChange={handleImageUpload}
                      className="hidden"
                    />
                  </label>
                </div>

                {uploadError && <p className="text-xs font-medium text-red-600">{uploadError}</p>}

                {images.length > 0 && (
                  <div className="grid grid-cols-2 gap-3 pt-1 sm:grid-cols-3">
                    {images.map((img) => (
                      <div key={img.id} className="group relative overflow-hidden rounded-lg border border-slate-200">
                        <img src={img.image_url} alt={img.file_name} className="h-28 w-full object-cover" />
                        <div className="flex items-center justify-between bg-white px-2 py-1 text-[11px] text-slate-600">
                          <span className="truncate">{img.file_name}</span>
                          <button
                            type="button"
                            aria-label={`Remove ${img.file_name}`}
                            onClick={() => setImages((prev) => prev.filter((item) => item.id !== img.id))}
                            className="text-red-600 hover:text-red-700"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Optional Contact Info */}
              <div className="grid gap-4 border-t border-slate-100 pt-5 sm:grid-cols-2">
                <div>
                  <label htmlFor="contactName" className="mb-1.5 block text-sm font-semibold text-[#142B4A]">
                    Your Name (Optional)
                  </label>
                  <Input id="contactName" placeholder="Citizen name" {...register('contactName')} />
                </div>
                <div>
                  <label htmlFor="contactPhone" className="mb-1.5 block text-sm font-semibold text-[#142B4A]">
                    Phone / Email (Optional)
                  </label>
                  <Input id="contactPhone" placeholder="For reference follow-up" {...register('contactPhone')} />
                </div>
              </div>
            </CardContent>
          </Card>

          {aiError && (
            <Alert variant="error" className="space-y-3">
              <div className="flex items-start gap-2.5">
                <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" />
                <div className="space-y-1">
                  <p className="font-bold">AI Analysis Unavailable ({aiError.code || 'ERROR'})</p>
                  <p>{aiError.message}</p>
                </div>
              </div>
              <div className="flex flex-wrap gap-2 pt-1">
                <Button type="submit" variant="outline" size="sm" disabled={analyzing}>
                  <RefreshCw className="h-3.5 w-3.5" />
                  Retry Adaption Labs AI
                </Button>
                <Button type="button" variant="secondary" size="sm" onClick={handleExplicitOfflinePreview}>
                  Test UI With Offline Keyword Preview
                </Button>
              </div>
            </Alert>
          )}

          <div className="flex justify-end">
            <Button type="submit" size="lg" variant="default" disabled={analyzing} className="w-full sm:w-auto">
              {analyzing ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Analyzing with Adaption Labs Qwen 3.5...
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4 text-[#F2A900]" />
                  ANALYZE COMPLAINT WITH AI
                </>
              )}
            </Button>
          </div>
        </form>
      )}

      {/* STEP 2: AI ANALYSIS RESULT SCREEN */}
      {step === 'analysis' && analysis && (
        <div className="space-y-6">
          <Card className="border-t-4 border-t-[#1769AA]">
            <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant={analysisMeta?.source === 'offline-preview' ? 'amber' : 'blue'}>
                    <Cpu className="h-3 w-3" />
                    {analysisMeta?.source === 'offline-preview'
                      ? 'Offline Keyword Preview (Not Live AI)'
                      : `AI Analyzed · ${analysisMeta?.model}`}
                  </Badge>
                  {analysisMeta?.latencyMs && (
                    <span className="font-mono text-xs text-slate-500">{analysisMeta.latencyMs} ms</span>
                  )}
                </div>
                <CardTitle className="mt-2">Extracted Civic Intelligence</CardTitle>
                <CardDescription>
                  Review the extracted category, location, department, and urgency before registering.
                </CardDescription>
              </div>
              <PriorityBadge urgency={isEditingResult ? editUrgency : analysis.urgency} />
            </CardHeader>

            <CardContent className="space-y-5">
              {(analysis.confidence < 0.7 || analysis.missing_information.length > 0) && (
                <Alert variant="warning" className="flex items-start gap-2.5">
                  <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" />
                  <div className="space-y-1">
                    <p className="font-bold">Human Review Recommended</p>
                    {analysis.confidence < 0.7 && (
                      <p>Confidence score is below 70% ({Math.round(analysis.confidence * 100)}%). Please verify the fields below.</p>
                    )}
                    {analysis.missing_information.length > 0 && (
                      <p>
                        Missing information detected:{' '}
                        <span className="font-mono font-semibold">{analysis.missing_information.join(', ')}</span>. Click
                        “Edit Complaint” to add the missing locality or details.
                      </p>
                    )}
                  </div>
                </Alert>
              )}

              {potentialDuplicates.length > 0 && (
                <Alert variant="info" className="flex items-start gap-2.5">
                  <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-[#1769AA]" />
                  <div>
                    <p className="font-bold">Potential Similar Open Reports Detected ({potentialDuplicates.length})</p>
                    <p className="mt-0.5 text-xs">
                      Existing open report(s) in {isEditingResult ? editLocation : analysis.location}:{' '}
                      {potentialDuplicates.slice(0, 3).map((d) => d.reference_number).join(', ')}. You may still submit
                      your report for independent evidence tracking.
                    </p>
                  </div>
                </Alert>
              )}

              {!isEditingResult ? (
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="rounded-xl border border-slate-200 bg-[#F7F9FC] p-4">
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">AI Detected Issue</p>
                    <p className="mt-1 text-base font-bold text-[#142B4A]">
                      {formatCategoryLabel(analysis.issue_category)}
                    </p>
                    <p className="font-mono text-xs text-slate-500">{analysis.issue_category}</p>
                  </div>

                  <div className="rounded-xl border border-slate-200 bg-[#F7F9FC] p-4">
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Extracted Location</p>
                    <p className="mt-1 text-base font-bold text-[#142B4A]">
                      {analysis.location || <span className="text-amber-700">Not specified (please edit)</span>}
                    </p>
                  </div>

                  <div className="rounded-xl border border-slate-200 bg-[#F7F9FC] p-4">
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Recommended Department
                    </p>
                    <p className="mt-1 text-base font-bold text-[#1769AA]">{analysis.responsible_department}</p>
                  </div>

                  <div className="rounded-xl border border-slate-200 bg-[#F7F9FC] p-4">
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Confidence &amp; Sentiment
                    </p>
                    <div className="mt-2 flex items-center gap-3">
                      <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-slate-200">
                        <div
                          className="h-full rounded-full bg-[#1769AA]"
                          style={{ width: `${Math.round(analysis.confidence * 100)}%` }}
                        />
                      </div>
                      <span className="font-mono text-sm font-bold text-[#142B4A]">
                        {Math.round(analysis.confidence * 100)}%
                      </span>
                    </div>
                    <p className="mt-1.5 text-xs text-slate-600">
                      Sentiment: <span className="font-semibold">{analysis.sentiment}</span>
                    </p>
                  </div>

                  <div className="rounded-xl border border-slate-200 bg-[#F7F9FC] p-4 sm:col-span-2">
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Recommended Resolution Action
                    </p>
                    <p className="mt-1 text-sm font-semibold text-slate-800">{analysis.recommended_action}</p>
                    {analysis.reasoning && (
                      <p className="mt-2 border-t border-slate-200 pt-2 text-xs text-slate-600">
                        <span className="font-semibold text-[#142B4A]">Model Rationale:</span> {analysis.reasoning}
                      </p>
                    )}
                  </div>
                </div>
              ) : (
                <div className="grid gap-4 rounded-xl border border-blue-200 bg-blue-50/40 p-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-[#142B4A]">Issue Category</label>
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
                    <label className="mb-1 block text-xs font-semibold text-[#142B4A]">Chennai Locality</label>
                    <Input
                      value={editLocation}
                      onChange={(e) => setEditLocation(e.target.value)}
                      placeholder="e.g., Anna Nagar"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-semibold text-[#142B4A]">Department</label>
                    <Input value={editDepartment} onChange={(e) => setEditDepartment(e.target.value)} />
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-semibold text-[#142B4A]">Urgency Level</label>
                    <Select value={editUrgency} onChange={(e) => setEditUrgency(e.target.value as UrgencyLevel)}>
                      {URGENCY_LEVELS.map((u) => (
                        <option key={u} value={u}>
                          {u}
                        </option>
                      ))}
                    </Select>
                  </div>

                  <div className="sm:col-span-2">
                    <label className="mb-1 block text-xs font-semibold text-[#142B4A]">Recommended Action</label>
                    <Input value={editAction} onChange={(e) => setEditAction(e.target.value)} />
                  </div>
                </div>
              )}

              {images.length > 0 && (
                <div className="space-y-2">
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Uploaded Evidence ({images.length})
                  </p>
                  <div className="flex flex-wrap gap-3">
                    {images.map((img) => (
                      <img
                        key={img.id}
                        src={img.image_url}
                        alt={img.file_name}
                        className="h-20 w-28 rounded-lg border border-slate-200 object-cover"
                      />
                    ))}
                  </div>
                </div>
              )}

              {aiError && (
                <Alert variant="error" className="text-xs">
                  <p className="font-bold">Submission Error ({aiError.code || 'ERROR'})</p>
                  <p className="mt-0.5">{aiError.message}</p>
                </Alert>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-4">
                <div className="flex flex-wrap gap-2">
                  <Button type="button" variant="outline" onClick={() => setStep('form')}>
                    Back to Form
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setIsEditingResult((prev) => !prev)}
                  >
                    <Edit3 className="h-4 w-4" />
                    {isEditingResult ? 'Done Editing' : 'Edit Complaint'}
                  </Button>
                </div>

                <Button type="button" variant="default" size="lg" onClick={handleConfirmAndSubmit} disabled={submitting}>
                  {submitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Registering...
                    </>
                  ) : (
                    <>
                      <Send className="h-4 w-4" />
                      Confirm and Submit
                    </>
                  )}
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* STEP 3: SUCCESS SCREEN */}
      {step === 'success' && submittedRecord && (
        <Card className="border-t-4 border-t-emerald-600">
          <CardHeader className="text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
              <CheckCircle2 className="h-7 w-7" />
            </div>
            <CardTitle className="mt-3 text-2xl">Complaint Registered on Civic Portal</CardTitle>
            <CardDescription>
              Your grievance has been recorded and queued for administrative review.
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-6">
            <div className="flex flex-col items-center justify-center gap-2 rounded-xl border border-slate-200 bg-[#F7F9FC] p-5">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Reference Tracking Number
              </span>
              <div className="flex items-center gap-2">
                <span className="font-mono text-2xl font-extrabold tracking-tight text-[#142B4A]">
                  {submittedRecord.reference_number}
                </span>
                <Button type="button" variant="outline" size="sm" onClick={copyReferenceId}>
                  <Copy className="h-3.5 w-3.5" />
                  {copiedRef ? 'Copied' : 'Copy'}
                </Button>
              </div>
              <p className="text-xs text-slate-500">
                Submitted: {formatDateTime(submittedRecord.created_at)} · Storage:{' '}
                {storageMode === 'supabase' ? 'Supabase PostgreSQL' : 'Browser Session Demo Storage'}
              </p>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-lg border border-slate-200 p-3.5 text-sm">
                <span className="text-xs text-slate-500">Recommended Department</span>
                <p className="mt-0.5 font-bold text-[#1769AA]">{submittedRecord.department}</p>
              </div>
              <div className="rounded-lg border border-slate-200 p-3.5 text-sm">
                <span className="text-xs text-slate-500">Priority &amp; Category</span>
                <div className="mt-1 flex items-center gap-2">
                  <PriorityBadge urgency={submittedRecord.urgency} />
                  <span className="font-semibold text-[#142B4A]">
                    {formatCategoryLabel(submittedRecord.issue_category)}
                  </span>
                </div>
              </div>
            </div>

            <Alert variant="warning">
              <p className="font-bold">Portal Registration vs Official Government Submission</p>
              <p className="mt-1 text-xs leading-relaxed">
                This reference ID confirms registration on the experimental <strong>Chennai Civic Intelligence</strong>{' '}
                portal. It has <strong>not</strong> been officially filed with Greater Chennai Corporation (GCC) or
                CMWSSB unless an authorized government API integration is enabled.
              </p>
            </Alert>

            <div className="flex flex-wrap justify-center gap-3">
              <Link to={`/track/${encodeURIComponent(submittedRecord.reference_number)}`}>
                <Button variant="default" size="lg">
                  Track This Complaint
                </Button>
              </Link>
              <Button
                type="button"
                variant="outline"
                size="lg"
                onClick={() => {
                  setStep('form');
                  setAnalysis(null);
                  setSubmittedRecord(null);
                  setImages([]);
                }}
              >
                Report Another Issue
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
