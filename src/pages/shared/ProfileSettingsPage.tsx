import React, { useEffect, useState } from 'react';
import { RotateCcw, Save } from 'lucide-react';
import { ConfirmationModal } from '../../components/ConfirmationModal';
import { useApp } from '../../context/AppContext';
import { DashboardLayout } from '../../layouts/DashboardLayout';
import { authService } from '../../services/authService';
import { ROLE_LABELS } from '../../utils/statusConfig';

export function ProfileSettingsPage() {
  const { currentUser, refreshData, showToast, resetDemoData } = useApp();

  const [name, setName] = useState(currentUser?.name || '');
  const [phone, setPhone] = useState(currentUser?.phone || '');
  const [jurisdiction, setJurisdiction] = useState(
    currentUser?.villageOrJurisdiction || ''
  );
  const [designation, setDesignation] = useState(
    currentUser?.designation || ''
  );
  const [companyName, setCompanyName] = useState(
    currentUser?.firmDetails?.companyName || ''
  );
  const [specialization, setSpecialization] = useState(
    currentUser?.firmDetails?.specialization || ''
  );
  const [prefs, setPrefs] = useState(
    currentUser?.notificationPrefs || {
      statusUpdates: true,
      biddingAlerts: true,
      inspectionReminders: true,
    }
  );
  const [saving, setSaving] = useState(false);
  const [resetModalOpen, setResetModalOpen] = useState(false);

  useEffect(() => {
    if (!currentUser) return;
    setName(currentUser.name);
    setPhone(currentUser.phone);
    setJurisdiction(currentUser.villageOrJurisdiction);
    setDesignation(currentUser.designation || '');
    setCompanyName(currentUser.firmDetails?.companyName || '');
    setSpecialization(currentUser.firmDetails?.specialization || '');
    setPrefs(currentUser.notificationPrefs);
  }, [currentUser]);

  if (!currentUser) return null;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await authService.updateProfile(currentUser.id, {
        name,
        phone,
        villageOrJurisdiction: jurisdiction,
        designation,
        notificationPrefs: prefs,
        firmDetails: currentUser.firmDetails
          ? {
              ...currentUser.firmDetails,
              companyName,
              specialization,
            }
          : undefined,
      });
      await refreshData();
      showToast('Profile and settings saved.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <DashboardLayout
      title="Profile & Settings"
      breadcrumb="ROADCARE / Account Preferences"
    >
      <div className="max-w-3xl space-y-6">
        <form
          onSubmit={handleSave}
          className="bg-white border border-slate-200 rounded-lg p-6 space-y-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-slate-200">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Account Identity
              </h2>
              <p className="text-xs text-slate-500">
                Role: {ROLE_LABELS[currentUser.role]} · Status:{' '}
                {currentUser.status}
              </p>
            </div>
            <span className="font-mono text-xs text-slate-500">
              {currentUser.email}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Full Name
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3.5 py-2 border border-slate-200 rounded-lg text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Phone Number
              </label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full px-3.5 py-2 border border-slate-200 rounded-lg text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Village / Jurisdiction
              </label>
              <input
                type="text"
                value={jurisdiction}
                onChange={(e) => setJurisdiction(e.target.value)}
                className="w-full px-3.5 py-2 border border-slate-200 rounded-lg text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Designation
              </label>
              <input
                type="text"
                value={designation}
                onChange={(e) => setDesignation(e.target.value)}
                className="w-full px-3.5 py-2 border border-slate-200 rounded-lg text-sm"
              />
            </div>
          </div>

          {currentUser.firmDetails && (
            <div className="pt-4 border-t border-slate-200 space-y-4">
              <h3 className="text-sm font-bold text-[#142B49]">
                Contractor Firm Profile
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Firm Name
                  </label>
                  <input
                    type="text"
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                    className="w-full px-3.5 py-2 border border-slate-200 rounded-lg text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    License Number
                  </label>
                  <input
                    type="text"
                    disabled
                    value={currentUser.firmDetails.licenseNumber}
                    className="w-full px-3.5 py-2 border border-slate-200 rounded-lg text-sm font-mono bg-slate-50 text-slate-500"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Engineering Specialization
                </label>
                <input
                  type="text"
                  value={specialization}
                  onChange={(e) => setSpecialization(e.target.value)}
                  className="w-full px-3.5 py-2 border border-slate-200 rounded-lg text-sm"
                />
              </div>
            </div>
          )}

          <div className="pt-4 border-t border-slate-200 space-y-2.5">
            <h3 className="text-sm font-bold text-slate-900">
              Notification Preferences
            </h3>
            <label className="flex items-center gap-2.5 text-sm text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={prefs.statusUpdates}
                onChange={(e) =>
                  setPrefs({ ...prefs, statusUpdates: e.target.checked })
                }
              />
              Complaint status & inspection milestone alerts
            </label>
            <label className="flex items-center gap-2.5 text-sm text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={prefs.biddingAlerts}
                onChange={(e) =>
                  setPrefs({ ...prefs, biddingAlerts: e.target.checked })
                }
              />
              Tender bidding & quotation deadline notifications
            </label>
            <label className="flex items-center gap-2.5 text-sm text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={prefs.inspectionReminders}
                onChange={(e) =>
                  setPrefs({ ...prefs, inspectionReminders: e.target.checked })
                }
              />
              Final inspection & quality feedback reminders
            </label>
          </div>

          <div className="pt-2 flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#142B49] text-white text-xs font-semibold hover:bg-[#0F2138] disabled:opacity-60"
            >
              <Save className="w-4 h-4" />
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>

        <div className="bg-white border border-slate-200 rounded-lg p-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h3 className="text-sm font-bold text-slate-900">
              Demo Environment Persistence
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Restore all complaints, quotations, users, and audit logs in
              LocalStorage back to the initial demonstration seed.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setResetModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset Demo Dataset
          </button>
        </div>
      </div>

      <ConfirmationModal
        open={resetModalOpen}
        title="Reset Local Demo Dataset"
        description="This will restore all sample complaints, quotations, user accounts, and activity logs to their initial state."
        confirmLabel="Restore Initial Demo Data"
        tone="amber"
        onCancel={() => setResetModalOpen(false)}
        onConfirm={async () => {
          await resetDemoData();
          setResetModalOpen(false);
        }}
      />
    </DashboardLayout>
  );
}
