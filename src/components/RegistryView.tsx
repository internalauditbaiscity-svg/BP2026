import React, { useState } from 'react';
import { 
  Users, 
  UserPlus, 
  Pencil, 
  Trash2, 
  X, 
  Check, 
  Upload,
  Table,
  CheckCircle2,
  Eye
} from 'lucide-react';
import { useData } from '../context/DataContext';
import { useAuth } from '../context/AuthContext';
import { DeleteConfirmationModal } from './DeleteConfirmationModal';
import { AdminDeleteAllModal } from './AdminDeleteAllModal';
import { CsvUploadModal } from './CsvUploadModal';
import { PreviewListModal, PreviewColumn } from './PreviewListModal';
import { DelegationMember, SportType } from '../types';

export const RegistryView: React.FC = () => {
  const { members, saveMember, batchAddMembers, deleteMember, deleteAllMembers } = useData();
  const { isAdmin, canDelete, canUploadCsv } = useAuth();

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showDeleteAll, setShowDeleteAll] = useState(false);
  const [showCsvModal, setShowCsvModal] = useState(false);
  const [showPreviewModal, setShowPreviewModal] = useState(false);

  // Form Fields
  const [fullName, setFullName] = useState('');
  const [role, setRole] = useState<DelegationMember['role']>('Athlete');
  const [sport, setSport] = useState<SportType>('Arnis');
  const [gender, setGender] = useState<'Male' | 'Female'>('Male');
  const [age, setAge] = useState(15);
  const [billetingRoom, setBilletingRoom] = useState('Room 101');
  const [emergencyContact, setEmergencyContact] = useState('0917-000-0000');
  const [accreditationNumber, setAccreditationNumber] = useState('BP-BAIS-001');
  const [status, setStatus] = useState<DelegationMember['status']>('Active');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [lastSavedMsg, setLastSavedMsg] = useState<string | null>(null);

  // Preview Role Filter
  const [roleFilter, setRoleFilter] = useState('All');

  // Delete modal
  const [deleteTarget, setDeleteTarget] = useState<{ id: string; name: string } | null>(null);

  const handleOpenCreate = () => {
    setEditingId(null);
    setFullName('');
    setRole('Athlete');
    setSport('Arnis');
    setGender('Male');
    setAge(15);
    setBilletingRoom('Billet Room 101');
    setEmergencyContact('0917-123-4567');
    setAccreditationNumber(`BP-BAIS-${Date.now().toString().slice(-4)}`);
    setStatus('Active');
    setShowForm(true);
  };

  const handleOpenEdit = (m: DelegationMember) => {
    setEditingId(m.id);
    setFullName(m.fullName);
    setRole(m.role);
    setSport(m.sport);
    setGender(m.gender);
    setAge(m.age);
    setBilletingRoom(m.billetingRoom);
    setEmergencyContact(m.emergencyContact);
    setAccreditationNumber(m.accreditationNumber);
    setStatus(m.status);
    setShowForm(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleCancel = () => {
    setShowForm(false);
    setEditingId(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim()) {
      alert('Please enter member full name.');
      return;
    }

    setIsSubmitting(true);
    try {
      await saveMember({
        fullName: fullName.trim(),
        role,
        sport,
        gender,
        age: Number(age) || 15,
        billetingRoom: billetingRoom.trim(),
        emergencyContact: emergencyContact.trim(),
        accreditationNumber: accreditationNumber.trim(),
        status,
      }, editingId || undefined);

      setLastSavedMsg(`${editingId ? 'Updated' : 'Registered'} ${fullName.trim()} (${role} • ${sport}).`);
      handleCancel();
    } catch (err) {
      console.error(err);
    } finally {
      setIsSubmitting(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    await deleteMember(deleteTarget.id, deleteTarget.name);
    setDeleteTarget(null);
  };

  const previewMembers = roleFilter === 'All'
    ? members
    : members.filter(m => m.role === roleFilter);

  const previewColumns: PreviewColumn<DelegationMember>[] = [
    { header: 'Accreditation ID', accessor: (m) => m.accreditationNumber, width: '130px', className: 'font-mono tabular-nums text-xs font-semibold' },
    { header: 'Full Name', accessor: (m) => m.fullName, width: '170px', className: 'font-bold text-slate-900 dark:text-white' },
    { header: 'Role', accessor: (m) => m.role, width: '110px', className: 'font-semibold' },
    { header: 'Sport', accessor: (m) => m.sport, width: '115px', className: 'font-semibold text-emerald-600 dark:text-emerald-400' },
    { header: 'Gender/Age', accessor: (m) => `${m.gender}, ${m.age}y`, width: '96px', className: 'tabular-nums' },
    { header: 'Billeting Quarters', accessor: (m) => m.billetingRoom, width: '135px' },
    { header: 'Emergency Contact', accessor: (m) => m.emergencyContact, width: '130px', className: 'font-mono tabular-nums' },
    { header: 'Status', accessor: (m) => m.status, width: '96px' },
  ];

  return (
    <div className="space-y-6 pb-20 lg:pb-8">
      
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-xl font-bold text-slate-900 dark:text-white">Delegation Masterlist & Registry</h2>
            <span className="text-xs px-2.5 py-0.5 rounded-full font-bold bg-blue-100 dark:bg-blue-950/80 text-blue-700 dark:text-blue-300">
              {members.length} Registered
            </span>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Register and manage official athletes, coaches, chaperones, and delegation members.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Preview List Command Button */}
          <button
            type="button"
            onClick={() => setShowPreviewModal(true)}
            className="px-3.5 py-2.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 font-bold text-xs rounded-xl shadow-xs transition-all flex items-center justify-center gap-1.5 shrink-0 border border-slate-300 dark:border-slate-700"
            title="View display-only printable tabular report"
          >
            <Table className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
            <span>Preview List</span>
          </button>

          {/* Upload CSV Command Button (Administrator-Controlled User Role Access) */}
          {(isAdmin || canUploadCsv) && (
            <button
              type="button"
              onClick={() => setShowCsvModal(true)}
              className="px-3.5 py-2.5 bg-blue-50 hover:bg-blue-100 dark:bg-blue-950/40 dark:hover:bg-blue-900/50 text-blue-700 dark:text-blue-300 border border-blue-300 dark:border-blue-800 font-bold text-xs rounded-xl shadow-xs transition-all flex items-center justify-center gap-1.5 shrink-0"
              title="Bulk import delegation members via CSV (Authorized Access)"
            >
              <Upload className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
              <span>Upload CSV</span>
            </button>
          )}

          {isAdmin && members.length > 0 && (
            <button
              type="button"
              onClick={() => setShowDeleteAll(true)}
              className="px-3.5 py-2.5 bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/40 dark:hover:bg-rose-900/50 text-rose-700 dark:text-rose-300 border border-rose-300 dark:border-rose-800 font-bold text-xs rounded-xl shadow-xs transition-all flex items-center justify-center gap-1.5 shrink-0"
              title="Delete all members (Admin only)"
            >
              <Trash2 className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400" />
              <span>Delete All</span>
            </button>
          )}

          <button
            onClick={showForm ? handleCancel : handleOpenCreate}
            className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 text-white font-bold text-xs rounded-xl shadow-md transition-all flex items-center justify-center gap-2 shrink-0"
          >
            {showForm ? <X className="w-4 h-4" /> : <UserPlus className="w-4 h-4" />}
            {showForm ? 'Cancel Entry' : 'Register New Member'}
          </button>
        </div>
      </div>

      {/* Add / Edit Form */}
      {showForm && (
        <form onSubmit={handleSubmit} className="bg-white dark:bg-slate-900 p-6 rounded-2xl border-2 border-emerald-500/50 dark:border-emerald-500/40 shadow-xl space-y-5 animate-in fade-in">
          <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
            <div className="flex items-center gap-2">
              <UserPlus className="w-5 h-5 text-emerald-600" />
              <h3 className="font-bold text-slate-900 dark:text-white text-base">
                {editingId ? 'Edit Delegation Member' : 'Register New Delegation Entry'}
              </h3>
            </div>
            <button
              type="button"
              onClick={handleCancel}
              className="text-xs text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
            >
              Cancel
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            
            {/* Full Name */}
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                Full Name
              </label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="First Name, Middle Name, Surname"
                className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500 outline-hidden"
              />
            </div>

            {/* Role */}
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                Delegation Role
              </label>
              <select
                value={role}
                onChange={(e) => setRole(e.target.value as any)}
                className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500 outline-hidden font-bold"
              >
                <option value="Athlete">Athlete</option>
                <option value="Coach">Coach</option>
                <option value="Chaperone">Chaperone</option>
                <option value="Medical Staff">Medical Staff</option>
                <option value="Delegation Official">Delegation Official</option>
                <option value="Admin">Admin</option>
              </select>
            </div>

            {/* Sport */}
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                Sport Discipline
              </label>
              <select
                value={sport}
                onChange={(e) => setSport(e.target.value as SportType)}
                className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500 outline-hidden font-semibold"
              >
                <option value="Arnis">Arnis</option>
                <option value="Taekwondo">Taekwondo</option>
                <option value="Athletics">Athletics</option>
                <option value="Futsal">Futsal</option>
                <option value="3x3 Basketball">3x3 Basketball</option>
                <option value="Beach Volleyball">Beach Volleyball</option>
                <option value="Badminton">Badminton</option>
                <option value="Table Tennis">Table Tennis</option>
                <option value="General">General / All-Delegation</option>
              </select>
            </div>

            {/* Gender & Age */}
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                Gender & Age
              </label>
              <div className="flex gap-2">
                <select
                  value={gender}
                  onChange={(e) => setGender(e.target.value as any)}
                  className="w-1/2 px-2.5 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                >
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                </select>
                <input
                  type="number"
                  min="8"
                  max="70"
                  value={age}
                  onChange={(e) => setAge(parseInt(e.target.value) || 15)}
                  className="w-1/2 px-2.5 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-mono"
                  placeholder="Age"
                />
              </div>
            </div>

            {/* Billeting Room */}
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                Billeting Room / Quarters
              </label>
              <input
                type="text"
                required
                value={billetingRoom}
                onChange={(e) => setBilletingRoom(e.target.value)}
                placeholder="e.g. Room 204 or Dorm Hall B"
                className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500 outline-hidden"
              />
            </div>

            {/* Emergency Contact */}
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                Emergency Contact Number
              </label>
              <input
                type="text"
                required
                value={emergencyContact}
                onChange={(e) => setEmergencyContact(e.target.value)}
                placeholder="e.g. 0917-123-4567"
                className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500 outline-hidden"
              />
            </div>

            {/* Accreditation Number */}
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                Accreditation ID #
              </label>
              <input
                type="text"
                required
                value={accreditationNumber}
                onChange={(e) => setAccreditationNumber(e.target.value)}
                placeholder="e.g. BP-BAIS-ARN-01"
                className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500 outline-hidden font-mono"
              />
            </div>

            {/* Status */}
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                Status
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as any)}
                className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500 outline-hidden font-bold"
              >
                <option value="Active">🟢 Active & In Competition</option>
                <option value="Billeted">🟡 Billeted in Quarters</option>
                <option value="Medical Hold">🔴 Medical Hold</option>
                <option value="Disqualified">⛔ Disqualified</option>
              </select>
            </div>

          </div>

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={handleCancel}
              className="px-4 py-2 text-xs font-bold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-md transition-all flex items-center gap-2"
            >
              <Check className="w-4 h-4" />
              {isSubmitting ? 'Saving to Database...' : editingId ? 'Update Member' : 'Save New Member'}
            </button>
          </div>
        </form>
      )}

      {/* Creation Confirmation Banner */}
      {lastSavedMsg && (
        <div className="bg-blue-50 dark:bg-blue-950/40 border border-blue-300 dark:border-blue-800 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3 animate-in fade-in">
          <div className="flex items-center gap-2.5 text-xs text-blue-900 dark:text-blue-200">
            <CheckCircle2 className="w-5 h-5 text-blue-600 dark:text-blue-400 shrink-0" />
            <div>
              <span className="font-bold block">Delegation Member Saved</span>
              <span>{lastSavedMsg} Open <strong>Preview List</strong> to view, edit, or export.</span>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowPreviewModal(true)}
              className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-xl transition-colors flex items-center gap-1.5"
            >
              <Eye className="w-3.5 h-3.5" />
              Open Preview List
            </button>
            <button
              type="button"
              onClick={() => setLastSavedMsg(null)}
              className="p-1.5 text-blue-700 dark:text-blue-300 hover:bg-blue-100 dark:hover:bg-blue-900/50 rounded-lg"
              aria-label="Dismiss message"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Preview-Only Display Card (Minimizes Display Usage) */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 sm:p-8 text-center space-y-3 shadow-xs">
        <div className="w-12 h-12 rounded-2xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center mx-auto">
          <Users className="w-6 h-6" />
        </div>
        <div className="space-y-1 max-w-md mx-auto">
          <h3 className="font-bold text-sm text-slate-900 dark:text-white">
            {members.length === 0
              ? 'No Delegation Members Registered Yet'
              : `${members.length} Registered Delegation Member${members.length === 1 ? '' : 's'}`}
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
            {members.length === 0
              ? 'Click "Register New Member" or "Upload CSV" above to populate the delegation masterlist.'
              : 'Created roster entries are hidden from the main workspace to minimize display usage. Open Preview List to inspect, filter by role/sport/gender, edit, print, or export.'}
          </p>
        </div>
        <div className="pt-1">
          <button
            type="button"
            onClick={() => setShowPreviewModal(true)}
            className="px-4 py-2.5 bg-slate-900 hover:bg-slate-800 dark:bg-slate-800 dark:hover:bg-slate-700 text-white font-bold text-xs rounded-xl shadow-xs transition-all inline-flex items-center gap-2"
          >
            <Table className="w-4 h-4 text-blue-400" />
            <span>Preview List ({members.length})</span>
          </button>
        </div>
      </div>

      {/* Delete Confirmation Modal */}
      <DeleteConfirmationModal
        isOpen={Boolean(deleteTarget)}
        title="Permanently Erase Delegation Member"
        itemName={deleteTarget?.name || 'Member'}
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />

      {/* Admin Security Purge Modal */}
      <AdminDeleteAllModal
        isOpen={showDeleteAll}
        moduleTitle="Delegation Members Registry"
        itemCount={members.length}
        onConfirm={deleteAllMembers}
        onClose={() => setShowDeleteAll(false)}
      />

      {/* CSV Bulk Import Modal */}
      {(isAdmin || canUploadCsv) && (
        <CsvUploadModal
          isOpen={showCsvModal}
          onClose={() => setShowCsvModal(false)}
          onImport={async (list) => {
            const count = await batchAddMembers(list);
            setLastSavedMsg(`Imported ${count} member${count === 1 ? '' : 's'} via CSV.`);
            return count;
          }}
        />
      )}

      {/* Preview Tabular Report Modal */}
      <PreviewListModal
        isOpen={showPreviewModal}
        onClose={() => setShowPreviewModal(false)}
        moduleTitle="Delegation Members Masterlist"
        data={previewMembers}
        columns={previewColumns}
        getItemSport={(m) => m.sport}
        getItemGender={(m) => m.gender}
        getItemId={(m) => m.id}
        extraFilters={
          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            aria-label="Filter delegation roster by role"
            className="px-2.5 py-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-xs font-semibold focus:ring-2 focus:ring-emerald-500 outline-hidden"
          >
            <option value="All">All Roles</option>
            <option value="Athlete">Athletes</option>
            <option value="Coach">Coaches</option>
            <option value="Chaperone">Chaperones</option>
            <option value="Medical Staff">Medical Staff</option>
            <option value="Delegation Official">Delegation Officials</option>
          </select>
        }
        renderActions={(m) => (
          <div className="inline-flex items-center justify-end gap-1">
            <button
              type="button"
              onClick={() => {
                setShowPreviewModal(false);
                handleOpenEdit(m);
              }}
              className="p-1.5 text-slate-500 hover:text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950/50 rounded-lg transition-colors"
              title="Edit Delegation Member"
              aria-label={`Edit ${m.fullName}`}
            >
              <Pencil className="w-4 h-4" />
            </button>
            {canDelete && (
              <button
                type="button"
                onClick={() => setDeleteTarget({ id: m.id, name: m.fullName })}
                className="p-1.5 text-slate-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/50 rounded-lg transition-colors"
                title="Delete Delegation Member"
                aria-label={`Delete ${m.fullName}`}
              >
                <Trash2 className="w-4 h-4" />
              </button>
            )}
          </div>
        )}
      />

    </div>
  );
};
