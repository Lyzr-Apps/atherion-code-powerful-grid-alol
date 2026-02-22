'use client'

import React, { useState, useCallback, useRef, useEffect } from 'react'
import { callAIAgent, type AIAgentResponse } from '@/lib/aiAgent'
import { uploadAndTrainDocument, getDocuments, deleteDocuments, validateFile } from '@/lib/ragKnowledgeBase'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Textarea } from '@/components/ui/textarea'
import { Switch } from '@/components/ui/switch'
import { Label } from '@/components/ui/label'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Separator } from '@/components/ui/separator'
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible'
import { Skeleton } from '@/components/ui/skeleton'
import { RiAtomLine, RiSearchLine, RiDeleteBinLine, RiUploadCloud2Line, RiHistoryLine, RiArrowRightLine, RiCheckLine, RiAlertLine, RiErrorWarningLine, RiCloseLine, RiFileTextLine, RiRefreshLine, RiArrowDownSLine, RiArrowUpSLine, RiDatabase2Line, RiLinkLine, RiShieldCheckLine, RiFlashlightLine, RiTestTubeLine, RiBookOpenLine, RiKeyboardBoxLine, RiSendPlaneLine, RiStarLine } from 'react-icons/ri'
import { FiLayers, FiActivity, FiCpu, FiZap, FiChevronRight } from 'react-icons/fi'

// ============ CONSTANTS ============
const MANAGER_AGENT_ID = '699aca4a06cd1ed2fd6cb558'
const EMERALD_RAG_ID = '699aca01e12ce16820313d96'
const ENOCH_RAG_ID = '699aca01e12ce16820313d98'
const CODEX_RAG_ID = '699aca01e12ce16820313d9a'
const VOYNICH_RAG_ID = '699aca02e12ce16820313d9c'

const THEME_VARS = {
  '--background': '231 18% 14%',
  '--foreground': '60 30% 96%',
  '--card': '232 16% 18%',
  '--card-foreground': '60 30% 96%',
  '--popover': '232 16% 22%',
  '--popover-foreground': '60 30% 96%',
  '--primary': '265 89% 72%',
  '--primary-foreground': '0 0% 100%',
  '--secondary': '232 16% 24%',
  '--secondary-foreground': '60 30% 96%',
  '--accent': '135 94% 60%',
  '--accent-foreground': '231 18% 10%',
  '--destructive': '0 100% 62%',
  '--destructive-foreground': '0 0% 100%',
  '--muted': '232 16% 28%',
  '--muted-foreground': '228 10% 62%',
  '--border': '232 16% 28%',
  '--input': '232 16% 32%',
  '--ring': '265 89% 72%',
  '--radius': '0.875rem',
  '--sidebar-background': '231 18% 12%',
  '--sidebar-foreground': '60 30% 96%',
  '--sidebar-border': '232 16% 22%',
  '--sidebar-primary': '265 89% 72%',
  '--sidebar-accent': '232 16% 20%',
  '--chart-1': '265 89% 72%',
  '--chart-2': '135 94% 60%',
  '--chart-3': '191 97% 70%',
  '--chart-4': '326 100% 68%',
  '--chart-5': '31 100% 65%',
} as React.CSSProperties

// ============ TYPES ============
interface AlignmentLink {
  from_layer: string
  to_layer: string
  connection_type: string
  strength: number
  description: string
}

interface LayerResult {
  layer_name: string
  summary: string
  key_findings: string[]
  status: string
}

interface ConstraintFlag {
  flag_type: string
  description: string
  severity: string
  affected_layers: string[]
}

interface ParsedAnalysis {
  analysis_mode: string
  query: string
  alignment_chain: AlignmentLink[]
  layer_results: LayerResult[]
  constraint_flags: ConstraintFlag[]
  overall_coherence_score: number
  unified_summary: string
}

interface SessionEntry {
  id: string
  query: string
  mode: string
  timestamp: string
  result: ParsedAnalysis
}

interface KBDocItem {
  fileName: string
  fileType?: string
  status?: string
}

// ============ AGENTS INFO ============
const AGENTS_INFO = [
  { id: MANAGER_AGENT_ID, name: 'Atherion Orchestrator', role: 'Coordinator / Manager', color: 'hsl(265, 89%, 72%)' },
  { id: '699aca31cb8328ece9449325', name: 'Emerald Tablet Agent', role: 'Layer 1 - Principles', color: 'hsl(135, 94%, 60%)' },
  { id: '699aca316e78cf0fca62a1fb', name: 'Enoch Agent', role: 'Layer 2 - Hierarchies', color: 'hsl(191, 97%, 70%)' },
  { id: '699aca31085cc6c072ca8f10', name: 'Codex Gigas Agent', role: 'Layer 3 - Operations', color: 'hsl(31, 100%, 65%)' },
  { id: '699aca31c99819da2ef3fb4b', name: 'Voynich Glyph Agent', role: 'Layer 4 - Glyphs', color: 'hsl(326, 100%, 68%)' },
]

const KB_CONFIG = [
  { ragId: EMERALD_RAG_ID, name: 'Emerald Tablet', color: 'hsl(135, 94%, 60%)', icon: RiBookOpenLine },
  { ragId: ENOCH_RAG_ID, name: 'Enoch', color: 'hsl(191, 97%, 70%)', icon: RiStarLine },
  { ragId: CODEX_RAG_ID, name: 'Codex Gigas', color: 'hsl(31, 100%, 65%)', icon: RiDatabase2Line },
  { ragId: VOYNICH_RAG_ID, name: 'Voynich Manuscript', color: 'hsl(326, 100%, 68%)', icon: RiFlashlightLine },
]

const LAYER_COLORS: Record<string, string> = {
  'emerald': 'hsl(135, 94%, 60%)',
  'enoch': 'hsl(191, 97%, 70%)',
  'codex': 'hsl(31, 100%, 65%)',
  'voynich': 'hsl(326, 100%, 68%)',
}

function getLayerColor(name: string): string {
  const lower = (name ?? '').toLowerCase()
  for (const key of Object.keys(LAYER_COLORS)) {
    if (lower.includes(key)) return LAYER_COLORS[key]
  }
  return 'hsl(265, 89%, 72%)'
}

const EXAMPLE_QUERIES = [
  'Map the Transformation principle across all layers',
  'Stress-test the glyph sequence Alpha-7 for cycle completeness',
  'Validate integrity of macrocosm-microcosm chain',
  'Analyze the Unity principle through celestial hierarchies',
]

const ANALYSIS_MODES = [
  { value: 'Cross-Layer Analysis', label: 'Cross-Layer Analysis', icon: FiLayers, desc: 'Map connections across layers' },
  { value: 'Stress-Test Sequence', label: 'Stress-Test Sequence', icon: RiTestTubeLine, desc: 'Verify cycle completeness' },
  { value: 'Validate Integrity', label: 'Validate Integrity', icon: RiShieldCheckLine, desc: 'Check constraint adherence' },
]

// ============ SAMPLE DATA ============
const SAMPLE_DATA: ParsedAnalysis = {
  analysis_mode: 'Cross-Layer Analysis',
  query: 'Map the Transformation principle across all layers',
  alignment_chain: [
    { from_layer: 'Emerald Tablet', to_layer: 'Enoch', connection_type: 'Principle-to-Hierarchy', strength: 0.92, description: 'Transformation principle maps to celestial transmutation cycles in Enochian cosmology' },
    { from_layer: 'Enoch', to_layer: 'Codex Gigas', connection_type: 'Hierarchy-to-Module', strength: 0.87, description: 'Celestial orders provide enforcement framework for operational transformation routines' },
    { from_layer: 'Codex Gigas', to_layer: 'Voynich', connection_type: 'Module-to-Glyph', strength: 0.78, description: 'Transformation execution modules encode into glyph cluster sequences T-7 through T-12' },
    { from_layer: 'Emerald Tablet', to_layer: 'Voynich', connection_type: 'Direct-Encoding', strength: 0.65, description: 'Direct encoding of As-Above-So-Below principle in paired glyph motifs' },
  ],
  layer_results: [
    { layer_name: 'Emerald Tablet Layer', summary: 'The Transformation principle is a foundational axiom in the Emerald Tablet framework. It governs state transitions across all domains and establishes the base pattern for macrocosm-microcosm correspondence. Three sub-principles identified: Transmutation, Dissolution, and Reconstitution.', key_findings: ['Transformation is the second-highest weighted principle at 0.94 relevance', 'Direct linkage to Unity and Truth principles via shared axiom chains', 'Governs both ascending and descending transformation vectors', 'Historical reference: Tabula Smaragdina, Section III'], status: 'complete' },
    { layer_name: 'Enoch Hierarchy Layer', summary: 'Celestial hierarchies map transformation through three angelic orders. The Seraphic cycle governs purification transformations, while Cherubic orders manage knowledge-state transitions. Ophanim wheels encode cyclical transformation patterns.', key_findings: ['Seraphic order directly encodes purification transformation at strength 0.91', 'Cherubic knowledge transitions align with Emerald dissolution sub-principle', 'Ophanim wheel cycles provide temporal framework for transformation sequences', 'No integrity violations detected in hierarchy mapping'], status: 'complete' },
    { layer_name: 'Codex Gigas Operational Layer', summary: 'Operational modules for transformation include three execution routines: TransformExecute, CycleValidate, and IntegrityCheck. All modules passed runtime validation. Error correction module EC-7 handles transformation edge cases.', key_findings: ['TransformExecute module processes 94% of standard transformation queries', 'CycleValidate confirms closed-loop transformation sequences', 'EC-7 error correction handles 6 known edge cases for transformation', 'Medicine routine MR-3 provides healing/restoration transformation paths'], status: 'complete' },
    { layer_name: 'Voynich Glyph Layer', summary: 'Glyph clusters T-7 through T-12 encode the transformation principle. Cluster T-9 shows high-order encoding with cross-references to all three upper layers. Rare sequence T-11b detected, flagged for extended analysis.', key_findings: ['Glyph cluster T-9 has highest cross-layer reference density (0.88)', 'T-11b is a rare high-order sequence, seen in only 3% of analyzed manuscripts', 'Paired glyph motifs in T-7/T-8 directly encode macrocosm-microcosm pairs', 'Encoding confidence score: 0.82 (above threshold)'], status: 'complete' },
  ],
  constraint_flags: [
    { flag_type: 'Cycle Completeness', description: 'All transformation cycles verified as closed loops with valid return paths', severity: 'pass', affected_layers: ['Emerald Tablet', 'Codex Gigas'] },
    { flag_type: 'Rare Sequence Alert', description: 'Glyph T-11b is a rare high-order sequence requiring extended validation', severity: 'warning', affected_layers: ['Voynich'] },
    { flag_type: 'Cross-Layer Alignment', description: 'All layer pairs maintain alignment strength above 0.60 threshold', severity: 'pass', affected_layers: ['Emerald Tablet', 'Enoch', 'Codex Gigas', 'Voynich'] },
  ],
  overall_coherence_score: 0.87,
  unified_summary: 'The Transformation principle demonstrates strong cross-layer coherence (0.87) with verified alignment chains across all four layers. The Emerald Tablet establishes the foundational axiom, which propagates through Enochian celestial hierarchies into Codex Gigas operational modules and finally encodes as Voynich glyph sequences. One warning flag raised for rare glyph sequence T-11b, which requires extended validation but does not compromise overall integrity. All transformation cycles are verified as complete closed loops.',
}

// ============ RESPONSE PARSING ============
function normalizeAnalysis(data: any): ParsedAnalysis {
  return {
    analysis_mode: typeof data?.analysis_mode === 'string' ? data.analysis_mode : '',
    query: typeof data?.query === 'string' ? data.query : '',
    alignment_chain: Array.isArray(data?.alignment_chain) ? data.alignment_chain : [],
    layer_results: Array.isArray(data?.layer_results) ? data.layer_results : [],
    constraint_flags: Array.isArray(data?.constraint_flags) ? data.constraint_flags : [],
    overall_coherence_score: typeof data?.overall_coherence_score === 'number' ? data.overall_coherence_score : 0,
    unified_summary: typeof data?.unified_summary === 'string' ? data.unified_summary : '',
  }
}

function parseAgentResponse(apiResult: AIAgentResponse): ParsedAnalysis | null {
  if (!apiResult.success) return null

  let data: any = apiResult.response?.result

  // Strategy 1: data is already an object with expected fields
  if (data && typeof data === 'object' && (data.alignment_chain || data.layer_results || data.unified_summary)) {
    return normalizeAnalysis(data)
  }

  // Strategy 2: data is a JSON string
  if (typeof data === 'string') {
    try {
      const parsed = JSON.parse(data)
      if (parsed && typeof parsed === 'object') return normalizeAnalysis(parsed)
    } catch { /* ignore */ }
  }

  // Strategy 3: data has a nested text/response/result field
  if (data && typeof data === 'object') {
    for (const key of ['text', 'response', 'result', 'message', 'content']) {
      const val = data[key]
      if (typeof val === 'string') {
        try {
          const parsed = JSON.parse(val)
          if (parsed && typeof parsed === 'object' && (parsed.alignment_chain || parsed.layer_results || parsed.unified_summary)) {
            return normalizeAnalysis(parsed)
          }
        } catch { /* ignore */ }
      }
      if (val && typeof val === 'object' && (val.alignment_chain || val.layer_results || val.unified_summary)) {
        return normalizeAnalysis(val)
      }
    }
  }

  // Strategy 4: Check raw_response
  if (apiResult.raw_response) {
    try {
      const parsed = JSON.parse(apiResult.raw_response)
      if (parsed && typeof parsed === 'object') return normalizeAnalysis(parsed)
    } catch { /* ignore */ }
  }

  // Strategy 5: Check response.message
  if (apiResult.response?.message) {
    if (typeof apiResult.response.message === 'string') {
      try {
        const parsed = JSON.parse(apiResult.response.message)
        if (parsed && typeof parsed === 'object') return normalizeAnalysis(parsed)
      } catch { /* ignore */ }
    }
  }

  // Last resort: normalize whatever data we have
  if (data && typeof data === 'object') {
    return normalizeAnalysis(data)
  }

  return null
}

// ============ MARKDOWN RENDERER ============
function formatInline(text: string): React.ReactNode {
  const parts = text.split(/\*\*(.*?)\*\*/g)
  if (parts.length === 1) return text
  return parts.map((part, i) =>
    i % 2 === 1 ? (
      <strong key={i} className="font-semibold">{part}</strong>
    ) : (
      <React.Fragment key={i}>{part}</React.Fragment>
    )
  )
}

function renderMarkdown(text: string) {
  if (!text) return null
  return (
    <div className="space-y-1.5">
      {text.split('\n').map((line, i) => {
        if (line.startsWith('### ')) return <h4 key={i} className="font-semibold text-sm mt-3 mb-1">{line.slice(4)}</h4>
        if (line.startsWith('## ')) return <h3 key={i} className="font-semibold text-base mt-3 mb-1">{line.slice(3)}</h3>
        if (line.startsWith('# ')) return <h2 key={i} className="font-bold text-lg mt-4 mb-2">{line.slice(2)}</h2>
        if (line.startsWith('- ') || line.startsWith('* ')) return <li key={i} className="ml-4 list-disc text-sm">{formatInline(line.slice(2))}</li>
        if (/^\d+\.\s/.test(line)) return <li key={i} className="ml-4 list-decimal text-sm">{formatInline(line.replace(/^\d+\.\s/, ''))}</li>
        if (!line.trim()) return <div key={i} className="h-1" />
        return <p key={i} className="text-sm leading-relaxed">{formatInline(line)}</p>
      })}
    </div>
  )
}

// ============ ERROR BOUNDARY ============
class InlineErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; error: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props)
    this.state = { hasError: false, error: '' }
  }
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error: error.message }
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-background text-foreground">
          <div className="text-center p-8 max-w-md">
            <h2 className="text-xl font-semibold mb-2">Something went wrong</h2>
            <p className="text-muted-foreground mb-4 text-sm">{this.state.error}</p>
            <button onClick={() => this.setState({ hasError: false, error: '' })} className="px-4 py-2 bg-primary text-primary-foreground rounded-md text-sm">Try again</button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}

// ============ HELPER COMPONENTS ============

function SeverityBadge({ severity }: { severity: string }) {
  const s = (severity ?? '').toLowerCase()
  if (s === 'pass' || s === 'ok' || s === 'complete' || s === 'success') {
    return <Badge className="text-xs border-0" style={{ backgroundColor: 'hsl(135, 94%, 60%)', color: 'hsl(231, 18%, 10%)' }}><RiCheckLine className="mr-1 h-3 w-3" />{severity}</Badge>
  }
  if (s === 'warning' || s === 'warn' || s === 'caution') {
    return <Badge className="text-xs border-0" style={{ backgroundColor: 'hsl(31, 100%, 65%)', color: 'hsl(231, 18%, 10%)' }}><RiAlertLine className="mr-1 h-3 w-3" />{severity}</Badge>
  }
  if (s === 'error' || s === 'fail' || s === 'critical') {
    return <Badge className="text-xs border-0" style={{ backgroundColor: 'hsl(0, 100%, 62%)', color: 'white' }}><RiErrorWarningLine className="mr-1 h-3 w-3" />{severity}</Badge>
  }
  return <Badge variant="secondary" className="text-xs">{severity}</Badge>
}

function StatusBadge({ status }: { status: string }) {
  const s = (status ?? '').toLowerCase()
  if (s === 'complete' || s === 'completed' || s === 'success') {
    return <Badge className="text-xs border-0" style={{ backgroundColor: 'hsla(135, 94%, 60%, 0.15)', color: 'hsl(135, 94%, 60%)' }}><RiCheckLine className="mr-1 h-3 w-3" />{status}</Badge>
  }
  if (s === 'partial' || s === 'in_progress' || s === 'processing') {
    return <Badge className="text-xs border-0" style={{ backgroundColor: 'hsla(31, 100%, 65%, 0.15)', color: 'hsl(31, 100%, 65%)' }}><FiActivity className="mr-1 h-3 w-3" />{status}</Badge>
  }
  if (s === 'failed' || s === 'error') {
    return <Badge className="text-xs border-0" style={{ backgroundColor: 'hsla(0, 100%, 62%, 0.15)', color: 'hsl(0, 100%, 62%)' }}><RiErrorWarningLine className="mr-1 h-3 w-3" />{status}</Badge>
  }
  return <Badge variant="outline" className="text-xs">{status}</Badge>
}

function CoherenceScoreBar({ score }: { score: number }) {
  const pct = Math.round(score * 100)
  const barColor = score >= 0.8 ? 'hsl(135, 94%, 60%)' : score >= 0.6 ? 'hsl(31, 100%, 65%)' : 'hsl(0, 100%, 62%)'
  const labelText = score >= 0.9 ? 'Excellent' : score >= 0.8 ? 'Strong' : score >= 0.7 ? 'Good' : score >= 0.6 ? 'Moderate' : score >= 0.4 ? 'Weak' : 'Poor'

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <span className="text-sm font-medium text-foreground">Overall Coherence</span>
        <div className="flex items-center gap-2">
          <span className="text-xs text-muted-foreground">{labelText}</span>
          <span className="text-lg font-bold font-mono" style={{ color: barColor }}>{pct}%</span>
        </div>
      </div>
      <div className="w-full h-3 rounded-full overflow-hidden" style={{ backgroundColor: 'hsl(232, 16%, 28%)' }}>
        <div className="h-full rounded-full transition-all duration-700 ease-out" style={{ width: `${pct}%`, backgroundColor: barColor }} />
      </div>
    </div>
  )
}

function AlignmentChainViz({ chain }: { chain: AlignmentLink[] }) {
  if (!Array.isArray(chain) || chain.length === 0) return null
  return (
    <div className="space-y-3">
      <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
        <RiLinkLine className="h-4 w-4" style={{ color: 'hsl(265, 89%, 72%)' }} />
        Alignment Chain
      </h3>
      <div className="space-y-2">
        {chain.map((link, idx) => {
          const strengthPct = Math.round((link?.strength ?? 0) * 100)
          const fromColor = getLayerColor(link?.from_layer ?? '')
          const toColor = getLayerColor(link?.to_layer ?? '')
          const strengthColor = strengthPct >= 80 ? 'hsl(135, 94%, 60%)' : strengthPct >= 60 ? 'hsl(31, 100%, 65%)' : 'hsl(0, 100%, 62%)'
          return (
            <div key={idx} className="rounded-lg p-3 border" style={{ backgroundColor: 'hsl(232, 16%, 18%)', borderColor: 'hsl(232, 16%, 28%)' }}>
              <div className="flex items-center gap-2 mb-2 flex-wrap">
                <span className="text-xs font-mono font-semibold px-2 py-0.5 rounded" style={{ backgroundColor: `${fromColor}20`, color: fromColor }}>{link?.from_layer ?? 'Unknown'}</span>
                <FiChevronRight className="h-3 w-3 text-muted-foreground flex-shrink-0" />
                <span className="text-xs font-mono font-semibold px-2 py-0.5 rounded" style={{ backgroundColor: `${toColor}20`, color: toColor }}>{link?.to_layer ?? 'Unknown'}</span>
                <Badge variant="outline" className="text-xs ml-auto border-border">{link?.connection_type ?? ''}</Badge>
              </div>
              <p className="text-xs text-muted-foreground mb-2 leading-relaxed">{link?.description ?? ''}</p>
              <div className="flex items-center gap-2">
                <span className="text-xs text-muted-foreground">Strength</span>
                <div className="flex-1 h-1.5 rounded-full" style={{ backgroundColor: 'hsl(232, 16%, 28%)' }}>
                  <div className="h-full rounded-full transition-all" style={{ width: `${strengthPct}%`, backgroundColor: strengthColor }} />
                </div>
                <span className="text-xs font-mono font-medium" style={{ color: strengthColor }}>{strengthPct}%</span>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

function LayerResultsSection({ results, expandedLayers, onToggleAll, onExpandedChange }: {
  results: LayerResult[]
  expandedLayers: string[]
  onToggleAll: (expand: boolean) => void
  onExpandedChange: (val: string[]) => void
}) {
  if (!Array.isArray(results) || results.length === 0) return null
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
          <FiLayers className="h-4 w-4" style={{ color: 'hsl(265, 89%, 72%)' }} />
          Layer Results
        </h3>
        <div className="flex gap-1">
          <Button variant="ghost" size="sm" onClick={() => onToggleAll(true)} className="text-xs h-7 px-2 text-muted-foreground hover:text-foreground">
            <RiArrowDownSLine className="mr-1 h-3 w-3" />Expand
          </Button>
          <Button variant="ghost" size="sm" onClick={() => onToggleAll(false)} className="text-xs h-7 px-2 text-muted-foreground hover:text-foreground">
            <RiArrowUpSLine className="mr-1 h-3 w-3" />Collapse
          </Button>
        </div>
      </div>
      <Accordion type="multiple" value={expandedLayers} onValueChange={onExpandedChange}>
        {results.map((lr, idx) => {
          const layerColor = getLayerColor(lr?.layer_name ?? '')
          const findings = Array.isArray(lr?.key_findings) ? lr.key_findings : []
          return (
            <AccordionItem key={idx} value={`layer-${idx}`} className="border rounded-lg mb-2 overflow-hidden" style={{ borderColor: `${layerColor}30` }}>
              <AccordionTrigger className="px-4 py-3 hover:no-underline" style={{ backgroundColor: `${layerColor}08` }}>
                <div className="flex items-center gap-3 w-full pr-2">
                  <div className="w-2 h-2 rounded-full flex-shrink-0" style={{ backgroundColor: layerColor }} />
                  <span className="text-sm font-semibold text-foreground text-left">{lr?.layer_name ?? 'Unknown Layer'}</span>
                  <div className="ml-auto mr-2"><StatusBadge status={lr?.status ?? 'unknown'} /></div>
                </div>
              </AccordionTrigger>
              <AccordionContent className="px-4 pb-4">
                <div className="space-y-3 pt-2">
                  <div>
                    <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1">Summary</h4>
                    <div className="text-sm text-foreground leading-relaxed">{renderMarkdown(lr?.summary ?? '')}</div>
                  </div>
                  {findings.length > 0 && (
                    <div>
                      <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">Key Findings</h4>
                      <ul className="space-y-1.5">
                        {findings.map((f, fi) => (
                          <li key={fi} className="flex items-start gap-2 text-sm text-foreground">
                            <RiArrowRightLine className="h-3.5 w-3.5 mt-0.5 flex-shrink-0" style={{ color: layerColor }} />
                            <span className="leading-relaxed">{typeof f === 'string' ? formatInline(f) : String(f)}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              </AccordionContent>
            </AccordionItem>
          )
        })}
      </Accordion>
    </div>
  )
}

function ConstraintFlagsPanel({ flags }: { flags: ConstraintFlag[] }) {
  if (!Array.isArray(flags) || flags.length === 0) return null
  return (
    <div className="space-y-3">
      <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
        <RiShieldCheckLine className="h-4 w-4" style={{ color: 'hsl(265, 89%, 72%)' }} />
        Constraint and Integrity Flags
      </h3>
      <div className="space-y-2">
        {flags.map((flag, idx) => {
          const affectedLayers = Array.isArray(flag?.affected_layers) ? flag.affected_layers : []
          return (
            <div key={idx} className="rounded-lg p-3 border" style={{ backgroundColor: 'hsl(232, 16%, 18%)', borderColor: 'hsl(232, 16%, 28%)' }}>
              <div className="flex items-center justify-between mb-1.5 flex-wrap gap-1">
                <span className="text-sm font-medium text-foreground">{flag?.flag_type ?? 'Unknown'}</span>
                <SeverityBadge severity={flag?.severity ?? 'unknown'} />
              </div>
              <p className="text-xs text-muted-foreground mb-2 leading-relaxed">{flag?.description ?? ''}</p>
              {affectedLayers.length > 0 && (
                <div className="flex items-center gap-1 flex-wrap">
                  <span className="text-xs text-muted-foreground mr-1">Affected:</span>
                  {affectedLayers.map((al, ali) => (
                    <span key={ali} className="text-xs px-1.5 py-0.5 rounded font-mono" style={{ backgroundColor: `${getLayerColor(typeof al === 'string' ? al : '')}15`, color: getLayerColor(typeof al === 'string' ? al : '') }}>{typeof al === 'string' ? al : String(al)}</span>
                  ))}
                </div>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}

function KnowledgeBaseSection({ config, onStatusMessage }: { config: typeof KB_CONFIG[number]; onStatusMessage: (msg: string, isError: boolean) => void }) {
  const [docs, setDocs] = useState<KBDocItem[]>([])
  const [loading, setLoading] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [isOpen, setIsOpen] = useState(false)
  const [hasFetched, setHasFetched] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const loadDocs = useCallback(async () => {
    setLoading(true)
    try {
      const result = await getDocuments(config.ragId)
      if (result.success && Array.isArray(result.documents)) {
        setDocs(result.documents.map((d: any) => ({ fileName: d?.fileName ?? '', fileType: d?.fileType ?? '', status: d?.status ?? '' })))
      }
    } catch { /* ignore */ }
    setLoading(false)
    setHasFetched(true)
  }, [config.ragId])

  useEffect(() => {
    if (isOpen && !hasFetched) {
      loadDocs()
    }
  }, [isOpen, hasFetched, loadDocs])

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    const validation = validateFile(file)
    if (!validation.valid) {
      onStatusMessage(validation.error ?? 'Invalid file type', true)
      return
    }
    setUploading(true)
    try {
      const result = await uploadAndTrainDocument(config.ragId, file)
      if (result.success) {
        onStatusMessage(`Uploaded "${file.name}" to ${config.name}`, false)
        await loadDocs()
      } else {
        onStatusMessage(result.error ?? 'Upload failed', true)
      }
    } catch {
      onStatusMessage('Upload failed', true)
    }
    setUploading(false)
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  const handleDelete = async (fileName: string) => {
    if (!fileName) return
    setLoading(true)
    try {
      const result = await deleteDocuments(config.ragId, [fileName])
      if (result.success) {
        setDocs(prev => prev.filter(d => d.fileName !== fileName))
        onStatusMessage(`Deleted "${fileName}" from ${config.name}`, false)
      } else {
        onStatusMessage(result.error ?? 'Delete failed', true)
      }
    } catch {
      onStatusMessage('Delete failed', true)
    }
    setLoading(false)
  }

  const IconComp = config.icon

  return (
    <Collapsible open={isOpen} onOpenChange={setIsOpen}>
      <CollapsibleTrigger className="flex items-center gap-2 w-full text-left py-1.5 px-2 rounded transition-colors hover:bg-secondary/50 group">
        <div className="w-1.5 h-1.5 rounded-full flex-shrink-0" style={{ backgroundColor: config.color }} />
        <IconComp className="h-3.5 w-3.5 flex-shrink-0" style={{ color: config.color }} />
        <span className="text-xs font-medium text-foreground truncate flex-1">{config.name}</span>
        <RiArrowDownSLine className={`h-3 w-3 text-muted-foreground transition-transform ${isOpen ? 'rotate-180' : ''}`} />
      </CollapsibleTrigger>
      <CollapsibleContent>
        <div className="pl-6 pr-1 py-2 space-y-2">
          <input ref={fileInputRef} type="file" accept=".pdf,.docx,.txt" onChange={handleUpload} className="hidden" />
          <Button variant="outline" size="sm" className="w-full text-xs h-7 border-border hover:border-primary/50" onClick={() => fileInputRef.current?.click()} disabled={uploading}>
            {uploading ? <FiActivity className="mr-1 h-3 w-3 animate-spin" /> : <RiUploadCloud2Line className="mr-1 h-3 w-3" />}
            {uploading ? 'Uploading...' : 'Upload File'}
          </Button>
          {loading && (
            <div className="flex items-center gap-1 text-xs text-muted-foreground">
              <FiActivity className="h-3 w-3 animate-spin" />Loading...
            </div>
          )}
          {docs.length > 0 && (
            <div className="space-y-1">
              {docs.map((doc, i) => (
                <div key={i} className="flex items-center gap-1 group/doc">
                  <RiFileTextLine className="h-3 w-3 text-muted-foreground flex-shrink-0" />
                  <span className="text-xs text-muted-foreground truncate flex-1" title={doc.fileName}>{doc.fileName}</span>
                  <button onClick={() => handleDelete(doc.fileName)} className="opacity-0 group-hover/doc:opacity-100 transition-opacity p-0.5 rounded hover:bg-destructive/20" title="Delete document">
                    <RiDeleteBinLine className="h-3 w-3 text-destructive" />
                  </button>
                </div>
              ))}
            </div>
          )}
          {!loading && docs.length === 0 && hasFetched && <p className="text-xs text-muted-foreground italic">No documents yet</p>}
        </div>
      </CollapsibleContent>
    </Collapsible>
  )
}

function AgentStatusPanel({ activeAgentId }: { activeAgentId: string | null }) {
  return (
    <div className="space-y-1.5">
      {AGENTS_INFO.map((agent) => {
        const isActive = activeAgentId === agent.id
        return (
          <div key={agent.id} className="flex items-center gap-2 px-2 py-1 rounded text-xs" style={{ backgroundColor: isActive ? `${agent.color}15` : 'transparent' }}>
            <div className="relative flex-shrink-0">
              <div className="w-2 h-2 rounded-full" style={{ backgroundColor: agent.color }} />
              {isActive && <div className="absolute inset-0 w-2 h-2 rounded-full animate-ping" style={{ backgroundColor: agent.color, opacity: 0.5 }} />}
            </div>
            <span className="font-medium text-foreground truncate flex-1">{agent.name}</span>
            {isActive && <span className="text-xs px-1.5 py-0.5 rounded font-mono" style={{ backgroundColor: `${agent.color}20`, color: agent.color }}>active</span>}
          </div>
        )
      })}
    </div>
  )
}

// ============ MAIN PAGE ============
export default function Page() {
  const [query, setQuery] = useState('')
  const [analysisMode, setAnalysisMode] = useState('Cross-Layer Analysis')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [result, setResult] = useState<ParsedAnalysis | null>(null)
  const [sessions, setSessions] = useState<SessionEntry[]>([])
  const [activeAgentId, setActiveAgentId] = useState<string | null>(null)
  const [showSampleData, setShowSampleData] = useState(false)
  const [expandedLayers, setExpandedLayers] = useState<string[]>([])
  const [kbStatusMsg, setKbStatusMsg] = useState<{ text: string; isError: boolean } | null>(null)
  const [sidebarKbOpen, setSidebarKbOpen] = useState(false)
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const submitRef = useRef<() => void>()

  const handleSubmit = useCallback(async () => {
    const currentQuery = query.trim()
    if (!currentQuery || loading) return
    setLoading(true)
    setError(null)
    setResult(null)
    setActiveAgentId(MANAGER_AGENT_ID)
    setExpandedLayers([])

    const queryMessage = `[Analysis Mode: ${analysisMode}]\n\nQuery: ${currentQuery}`

    try {
      const response = await callAIAgent(queryMessage, MANAGER_AGENT_ID)
      setActiveAgentId(null)

      const parsed = parseAgentResponse(response)
      if (parsed) {
        setResult(parsed)
        const layerIds = Array.isArray(parsed.layer_results) ? parsed.layer_results.map((_: any, i: number) => `layer-${i}`) : []
        setExpandedLayers(layerIds)
        const entry: SessionEntry = {
          id: `${Date.now()}`,
          query: currentQuery,
          mode: analysisMode,
          timestamp: new Date().toLocaleTimeString(),
          result: parsed,
        }
        setSessions(prev => [entry, ...prev].slice(0, 10))
      } else {
        const rawText = response?.response?.message ?? ''
        const resultText = response?.response?.result?.text ?? ''
        const fallbackText = typeof rawText === 'string' ? rawText : typeof resultText === 'string' ? resultText : ''
        if (fallbackText) {
          setResult({
            analysis_mode: analysisMode,
            query: currentQuery,
            alignment_chain: [],
            layer_results: [],
            constraint_flags: [],
            overall_coherence_score: 0,
            unified_summary: fallbackText,
          })
        } else {
          setError('Could not parse the agent response. The response format was unexpected.')
        }
      }
    } catch (err: any) {
      setActiveAgentId(null)
      setError(err?.message ?? 'An unexpected error occurred.')
    } finally {
      setLoading(false)
      setActiveAgentId(null)
    }
  }, [query, analysisMode, loading])

  submitRef.current = handleSubmit

  // Keyboard shortcut
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
        e.preventDefault()
        submitRef.current?.()
      }
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [])

  // Clear KB status messages
  useEffect(() => {
    if (kbStatusMsg) {
      const t = setTimeout(() => setKbStatusMsg(null), 4000)
      return () => clearTimeout(t)
    }
  }, [kbStatusMsg])

  const handleClear = () => {
    setQuery('')
    setResult(null)
    setError(null)
    setExpandedLayers([])
    textareaRef.current?.focus()
  }

  const handleSessionClick = (entry: SessionEntry) => {
    setQuery(entry.query)
    setAnalysisMode(entry.mode)
    setResult(entry.result)
    setError(null)
    const layerIds = Array.isArray(entry.result?.layer_results) ? entry.result.layer_results.map((_: any, i: number) => `layer-${i}`) : []
    setExpandedLayers(layerIds)
  }

  const toggleAllLayers = (expand: boolean) => {
    const activeResult = showSampleData ? SAMPLE_DATA : result
    if (!activeResult) return
    if (expand) {
      const layerIds = Array.isArray(activeResult.layer_results) ? activeResult.layer_results.map((_: any, i: number) => `layer-${i}`) : []
      setExpandedLayers(layerIds)
    } else {
      setExpandedLayers([])
    }
  }

  const displayResult = showSampleData ? SAMPLE_DATA : result

  return (
    <InlineErrorBoundary>
      <div style={THEME_VARS} className="min-h-screen bg-background text-foreground font-sans flex">
        {/* ===== LEFT SIDEBAR ===== */}
        <aside className="w-64 flex-shrink-0 border-r flex flex-col h-screen sticky top-0" style={{ backgroundColor: 'hsl(231, 18%, 12%)', borderColor: 'hsl(232, 16%, 22%)' }}>
          {/* Logo */}
          <div className="p-4 border-b" style={{ borderColor: 'hsl(232, 16%, 22%)' }}>
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ backgroundColor: 'hsl(265, 89%, 72%)' }}>
                <RiAtomLine className="h-5 w-5 text-white" />
              </div>
              <div>
                <h1 className="text-sm font-bold tracking-tight text-foreground" style={{ letterSpacing: '-0.01em' }}>Atherion</h1>
                <p className="text-xs text-muted-foreground leading-tight">Multi-Layer Reasoning</p>
              </div>
            </div>
          </div>

          <ScrollArea className="flex-1">
            <div className="p-3 space-y-5">
              {/* Analysis Mode */}
              <div>
                <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2 px-1">Analysis Mode</h2>
                <div className="space-y-1">
                  {ANALYSIS_MODES.map((mode) => {
                    const ModeIcon = mode.icon
                    const isActive = analysisMode === mode.value
                    return (
                      <button key={mode.value} onClick={() => setAnalysisMode(mode.value)} className="w-full text-left px-2.5 py-2 rounded-lg flex items-center gap-2 transition-all" style={{ backgroundColor: isActive ? 'hsl(232, 16%, 20%)' : 'transparent', borderLeft: isActive ? '2px solid hsl(265, 89%, 72%)' : '2px solid transparent' }}>
                        <ModeIcon className="h-3.5 w-3.5 flex-shrink-0" style={{ color: isActive ? 'hsl(265, 89%, 72%)' : 'hsl(228, 10%, 62%)' }} />
                        <div className="min-w-0">
                          <div className="text-xs font-medium" style={{ color: isActive ? 'hsl(60, 30%, 96%)' : 'hsl(228, 10%, 62%)' }}>{mode.label}</div>
                          <div className="text-xs truncate" style={{ color: 'hsl(228, 10%, 62%)', fontSize: '10px' }}>{mode.desc}</div>
                        </div>
                      </button>
                    )
                  })}
                </div>
              </div>

              <Separator className="bg-border" />

              {/* Session History */}
              <div>
                <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2 px-1 flex items-center gap-1.5">
                  <RiHistoryLine className="h-3 w-3" />History
                </h2>
                {sessions.length === 0 ? (
                  <p className="text-xs text-muted-foreground italic px-1">No queries yet</p>
                ) : (
                  <div className="space-y-1">
                    {sessions.map((s) => (
                      <button key={s.id} onClick={() => handleSessionClick(s)} className="w-full text-left px-2 py-1.5 rounded hover:bg-secondary/50 transition-colors group">
                        <div className="text-xs text-foreground truncate group-hover:text-primary transition-colors">{s.query}</div>
                        <div className="flex items-center gap-1 mt-0.5">
                          <span className="text-muted-foreground" style={{ fontSize: '10px' }}>{s.mode}</span>
                          <span className="text-muted-foreground" style={{ fontSize: '10px' }}>{s.timestamp}</span>
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <Separator className="bg-border" />

              {/* Knowledge Base Management */}
              <div>
                <Collapsible open={sidebarKbOpen} onOpenChange={setSidebarKbOpen}>
                  <CollapsibleTrigger className="flex items-center gap-1.5 w-full text-left px-1 mb-2">
                    <RiDatabase2Line className="h-3 w-3 text-muted-foreground" />
                    <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex-1">Knowledge Bases</h2>
                    <RiArrowDownSLine className={`h-3 w-3 text-muted-foreground transition-transform ${sidebarKbOpen ? 'rotate-180' : ''}`} />
                  </CollapsibleTrigger>
                  <CollapsibleContent>
                    <div className="space-y-0.5">
                      {KB_CONFIG.map((kb) => (
                        <KnowledgeBaseSection key={kb.ragId} config={kb} onStatusMessage={(text, isError) => setKbStatusMsg({ text, isError })} />
                      ))}
                    </div>
                    {kbStatusMsg && (
                      <div className="mt-2 p-2 rounded text-xs" style={{ backgroundColor: kbStatusMsg.isError ? 'hsla(0, 100%, 62%, 0.1)' : 'hsla(135, 94%, 60%, 0.1)', color: kbStatusMsg.isError ? 'hsl(0, 100%, 62%)' : 'hsl(135, 94%, 60%)' }}>
                        {kbStatusMsg.text}
                      </div>
                    )}
                  </CollapsibleContent>
                </Collapsible>
              </div>

              <Separator className="bg-border" />

              {/* Agent Status */}
              <div>
                <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2 px-1 flex items-center gap-1.5">
                  <FiCpu className="h-3 w-3" />Agents
                </h2>
                <AgentStatusPanel activeAgentId={activeAgentId} />
              </div>
            </div>
          </ScrollArea>
        </aside>

        {/* ===== MAIN CONTENT ===== */}
        <main className="flex-1 flex flex-col h-screen overflow-hidden">
          {/* Header */}
          <header className="h-14 border-b flex items-center justify-between px-6 flex-shrink-0" style={{ backgroundColor: 'hsl(232, 16%, 18%)', borderColor: 'hsl(232, 16%, 28%)' }}>
            <div className="flex items-center gap-3">
              <RiAtomLine className="h-5 w-5" style={{ color: 'hsl(265, 89%, 72%)' }} />
              <div>
                <h1 className="text-sm font-bold text-foreground" style={{ letterSpacing: '-0.01em' }}>Atherion Multi-Layer Reasoning Engine</h1>
                <p className="text-xs text-muted-foreground">Cross-layer analysis, stress-testing, and integrity validation</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Label htmlFor="sample-toggle" className="text-xs text-muted-foreground cursor-pointer">Sample Data</Label>
              <Switch id="sample-toggle" checked={showSampleData} onCheckedChange={(checked) => {
                setShowSampleData(checked)
                if (checked) {
                  const layerIds = Array.isArray(SAMPLE_DATA.layer_results) ? SAMPLE_DATA.layer_results.map((_: any, i: number) => `layer-${i}`) : []
                  setExpandedLayers(layerIds)
                }
              }} />
            </div>
          </header>

          {/* Content */}
          <div className="flex-1 overflow-y-auto">
            <div className="max-w-5xl mx-auto p-6 space-y-6">
              {/* Input Panel */}
              <Card className="border-border bg-card">
                <CardContent className="p-4 space-y-3">
                  <div className="relative">
                    <Textarea
                      ref={textareaRef}
                      value={showSampleData ? SAMPLE_DATA.query : query}
                      onChange={(e) => { if (!showSampleData) setQuery(e.target.value) }}
                      placeholder="Enter your query... e.g., 'Map the Transformation principle across all layers'"
                      className="min-h-[80px] font-mono text-sm bg-background border-border text-foreground placeholder:text-muted-foreground resize-none pr-24"
                      disabled={showSampleData}
                    />
                    <div className="absolute bottom-2 right-2 flex items-center gap-1 text-xs text-muted-foreground">
                      <RiKeyboardBoxLine className="h-3 w-3" />
                      <span className="font-mono" style={{ fontSize: '10px' }}>Ctrl+Enter</span>
                    </div>
                  </div>

                  {/* Example Query Chips */}
                  <div className="flex flex-wrap gap-1.5">
                    {EXAMPLE_QUERIES.map((eq, i) => (
                      <button key={i} onClick={() => { if (!showSampleData) setQuery(eq) }} className="text-xs px-2.5 py-1 rounded-full border transition-all hover:border-primary/50 hover:text-primary" style={{ borderColor: 'hsl(232, 16%, 28%)', color: 'hsl(228, 10%, 62%)', backgroundColor: 'hsl(232, 16%, 20%)' }} disabled={showSampleData}>
                        {eq}
                      </button>
                    ))}
                  </div>

                  {/* Action Buttons */}
                  <div className="flex items-center gap-2">
                    <Button onClick={handleSubmit} disabled={loading || showSampleData || !query.trim()} className="px-6 font-medium" style={{ backgroundColor: 'hsl(265, 89%, 72%)', color: 'white', boxShadow: '0 0 20px hsla(265, 89%, 72%, 0.3)' }}>
                      {loading ? (
                        <><FiActivity className="mr-2 h-4 w-4 animate-spin" />Reasoning across layers...</>
                      ) : (
                        <><RiSendPlaneLine className="mr-2 h-4 w-4" />Analyze</>
                      )}
                    </Button>
                    <Button variant="outline" onClick={handleClear} className="border-border text-muted-foreground hover:text-foreground" disabled={loading}>
                      <RiCloseLine className="mr-1.5 h-4 w-4" />Clear
                    </Button>
                    <div className="ml-auto">
                      <Badge variant="outline" className="text-xs border-border text-muted-foreground">{analysisMode}</Badge>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Error State */}
              {error && !showSampleData && (
                <div className="rounded-lg p-4 flex items-start gap-3" style={{ backgroundColor: 'hsla(0, 100%, 62%, 0.1)', border: '1px solid hsla(0, 100%, 62%, 0.3)' }}>
                  <RiErrorWarningLine className="h-5 w-5 flex-shrink-0 mt-0.5" style={{ color: 'hsl(0, 100%, 62%)' }} />
                  <div className="flex-1">
                    <p className="text-sm font-medium text-foreground">Analysis Error</p>
                    <p className="text-xs text-muted-foreground mt-0.5">{error}</p>
                  </div>
                  <Button variant="outline" size="sm" onClick={handleSubmit} className="text-xs border-border" disabled={loading || !query.trim()}>
                    <RiRefreshLine className="mr-1 h-3 w-3" />Retry
                  </Button>
                </div>
              )}

              {/* Loading State */}
              {loading && !showSampleData && (
                <div className="space-y-4">
                  <Card className="border-border bg-card">
                    <CardContent className="p-4 space-y-3">
                      <div className="flex items-center gap-2 mb-2">
                        <FiActivity className="h-4 w-4 animate-spin" style={{ color: 'hsl(265, 89%, 72%)' }} />
                        <span className="text-sm font-medium text-foreground">Reasoning across layers...</span>
                      </div>
                      <Skeleton className="h-4 w-3/4 bg-muted" />
                      <Skeleton className="h-4 w-1/2 bg-muted" />
                      <Skeleton className="h-3 w-full bg-muted" />
                    </CardContent>
                  </Card>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {[0, 1, 2, 3].map(i => (
                      <Card key={i} className="border-border bg-card">
                        <CardContent className="p-4 space-y-2">
                          <Skeleton className="h-4 w-1/3 bg-muted" />
                          <Skeleton className="h-3 w-full bg-muted" />
                          <Skeleton className="h-3 w-2/3 bg-muted" />
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                </div>
              )}

              {/* Empty State */}
              {!displayResult && !loading && !error && (
                <div className="flex flex-col items-center justify-center py-20 text-center">
                  <div className="w-16 h-16 rounded-2xl flex items-center justify-center mb-4" style={{ backgroundColor: 'hsl(232, 16%, 20%)' }}>
                    <RiSearchLine className="h-8 w-8 text-muted-foreground" />
                  </div>
                  <h3 className="text-lg font-semibold text-foreground mb-1">Submit a query to begin cross-layer analysis</h3>
                  <p className="text-sm text-muted-foreground max-w-md mb-6">Enter a query above or click one of the example chips. The orchestrator will coordinate analysis across all four reasoning layers.</p>
                  <div className="flex items-center gap-4 text-xs text-muted-foreground">
                    <div className="flex items-center gap-1.5">
                      <FiLayers className="h-3.5 w-3.5" style={{ color: 'hsl(265, 89%, 72%)' }} />
                      <span>4 Layers</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <RiLinkLine className="h-3.5 w-3.5" style={{ color: 'hsl(265, 89%, 72%)' }} />
                      <span>Cross-layer alignment</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <RiShieldCheckLine className="h-3.5 w-3.5" style={{ color: 'hsl(265, 89%, 72%)' }} />
                      <span>Integrity checks</span>
                    </div>
                  </div>
                </div>
              )}

              {/* Results */}
              {displayResult && !loading && (
                <div className="space-y-5">
                  {/* Coherence + Mode + Query */}
                  <Card className="border-border bg-card overflow-hidden">
                    <CardContent className="p-4 space-y-4">
                      <div className="flex items-start justify-between gap-3 flex-wrap">
                        <div className="space-y-1 min-w-0 flex-1">
                          {displayResult.analysis_mode && (
                            <Badge variant="outline" className="text-xs border-border mb-1">{displayResult.analysis_mode}</Badge>
                          )}
                          {displayResult.query && (
                            <p className="text-sm text-muted-foreground font-mono truncate">{displayResult.query}</p>
                          )}
                        </div>
                      </div>
                      <CoherenceScoreBar score={displayResult.overall_coherence_score} />
                    </CardContent>
                  </Card>

                  {/* Unified Summary */}
                  {displayResult.unified_summary && (
                    <Card className="border-border bg-card">
                      <CardHeader className="pb-2 pt-4 px-4">
                        <CardTitle className="text-sm font-semibold flex items-center gap-2">
                          <FiZap className="h-4 w-4" style={{ color: 'hsl(265, 89%, 72%)' }} />
                          Unified Summary
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="px-4 pb-4">
                        <div className="text-sm text-foreground leading-relaxed">{renderMarkdown(displayResult.unified_summary)}</div>
                      </CardContent>
                    </Card>
                  )}

                  {/* Alignment Chain */}
                  {Array.isArray(displayResult.alignment_chain) && displayResult.alignment_chain.length > 0 && (
                    <Card className="border-border bg-card">
                      <CardContent className="p-4">
                        <AlignmentChainViz chain={displayResult.alignment_chain} />
                      </CardContent>
                    </Card>
                  )}

                  {/* Layer Results */}
                  {Array.isArray(displayResult.layer_results) && displayResult.layer_results.length > 0 && (
                    <Card className="border-border bg-card">
                      <CardContent className="p-4">
                        <LayerResultsSection results={displayResult.layer_results} expandedLayers={expandedLayers} onToggleAll={toggleAllLayers} onExpandedChange={setExpandedLayers} />
                      </CardContent>
                    </Card>
                  )}

                  {/* Constraint Flags */}
                  {Array.isArray(displayResult.constraint_flags) && displayResult.constraint_flags.length > 0 && (
                    <Card className="border-border bg-card">
                      <CardContent className="p-4">
                        <ConstraintFlagsPanel flags={displayResult.constraint_flags} />
                      </CardContent>
                    </Card>
                  )}
                </div>
              )}
            </div>
          </div>
        </main>
      </div>
    </InlineErrorBoundary>
  )
}
