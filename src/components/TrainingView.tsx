import React, { useState } from 'react';
import { 
  Dumbbell, 
  Plus, 
  Pencil, 
  Trash2, 
  X, 
  Check, 
  Award, 
  Timer,
  Table,
  CheckCircle2,
  Eye,
  UserCheck,
  UserX
} from 'lucide-react';
import { useData } from '../context/DataContext';
import { useAuth } from '../context/AuthContext';
import { calculateDurationMinutes, computeTrainingSummary, computeTrainingAttendance } from '../utils/pureLogic';
import { DeleteConfirmationModal } from './DeleteConfirmationModal';
import { AdminDeleteAllModal } from './AdminDeleteAllModal';
import { PreviewListModal, PreviewColumn } from './PreviewListModal';
import { SportType, TrainingRecord } from '../types';

export const TrainingView: React.FC = () => {
  const { members, trainingLogs, saveTraining, deleteTraining, deleteAllTrainingLogs } = useData();
  const { currentUser, isAdmin, canDelete } = useAuth();

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showDeleteAll, setShowDeleteAll] = useState(false);
  const [showPreviewModal, setShowPreviewModal] = useState(false);

  // Form Fields
  const [date, setDate] = useState('2026-12-10');
  const [sport, setSport] = useState<SportType>(
    currentUser?.sport && currentUser.sport !== 'General' ? currentUser.sport : 'Arnis'
  );
  const [drillFocus, setDrillFocus] = useState('');
  const [startTime, setStartTime] = useState('07:00');
  const [endTime, setEndTime] = useState('09:00');
  const [venue, setVenue] = useState('Main Sports Complex Hall B');
  const [coachInCharge, setCoachInCharge] = useState(currentUser?.fullName || 'Coach Roberto Aguilar');
  const [notes, setNotes] = useState('');
  const [selectedAthletes, setSelectedAthletes] = useState<string[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [lastSavedMsg, setLastSavedMsg] = useState<string | null>(null);

  // Delete modal
  const [deleteTarget, setDeleteTarget] = useState<{ id: string; desc: string } | null>(null);

  // Computed duration
  const durationMinutes = calculateDurationMinutes(startTime, endTime);
  const durationHours = (durationMinutes / 60).toFixed(1);

  // Athletes for the current sport
  const sportAthletes = members.filter(m => m.role === 'Athlete' && (m.sport === sport || sport === 'General'));

  const handleOpenCreate = () => {
    setEditingId(null);
    setDrillFocus('');
    setStartTime('07:00');
    setEndTime('09:00');
    setNotes('');
    setSelectedAthletes([]);
    setShowForm(true);
  };

  const handleOpenEdit = (t: TrainingRecord) => {
    setEditingId(t.id);
    setDate(t.date);
    setSport(t.sport);
    setDrillFocus(t.drillFocus);
    setStartTime(t.startTime);
    setEndTime(t.endTime);
    setVenue(t.venue);
    setCoachInCharge(t.coachInCharge);
    setNotes(t.notes);
    setSelectedAthletes(t.participatingAthletes || []);
    setShowForm(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleCancel = () => {
    setShowForm(false);
    setEditingId(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!drillFocus.trim()) {
      alert('Please specify the drill focus or training game.');
      return;
    }

    setIsSubmitting(true);
    try {
      await saveTraining({
        date,
        sport,
        drillFocus: drillFocus.trim(),
        startTime,
        endTime,
        durationMinutes,
        venue: venue.trim(),
        participantCount: selectedAthletes.length || 1,
        participatingAthletes: selectedAthletes,
        coachInCharge: coachInCharge.trim(),
        notes: notes.trim(),
      }, editingId || undefined);

      setLastSavedMsg(`${editingId ? 'Updated' : 'Recorded'} training drill "${drillFocus.trim()}" (${sport}).`);
      handleCancel();
    } catch (err) {
      console.error(err);
    } finally {
      setIsSubmitting(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    await deleteTraining(deleteTarget.id);
    setDeleteTarget(null);
  };

  const summary = computeTrainingSummary(trainingLogs);

  const previewColumns: PreviewColumn<TrainingRecord>[] = [
    { header: 'Date', accessor: (t) => t.date, width: '105px', className: 'font-mono tabular-nums text-xs' },
    { header: 'Time', accessor: (t) => `${t.startTime} - ${t.endTime}`, width: '130px', className: 'font-bold tabular-nums' },
    { header: 'Duration', accessor: (t) => `${t.durationMinutes} min (${(t.durationMinutes / 60).toFixed(1)}h)`, width: '125px', className: 'tabular-nums' },
    { header: 'Sport', accessor: (t) => t.sport, width: '125px', className: 'font-semibold text-purple-600 dark:text-purple-400' },
    { header: 'Venue', accessor: (t) => t.venue, width: '215px' },
    { header: 'Coach', accessor: (t) => t.coachInCharge, width: '175px' },
  ];

  const exportColumns: PreviewColumn<TrainingRecord>[] = [
    ...previewColumns,
    { header: 'Drill Focus', accessor: (t) => t.drillFocus },
    {
      header: 'Present Team Members',
      accessor: (t) => {
        const { present } = computeTrainingAttendance(t, members);
        return present.map((p) => p.fullName).join('; ') || 'None';
      },
    },
    {
      header: 'Absent Team Members',
      accessor: (t) => {
        const { absent } = computeTrainingAttendance(t, members);
        return absent.map((a) => a.fullName).join('; ') || 'None';
      },
    },
    { header: 'Coach Feedback', accessor: (t) => t.notes || '-' },
  ];

  return (
    <div className="space-y-6 pb-20 lg:pb-8">
      
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-xl font-bold text-slate-900 dark:text-white">Training & Practice Monitoring</h2>
            <span className="text-xs px-2.5 py-0.5 rounded-full font-bold bg-purple-100 dark:bg-purple-950/80 text-purple-700 dark:text-purple-300">
              Coverage & Drills
            </span>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Track athlete drills, practice time coverage, and training duration with full edit, cancel, and delete controls.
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

          {isAdmin && trainingLogs.length > 0 && (
            <button
              type="button"
              onClick={() => setShowDeleteAll(true)}
              className="px-3.5 py-2.5 bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/40 dark:hover:bg-rose-900/50 text-rose-700 dark:text-rose-300 border border-rose-300 dark:border-rose-800 font-bold text-xs rounded-xl shadow-xs transition-all flex items-center justify-center gap-1.5 shrink-0"
              title="Delete all training sessions (Admin only)"
            >
              <Trash2 className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400" />
              <span>Delete All</span>
            </button>
          )}

          <button
            onClick={showForm ? handleCancel : handleOpenCreate}
            className="px-4 py-2.5 bg-purple-600 hover:bg-purple-700 active:bg-purple-800 text-white font-bold text-xs rounded-xl shadow-md transition-all flex items-center justify-center gap-2 shrink-0"
          >
            {showForm ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
            {showForm ? 'Cancel Entry' : 'Log New Training Session'}
          </button>
        </div>
      </div>

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase">Total Practice Hours</span>
            <Timer className="w-4 h-4 text-purple-600" />
          </div>
          <div className="text-2xl font-extrabold text-slate-900 dark:text-white mt-1">
            {summary.totalHours} <span className="text-xs font-normal text-slate-500">hours</span>
          </div>
          <p className="text-[11px] text-slate-400 mt-0.5">({summary.totalMinutes} total minutes)</p>
        </div>

        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase">Sessions Completed</span>
            <Dumbbell className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-2xl font-extrabold text-slate-900 dark:text-white mt-1">
            {summary.sessionsCount} <span className="text-xs font-normal text-slate-500">sessions</span>
          </div>
          <p className="text-[11px] text-slate-400 mt-0.5">Recorded and verified by coaches</p>
        </div>

        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase">Disciplines Active</span>
            <Award className="w-4 h-4 text-amber-600" />
          </div>
          <div className="text-2xl font-extrabold text-slate-900 dark:text-white mt-1">
            {Object.keys(summary.hoursBySport).length} / 8 <span className="text-xs font-normal text-slate-500">sports</span>
          </div>
          <p className="text-[11px] text-slate-400 mt-0.5">Batang Pinoy 2026 Sports</p>
        </div>
      </div>

      {/* Training Submission & Edit Form */}
      {showForm && (
        <form onSubmit={handleSubmit} className="bg-white dark:bg-slate-900 p-6 rounded-2xl border-2 border-purple-500/50 dark:border-purple-500/40 shadow-xl space-y-5 animate-in fade-in">
          <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
            <div className="flex items-center gap-2">
              <Dumbbell className="w-5 h-5 text-purple-600" />
              <h3 className="font-bold text-slate-900 dark:text-white text-base">
                {editingId ? 'Edit Practice Session' : 'Record New Practice & Drill Session'}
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
            
            {/* Date */}
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                Practice Date
              </label>
              <input
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-purple-500 outline-hidden"
              />
            </div>

            {/* Sport */}
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                Sport / Discipline
              </label>
              <select
                value={sport}
                onChange={(e) => setSport(e.target.value as SportType)}
                className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-purple-500 outline-hidden"
              >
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

            {/* Drill Focus */}
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                Drill Focus / Game Simulation
              </label>
              <input
                type="text"
                required
                value={drillFocus}
                onChange={(e) => setDrillFocus(e.target.value)}
                placeholder="e.g. Anyo Cadence, Counter Kicking, 3v3 Sets"
                className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-purple-500 outline-hidden"
              />
            </div>

            {/* Time Coverage (Start and End) */}
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                Time Coverage (Start - End)
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="time"
                  required
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                  className="w-1/2 px-2.5 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-purple-500 outline-hidden"
                />
                <span className="text-xs text-slate-400">to</span>
                <input
                  type="time"
                  required
                  value={endTime}
                  onChange={(e) => setEndTime(e.target.value)}
                  className="w-1/2 px-2.5 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-purple-500 outline-hidden"
                />
              </div>
              <span className="text-[11px] font-semibold text-purple-600 dark:text-purple-400 mt-1 block">
                Calculated Duration: {durationMinutes} mins ({durationHours} hrs)
              </span>
            </div>

            {/* Venue */}
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                Practice Venue / Facility
              </label>
              <input
                type="text"
                required
                value={venue}
                onChange={(e) => setVenue(e.target.value)}
                placeholder="e.g. Sports Complex Hall B, Track Oval"
                className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-purple-500 outline-hidden"
              />
            </div>

            {/* Coach in Charge */}
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                Coach in Charge
              </label>
              <input
                type="text"
                required
                value={coachInCharge}
                onChange={(e) => setCoachInCharge(e.target.value)}
                placeholder="Coach Full Name"
                className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-purple-500 outline-hidden"
              />
            </div>

          </div>

          {/* Participating Athletes Multi-Select */}
          <div className="space-y-2 pt-2 border-t border-slate-200 dark:border-slate-800">
            <div className="flex items-center justify-between">
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
                Participating Athletes ({selectedAthletes.length} selected)
              </label>
              <button
                type="button"
                onClick={() => setSelectedAthletes(sportAthletes.map(a => a.fullName))}
                className="text-xs text-purple-600 dark:text-purple-400 font-semibold hover:underline"
              >
                Select All {sport} Athletes
              </button>
            </div>

            {sportAthletes.length === 0 ? (
              <p className="text-xs text-slate-400 italic">No registered athletes found for {sport}.</p>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 max-h-36 overflow-y-auto p-2 bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-slate-200 dark:border-slate-700">
                {sportAthletes.map(athlete => {
                  const isChecked = selectedAthletes.includes(athlete.fullName);
                  return (
                    <label
                      key={athlete.id}
                      className={`p-2 rounded-lg border text-xs cursor-pointer flex items-center gap-2 select-none ${
                        isChecked 
                          ? 'bg-purple-50 dark:bg-purple-950/60 border-purple-400 text-purple-900 dark:text-purple-200 font-bold' 
                          : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={isChecked}
                        onChange={() => {
                          setSelectedAthletes(prev =>
                            prev.includes(athlete.fullName)
                              ? prev.filter(x => x !== athlete.fullName)
                              : [...prev, athlete.fullName]
                          );
                        }}
                        className="rounded text-purple-600 focus:ring-purple-500"
                      />
                      <span className="truncate">{athlete.fullName}</span>
                    </label>
                  );
                })}
              </div>
            )}
          </div>

          {/* Notes */}
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
              Drill Execution Notes & Coach Feedback
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Record drill performance, physical conditioning status, or points of improvement..."
              className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-purple-500 outline-hidden resize-none"
            />
          </div>

          {/* Action buttons (Cancel, Save/Submit) */}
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
              className="px-5 py-2.5 bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs rounded-xl shadow-md transition-all flex items-center gap-2"
            >
              <Check className="w-4 h-4" />
              {isSubmitting ? 'Saving Session...' : editingId ? 'Update Session' : 'Submit & Record Session'}
            </button>
          </div>
        </form>
      )}

      {/* Creation Confirmation Banner */}
      {lastSavedMsg && (
        <div className="bg-purple-50 dark:bg-purple-950/40 border border-purple-300 dark:border-purple-800 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3 animate-in fade-in">
          <div className="flex items-center gap-2.5 text-xs text-purple-900 dark:text-purple-200">
            <CheckCircle2 className="w-5 h-5 text-purple-600 dark:text-purple-400 shrink-0" />
            <div>
              <span className="font-bold block">Training Record Saved</span>
              <span>{lastSavedMsg} Open <strong>Preview List</strong> to view, edit, or export.</span>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowPreviewModal(true)}
              className="px-3 py-1.5 bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs rounded-xl transition-colors flex items-center gap-1.5"
            >
              <Eye className="w-3.5 h-3.5" />
              Open Preview List
            </button>
            <button
              type="button"
              onClick={() => setLastSavedMsg(null)}
              className="p-1.5 text-purple-700 dark:text-purple-300 hover:bg-purple-100 dark:hover:bg-purple-900/50 rounded-lg"
              aria-label="Dismiss message"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Preview-Only Display Card (Minimizes Display Usage) */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 sm:p-8 text-center space-y-3 shadow-xs">
        <div className="w-12 h-12 rounded-2xl bg-purple-50 dark:bg-purple-950/60 text-purple-600 dark:text-purple-400 flex items-center justify-center mx-auto">
          <Dumbbell className="w-6 h-6" />
        </div>
        <div className="space-y-1 max-w-md mx-auto">
          <h3 className="font-bold text-sm text-slate-900 dark:text-white">
            {trainingLogs.length === 0
              ? 'No Training Sessions Recorded Yet'
              : `${trainingLogs.length} Training Session${trainingLogs.length === 1 ? '' : 's'} Stored (${summary.totalHours} hrs)`}
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
            {trainingLogs.length === 0
              ? 'Click "Log New Training Session" above to record practice drills and duration.'
              : 'Created sessions are hidden from the main workspace to minimize display usage. Use Preview List to view, edit, print, or export sessions.'}
          </p>
        </div>
        <div className="pt-1">
          <button
            type="button"
            onClick={() => setShowPreviewModal(true)}
            className="px-4 py-2.5 bg-slate-900 hover:bg-slate-800 dark:bg-slate-800 dark:hover:bg-slate-700 text-white font-bold text-xs rounded-xl shadow-xs transition-all inline-flex items-center gap-2"
          >
            <Table className="w-4 h-4 text-purple-400" />
            <span>Preview List ({trainingLogs.length})</span>
          </button>
        </div>
      </div>

      {/* Delete Confirmation Modal */}
      <DeleteConfirmationModal
        isOpen={Boolean(deleteTarget)}
        title="Erase Training Session"
        itemName={deleteTarget?.desc || 'Training Session'}
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />

      {/* Admin Security Purge Modal */}
      <AdminDeleteAllModal
        isOpen={showDeleteAll}
        moduleTitle="Training Sessions"
        itemCount={trainingLogs.length}
        onConfirm={deleteAllTrainingLogs}
        onClose={() => setShowDeleteAll(false)}
      />

      {/* Preview Tabular Report Modal */}
      <PreviewListModal
        isOpen={showPreviewModal}
        onClose={() => setShowPreviewModal(false)}
        moduleTitle="Training & Practice Monitoring"
        categoryName="Training Session"
        data={trainingLogs}
        columns={previewColumns}
        exportColumns={exportColumns}
        suppressAutoAttendanceField
        getItemSport={(t) => t.sport}
        getItemId={(t) => t.id}
        getDetailFields={(t) => [
          {
            label: 'Drill Focus',
            value: <span className="font-bold text-slate-900 dark:text-white">{t.drillFocus}</span>,
          },
          {
            label: 'Coach Feedback',
            value: t.notes || '-',
          },
        ]}
        renderDetailExtra={(t) => {
          const { present, absent, totalSportAthletes } = computeTrainingAttendance(t, members);
          return (
            <div className="space-y-2 text-left">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h5 className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Team Member Attendance ({t.sport})
                </h5>
                <span className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                  {present.length} Present · {absent.length} Absent{totalSportAthletes > 0 ? ` · ${totalSportAthletes} Roster Athletes` : ''}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden divide-y sm:divide-y-0 sm:divide-x divide-slate-200 dark:divide-slate-800">
                {/* Present Team Members Column */}
                <div className="bg-white dark:bg-slate-900 flex flex-col text-left">
                  <div className="px-3.5 py-2.5 bg-emerald-50/70 dark:bg-emerald-950/30 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-emerald-800 dark:text-emerald-300 flex items-center gap-1.5">
                      <UserCheck className="w-3.5 h-3.5 shrink-0" />
                      <span>Present Team Members</span>
                    </span>
                    <span className="text-xs font-bold font-mono tabular-nums text-emerald-700 dark:text-emerald-300">
                      {present.length}
                    </span>
                  </div>
                  <div className="p-3.5 text-xs text-slate-800 dark:text-slate-200 space-y-1.5 text-left align-top">
                    {present.length === 0 ? (
                      <p className="text-slate-400 dark:text-slate-500 italic">
                        No team members were marked present for this session.
                      </p>
                    ) : (
                      <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                        {present.map((member, idx) => (
                          <li
                            key={`${member.fullName}-${idx}`}
                            className="py-1.5 first:pt-0 last:pb-0 flex items-start gap-2 text-left"
                          >
                            <span className="font-mono tabular-nums text-[11px] text-slate-400 w-5 shrink-0">
                              {idx + 1}.
                            </span>
                            <div className="min-w-0 break-words [overflow-wrap:anywhere]">
                              <span className="font-semibold text-slate-900 dark:text-white">
                                {member.fullName}
                              </span>
                              {member.billetingRoom && (
                                <span className="text-[11px] text-slate-500 dark:text-slate-400">
                                  {' · '}{member.billetingRoom}
                                </span>
                              )}
                              {!member.fromRoster && (
                                <span className="text-[11px] text-slate-400 dark:text-slate-500">
                                  {' · '}Recorded participant
                                </span>
                              )}
                            </div>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>

                {/* Absent Team Members Column */}
                <div className="bg-white dark:bg-slate-900 flex flex-col text-left">
                  <div className="px-3.5 py-2.5 bg-amber-50/70 dark:bg-amber-950/30 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-amber-800 dark:text-amber-300 flex items-center gap-1.5">
                      <UserX className="w-3.5 h-3.5 shrink-0" />
                      <span>Absent Team Members</span>
                    </span>
                    <span className="text-xs font-bold font-mono tabular-nums text-amber-700 dark:text-amber-300">
                      {absent.length}
                    </span>
                  </div>
                  <div className="p-3.5 text-xs text-slate-800 dark:text-slate-200 space-y-1.5 text-left align-top">
                    {totalSportAthletes === 0 ? (
                      <p className="text-slate-400 dark:text-slate-500 italic">
                        No athletes currently assigned to {t.sport} in the Delegation Roster.
                      </p>
                    ) : absent.length === 0 ? (
                      <p className="text-emerald-700 dark:text-emerald-400 font-medium">
                        Full attendance — all {totalSportAthletes} assigned {t.sport} athletes were present.
                      </p>
                    ) : (
                      <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                        {absent.map((member, idx) => (
                          <li
                            key={`${member.fullName}-${idx}`}
                            className="py-1.5 first:pt-0 last:pb-0 flex items-start gap-2 text-left"
                          >
                            <span className="font-mono tabular-nums text-[11px] text-slate-400 w-5 shrink-0">
                              {idx + 1}.
                            </span>
                            <div className="min-w-0 break-words [overflow-wrap:anywhere]">
                              <span className="font-semibold text-slate-900 dark:text-slate-100">
                                {member.fullName}
                              </span>
                              {member.billetingRoom && (
                                <span className="text-[11px] text-slate-500 dark:text-slate-400">
                                  {' · '}{member.billetingRoom}
                                </span>
                              )}
                            </div>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>
              </div>
            </div>
          );
        }}
        renderActions={(item) => (
          <div className="inline-flex items-center justify-end gap-1">
            <button
              type="button"
              onClick={() => {
                setShowPreviewModal(false);
                handleOpenEdit(item);
              }}
              className="p-1.5 text-slate-500 hover:text-purple-600 hover:bg-purple-50 dark:hover:bg-purple-950/50 rounded-lg transition-colors"
              title="Edit Training Log"
              aria-label={`Edit ${item.drillFocus}`}
            >
              <Pencil className="w-4 h-4" />
            </button>
            {canDelete && (
              <button
                type="button"
                onClick={() => setDeleteTarget({ id: item.id, desc: `${item.drillFocus} (${item.sport})` })}
                className="p-1.5 text-slate-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/50 rounded-lg transition-colors"
                title="Delete Training Log"
                aria-label={`Delete ${item.drillFocus}`}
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
