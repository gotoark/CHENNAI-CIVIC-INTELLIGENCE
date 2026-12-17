import { Link } from 'react-router-dom';
import { Cpu, Database, Globe2, Layers, Server, ShieldAlert, Sparkles } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';

export function AboutPage() {
  return (
    <div className="mx-auto max-w-5xl space-y-8 pb-8">
      <div className="space-y-2">
        <h1 className="text-2xl font-extrabold text-[#142B4A] sm:text-3xl">About Chennai Civic Intelligence</h1>
        <p className="max-w-3xl text-sm leading-relaxed text-slate-600 sm:text-base">
          An experimental AI-powered civic-tech platform demonstrating how multilingual natural language understanding
          and structured municipal triage can modernize citizen grievance reporting in Chennai.
        </p>
      </div>

      <Alert variant="warning" className="flex items-start gap-3">
        <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" />
        <div className="text-xs leading-relaxed sm:text-sm">
          <p className="font-bold">Experimental Civic-Tech Disclaimer</p>
          <p className="mt-1">
            Chennai Civic Intelligence is an independent experimental AI demonstration project and is{' '}
            <strong>not</strong> an officially affiliated Greater Chennai Corporation (GCC) or Tamil Nadu Government
            portal. Complaints registered here are stored for demonstration and analytics unless connected to an
            authorized municipal integration.
          </p>
        </div>
      </Alert>

      <div className="grid gap-5 md:grid-cols-2">
        {[
          {
            icon: Database,
            title: 'Adaptive Data',
            subtitle: 'Custom Chennai Civic Complaint Dataset',
            body: 'Built around real-world Chennai civic scenarios—monsoon waterlogging in Velachery, road potholes in Anna Nagar, streetlight outages in T. Nagar, and CMWSSB supply disruptions—across Tamil, English, and Tanglish phrasings.',
          },
          {
            icon: Sparkles,
            title: 'Adaptive Intelligence',
            subtitle: 'Self-Improving Civic Inference Stack',
            body: 'Combines domain-specific schema constraints, verified department mapping, low-confidence human review triggers, and administrator feedback loops so incorrect AI predictions can be corrected and audited.',
          },
          {
            icon: Cpu,
            title: 'Adaption Labs & Qwen 3.5 397B',
            subtitle: 'Deployed Model: stack/qwen3-5-397b-1',
            body: 'Serverless inference calls Adaption Labs Responses API securely from Vercel Functions using server-side ADAPTION_API_KEY credentials, extracting category, locality, urgency, sentiment, recommended action, and missing info.',
          },
          {
            icon: Server,
            title: 'React, TypeScript & Vercel Architecture',
            subtitle: 'Production-Ready Serverless Stack',
            body: 'Built with React 18, TypeScript, Tailwind CSS, Recharts, Leaflet + OpenStreetMap, React Hook Form + Zod, Vercel Serverless Functions (/api/*), and optional Supabase PostgreSQL persistence.',
          },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <Card key={item.title}>
              <CardHeader>
                <div className="flex items-center gap-2 text-[#1769AA]">
                  <Icon className="h-5 w-5" />
                  <span className="text-xs font-bold uppercase tracking-wider">{item.subtitle}</span>
                </div>
                <CardTitle>{item.title}</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm leading-relaxed text-slate-600">{item.body}</p>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center gap-2 text-[#1769AA]">
            <Layers className="h-5 w-5" />
            <span className="text-xs font-bold uppercase tracking-wider">End-to-End Architecture</span>
          </div>
          <CardTitle>How Requests Flow Securely</CardTitle>
          <CardDescription>Zero API keys or database service credentials are exposed in browser bundles.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-3 text-xs sm:grid-cols-4">
          {[
            { step: '1. Browser UI', detail: 'React + TypeScript captures text, voice, GPS, and photo evidence.' },
            { step: '2. /api/analyze', detail: 'Vercel Function validates input and calls Adaption Labs with Bearer key.' },
            { step: '3. Citizen Verify', detail: 'User inspects confidence, edits missing locality, and confirms.' },
            { step: '4. /api/complaints', detail: 'Persists verified records to Supabase PostgreSQL or session store.' },
          ].map((node) => (
            <div key={node.step} className="rounded-xl border border-slate-200 bg-[#F7F9FC] p-3.5">
              <p className="font-bold text-[#142B4A]">{node.step}</p>
              <p className="mt-1 leading-relaxed text-slate-600">{node.detail}</p>
            </div>
          ))}
        </CardContent>
      </Card>

      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-[#142B4A] p-6 text-white">
        <div className="space-y-1">
          <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#F2A900]">
            <Globe2 className="h-4 w-4" /> Try the End-to-End AI Demo
          </p>
          <h2 className="text-lg font-bold">Ready to test Tanglish or Tamil complaint triage?</h2>
        </div>
        <div className="flex gap-3">
          <Link to="/report">
            <Button variant="saffron">Report a Complaint</Button>
          </Link>
          <Link to="/dashboard">
            <Button variant="outline" className="border-white/30 bg-transparent text-white hover:bg-white/10">
              Open Dashboard
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
