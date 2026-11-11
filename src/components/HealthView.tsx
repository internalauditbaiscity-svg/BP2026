import React, { useState, useMemo } from 'react';
import { 
  HeartPulse, 
  Thermometer, 
  AlertTriangle, 
  CheckCircle2, 
  Plus, 
  Trash2, 
  Search, 
  Filter, 
  ShieldAlert, 
  Activity, 
  X,
  Table,
  Users
} from 'lucide-react';
import { useData } from '../context/DataContext';
import { useAuth } from '../context/AuthContext';
import { DeleteConfirmationModal } from './DeleteConfirmationModal';
import { AdminDeleteAllModal } from './AdminDeleteAllModal';
import { PreviewListModal, PreviewColumn } from './PreviewListModal';
import { HealthRecord, SportType } from '../types';

const ALL_SPORTS: SportType[] = [
  'Arnis',
  'Taekwondo',
  'Athletics',
  'Futsal',
  '3x3 Basketball',
  'Beach Volleyball',
  'Badminton',
  'Table Tennis',
  'General',
];

export const HealthView: React.FC = () => {
  const { members, healthLogs, logHealth, deleteHealthLog, deleteAllHealthLogs } = useData();
  const { currentUser, isAdmin, canDelete } = useAuth();

  const [showForm, setShowForm] = useState(false);
  const [showDeleteAll, setShowDeleteAll] = useState(false);
  const [showPreviewModal, setShowPreviewModal] = useState(false);
  const [memberId, setMemberId] = useState('');
  const [date, setDate] = useState('2026-12-10');
  const [time, setTime] = useState('08:00');
  const [temperature, setTemperature] = useState(36.5);
  const [hasInjury, setHasInjury] = useState(false);
  const [injuryType, setInjuryType] = useState('Ankle Sprain');
  const [severity, setSeverity] = useState<HealthRecord['severity']>('Mild');
  const [bodyPart, setBodyPart] = useState('Right Ankle');
  const [clearedToPlay, setClearedToPlay] = useState(true);
  const [notes, setNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Form Filter State (to narrow down athlete dropdown selection)
  const [formSportFilter, setFormSportFilter] = useState<string>(() => {
    return currentUser?.sport && currentUser.sport !== 'General' ? currentUser.sport : 'All';
  });
  const [formGenderFilter, setFormGenderFilter] = useState<'All' | 'Male' | 'Female'>('All');

  // Main List Filters
  const [sportFilter, setSportFilter] = useState<string>('All');
  const [genderFilter, setGenderFilter] = useState<'All' | 'Male' | 'Female'>('All');
  const [statusFilter, setStatusFilter] = useState<'All' | 'Holds' | 'Cleared'>('All');
  const [searchQuery, setSearchQuery] = useState('');

  // Delete modal
  const [deleteTarget, setDeleteTarget] = useState<{ id: string; desc: string } | null>(null);

  // Quick lookup for members
  const membersMap = useMemo(() => {
    const map = new Map<string, (typeof members)[0]>();
    members.forEach((m) => map.set(m.id, m));
    return map;
  }, [members]);

  // Filtered members for the athlete intake form dropdown
  const formFilteredMembers = useMemo(() => {
    return members.filter((m) => {
      if (formSportFilter !== 'All' && m.sport !== formSportFilter) return false;
      if (formGenderFilter !== 'All' && m.gender !== formGenderFilter) return false;
      return true;
    });
  }, [members, formSportFilter, formGenderFilter]);

  const selectedMember = members.find((m) => m.id === memberId);

  const handleOpenCreate = () => {
    const initialSport = currentUser?.sport && currentUser.sport !== 'General' ? currentUser.sport : 'All';
    setFormSportFilter(initialSport);
    setFormGenderFilter('All');
    const matched = members.filter((m) => initialSport === 'All' || m.sport === initialSport);
    if (matched.length > 0) {
      setMemberId(matched[0].id);
    } else if (members.length > 0) {
      setMemberId(members[0].id);
    }
    setShowForm(true);
  };

  const handleFormSportChange = (sport: string) => {
    setFormSportFilter(sport);
    const nextFiltered = members.filter((m) => {
      if (sport !== 'All' && m.sport !== sport) return false;
      if (formGenderFilter !== 'All' && m.gender !== formGenderFilter) return false;
      return true;
    });
    if (nextFiltered.length > 0 && !nextFiltered.some((m) => m.id === memberId)) {
      setMemberId(nextFiltered[0].id);
    } else if (nextFiltered.length === 0) {
      setMemberId('');
    }
  };

  const handleFormGenderChange = (gender: 'All' | 'Male' | 'Female') => {
    setFormGenderFilter(gender);
    const nextFiltered = members.filter((m) => {
      if (formSportFilter !== 'All' && m.sport !== formSportFilter) return false;
      if (gender !== 'All' && m.gender !== gender) return false;
      return true;
    });
    if (nextFiltered.length > 0 && !nextFiltered.some((m) => m.id === memberId)) {
      setMemberId(nextFiltered[0].id);
    } else if (nextFiltered.length === 0) {
      setMemberId('');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedMember) {
      alert('Please select an athlete or delegation member.');
      return;
    }

    setIsSubmitting(true);
    try {
      await logHealth({
        memberId: selectedMember.id,
        memberName: selectedMember.fullName,
        sport: selectedMember.sport,
        date,
        time,
        temperature: Number(temperature),
        hasInjury,
        injuryType: hasInjury ? injuryType : undefined,
        severity: hasInjury ? severity : 'None',
        bodyPart: hasInjury ? bodyPart : undefined,
        clearedToPlay: hasInjury ? clearedToPlay : true,
        notes: notes.trim(),
        loggedBy: currentUser?.fullName || 'Medical Staff',
      });

      setShowForm(false);
      setNotes('');
    } catch (err) {
      console.error(err);
    } finally {
      setIsSubmitting(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    await deleteHealthLog(deleteTarget.id);
    setDeleteTarget(null);
  };

  const filteredLogs = healthLogs.filter((h) => {
    if (statusFilter === 'Holds' && h.clearedToPlay) return false;
    if (statusFilter === 'Cleared' && !h.clearedToPlay) return false;
    if (sportFilter !== 'All' && h.sport !== sportFilter) return false;

    const member = membersMap.get(h.memberId);
    if (genderFilter !== 'All') {
      if (member && member.gender !== genderFilter) return false;
    }

    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      return (
        h.memberName.toLowerCase().includes(q) ||
        h.sport.toLowerCase().includes(q) ||
        (member?.gender && member.gender.toLowerCase().includes(q)) ||
        (h.injuryType && h.injuryType.toLowerCase().includes(q)) ||
        (h.notes && h.notes.toLowerCase().includes(q))
      );
    }
    return true;
  });

  const previewColumns: PreviewColumn<HealthRecord>[] = [
    { header: 'Date & Time', accessor: (h) => `${h.date} ${h.time}`, className: 'font-mono text-xs' },
    { header: 'Member Name', accessor: (h) => h.memberName, className: 'font-bold text-slate-900 dark:text-white' },
    { header: 'Gender', accessor: (h) => membersMap.get(h.memberId)?.gender || 'General', className: 'font-semibold text-xs' },
    { header: 'Sport', accessor: (h) => h.sport, className: 'font-semibold' },
    { header: 'Temperature', accessor: (h) => `${h.temperature}°C`, className: 'font-mono font-bold' },
    { header: 'Readiness Status', accessor: (h) => h.clearedToPlay ? 'Cleared' : 'MEDICAL HOLD' },
    { header: 'Injury Details', accessor: (h) => h.hasInjury ? `${h.injuryType} (${h.severity}) - ${h.bodyPart}` : 'None' },
    { header: 'Logged By', accessor: (h) => h.loggedBy },
    { header: 'Clinical Notes', accessor: (h) => h.notes || '-' },
  ];

  return (
    <div className="space-y-6 pb-20 lg:pb-8">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-xl font-bold text-slate-900 dark:text-white">Temperature & Injury Monitoring</h2>
            <span className="text-xs px-2.5 py-0.5 rounded-full font-bold bg-rose-100 dark:bg-rose-950/80 text-rose-700 dark:text-rose-300">
              Delegation Medical Care
            </span>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Real-time daily temperature checks, injury assessments, and medical clearances for competition readiness.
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

          {isAdmin && healthLogs.length > 0 && (
            <button
              type="button"
              onClick={() => setShowDeleteAll(true)}
              className="px-3.5 py-2.5 bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/40 dark:hover:bg-rose-900/50 text-rose-700 dark:text-rose-300 border border-rose-300 dark:border-rose-800 font-bold text-xs rounded-xl shadow-xs transition-all flex items-center justify-center gap-1.5 shrink-0"
              title="Delete all medical logs (Admin only)"
            >
              <Trash2 className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400" />
              <span>Delete All</span>
            </button>
          )}

          <button
            onClick={() => setShowForm(!showForm)}
            className="px-4 py-2.5 bg-rose-600 hover:bg-rose-700 active:bg-rose-800 text-white font-bold text-xs rounded-xl shadow-md transition-all flex items-center justify-center gap-2 shrink-0"
          >
            {showForm ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
            {showForm ? 'Close Health Form' : 'Log Temperature / Injury'}
          </button>
        </div>
      </div>

      {/* Entry Form */}
      {showForm && (
        <form onSubmit={handleSubmit} className="bg-white dark:bg-slate-900 p-6 rounded-2xl border-2 border-rose-500/50 dark:border-rose-500/40 shadow-xl space-y-5 animate-in fade-in">
          <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
            <div className="flex items-center gap-2">
              <Thermometer className="w-5 h-5 text-rose-600" />
              <h3 className="font-bold text-slate-900 dark:text-white text-base">New Health & Temperature Check</h3>
            </div>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="text-xs text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
            >
              Cancel
            </button>
          </div>

          {/* Narrow Down Athlete Selection by Sport & Gender */}
          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/80 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800 dark:text-slate-200">
                <Filter className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400" />
                <span>Filter Athletes by Sport & Gender</span>
              </div>
              <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                Showing {formFilteredMembers.length} of {members.length} members
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {/* Sport Selector */}
              <div>
                <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 uppercase tracking-wider mb-1">
                  Sport Discipline:
                </label>
                <select
                  value={formSportFilter}
                  onChange={(e) => handleFormSportChange(e.target.value)}
                  className="w-full px-3 py-1.5 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-medium focus:ring-2 focus:ring-rose-500 outline-hidden"
                >
                  <option value="All">All Sports ({members.length})</option>
                  {ALL_SPORTS.map((sp) => {
                    const count = members.filter((m) => m.sport === sp).length;
                    return (
                      <option key={sp} value={sp}>
                        {sp} ({count})
                      </option>
                    );
                  })}
                </select>
              </div>

              {/* Gender Selector Buttons */}
              <div>
                <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 uppercase tracking-wider mb-1">
                  Gender:
                </label>
                <div className="grid grid-cols-3 gap-1.5">
                  {(['All', 'Male', 'Female'] as const).map((g) => (
                    <button
                      key={g}
                      type="button"
                      onClick={() => handleFormGenderChange(g)}
                      className={`py-1.5 text-xs font-bold rounded-lg border text-center transition-all ${
                        formGenderFilter === g
                          ? 'bg-rose-600 border-rose-600 text-white shadow-xs'
                          : 'bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700'
                      }`}
                    >
                      {g === 'All' ? 'All' : g}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            
            {/* Athlete Selection */}
            <div className="lg:col-span-2">
              <div className="flex items-center justify-between mb-1">
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
                  Select Athlete / Delegation Member *
                </label>
                {formFilteredMembers.length === 0 && (
                  <span className="text-[11px] font-bold text-rose-600 dark:text-rose-400">
                    No athletes match sport/gender filter!
                  </span>
                )}
              </div>
              <select
                required
                value={memberId}
                onChange={(e) => setMemberId(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-rose-500 outline-hidden font-medium"
              >
                <option value="" disabled>
                  {formFilteredMembers.length === 0 ? 'No members available with selected filter' : 'Choose member from filtered list...'}
                </option>
                {formFilteredMembers.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.fullName} • {m.gender} • {m.sport} ({m.role}) - Room {m.billetingRoom}
                  </option>
                ))}
              </select>
            </div>

            {/* Date & Time */}
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                Date & Time
              </label>
              <div className="flex gap-2">
                <input
                  type="date"
                  required
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-1/2 px-2.5 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-rose-500 outline-hidden"
                />
                <input
                  type="time"
                  required
                  value={time}
                  onChange={(e) => setTime(e.target.value)}
                  className="w-1/2 px-2.5 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-rose-500 outline-hidden"
                />
              </div>
            </div>

            {/* Temperature (°C) */}
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                Body Temperature (°C)
              </label>
              <div className="relative">
                <input
                  type="number"
                  step="0.1"
                  min="34"
                  max="43"
                  required
                  value={temperature}
                  onChange={(e) => setTemperature(parseFloat(e.target.value) || 36.5)}
                  className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-rose-500 outline-hidden font-mono"
                />
                <span className="absolute right-3 top-2.5 text-xs font-bold text-slate-400">°C</span>
              </div>
              <span className={`text-[10px] font-bold mt-1 block ${
                temperature >= 37.8 ? 'text-red-600' : temperature >= 37.3 ? 'text-amber-600' : 'text-emerald-600'
              }`}>
                {temperature >= 37.8 ? '⚠️ High Fever Warning' : temperature >= 37.3 ? '⚠️ Elevated Temperature' : '✓ Normal Body Temperature'}
              </span>
            </div>

            {/* Injury Toggle */}
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                Injury / Ailment Observed?
              </label>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setHasInjury(false)}
                  className={`flex-1 py-2 text-xs font-bold rounded-xl border transition-colors ${
                    !hasInjury 
                      ? 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-500 text-emerald-800 dark:text-emerald-300' 
                      : 'border-slate-200 dark:border-slate-700 text-slate-500'
                  }`}
                >
                  No Injury (Fit)
                </button>
                <button
                  type="button"
                  onClick={() => setHasInjury(true)}
                  className={`flex-1 py-2 text-xs font-bold rounded-xl border transition-colors ${
                    hasInjury 
                      ? 'bg-rose-50 dark:bg-rose-950/60 border-rose-500 text-rose-800 dark:text-rose-300' 
                      : 'border-slate-200 dark:border-slate-700 text-slate-500'
                  }`}
                >
                  Report Injury
                </button>
              </div>
            </div>

            {/* Cleared to play */}
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                Medical Clearance Status
              </label>
              <select
                value={clearedToPlay ? 'cleared' : 'hold'}
                onChange={(e) => setClearedToPlay(e.target.value === 'cleared')}
                className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-rose-500 outline-hidden font-bold"
              >
                <option value="cleared">✅ Cleared to Play & Compete</option>
                <option value="hold">⛔ MEDICAL HOLD (Cannot Compete)</option>
              </select>
            </div>

          </div>

          {/* Injury Specifics */}
          {hasInjury && (
            <div className="p-4 rounded-xl bg-rose-50/60 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/60 space-y-3">
              <h4 className="text-xs font-bold uppercase tracking-wider text-rose-900 dark:text-rose-200 flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4 text-rose-600" /> Injury Specifics
              </h4>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Injury Type
                  </label>
                  <select
                    value={injuryType}
                    onChange={(e) => setInjuryType(e.target.value)}
                    className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                  >
                    <option value="Ankle Sprain">Ankle Sprain</option>
                    <option value="Muscle Strain">Muscle Strain / Pull</option>
                    <option value="Knee Contusion">Knee Contusion / Ligament</option>
                    <option value="Wrist / Finger Jam">Wrist / Finger Jam</option>
                    <option value="Laceration / Cut">Laceration / Cut</option>
                    <option value="Severe Cramping">Severe Cramping</option>
                    <option value="Concussion Evaluation">Concussion Evaluation</option>
                    <option value="Dehydration / Exhaustion">Dehydration / Exhaustion</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Severity
                  </label>
                  <select
                    value={severity}
                    onChange={(e) => setSeverity(e.target.value as any)}
                    className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                  >
                    <option value="Mild">Mild (Can participate with tape)</option>
                    <option value="Moderate">Moderate (Requires observation)</option>
                    <option value="Severe">Severe (Strict rest / Hospital)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Body Part / Location
                  </label>
                  <input
                    type="text"
                    value={bodyPart}
                    onChange={(e) => setBodyPart(e.target.value)}
                    placeholder="e.g. Left Knee, Right Shoulder"
                    className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                  />
                </div>
              </div>
            </div>
          )}

          {/* Notes */}
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
              Medical Notes & Treatment Given
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Applied cold compress and compression bandage; advised 24hr rest."
              className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-rose-500 outline-hidden"
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="px-4 py-2 text-xs font-bold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting || !selectedMember}
              className="px-5 py-2.5 bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs rounded-xl shadow-md transition-all flex items-center gap-2"
            >
              <HeartPulse className="w-4 h-4" />
              {isSubmitting ? 'Saving...' : 'Record Health Check'}
            </button>
          </div>
        </form>
      )}

      {/* Filter and Search Bar */}
      <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 flex-1 min-w-[200px]">
          <Search className="w-4 h-4 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by athlete name, sport, gender, or injury..."
            className="w-full text-xs bg-transparent text-slate-900 dark:text-white placeholder-slate-400 outline-hidden"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          {/* Sport Filter */}
          <div className="flex items-center gap-1.5">
            <span className="text-[11px] font-bold text-slate-400 hidden sm:inline">Sport:</span>
            <select
              value={sportFilter}
              onChange={(e) => setSportFilter(e.target.value)}
              className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-semibold"
              aria-label="Filter medical logs by sport"
            >
              <option value="All">All Sports</option>
              {ALL_SPORTS.map((sp) => (
                <option key={sp} value={sp}>{sp}</option>
              ))}
            </select>
          </div>

          {/* Gender Filter */}
          <div className="flex items-center gap-1.5">
            <span className="text-[11px] font-bold text-slate-400 hidden sm:inline">Gender:</span>
            <select
              value={genderFilter}
              onChange={(e) => setGenderFilter(e.target.value as any)}
              className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-semibold"
              aria-label="Filter medical logs by gender"
            >
              <option value="All">All Genders</option>
              <option value="Male">Male</option>
              <option value="Female">Female</option>
            </select>
          </div>

          {/* Status Filter */}
          <div className="flex items-center gap-1.5">
            <Filter className="w-3.5 h-3.5 text-slate-400" />
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as any)}
              className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-semibold"
              aria-label="Filter medical logs by clearance status"
            >
              <option value="All">All Health Logs</option>
              <option value="Holds">Medical Holds Only</option>
              <option value="Cleared">Cleared to Play Only</option>
            </select>
          </div>
        </div>
      </div>

      {/* Health Records List */}
      <div className="space-y-3">
        {filteredLogs.length === 0 ? (
          <div className="py-16 text-center bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-8">
            <HeartPulse className="w-10 h-10 text-slate-300 dark:text-slate-600 mx-auto mb-2" />
            <h3 className="font-bold text-sm text-slate-700 dark:text-slate-300">No Health or Temperature Records</h3>
            <p className="text-xs text-slate-400 mt-1">
              {healthLogs.length === 0 
                ? 'Clean build-up database. Click "Log Temperature / Injury" to start medical monitoring.' 
                : 'No records match your selected sport, gender, or status filter.'}
            </p>
          </div>
        ) : (
          filteredLogs.map((log) => {
            const memberInfo = membersMap.get(log.memberId);
            return (
              <div
                key={log.id}
                className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs hover:border-slate-300 dark:hover:border-slate-700 transition-all space-y-3"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
                  <div className="flex items-center gap-3">
                    <div className={`p-2.5 rounded-xl ${
                      log.hasInjury 
                        ? 'bg-rose-100 dark:bg-rose-950/80 text-rose-600 dark:text-rose-400' 
                        : 'bg-emerald-100 dark:bg-emerald-950/80 text-emerald-600 dark:text-emerald-400'
                    }`}>
                      {log.hasInjury ? <AlertTriangle className="w-5 h-5" /> : <Thermometer className="w-5 h-5" />}
                    </div>
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <h4 className="font-bold text-base text-slate-900 dark:text-white">{log.memberName}</h4>
                        {memberInfo?.gender && (
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            memberInfo.gender === 'Female'
                              ? 'bg-pink-100 text-pink-700 dark:bg-pink-950/60 dark:text-pink-300'
                              : 'bg-sky-100 text-sky-700 dark:bg-sky-950/60 dark:text-sky-300'
                          }`}>
                            {memberInfo.gender}
                          </span>
                        )}
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                          {log.sport}
                        </span>
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          log.clearedToPlay 
                            ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300' 
                            : 'bg-red-100 text-red-700 dark:bg-red-950/60 dark:text-red-300'
                        }`}>
                          {log.clearedToPlay ? 'Cleared to Play' : 'MEDICAL HOLD'}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Temperature: <strong className="font-mono text-slate-800 dark:text-slate-200">{log.temperature}°C</strong>
                        {memberInfo?.billetingRoom && ` • Room ${memberInfo.billetingRoom}`}
                        {log.hasInjury && ` • Injury: ${log.injuryType} (${log.severity}) - ${log.bodyPart || 'Unspecified'}`}
                      </p>
                    </div>
                  </div>

                <div className="flex items-center gap-3">
                  <div className="text-left sm:text-right text-xs">
                    <div className="font-bold text-slate-800 dark:text-slate-200">{log.date} at {log.time}</div>
                    <div className="text-[11px] text-slate-500">Logged by {log.loggedBy}</div>
                  </div>

                  {canDelete && (
                    <button
                      onClick={() => setDeleteTarget({ id: log.id, desc: `Health record for ${log.memberName}` })}
                      className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/50 rounded-lg transition-colors"
                      title="Delete Health Record"
                      aria-label={`Delete health record for ${log.memberName}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>

              {log.notes && (
                <div className="text-xs text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-800/40 p-2.5 rounded-xl border border-slate-100 dark:border-slate-800">
                  <span className="font-semibold text-slate-700 dark:text-slate-200">Notes:</span> {log.notes}
                </div>
              )}
            </div>
          );
        })
        )}
      </div>

      {/* Delete Confirmation Modal */}
      <DeleteConfirmationModal
        isOpen={Boolean(deleteTarget)}
        title="Erase Health Record"
        itemName={deleteTarget?.desc || 'Health Record'}
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />

      {/* Admin Security Purge Modal */}
      <AdminDeleteAllModal
        isOpen={showDeleteAll}
        moduleTitle="Temperature & Medical Logs"
        itemCount={healthLogs.length}
        onConfirm={deleteAllHealthLogs}
        onClose={() => setShowDeleteAll(false)}
      />

      {/* Preview Tabular Report Modal */}
      <PreviewListModal
        isOpen={showPreviewModal}
        onClose={() => setShowPreviewModal(false)}
        moduleTitle="Medical & Temperature Monitoring"
        data={healthLogs}
        columns={previewColumns}
        getItemSport={(h) => h.sport}
        getItemId={(h) => h.id}
      />

    </div>
  );
};
