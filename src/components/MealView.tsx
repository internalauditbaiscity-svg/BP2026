import React, { useState } from 'react';
import { 
  UtensilsCrossed, 
  CheckCircle, 
  Clock, 
  Calendar, 
  Trash2, 
  Users, 
  Sparkles,
  CheckCircle2,
  Eye,
  X,
  Table
} from 'lucide-react';
import { useData } from '../context/DataContext';
import { useAuth } from '../context/AuthContext';
import { computeMealStats } from '../utils/pureLogic';
import { DeleteConfirmationModal } from './DeleteConfirmationModal';
import { AdminDeleteAllModal } from './AdminDeleteAllModal';
import { PreviewListModal, PreviewColumn } from './PreviewListModal';
import { MealType, MealRecord } from '../types';

const MEAL_TYPES: MealType[] = [
  'Breakfast', 
  'AM Snack', 
  'Lunch', 
  'PM Snack', 
  'Dinner', 
  'Sports Drink', 
  'Vitamins'
];

export const MealView: React.FC = () => {
  const { members, mealLogs, claimMeal, batchCreateMealsForDate, deleteMealRecord, deleteAllMealLogs } = useData();
  const { currentUser, isAdmin, canDelete } = useAuth();

  const [selectedDate, setSelectedDate] = useState('2026-12-10');
  const [activeMealType, setActiveMealType] = useState<MealType>('Breakfast');
  const [roleFilter, setRoleFilter] = useState('All');
  const [isGenerating, setIsGenerating] = useState(false);
  const [showDeleteAll, setShowDeleteAll] = useState(false);
  const [showPreviewModal, setShowPreviewModal] = useState(false);
  const [previewScope, setPreviewScope] = useState<'active' | 'all'>('active');
  const [lastSavedMsg, setLastSavedMsg] = useState<string | null>(null);

  // Access control: only users with credentials as "Delegation Official" (or Super Administrator)
  const isDelegationOfficial = currentUser?.role === 'Delegation Official' || currentUser?.role === 'Administrator';

  // Delete modal
  const [deleteTarget, setDeleteTarget] = useState<{ id: string; desc: string } | null>(null);

  // Meals for this date & type
  const currentMeals = mealLogs.filter(m => m.date === selectedDate && m.mealType === activeMealType);
  const stats = computeMealStats(currentMeals);

  const handleGenerateRoster = async () => {
    if (!isDelegationOfficial) {
      alert('Access restricted: Only Delegation Officials are authorized to generate meal and nutrition rosters.');
      return;
    }
    setIsGenerating(true);
    try {
      const count = await batchCreateMealsForDate(selectedDate, activeMealType);
      setPreviewScope('active');
      setLastSavedMsg(`Generated ${count} ${activeMealType} voucher record${count === 1 ? '' : 's'} for ${selectedDate}.`);
    } catch (err) {
      console.error(err);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleToggleClaim = async (id: string, currentClaimed: boolean) => {
    await claimMeal(id, !currentClaimed, currentUser?.fullName || 'Mess Hall Staff');
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    await deleteMealRecord(deleteTarget.id);
    setDeleteTarget(null);
  };

  const previewMeals = (previewScope === 'active' ? currentMeals : mealLogs).filter(m => {
    if (roleFilter !== 'All' && m.memberRole !== roleFilter) return false;
    return true;
  });

  const previewColumns: PreviewColumn<MealRecord>[] = [
    { header: 'Date', accessor: (m) => m.date, width: '100px', className: 'font-mono tabular-nums' },
    { 
      header: 'Supply / Meal', 
      width: '115px',
      accessor: (m) => (
        <span className="inline-block font-bold text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/60 px-2 py-0.5 rounded-md border border-amber-200 dark:border-amber-800 text-[11px]">
          {m.mealType}
        </span>
      ), 
      csvAccessor: (m) => m.mealType 
    },
    { 
      header: 'Delegation Member', 
      width: '175px',
      accessor: (m) => (
        <div>
          <div className="font-bold text-slate-900 dark:text-white">{m.memberName}</div>
          <div className="text-[10px] text-slate-400">{m.memberRole}</div>
        </div>
      ), 
      csvAccessor: (m) => m.memberName 
    },
    { 
      header: 'Sport', 
      width: '120px',
      accessor: (m) => (
        <span className="inline-block px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
          {m.sport}
        </span>
      ), 
      csvAccessor: (m) => m.sport 
    },
    { 
      header: 'Status', 
      width: '115px',
      accessor: (m) => (
        <span className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold ${
          m.claimed ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300' : 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
        }`}>
          {m.claimed ? 'Claimed' : 'Pending Claim'}
        </span>
      ), 
      csvAccessor: (m) => m.claimed ? 'Claimed' : 'Pending' 
    },
    { 
      header: 'Claimed By / Info', 
      width: '175px',
      accessor: (m) => {
        if (!m.claimed) return <span className="text-slate-400 text-[11px]">—</span>;
        const formattedTime = m.claimedAt
          ? (m.claimedAt.includes('T') ? new Date(m.claimedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : m.claimedAt)
          : '';
        return (
          <span className="text-slate-600 dark:text-slate-400 text-[11px]">
            {m.claimedBy || 'Verified'} {formattedTime ? `(${formattedTime})` : ''}
          </span>
        );
      },
      csvAccessor: (m) => m.claimedBy || ''
    },
  ];

  return (
    <div className="space-y-6 pb-20 lg:pb-8">
      
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-xl font-bold text-slate-900 dark:text-white">Meal & Nutrition Distribution</h2>
            <span className="text-xs px-2.5 py-0.5 rounded-full font-bold bg-amber-100 dark:bg-amber-950/80 text-amber-700 dark:text-amber-300">
              Catering & Supplies
            </span>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Track daily meals, snacks, sports drinks, and vitamin supplements for athletes, coaches, and delegation staff.
          </p>
        </div>

        <div className="flex items-center flex-wrap gap-2">
          {/* Preview List Button */}
          <button
            type="button"
            onClick={() => setShowPreviewModal(true)}
            className="px-3.5 py-2.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 font-bold text-xs rounded-xl border border-slate-300 dark:border-slate-700 transition-colors flex items-center gap-1.5 shadow-2xs"
            title="Open printable tabular report preview"
          >
            <Users className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
            <span>Preview List</span>
          </button>

          {isAdmin && mealLogs.length > 0 && (
            <button
              type="button"
              onClick={() => setShowDeleteAll(true)}
              className="px-3.5 py-2.5 bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/40 dark:hover:bg-rose-900/50 text-rose-700 dark:text-rose-300 border border-rose-300 dark:border-rose-800 font-bold text-xs rounded-xl shadow-xs transition-all flex items-center justify-center gap-1.5 shrink-0"
              title="Delete all meal records (Admin only)"
            >
              <Trash2 className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400" />
              <span>Delete All</span>
            </button>
          )}

          {/* Generate Roster: Only Delegation Officials (and Admin) */}
          {isDelegationOfficial ? (
            <button
              onClick={handleGenerateRoster}
              disabled={isGenerating || members.length === 0}
              className="px-4 py-2.5 bg-amber-600 hover:bg-amber-700 active:bg-amber-800 text-white font-bold text-xs rounded-xl shadow-md transition-all flex items-center justify-center gap-2 shrink-0 disabled:opacity-50"
            >
              <Sparkles className="w-4 h-4" />
              {isGenerating ? 'Generating...' : `Generate Roster for ${activeMealType}`}
            </button>
          ) : (
            <span className="text-[11px] font-bold text-slate-500 bg-slate-100 dark:bg-slate-800 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700">
              Roster generation restricted to Delegation Officials
            </span>
          )}
        </div>
      </div>

      {/* Date & Meal Type Selector Bar */}
      <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <Calendar className="w-4 h-4 text-slate-400" />
          <input
            type="date"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            className="px-3 py-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-xs font-bold focus:ring-2 focus:ring-amber-500 outline-hidden"
          />
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 max-w-full">
          {MEAL_TYPES.map((type) => (
            <button
              key={type}
              onClick={() => setActiveMealType(type)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
                activeMealType === type
                  ? 'bg-amber-600 text-white shadow-xs'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {type}
            </button>
          ))}
        </div>
      </div>

      {/* Progress & Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase">Meals Claimed</span>
            <CheckCircle className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-2xl font-extrabold text-emerald-600 dark:text-emerald-400 mt-1">
            {stats.claimed} / {stats.total}
          </div>
          <div className="w-full bg-slate-100 dark:bg-slate-800 h-2 rounded-full overflow-hidden mt-2">
            <div
              className="bg-emerald-500 h-full rounded-full transition-all duration-300"
              style={{ width: `${stats.claimRate}%` }}
            />
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase">Unclaimed / Pending</span>
            <Clock className="w-4 h-4 text-amber-600" />
          </div>
          <div className="text-2xl font-extrabold text-amber-600 dark:text-amber-400 mt-1">
            {stats.pending}
          </div>
          <p className="text-[11px] text-slate-400 mt-0.5">Awaiting meal collection</p>
        </div>

        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase">Claim Percentage</span>
            <UtensilsCrossed className="w-4 h-4 text-purple-600" />
          </div>
          <div className="text-2xl font-extrabold text-slate-900 dark:text-white mt-1">
            {stats.claimRate}%
          </div>
          <p className="text-[11px] text-slate-400 mt-0.5">Overall distribution completion</p>
        </div>
      </div>

      {/* Creation Confirmation Banner */}
      {lastSavedMsg && (
        <div className="bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-800 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3 animate-in fade-in">
          <div className="flex items-center gap-2.5 text-xs text-amber-900 dark:text-amber-200">
            <CheckCircle2 className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0" />
            <div>
              <span className="font-bold block">Meal Roster Updated</span>
              <span>{lastSavedMsg} Open <strong>Preview List</strong> to view or claim meals.</span>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowPreviewModal(true)}
              className="px-3 py-1.5 bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs rounded-xl transition-colors flex items-center gap-1.5"
            >
              <Eye className="w-3.5 h-3.5" />
              Open Preview List
            </button>
            <button
              type="button"
              onClick={() => setLastSavedMsg(null)}
              className="p-1.5 text-amber-700 dark:text-amber-300 hover:bg-amber-100 dark:hover:bg-amber-900/50 rounded-lg"
              aria-label="Dismiss message"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Preview-Only Display Card (Minimizes Display Usage) */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 sm:p-8 text-center space-y-3 shadow-xs">
        <div className="w-12 h-12 rounded-2xl bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 flex items-center justify-center mx-auto">
          <UtensilsCrossed className="w-6 h-6" />
        </div>
        <div className="space-y-1 max-w-md mx-auto">
          <h3 className="font-bold text-sm text-slate-900 dark:text-white">
            {currentMeals.length === 0
              ? `No Meal Records for ${activeMealType} on ${selectedDate}`
              : `${currentMeals.length} ${activeMealType} Voucher${currentMeals.length === 1 ? '' : 's'} Stored (${mealLogs.length} Total)`}
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
            {currentMeals.length === 0
              ? `Delegation Officials can generate vouchers above, or open Preview List to inspect all ${mealLogs.length} meal records across dates.`
              : 'Created meal vouchers are hidden from the main workspace to minimize display usage. Open Preview List to inspect rosters, claim meals, print, or export.'}
          </p>
        </div>
        <div className="pt-1">
          <button
            type="button"
            onClick={() => setShowPreviewModal(true)}
            className="px-4 py-2.5 bg-slate-900 hover:bg-slate-800 dark:bg-slate-800 dark:hover:bg-slate-700 text-white font-bold text-xs rounded-xl shadow-xs transition-all inline-flex items-center gap-2"
          >
            <Table className="w-4 h-4 text-amber-400" />
            <span>Preview List ({currentMeals.length > 0 ? currentMeals.length : mealLogs.length})</span>
          </button>
        </div>
      </div>

      {/* Delete Confirmation Modal */}
      <DeleteConfirmationModal
        isOpen={Boolean(deleteTarget)}
        title="Erase Meal Record"
        itemName={deleteTarget?.desc || 'Meal'}
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />

      {/* Admin Security Purge Modal */}
      <AdminDeleteAllModal
        isOpen={showDeleteAll}
        moduleTitle="Meal Claiming Records"
        itemCount={mealLogs.length}
        onConfirm={deleteAllMealLogs}
        onClose={() => setShowDeleteAll(false)}
      />

      {/* Preview Tabular Report Modal */}
      <PreviewListModal
        isOpen={showPreviewModal}
        onClose={() => setShowPreviewModal(false)}
        moduleTitle="Meal & Nutrition Distribution"
        categoryName="Claim Record"
        data={previewMeals}
        columns={previewColumns}
        getItemSport={(m) => m.sport}
        getItemId={(m) => m.id}
        extraFilters={
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={previewScope}
              onChange={(e) => setPreviewScope(e.target.value as 'active' | 'all')}
              className="px-2.5 py-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-xs font-semibold focus:ring-2 focus:ring-emerald-500 outline-hidden"
            >
              <option value="active">{selectedDate} • {activeMealType} ({currentMeals.length})</option>
              <option value="all">All Dates & Supplies ({mealLogs.length})</option>
            </select>
            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              className="px-2.5 py-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-xs font-semibold focus:ring-2 focus:ring-emerald-500 outline-hidden"
            >
              <option value="All">All Delegation Roles</option>
              <option value="Athlete">Athletes</option>
              <option value="Coach">Coaches</option>
              <option value="Chaperone">Chaperones</option>
              <option value="Medical Staff">Medical Staff</option>
              <option value="Delegation Official">Delegation Officials</option>
            </select>
          </div>
        }
        renderActions={(meal) => (
          <div className="inline-flex items-center justify-end gap-1.5">
            <button
              type="button"
              onClick={() => handleToggleClaim(meal.id, meal.claimed)}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-colors ${
                meal.claimed
                  ? 'bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-300'
                  : 'bg-emerald-600 text-white hover:bg-emerald-700 shadow-xs'
              }`}
            >
              {meal.claimed ? 'Mark Unclaimed' : 'Claim Meal'}
            </button>
            {canDelete && (
              <button
                type="button"
                onClick={() => setDeleteTarget({ id: meal.id, desc: `${meal.memberName}'s ${meal.mealType}` })}
                className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/50 rounded-lg transition-colors"
                title="Delete Meal Record"
                aria-label={`Delete meal for ${meal.memberName}`}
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
