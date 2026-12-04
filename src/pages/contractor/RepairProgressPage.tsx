import React, { useEffect, useState } from 'react';
import { CheckCircle2, RotateCcw, Upload } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { ConfirmationModal } from '../../components/ConfirmationModal';
import { ImageUploader } from '../../components/ImageUploader';
import { ProgressTracker } from '../../components/ProgressTracker';
import { StatusBadge } from '../../components/StatusBadge';
import { useApp } from '../../context/AppContext';
import { DashboardLayout } from '../../layouts/DashboardLayout';
import { complaintService } from '../../services/complaintService';
import { formatINR } from '../../utils/formatters';

export function RepairProgressPage() {
  const { id } = useParams<{ id?: string }>();
  const { complaints, currentUser, refreshData, showToast } = useApp();

  const isAuthorityMode =
    currentUser?.role === 'AUTHORITY' || currentUser?.role === 'ADMIN';

  const relevantList = isAuthorityMode
    ? complaints.filter((c) =>
        [
          'CONTRACTOR_ASSIGNED',
          'WORK_IN_PROGRESS',
          'PENDING_FINAL_INSPECTION',
          'REOPENED',
          'COMPLETED',
        ].includes(c.status)
      )
    : complaints.filter((c) => c.assignedContractorId === currentUser?.id);

  const selected =
    (id && complaints.find((c) => c.id === id)) || relevantList[0] || null;

  // Contractor upload form state
  const [stage, setStage] = useState<
    'BEFORE_REPAIR' | 'WORK_IN_PROGRESS' | 'COMPLETED_WORK'
  >('WORK_IN_PROGRESS');
  const [stageDescription, setStageDescription] = useState('');
  const [stagePhotos, setStagePhotos] = useState<string[]>([]);
  const [completionNotes, setCompletionNotes] = useState('');
  const [completionPhotos, setCompletionPhotos] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  // Authority inspection modals
  const [verifyModalOpen, setVerifyModalOpen] = useState(false);
  const [reopenModalOpen, setReopenModalOpen] = useState(false);

  useEffect(() => {
    setStageDescription('');
    setStagePhotos([]);
    setCompletionNotes('');
    setCompletionPhotos([]);
    setError(null);
  }, [selected?.id]);

  const basePath = isAuthorityMode ? '/authority/repairs' : '/contractor/repairs';

  const handleLogProgress = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser || !selected) return;
    setError(null);
    if (stageDescription.trim().length < 8) {
      setError('Enter a repair progress description (at least 8 characters).');
      return;
    }
    if (stagePhotos.length === 0) {
      setError('Please upload at least one photograph for this stage.');
      return;
    }

    setSaving(true);
    try {
      await complaintService.logRepairProgress(
        currentUser,
        selected.id,
        stage,
        stageDescription,
        stagePhotos
      );
      setStageDescription('');
      setStagePhotos([]);
      await refreshData();
      showToast(`Progress update saved for ${selected.id}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save progress.');
    } finally {
      setSaving(false);
    }
  };

  const handleSubmitCompletion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser || !selected) return;
    setError(null);
    if (completionNotes.trim().length < 10) {
      setError('Enter final completion report details.');
      return;
    }

    setSaving(true);
    try {
      await complaintService.submitCompletionReport(
        currentUser,
        selected.id,
        completionNotes,
        completionPhotos
      );
      setCompletionNotes('');
      setCompletionPhotos([]);
      await refreshData();
      showToast(
        `Completion report submitted for ${selected.id}. Sent to Panchayat Authority for final inspection.`
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to submit completion report.'
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <DashboardLayout
      title={
        isAuthorityMode
          ? 'Repair Monitoring & Final Inspection'
          : 'Repair Progress & Completion Reporting'
      }
      breadcrumb={
        isAuthorityMode
          ? 'ROADCARE / Authority / Repair Inspections'
          : 'ROADCARE / Contractor / Repair Execution'
      }
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-4 bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-200 bg-slate-50">
            <h2 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
              Active Projects ({relevantList.length})
            </h2>
          </div>

          {relevantList.length === 0 ? (
            <div className="p-6 text-center text-xs text-slate-500">
              No assigned repair projects found.
            </div>
          ) : (
            <div className="divide-y divide-slate-100 max-h-[600px] overflow-y-auto">
              {relevantList.map((item) => {
                const active = selected?.id === item.id;
                return (
                  <Link
                    key={item.id}
                    to={`${basePath}/${item.id}`}
                    className={`block p-4 transition-colors ${
                      active ? 'bg-[#142B49]/6' : 'hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-bold text-[#142B49] tabular-nums">
                        {item.id}
                      </span>
                      <StatusBadge status={item.status} compact />
                    </div>
                    <p className="mt-1.5 text-sm font-semibold text-slate-900 truncate">
                      {item.roadName}
                    </p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {item.village} · {formatINR(item.awardedAmountINR)}
                    </p>
                  </Link>
                );
              })}
            </div>
          )}
        </div>

        <div className="lg:col-span-8 space-y-6">
          {!selected ? (
            <div className="bg-white border border-slate-200 rounded-lg p-10 text-center text-sm text-slate-500">
              Select a repair project to view progress photos or submit updates.
            </div>
          ) : (
            <>
              <div className="bg-white border border-slate-200 rounded-lg p-5 flex flex-wrap items-start justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2.5">
                    <span className="font-mono text-xs font-bold text-[#142B49] tabular-nums">
                      {selected.id}
                    </span>
                    <StatusBadge status={selected.status} />
                  </div>
                  <h2 className="text-lg font-bold text-slate-900 mt-1">
                    {selected.roadName}
                  </h2>
                  <p className="text-xs text-slate-600 mt-0.5">
                    {selected.village} · Contractor:{' '}
                    {selected.assignedContractorName || '—'} · Contract:{' '}
                    <span className="font-mono font-semibold tabular-nums">
                      {formatINR(selected.awardedAmountINR)}
                    </span>
                  </p>
                </div>

                <Link
                  to={`/complaints/${selected.id}`}
                  className="px-3 py-1.5 rounded-md border border-slate-200 text-xs font-semibold text-[#142B49] hover:bg-slate-50"
                >
                  Full Complaint Record
                </Link>
              </div>

              {selected.reopenReason && (
                <div className="p-4 rounded-lg bg-orange-50 border border-orange-200 text-sm text-orange-950">
                  <p className="text-xs font-bold uppercase tracking-wider">
                    Reopened for Quality Remediation
                  </p>
                  <p className="mt-1">{selected.reopenReason}</p>
                </div>
              )}

              <ProgressTracker complaint={selected} />

              {/* Authority Final Inspection Controls */}
              {isAuthorityMode &&
                selected.status === 'PENDING_FINAL_INSPECTION' && (
                  <div className="bg-white border border-slate-200 rounded-lg p-6 space-y-4">
                    <div>
                      <h3 className="text-base font-bold text-[#142B49]">
                        Authority Final Quality Inspection
                      </h3>
                      <p className="text-xs text-slate-600 mt-1">
                        {selected.completionReportNotes ||
                          'Review completed-work photographs above before certifying.'}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-3">
                      <button
                        type="button"
                        onClick={() => setVerifyModalOpen(true)}
                        className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold transition-colors"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        Verify & Publish Completed Work
                      </button>
                      <button
                        type="button"
                        onClick={() => setReopenModalOpen(true)}
                        className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg border border-orange-300 bg-orange-50 hover:bg-orange-100 text-orange-900 text-xs font-semibold transition-colors"
                      >
                        <RotateCcw className="w-4 h-4" />
                        Reopen Unsatisfactory Repair
                      </button>
                    </div>
                  </div>
                )}

              {/* Contractor Upload & Completion Forms */}
              {!isAuthorityMode &&
                ['CONTRACTOR_ASSIGNED', 'WORK_IN_PROGRESS', 'REOPENED'].includes(
                  selected.status
                ) && (
                  <div className="grid grid-cols-1 gap-6">
                    <form
                      onSubmit={handleLogProgress}
                      className="bg-white border border-slate-200 rounded-lg p-6 space-y-4"
                    >
                      <h3 className="text-base font-bold text-[#142B49]">
                        Log Stage Photographs & Progress Description
                      </h3>

                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-2">
                          Repair Stage
                        </label>
                        <div className="grid grid-cols-3 gap-2">
                          {[
                            { id: 'BEFORE_REPAIR', label: 'Before Repair' },
                            { id: 'WORK_IN_PROGRESS', label: 'Work in Progress' },
                            { id: 'COMPLETED_WORK', label: 'Completed Work' },
                          ].map((st) => (
                            <button
                              key={st.id}
                              type="button"
                              onClick={() =>
                                setStage(st.id as typeof stage)
                              }
                              className={`py-2 px-3 rounded-md border text-xs font-semibold transition-colors ${
                                stage === st.id
                                  ? 'bg-[#142B49] text-white border-[#142B49]'
                                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                              }`}
                            >
                              {st.label}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                          Progress Description *
                        </label>
                        <textarea
                          rows={2}
                          value={stageDescription}
                          onChange={(e) => setStageDescription(e.target.value)}
                          placeholder="Describe excavation, aggregate laying, bitumen temperature, or compaction checks..."
                          className="w-full px-3.5 py-2 border border-slate-200 rounded-lg text-sm"
                        />
                      </div>

                      <ImageUploader
                        photos={stagePhotos}
                        onChange={setStagePhotos}
                        label="Stage Photographs *"
                        samplePreset={
                          stage === 'BEFORE_REPAIR'
                            ? 'damage'
                            : stage === 'WORK_IN_PROGRESS'
                              ? 'wip'
                              : 'completed'
                        }
                      />

                      {error && (
                        <p className="text-xs text-red-600 font-medium">{error}</p>
                      )}

                      <button
                        type="submit"
                        disabled={saving}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#142B49] text-white text-xs font-semibold hover:bg-[#0F2138] disabled:opacity-60"
                      >
                        <Upload className="w-4 h-4" />
                        Save Stage Progress
                      </button>
                    </form>

                    <form
                      onSubmit={handleSubmitCompletion}
                      className="bg-white border border-slate-200 rounded-lg p-6 space-y-4"
                    >
                      <div>
                        <h3 className="text-base font-bold text-emerald-900">
                          Submit Final Completion Report
                        </h3>
                        <p className="text-xs text-slate-500 mt-0.5">
                          Forwards completed-work photographs and final summary to
                          the Panchayat Authority for inspection.
                        </p>
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                          Completion Report Summary *
                        </label>
                        <textarea
                          rows={3}
                          value={completionNotes}
                          onChange={(e) => setCompletionNotes(e.target.value)}
                          placeholder="Summarize finished dimensions, bituminous thickness, road edge dressing, and cleanup..."
                          className="w-full px-3.5 py-2 border border-slate-200 rounded-lg text-sm"
                        />
                      </div>

                      <ImageUploader
                        photos={completionPhotos}
                        onChange={setCompletionPhotos}
                        label="Final Completed-Work Photographs"
                        samplePreset="completed"
                      />

                      <button
                        type="submit"
                        disabled={saving}
                        className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-lg bg-[#F59E0B] hover:bg-[#D97706] text-slate-950 text-xs font-semibold disabled:opacity-60"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        Submit Completion Report for Inspection
                      </button>
                    </form>
                  </div>
                )}
            </>
          )}
        </div>
      </div>

      <ConfirmationModal
        open={verifyModalOpen}
        title={`Certify Completion of ${selected?.id || ''}`}
        description="This confirms the repair passes Panchayat quality standards, publishes the outcome to the Public Transparency Dashboard, and opens citizen feedback."
        confirmLabel="Verify & Publish"
        tone="navy"
        onCancel={() => setVerifyModalOpen(false)}
        onConfirm={async () => {
          if (!currentUser || !selected) return;
          await complaintService.verifyCompletedWork(currentUser, selected.id);
          setVerifyModalOpen(false);
          await refreshData();
          showToast(`${selected.id} verified and published publicly.`);
        }}
      />

      <ConfirmationModal
        open={reopenModalOpen}
        title={`Reopen Repair ${selected?.id || ''}`}
        description="Reopening returns this project to the assigned contractor with mandatory remediation instructions."
        confirmLabel="Reopen for Remediation"
        tone="danger"
        requireReason
        reasonLabel="Inspection Defects Found *"
        reasonPlaceholder="e.g. Uneven seam settlement along northern shoulder; requires re-compaction..."
        onCancel={() => setReopenModalOpen(false)}
        onConfirm={async (reason) => {
          if (!currentUser || !selected || !reason) return;
          await complaintService.reopenRepair(currentUser, selected.id, reason);
          setReopenModalOpen(false);
          await refreshData();
          showToast(`${selected.id} reopened for contractor rework.`, 'info');
        }}
      />
    </DashboardLayout>
  );
}
