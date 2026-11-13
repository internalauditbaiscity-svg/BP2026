import React, { useState } from 'react';
import { 
  UserCog, 
  UserPlus, 
  ShieldCheck, 
  Trash2, 
  ShieldAlert, 
  Check, 
  X, 
  KeyRound, 
  Pencil, 
  Table,
  CheckCircle2,
  Eye
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { DeleteConfirmationModal } from './DeleteConfirmationModal';
import { PreviewListModal, PreviewColumn } from './PreviewListModal';
import { UserRole, SportType, AppUserRecord } from '../types';

export const UserMaintenanceView: React.FC = () => {
  const { 
    currentUser, 
    isAdmin, 
    appUsers, 
    addUser, 
    deleteUser, 
    updateUserRole, 
    toggleUserDeletePermission,
    toggleUserPrintPermission,
    toggleUserCsvPermission,
    toggleUserUploadCsvPermission
  } = useAuth();

  const [showAddForm, setShowAddForm] = useState(false);
  const [email, setEmail] = useState('');
  const [fullName, setFullName] = useState('');
  const [role, setRole] = useState<UserRole>('Coach');
  const [sport, setSport] = useState<SportType>('Arnis');
  const [status, setStatus] = useState<AppUserRecord['status']>('Active');
  const [canDeleteAllowed, setCanDeleteAllowed] = useState(true);
  const [canPrintAllowed, setCanPrintAllowed] = useState(true);
  const [canExportCsvAllowed, setCanExportCsvAllowed] = useState(true);
  const [canUploadCsvAllowed, setCanUploadCsvAllowed] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showPreviewModal, setShowPreviewModal] = useState(false);
  const [lastSavedMsg, setLastSavedMsg] = useState<string | null>(null);

  // Edit role modal state
  const [editingUser, setEditingUser] = useState<AppUserRecord | null>(null);
  const [editRole, setEditRole] = useState<UserRole>('Coach');
  const [editSport, setEditSport] = useState<SportType>('General');
  const [editCanDelete, setEditCanDelete] = useState(true);
  const [editCanPrint, setEditCanPrint] = useState(true);
  const [editCanExportCsv, setEditCanExportCsv] = useState(true);
  const [editCanUploadCsv, setEditCanUploadCsv] = useState(true);

  // Delete modal
  const [deleteTarget, setDeleteTarget] = useState<{ id: string; name: string } | null>(null);

  // Administrator only access guard
  if (!isAdmin) {
    return (
      <div className="py-20 text-center max-w-md mx-auto space-y-3">
        <div className="p-4 bg-red-100 dark:bg-red-950/60 text-red-600 rounded-full w-16 h-16 mx-auto flex items-center justify-center">
          <ShieldAlert className="w-8 h-8" />
        </div>
        <h2 className="text-xl font-bold text-slate-900 dark:text-white">Administrator Access Only</h2>
        <p className="text-xs text-slate-500 leading-relaxed">
          User Maintenance, credential issuance, and role definitions are restricted exclusively to the App Administrator.
        </p>
      </div>
    );
  }

  const handleAddSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !fullName.trim()) {
      alert('Please provide full name and email.');
      return;
    }

    setIsSubmitting(true);
    try {
      await addUser({
        email: email.trim(),
        fullName: fullName.trim(),
        role,
        sport,
        status,
        canDelete: canDeleteAllowed,
        canPrint: canPrintAllowed,
        canExportCsv: canExportCsvAllowed,
        canUploadCsv: canUploadCsvAllowed,
      });

      setLastSavedMsg(`User access provisioned for ${fullName.trim()} (${role} • ${sport}).`);
      setShowAddForm(false);
      setEmail('');
      setFullName('');
      setCanDeleteAllowed(true);
      setCanPrintAllowed(true);
      setCanExportCsvAllowed(true);
      setCanUploadCsvAllowed(true);
    } catch (err) {
      console.error(err);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleOpenEdit = (u: AppUserRecord) => {
    setEditingUser(u);
    setEditRole(u.role);
    setEditSport(u.sport || 'General');
    setEditCanDelete(u.canDelete !== false);
    setEditCanPrint(u.canPrint !== false);
    setEditCanExportCsv(u.canExportCsv !== false);
    setEditCanUploadCsv(u.canUploadCsv !== false);
  };

  const handleSaveEditRole = async () => {
    if (!editingUser) return;
    await updateUserRole(editingUser.id, editRole, editSport, {
      canDelete: editCanDelete,
      canPrint: editCanPrint,
      canExportCsv: editCanExportCsv,
      canUploadCsv: editCanUploadCsv,
    });
    setEditingUser(null);
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    await deleteUser(deleteTarget.id);
    setDeleteTarget(null);
  };

  const userPreviewColumns: PreviewColumn<AppUserRecord>[] = [
    {
      header: 'User Details',
      width: '210px',
      accessor: (u) => {
        const isCurrent = currentUser?.email.toLowerCase() === u.email.toLowerCase();
        return (
          <div className="break-words [overflow-wrap:anywhere]">
            <div className="font-bold text-slate-900 dark:text-white flex flex-wrap items-center gap-1.5">
              <span>{u.fullName}</span>
              {isCurrent && (
                <span className="text-[10px] font-bold px-1.5 py-0.2 rounded bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                  YOU
                </span>
              )}
            </div>
            <div className="text-[11px] text-slate-400 font-mono break-words [overflow-wrap:anywhere]">{u.email}</div>
          </div>
        );
      },
      csvAccessor: (u) => `${u.fullName} (${u.email})`,
    },
    {
      header: 'Role',
      width: '125px',
      accessor: (u) => (
        <span className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold ${
          u.role === 'Administrator'
            ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-300'
            : u.role === 'Coach'
            ? 'bg-purple-100 text-purple-800 dark:bg-purple-950/80 dark:text-purple-300'
            : u.role === 'Medical Staff'
            ? 'bg-rose-100 text-rose-800 dark:bg-rose-950/80 dark:text-rose-300'
            : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
        }`}>
          {u.role}
        </span>
      ),
      csvAccessor: (u) => u.role,
    },
    {
      header: 'Sport',
      width: '105px',
      accessor: (u) => <span className="font-semibold text-slate-700 dark:text-slate-300">{u.sport || 'General'}</span>,
      csvAccessor: (u) => u.sport || 'General',
    },
    {
      header: 'Delete Rights',
      accessor: (u) => u.role === 'Administrator' ? (
        <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/60 px-2 py-0.5 rounded-lg border border-emerald-200 dark:border-emerald-800">
          <Check className="w-3 h-3" /> Admin
        </span>
      ) : (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            toggleUserDeletePermission(u.id, u.canDelete === false ? true : false);
          }}
          className={`px-2 py-1 rounded-lg text-[10px] font-bold transition-all inline-flex items-center gap-1 border ${
            u.canDelete !== false
              ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border-emerald-300 dark:border-emerald-800'
              : 'bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border-rose-300 dark:border-rose-800'
          }`}
        >
          {u.canDelete !== false ? <><Check className="w-3 h-3" /><span>Allowed</span></> : <><X className="w-3 h-3" /><span>Disabled</span></>}
        </button>
      ),
      csvAccessor: (u) => (u.role === 'Administrator' || u.canDelete !== false) ? 'Allowed' : 'Disabled',
    },
    {
      header: 'Print Report',
      accessor: (u) => u.role === 'Administrator' ? (
        <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/60 px-2 py-0.5 rounded-lg border border-emerald-200 dark:border-emerald-800">
          <Check className="w-3 h-3" /> Admin
        </span>
      ) : (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            toggleUserPrintPermission(u.id, u.canPrint === false ? true : false);
          }}
          className={`px-2 py-1 rounded-lg text-[10px] font-bold transition-all inline-flex items-center gap-1 border ${
            u.canPrint !== false
              ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border-emerald-300 dark:border-emerald-800'
              : 'bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border-rose-300 dark:border-rose-800'
          }`}
        >
          {u.canPrint !== false ? <><Check className="w-3 h-3" /><span>Allowed</span></> : <><X className="w-3 h-3" /><span>Disabled</span></>}
        </button>
      ),
      csvAccessor: (u) => (u.role === 'Administrator' || u.canPrint !== false) ? 'Allowed' : 'Disabled',
    },
    {
      header: 'Export CSV',
      accessor: (u) => u.role === 'Administrator' ? (
        <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/60 px-2 py-0.5 rounded-lg border border-emerald-200 dark:border-emerald-800">
          <Check className="w-3 h-3" /> Admin
        </span>
      ) : (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            toggleUserCsvPermission(u.id, u.canExportCsv === false ? true : false);
          }}
          className={`px-2 py-1 rounded-lg text-[10px] font-bold transition-all inline-flex items-center gap-1 border ${
            u.canExportCsv !== false
              ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border-emerald-300 dark:border-emerald-800'
              : 'bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border-rose-300 dark:border-rose-800'
          }`}
        >
          {u.canExportCsv !== false ? <><Check className="w-3 h-3" /><span>Allowed</span></> : <><X className="w-3 h-3" /><span>Disabled</span></>}
        </button>
      ),
      csvAccessor: (u) => (u.role === 'Administrator' || u.canExportCsv !== false) ? 'Allowed' : 'Disabled',
    },
    {
      header: 'Upload CSV',
      accessor: (u) => u.role === 'Administrator' ? (
        <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/60 px-2 py-0.5 rounded-lg border border-emerald-200 dark:border-emerald-800">
          <Check className="w-3 h-3" /> Admin
        </span>
      ) : (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            toggleUserUploadCsvPermission(u.id, u.canUploadCsv === false ? true : false);
          }}
          className={`px-2 py-1 rounded-lg text-[10px] font-bold transition-all inline-flex items-center gap-1 border ${
            u.canUploadCsv !== false
              ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border-emerald-300 dark:border-emerald-800'
              : 'bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border-rose-300 dark:border-rose-800'
          }`}
        >
          {u.canUploadCsv !== false ? <><Check className="w-3 h-3" /><span>Allowed</span></> : <><X className="w-3 h-3" /><span>Disabled</span></>}
        </button>
      ),
      csvAccessor: (u) => (u.role === 'Administrator' || u.canUploadCsv !== false) ? 'Allowed' : 'Disabled',
    },
    {
      header: 'Status',
      width: '85px',
      accessor: (u) => (
        <span className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold ${
          u.status === 'Active' ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700'
        }`}>
          {u.status}
        </span>
      ),
      csvAccessor: (u) => u.status,
    },
    {
      header: 'Created',
      width: '96px',
      accessor: (u) => (u.createdAt ? u.createdAt.slice(0, 10) : '-'),
      csvAccessor: (u) => u.createdAt || '',
      className: 'font-mono tabular-nums text-[11px] text-slate-500',
    },
  ];

  return (
    <div className="space-y-6 pb-20 lg:pb-8">
      
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-xl font-bold text-slate-900 dark:text-white">User Maintenance & Role Management</h2>
            <span className="text-xs px-2.5 py-0.5 rounded-full font-bold bg-emerald-100 dark:bg-emerald-950/80 text-emerald-700 dark:text-emerald-300">
              Admin Exclusive
            </span>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Create user access, configure authentication credentials, and assign role definitions for delegation staff.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowPreviewModal(true)}
            className="px-3.5 py-2.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 font-bold text-xs rounded-xl shadow-xs transition-all flex items-center justify-center gap-1.5 shrink-0 border border-slate-300 dark:border-slate-700"
            title="View authorized app users in Preview List"
          >
            <Table className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
            <span>Preview List</span>
          </button>

          <button
            onClick={() => setShowAddForm(!showAddForm)}
            className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 text-white font-bold text-xs rounded-xl shadow-md transition-all flex items-center justify-center gap-2 shrink-0"
          >
            {showAddForm ? <X className="w-4 h-4" /> : <UserPlus className="w-4 h-4" />}
            {showAddForm ? 'Cancel Creation' : 'Create New User Access'}
          </button>
        </div>
      </div>

      {/* Role Definitions Architecture Card */}
      <div className="bg-slate-50 dark:bg-slate-800/40 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-3">
        <h3 className="font-bold text-slate-900 dark:text-white text-sm flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-emerald-600" />
          Role Definitions & Permission Matrix
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
          <div className="p-3 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700">
            <span className="font-bold text-emerald-600 dark:text-emerald-400 uppercase text-[11px]">Administrator</span>
            <p className="text-slate-600 dark:text-slate-300 mt-1">
              Full privileges: User maintenance, role management, daily CSV/PDF report extraction, audit trail review, and delete authorizations.
            </p>
          </div>
          <div className="p-3 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700">
            <span className="font-bold text-purple-600 dark:text-purple-400 uppercase text-[11px]">Coach</span>
            <p className="text-slate-600 dark:text-slate-300 mt-1">
              Whereabouts check-in for team, practice drills and duration logging, match results, and athlete registration.
            </p>
          </div>
          <div className="p-3 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700">
            <span className="font-bold text-blue-600 dark:text-blue-400 uppercase text-[11px]">Chaperone</span>
            <p className="text-slate-600 dark:text-slate-300 mt-1">
              Curfew check-in, billeting room headcounts, meal distribution and claiming, and athlete welfare reporting.
            </p>
          </div>
          <div className="p-3 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700">
            <span className="font-bold text-rose-600 dark:text-rose-400 uppercase text-[11px]">Medical Staff</span>
            <p className="text-slate-600 dark:text-slate-300 mt-1">
              Daily temperature logging (°C), injury reporting, treatment notes, and medical clearance/holds.
            </p>
          </div>
          <div className="p-3 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700">
            <span className="font-bold text-amber-600 dark:text-amber-400 uppercase text-[11px]">Delegation Official</span>
            <p className="text-slate-600 dark:text-slate-300 mt-1">
              Read-only and monitoring oversight of delegation schedule, medal standings, and roster status.
            </p>
          </div>
        </div>
      </div>

      {/* User Creation Form */}
      {showAddForm && (
        <form onSubmit={handleAddSubmit} className="bg-white dark:bg-slate-900 p-6 rounded-2xl border-2 border-emerald-500/50 dark:border-emerald-500/40 shadow-xl space-y-4 animate-in fade-in">
          <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
            <h3 className="font-bold text-slate-900 dark:text-white text-base flex items-center gap-2">
              <UserPlus className="w-5 h-5 text-emerald-600" />
              Provision New User Access & Credentials
            </h3>
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="text-xs text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
            >
              Cancel
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                Full Name
              </label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="e.g. Coach Roberto Aguilar"
                className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500 outline-hidden"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                Authorized Email / Username
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="e.g. coach.taekwondo@bais.gov.ph"
                className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500 outline-hidden"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                Assigned Role
              </label>
              <select
                value={role}
                onChange={(e) => setRole(e.target.value as UserRole)}
                className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500 outline-hidden font-bold"
              >
                <option value="Administrator">Administrator</option>
                <option value="Coach">Coach</option>
                <option value="Chaperone">Chaperone</option>
                <option value="Medical Staff">Medical Staff</option>
                <option value="Delegation Official">Delegation Official</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                Assigned Sport Discipline
              </label>
              <select
                value={sport}
                onChange={(e) => setSport(e.target.value as SportType)}
                className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500 outline-hidden"
              >
                <option value="General">General / All Delegation</option>
                <option value="Arnis">Arnis</option>
                <option value="Taekwondo">Taekwondo</option>
                <option value="Athletics">Athletics</option>
                <option value="Futsal">Futsal</option>
                <option value="3x3 Basketball">3x3 Basketball</option>
                <option value="Beach Volleyball">Beach Volleyball</option>
                <option value="Badminton">Badminton</option>
                <option value="Table Tennis">Table Tennis</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                Account Status
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as any)}
                className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500 outline-hidden font-bold"
              >
                <option value="Active">🟢 Active</option>
                <option value="Inactive">🟡 Inactive</option>
                <option value="Suspended">🔴 Suspended</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                Default Access PIN
              </label>
              <div className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-xs font-mono font-bold flex items-center justify-between">
                <span>Default: 1234 (or 2026 for Admin)</span>
                <KeyRound className="w-3.5 h-3.5 text-slate-400" />
              </div>
            </div>
          </div>

          {/* User Feature Permissions */}
          <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-2">
            <span className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider block">
              Feature & Command Permissions
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <label className="flex items-center gap-2 cursor-pointer p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60">
                <input
                  type="checkbox"
                  checked={canDeleteAllowed}
                  onChange={(e) => setCanDeleteAllowed(e.target.checked)}
                  className="w-4 h-4 text-emerald-600 rounded-sm"
                />
                <div className="text-xs">
                  <span className="font-bold text-slate-800 dark:text-slate-200 block">Record Deletions</span>
                  <span className="text-[10px] text-slate-500">Allow delete in all modules</span>
                </div>
              </label>

              <label className="flex items-center gap-2 cursor-pointer p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60">
                <input
                  type="checkbox"
                  checked={canPrintAllowed}
                  onChange={(e) => setCanPrintAllowed(e.target.checked)}
                  className="w-4 h-4 text-emerald-600 rounded-sm"
                />
                <div className="text-xs">
                  <span className="font-bold text-slate-800 dark:text-slate-200 block">Print Reports</span>
                  <span className="text-[10px] text-slate-500">Preview modal print</span>
                </div>
              </label>

              <label className="flex items-center gap-2 cursor-pointer p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60">
                <input
                  type="checkbox"
                  checked={canExportCsvAllowed}
                  onChange={(e) => setCanExportCsvAllowed(e.target.checked)}
                  className="w-4 h-4 text-emerald-600 rounded-sm"
                />
                <div className="text-xs">
                  <span className="font-bold text-slate-800 dark:text-slate-200 block">Export to CSV</span>
                  <span className="text-[10px] text-slate-500">Preview modal export</span>
                </div>
              </label>

              <label className="flex items-center gap-2 cursor-pointer p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60">
                <input
                  type="checkbox"
                  checked={canUploadCsvAllowed}
                  onChange={(e) => setCanUploadCsvAllowed(e.target.checked)}
                  className="w-4 h-4 text-emerald-600 rounded-sm"
                />
                <div className="text-xs">
                  <span className="font-bold text-slate-800 dark:text-slate-200 block">Upload CSV (Registry)</span>
                  <span className="text-[10px] text-slate-500">Bulk import members</span>
                </div>
              </label>
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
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
              {isSubmitting ? 'Provisioning...' : 'Save User Access'}
            </button>
          </div>
        </form>
      )}

      {/* Creation Confirmation Banner */}
      {lastSavedMsg && (
        <div className="bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-300 dark:border-emerald-800 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3 animate-in fade-in">
          <div className="flex items-center gap-2.5 text-xs text-emerald-900 dark:text-emerald-200">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <div>
              <span className="font-bold block">User Credential Saved</span>
              <span>{lastSavedMsg} Open <strong>Preview List</strong> to manage roles and permissions.</span>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowPreviewModal(true)}
              className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl transition-colors flex items-center gap-1.5"
            >
              <Eye className="w-3.5 h-3.5" />
              Open Preview List
            </button>
            <button
              type="button"
              onClick={() => setLastSavedMsg(null)}
              className="p-1.5 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-900/50 rounded-lg"
              aria-label="Dismiss message"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Preview-Only Display Card (Minimizes Display Usage) */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 sm:p-8 text-center space-y-3 shadow-xs">
        <div className="w-12 h-12 rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mx-auto">
          <UserCog className="w-6 h-6" />
        </div>
        <div className="space-y-1 max-w-md mx-auto">
          <h3 className="font-bold text-sm text-slate-900 dark:text-white">
            {appUsers.length} Authorized App User{appUsers.length === 1 ? '' : 's'} Stored
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
            Created user credentials are hidden from the main workspace to minimize display usage. Open Preview List to inspect users, toggle permissions, edit roles, or export CSV.
          </p>
        </div>
        <div className="pt-1">
          <button
            type="button"
            onClick={() => setShowPreviewModal(true)}
            className="px-4 py-2.5 bg-slate-900 hover:bg-slate-800 dark:bg-slate-800 dark:hover:bg-slate-700 text-white font-bold text-xs rounded-xl shadow-xs transition-all inline-flex items-center gap-2"
          >
            <Table className="w-4 h-4 text-emerald-400" />
            <span>Preview List ({appUsers.length})</span>
          </button>
        </div>
      </div>

      {/* Edit Role Modal */}
      {editingUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-md w-full border border-slate-200 dark:border-slate-800 shadow-2xl p-6 space-y-4">
            <h3 className="font-bold text-slate-900 dark:text-white text-base">
              Update Role for {editingUser.fullName}
            </h3>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                Select Role
              </label>
              <select
                value={editRole}
                onChange={(e) => setEditRole(e.target.value as UserRole)}
                className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-bold"
              >
                <option value="Administrator">Administrator</option>
                <option value="Coach">Coach</option>
                <option value="Chaperone">Chaperone</option>
                <option value="Medical Staff">Medical Staff</option>
                <option value="Delegation Official">Delegation Official</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                Assigned Sport
              </label>
              <select
                value={editSport}
                onChange={(e) => setEditSport(e.target.value as SportType)}
                className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-semibold"
              >
                <option value="General">General</option>
                <option value="Arnis">Arnis</option>
                <option value="Taekwondo">Taekwondo</option>
                <option value="Athletics">Athletics</option>
                <option value="Futsal">Futsal</option>
                <option value="3x3 Basketball">3x3 Basketball</option>
                <option value="Beach Volleyball">Beach Volleyball</option>
                <option value="Badminton">Badminton</option>
                <option value="Table Tennis">Table Tennis</option>
              </select>
            </div>

            {editingUser.role !== 'Administrator' && (
              <div className="pt-2 border-t border-slate-200 dark:border-slate-800 space-y-2">
                <span className="text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider block">
                  User Command Permissions
                </span>

                <label className="flex items-center gap-2 cursor-pointer p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60">
                  <input
                    type="checkbox"
                    checked={editCanDelete}
                    onChange={(e) => setEditCanDelete(e.target.checked)}
                    className="w-4 h-4 text-emerald-600 rounded-sm"
                  />
                  <div className="text-xs">
                    <span className="font-bold text-slate-900 dark:text-white block">Allow Record Deletions</span>
                    <span className="text-slate-500 text-[11px]">Allow erasing records in modules.</span>
                  </div>
                </label>

                <label className="flex items-center gap-2 cursor-pointer p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60">
                  <input
                    type="checkbox"
                    checked={editCanPrint}
                    onChange={(e) => setEditCanPrint(e.target.checked)}
                    className="w-4 h-4 text-emerald-600 rounded-sm"
                  />
                  <div className="text-xs">
                    <span className="font-bold text-slate-900 dark:text-white block">Allow Print Reports</span>
                    <span className="text-slate-500 text-[11px]">Display Print button in preview modal.</span>
                  </div>
                </label>

                <label className="flex items-center gap-2 cursor-pointer p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60">
                  <input
                    type="checkbox"
                    checked={editCanExportCsv}
                    onChange={(e) => setEditCanExportCsv(e.target.checked)}
                    className="w-4 h-4 text-emerald-600 rounded-sm"
                  />
                  <div className="text-xs">
                    <span className="font-bold text-slate-900 dark:text-white block">Allow Export to CSV</span>
                    <span className="text-slate-500 text-[11px]">Display Export CSV button in preview modal.</span>
                  </div>
                </label>

                <label className="flex items-center gap-2 cursor-pointer p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60">
                  <input
                    type="checkbox"
                    checked={editCanUploadCsv}
                    onChange={(e) => setEditCanUploadCsv(e.target.checked)}
                    className="w-4 h-4 text-emerald-600 rounded-sm"
                  />
                  <div className="text-xs">
                    <span className="font-bold text-slate-900 dark:text-white block">Allow Registry CSV Upload</span>
                    <span className="text-slate-500 text-[11px]">Display Upload CSV button in Registry module.</span>
                  </div>
                </label>
              </div>
            )}

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingUser(null)}
                className="px-4 py-2 text-xs font-bold text-slate-600 dark:text-slate-400 hover:bg-slate-100 rounded-xl"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveEditRole}
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl"
              >
                Save Role
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      <DeleteConfirmationModal
        isOpen={Boolean(deleteTarget)}
        title="Permanently Erase User Account"
        itemName={deleteTarget?.name || 'User Account'}
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />

      {/* Preview Tabular Report Modal */}
      <PreviewListModal
        isOpen={showPreviewModal}
        onClose={() => setShowPreviewModal(false)}
        moduleTitle="Authorized App User Credentials"
        categoryName="User Account"
        data={appUsers}
        columns={userPreviewColumns}
        getItemSport={(u) => u.sport || 'General'}
        getItemId={(u) => u.id}
        renderActions={(u) => {
          const isCurrent = currentUser?.email.toLowerCase() === u.email.toLowerCase();
          return (
            <div className="inline-flex items-center justify-end gap-1">
              <button
                type="button"
                onClick={() => {
                  setShowPreviewModal(false);
                  handleOpenEdit(u);
                }}
                className="p-1.5 text-slate-500 hover:text-emerald-600 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
                title="Edit User Role"
                aria-label={`Edit ${u.fullName}`}
              >
                <Pencil className="w-3.5 h-3.5" />
              </button>
              {!isCurrent && (
                <button
                  type="button"
                  onClick={() => setDeleteTarget({ id: u.id, name: `${u.fullName} (${u.email})` })}
                  className="p-1.5 text-slate-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/50 rounded-lg transition-colors"
                  title="Delete User Credentials"
                  aria-label={`Delete ${u.fullName}`}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          );
        }}
      />

    </div>
  );
};
