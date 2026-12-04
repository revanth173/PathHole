import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Calculator,
  CheckCircle2,
  Loader2,
  RefreshCw,
  Send,
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { ImageUploader } from '../../components/ImageUploader';
import { LocationPicker } from '../../components/LocationPicker';
import { useApp } from '../../context/AppContext';
import { DashboardLayout } from '../../layouts/DashboardLayout';
import { complaintService } from '../../services/complaintService';
import {
  PotholePhotoAnalysis,
  potholeAnalysisService,
} from '../../services/potholeAnalysisService';
import { Coordinates, SeverityLevel } from '../../types';
import { formatINR } from '../../utils/formatters';
import { SEVERITY_META } from '../../utils/statusConfig';

export function ReportPotholePage() {
  const { currentUser, refreshData, showToast } = useApp();
  const navigate = useNavigate();

  const [roadName, setRoadName] = useState('');
  const [village, setVillage] = useState('');
  const [panchayat, setPanchayat] = useState('');
  const [landmark, setLandmark] = useState('');
  const [severity, setSeverity] = useState<SeverityLevel>('High');
  const [severityTouched, setSeverityTouched] = useState(false);
  const [description, setDescription] = useState('');
  const [photos, setPhotos] = useState<string[]>([]);
  const [coordinates, setCoordinates] = useState<Coordinates>({
    lat: 20.7455,
    lng: 78.6024,
    source: 'MANUAL',
  });
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [analyzingPhoto, setAnalyzingPhoto] = useState(false);
  const [analysisResult, setAnalysisResult] =
    useState<PotholePhotoAnalysis | null>(null);
  const [analysisError, setAnalysisError] = useState<string | null>(null);
  const analyzedPhotoRef = useRef<string | null>(null);
  const analysisReqIdRef = useRef(0);

  const runPhotoAnalysis = async (photoSrc: string) => {
    const reqId = ++analysisReqIdRef.current;
    analyzedPhotoRef.current = photoSrc;
    setAnalyzingPhoto(true);
    setAnalysisError(null);
    setAnalysisResult(null);

    try {
      const result = await potholeAnalysisService.analyzePhoto(photoSrc, {
        roadName: roadName.trim() || undefined,
        village: village.trim() || undefined,
      });
      if (analysisReqIdRef.current !== reqId) return;
      setAnalysisResult(result);
      if (result.isRoadDamage && !severityTouched) {
        setSeverity(result.severity);
      }
    } catch (err) {
      if (analysisReqIdRef.current !== reqId) return;
      setAnalysisError(
        err instanceof Error
          ? err.message
          : 'Unable to estimate repair cost from this photograph.'
      );
    } finally {
      if (analysisReqIdRef.current === reqId) {
        setAnalyzingPhoto(false);
      }
    }
  };

  useEffect(() => {
    const primaryPhoto = photos[0];
    if (!primaryPhoto) {
      analysisReqIdRef.current += 1;
      analyzedPhotoRef.current = null;
      setAnalyzingPhoto(false);
      setAnalysisResult(null);
      setAnalysisError(null);
      return;
    }

    if (analyzedPhotoRef.current !== primaryPhoto) {
      void runPhotoAnalysis(primaryPhoto);
    }
  }, [photos]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) return;

    setError(null);
    if (!roadName.trim() || !village.trim() || !landmark.trim()) {
      setError('Please enter the road name, village, and a nearby landmark.');
      return;
    }
    if (description.trim().length < 15) {
      setError('Please provide a clear description (at least 15 characters).');
      return;
    }
    if (photos.length === 0) {
      setError(
        'Please upload at least one photograph of the pothole (or attach a demo field photo).'
      );
      return;
    }

    setSubmitting(true);
    try {
      const validAnalysis = analysisResult?.isRoadDamage
        ? analysisResult
        : undefined;

      const created = await complaintService.submitComplaint(currentUser, {
        roadName,
        village,
        panchayat: panchayat || `${village} Gram Panchayat`,
        landmark,
        description,
        reportedSeverity: severity,
        coordinates,
        initialPhotos: photos,
        aiSuggestedCostINR: validAnalysis?.estimatedCostINR,
        aiEstimatedAreaSqM: validAnalysis?.estimatedAreaSqM,
        aiRecommendedMethod: validAnalysis?.recommendedMethod,
        aiAssessmentSummary: validAnalysis?.summary,
      });

      await refreshData();
      showToast(`Complaint ${created.id} submitted for Panchayat verification.`);
      navigate(`/complaints/${created.id}`);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to submit complaint.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <DashboardLayout
      title="Report Road Damage"
      breadcrumb="ROADCARE / Citizen / Report Pothole"
      action={
        <Link
          to="/citizen"
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to Dashboard
        </Link>
      }
    >
      <form
        onSubmit={handleSubmit}
        className="max-w-4xl bg-white border border-slate-200 rounded-lg p-6 sm:p-8 space-y-6"
      >
        <div>
          <h2 className="text-lg font-bold text-[#142B49]">
            Submit Geotagged Pothole Complaint
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Upload a road photograph to generate a preliminary repair cost
            estimate and unique Complaint ID for Panchayat review.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Road Name / Stretch *
            </label>
            <input
              type="text"
              value={roadName}
              onChange={(e) => setRoadName(e.target.value)}
              placeholder="e.g. Sevagram Station Approach Road"
              className="w-full px-3.5 py-2 border border-slate-200 rounded-lg text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Village Name *
            </label>
            <input
              type="text"
              value={village}
              onChange={(e) => setVillage(e.target.value)}
              placeholder="e.g. Sevagram"
              className="w-full px-3.5 py-2 border border-slate-200 rounded-lg text-sm"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Gram Panchayat Name
            </label>
            <input
              type="text"
              value={panchayat}
              onChange={(e) => setPanchayat(e.target.value)}
              placeholder="e.g. Sevagram Gram Panchayat"
              className="w-full px-3.5 py-2 border border-slate-200 rounded-lg text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Nearest Landmark *
            </label>
            <input
              type="text"
              value={landmark}
              onChange={(e) => setLandmark(e.target.value)}
              placeholder="e.g. Near Primary Health Centre Gate"
              className="w-full px-3.5 py-2 border border-slate-200 rounded-lg text-sm"
            />
          </div>
        </div>

        <ImageUploader
          photos={photos}
          onChange={setPhotos}
          label="Pothole Evidence Photographs *"
          helperText="JPG, PNG, or WebP up to 5MB. Uploading a photo automatically estimates repair severity and preliminary INR cost."
          samplePreset="damage"
        />

        {/* Automatic Photo Cost Estimation Panel */}
        {analyzingPhoto && (
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 flex items-center gap-3 text-sm text-slate-700">
            <Loader2 className="w-4 h-4 animate-spin text-[#142B49] shrink-0" />
            <div>
              <p className="font-semibold text-[#142B49]">
                Inspecting road damage photograph...
              </p>
              <p className="text-xs text-slate-500">
                Calculating surface damage area, severity classification, and
                preliminary repair estimate in INR.
              </p>
            </div>
          </div>
        )}

        {!analyzingPhoto && analysisError && photos[0] && (
          <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-start gap-2.5 text-xs text-amber-950">
              <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold">
                  Automatic Cost Estimate Unavailable
                </p>
                <p className="mt-0.5 text-amber-900">{analysisError}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => void runPhotoAnalysis(photos[0])}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-amber-300 bg-white text-xs font-semibold text-amber-900 hover:bg-amber-100"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Retry Estimate
            </button>
          </div>
        )}

        {!analyzingPhoto && analysisResult && !analysisResult.isRoadDamage && (
          <div className="rounded-lg border border-amber-300 bg-amber-50 p-4 flex flex-wrap items-start justify-between gap-3">
            <div className="flex items-start gap-2.5 text-xs text-amber-950 max-w-2xl">
              <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-sm">
                  Road Damage Not Clearly Detected in Photo
                </p>
                <p className="mt-1 text-amber-900 leading-relaxed">
                  {analysisResult.summary}
                </p>
              </div>
            </div>
            {photos[0] && (
              <button
                type="button"
                onClick={() => void runPhotoAnalysis(photos[0])}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-amber-300 bg-white text-xs font-semibold text-amber-900 hover:bg-amber-100"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Re-analyze
              </button>
            )}
          </div>
        )}

        {!analyzingPhoto && analysisResult && analysisResult.isRoadDamage && (
          <div className="rounded-lg border border-emerald-200 bg-emerald-50/60 p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-[#142B49]">
                <Calculator className="w-4 h-4 text-emerald-700" />
                <h3 className="text-sm font-bold">
                  Preliminary Photo-Based Cost &amp; Severity Estimate
                </h3>
              </div>
              {photos[0] && (
                <button
                  type="button"
                  onClick={() => void runPhotoAnalysis(photos[0])}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <RefreshCw className="w-3 h-3" />
                  Re-analyze Photo
                </button>
              )}
            </div>

            <dl className="grid grid-cols-1 sm:grid-cols-3 gap-4 py-3 border-y border-emerald-200/80">
              <div>
                <dt className="text-xs text-slate-500">
                  Preliminary Repair Cost
                </dt>
                <dd className="mt-1 font-mono text-xl font-bold text-[#142B49] tabular-nums">
                  {formatINR(analysisResult.estimatedCostINR)}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Suggested Severity</dt>
                <dd
                  className={`mt-1 text-base font-bold ${SEVERITY_META[analysisResult.severity].colorClass}`}
                >
                  {analysisResult.severity}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">
                  Approx. Damaged Area
                </dt>
                <dd className="mt-1 font-mono text-base font-semibold text-slate-900 tabular-nums">
                  {analysisResult.estimatedAreaSqM} sq. m
                </dd>
              </div>
            </dl>

            <div className="space-y-2 text-xs text-slate-700">
              <p>
                <span className="font-semibold text-slate-900">
                  Recommended Repair Method:
                </span>{' '}
                {analysisResult.recommendedMethod}
              </p>
              <p className="leading-relaxed">
                <span className="font-semibold text-slate-900">
                  Photo Assessment:
                </span>{' '}
                {analysisResult.summary}
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <p className="text-[11px] text-slate-500">
                Preliminary photo-based estimate. Final budget and severity are
                verified and approved by the Panchayat Authority.
              </p>
              <div className="flex flex-wrap items-center gap-2">
                {severity !== analysisResult.severity && (
                  <button
                    type="button"
                    onClick={() => {
                      setSeverity(analysisResult.severity);
                      setSeverityTouched(true);
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-slate-300 bg-white text-xs font-semibold text-[#142B49] hover:bg-slate-50"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                    Apply {analysisResult.severity} Severity
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setDescription(analysisResult.summary)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-slate-300 bg-white text-xs font-semibold text-[#142B49] hover:bg-slate-50"
                >
                  Use Assessment as Description
                </button>
              </div>
            </div>
          </div>
        )}

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-2">
            Observed Severity *
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {(['Low', 'Medium', 'High', 'Critical'] as SeverityLevel[]).map(
              (lvl) => (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => {
                    setSeverity(lvl);
                    setSeverityTouched(true);
                  }}
                  className={`py-2.5 px-3 rounded-lg border text-xs font-semibold transition-colors ${
                    severity === lvl
                      ? 'bg-[#142B49] text-white border-[#142B49]'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  {lvl}
                </button>
              )
            )}
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1.5">
            Damage Description *
          </label>
          <textarea
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Describe approximate width, depth, waterlogging, and traffic safety impact..."
            className="w-full px-3.5 py-2 border border-slate-200 rounded-lg text-sm"
          />
        </div>

        <LocationPicker coordinates={coordinates} onChange={setCoordinates} />

        {error && (
          <p className="text-xs text-red-600 font-medium bg-red-50 border border-red-200 rounded-md px-3 py-2">
            {error}
          </p>
        )}

        <div className="pt-2 flex items-center justify-end gap-3 border-t border-slate-200">
          <Link
            to="/citizen"
            className="px-4 py-2.5 rounded-lg border border-slate-200 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Cancel
          </Link>
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#F59E0B] hover:bg-[#D97706] text-slate-950 text-sm font-semibold disabled:opacity-60 transition-colors"
          >
            <Send className="w-4 h-4" />
            <span>{submitting ? 'Submitting...' : 'Submit Pothole Report'}</span>
          </button>
        </div>
      </form>
    </DashboardLayout>
  );
}
