import React, { useState } from 'react';
import { 
  Trophy, 
  Plus, 
  Trash2, 
  Swords, 
  X,
  Table,
  CheckCircle2,
  Eye
} from 'lucide-react';
import { useData } from '../context/DataContext';
import { useAuth } from '../context/AuthContext';
import { computeTournamentTally } from '../utils/pureLogic';
import { DeleteConfirmationModal } from './DeleteConfirmationModal';
import { AdminDeleteAllModal } from './AdminDeleteAllModal';
import { PreviewListModal, PreviewColumn } from './PreviewListModal';
import { SportType, WinLossRecord } from '../types';

export const WinLossView: React.FC = () => {
  const { winLossRecords, saveWinLoss, deleteWinLoss, deleteAllWinLossRecords } = useData();
  const { currentUser, isAdmin, canDelete } = useAuth();

  const [showForm, setShowForm] = useState(false);
  const [showDeleteAll, setShowDeleteAll] = useState(false);
  const [showPreviewModal, setShowPreviewModal] = useState(false);
  const [date, setDate] = useState('2026-12-11');
  const [sport, setSport] = useState<SportType>('Arnis');
  const [athleteOrTeam, setAthleteOrTeam] = useState('');
  const [opponent, setOpponent] = useState('');
  const [roundStage, setRoundStage] = useState('Eliminations');
  const [score, setScore] = useState('');
  const [result, setResult] = useState<WinLossRecord['result']>('Win');
  const [remarks, setRemarks] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [lastSavedMsg, setLastSavedMsg] = useState<string | null>(null);

  // Delete modal
  const [deleteTarget, setDeleteTarget] = useState<{ id: string; desc: string } | null>(null);

  const tally = computeTournamentTally(winLossRecords);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!athleteOrTeam.trim() || !opponent.trim()) {
      alert('Please fill out athlete/team and opponent names.');
      return;
    }

    setIsSubmitting(true);
    try {
      await saveWinLoss({
        date,
        sport,
        athleteOrTeam: athleteOrTeam.trim(),
        opponent: opponent.trim(),
        roundStage,
        score: score.trim() || 'N/A',
        result,
        remarks: remarks.trim(),
        loggedBy: currentUser?.fullName || 'Coach',
      });

      setLastSavedMsg(`Match result saved: ${athleteOrTeam.trim()} vs ${opponent.trim()} (${result}).`);
      setShowForm(false);
      setAthleteOrTeam('');
      setOpponent('');
      setScore('');
      setRemarks('');
    } catch (err) {
      console.error(err);
    } finally {
      setIsSubmitting(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    await deleteWinLoss(deleteTarget.id);
    setDeleteTarget(null);
  };

  const previewColumns: PreviewColumn<WinLossRecord>[] = [
    { header: 'Date', accessor: (w) => w.date, width: '96px', className: 'font-mono tabular-nums text-xs' },
    { header: 'Sport', accessor: (w) => w.sport, width: '105px', className: 'font-semibold text-amber-600 dark:text-amber-400' },
    { header: 'Athlete / Team (Bais)', accessor: (w) => w.athleteOrTeam, width: '160px', className: 'font-bold text-slate-900 dark:text-white' },
    { header: 'Opponent', accessor: (w) => w.opponent, width: '135px' },
    { header: 'Round / Stage', accessor: (w) => w.roundStage, width: '120px' },
    { header: 'Final Score', accessor: (w) => w.score, width: '96px', className: 'font-mono tabular-nums font-bold' },
    { header: 'Match Result', accessor: (w) => w.result.toUpperCase(), width: '105px' },
    { header: 'Remarks', accessor: (w) => w.remarks || '-', width: '175px' },
  ];

  return (
    <div className="space-y-6 pb-20 lg:pb-8">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-xl font-bold text-slate-900 dark:text-white">Daily Win-Loss Updates</h2>
            <span className="text-xs px-2.5 py-0.5 rounded-full font-bold bg-amber-100 dark:bg-amber-950/80 text-amber-700 dark:text-amber-300">
              Tournament Standings
            </span>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Track daily match scores, tournament bracket progressions, and medals won by Bais City athletes.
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

          {isAdmin && winLossRecords.length > 0 && (
            <button
              type="button"
              onClick={() => setShowDeleteAll(true)}
              className="px-3.5 py-2.5 bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/40 dark:hover:bg-rose-900/50 text-rose-700 dark:text-rose-300 border border-rose-300 dark:border-rose-800 font-bold text-xs rounded-xl shadow-xs transition-all flex items-center justify-center gap-1.5 shrink-0"
              title="Delete all match records (Admin only)"
            >
              <Trash2 className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400" />
              <span>Delete All</span>
            </button>
          )}

          <button
            onClick={() => setShowForm(!showForm)}
            className="px-4 py-2.5 bg-amber-600 hover:bg-amber-700 active:bg-amber-800 text-white font-bold text-xs rounded-xl shadow-md transition-all flex items-center justify-center gap-2 shrink-0"
          >
            {showForm ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
            {showForm ? 'Close Entry Form' : 'Record New Match Result'}
          </button>
        </div>
      </div>

      {/* Official Medal & Standing Board */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
        <div className="p-4 rounded-2xl bg-gradient-to-br from-amber-400/20 to-yellow-500/10 border border-amber-300 dark:border-amber-700/60 shadow-xs">
          <div className="flex items-center justify-between text-xs font-bold text-amber-800 dark:text-amber-300 uppercase">
            <span>Gold Medals</span>
            <span className="text-lg">🥇</span>
          </div>
          <div className="text-3xl font-extrabold text-amber-700 dark:text-amber-200 mt-1">
            {tally.gold}
          </div>
          <p className="text-[11px] text-amber-600 dark:text-amber-400 mt-0.5">Champions</p>
        </div>

        <div className="p-4 rounded-2xl bg-gradient-to-br from-slate-200/60 to-slate-400/20 border border-slate-300 dark:border-slate-700 shadow-xs">
          <div className="flex items-center justify-between text-xs font-bold text-slate-700 dark:text-slate-300 uppercase">
            <span>Silver Medals</span>
            <span className="text-lg">🥈</span>
          </div>
          <div className="text-3xl font-extrabold text-slate-800 dark:text-slate-200 mt-1">
            {tally.silver}
          </div>
          <p className="text-[11px] text-slate-500 mt-0.5">1st Runners Up</p>
        </div>

        <div className="p-4 rounded-2xl bg-gradient-to-br from-orange-400/20 to-amber-600/10 border border-orange-300 dark:border-orange-800/60 shadow-xs">
          <div className="flex items-center justify-between text-xs font-bold text-orange-800 dark:text-orange-300 uppercase">
            <span>Bronze Medals</span>
            <span className="text-lg">🥉</span>
          </div>
          <div className="text-3xl font-extrabold text-orange-700 dark:text-orange-200 mt-1">
            {tally.bronze}
          </div>
          <p className="text-[11px] text-orange-600 dark:text-orange-400 mt-0.5">Podium Finishers</p>
        </div>

        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between text-xs font-bold text-slate-500 uppercase">
            <span>Win Rate</span>
            <Trophy className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-3xl font-extrabold text-slate-900 dark:text-white mt-1">
            {tally.winRate}%
          </div>
          <p className="text-[11px] text-slate-500 mt-0.5">
            {tally.wins}W - {tally.losses}L - {tally.draws}D
          </p>
        </div>
      </div>

      {/* Match Entry Form */}
      {showForm && (
        <form onSubmit={handleSubmit} className="bg-white dark:bg-slate-900 p-6 rounded-2xl border-2 border-amber-500/50 dark:border-amber-500/40 shadow-xl space-y-5 animate-in fade-in">
          <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
            <div className="flex items-center gap-2">
              <Swords className="w-5 h-5 text-amber-600" />
              <h3 className="font-bold text-slate-900 dark:text-white text-base">Record Tournament Result</h3>
            </div>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="text-xs text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
            >
              Cancel
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            
            {/* Date */}
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                Match Date
              </label>
              <input
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-amber-500 outline-hidden"
              />
            </div>

            {/* Sport */}
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                Sport
              </label>
              <select
                value={sport}
                onChange={(e) => setSport(e.target.value as SportType)}
                className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-amber-500 outline-hidden"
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

            {/* Stage */}
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                Round / Tournament Stage
              </label>
              <select
                value={roundStage}
                onChange={(e) => setRoundStage(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-amber-500 outline-hidden"
              >
                <option value="Eliminations">Eliminations / Preliminaries</option>
                <option value="Quarterfinals">Quarterfinals</option>
                <option value="Semifinals">Semifinals</option>
                <option value="Finals / Gold Match">Finals / Gold Match</option>
                <option value="Bronze Medal Match">Bronze Medal Match</option>
                <option value="Ranking Round">Ranking Round / Heats</option>
              </select>
            </div>

            {/* Bais Athlete or Team */}
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                Bais City Athlete / Team
              </label>
              <input
                type="text"
                required
                value={athleteOrTeam}
                onChange={(e) => setAthleteOrTeam(e.target.value)}
                placeholder="e.g. John Mark Cabanlit or Bais 3x3 Team A"
                className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-amber-500 outline-hidden"
              />
            </div>

            {/* Opponent Delegation */}
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                Opponent LGU / Athlete
              </label>
              <input
                type="text"
                required
                value={opponent}
                onChange={(e) => setOpponent(e.target.value)}
                placeholder="e.g. Cebu City, Davao City, Bacolod"
                className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-amber-500 outline-hidden"
              />
            </div>

            {/* Score */}
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                Score / Points
              </label>
              <input
                type="text"
                required
                value={score}
                onChange={(e) => setScore(e.target.value)}
                placeholder="e.g. 5 - 2, 21-17 / 21-19, 10.84s"
                className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-amber-500 outline-hidden font-mono"
              />
            </div>

            {/* Result */}
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                Match Result
              </label>
              <select
                value={result}
                onChange={(e) => setResult(e.target.value as any)}
                className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-amber-500 outline-hidden font-bold"
              >
                <option value="Win">🏆 Win (Victory)</option>
                <option value="Loss">Loss</option>
                <option value="Draw">Draw / Tie</option>
                <option value="Gold">🥇 GOLD MEDAL (Champion)</option>
                <option value="Silver">🥈 SILVER MEDAL</option>
                <option value="Bronze">🥉 BRONZE MEDAL</option>
                <option value="Medal Match">Medal Match</option>
              </select>
            </div>

            {/* Remarks */}
            <div className="lg:col-span-2">
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                Match Highlights / Remarks
              </label>
              <input
                type="text"
                value={remarks}
                onChange={(e) => setRemarks(e.target.value)}
                placeholder="e.g. Dominant performance in 3rd round, qualified for national finals."
                className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-amber-500 outline-hidden"
              />
            </div>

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
              disabled={isSubmitting}
              className="px-5 py-2.5 bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs rounded-xl shadow-md transition-all flex items-center gap-2"
            >
              <Trophy className="w-4 h-4" />
              {isSubmitting ? 'Recording...' : 'Submit Match Result'}
            </button>
          </div>
        </form>
      )}

      {/* Creation Confirmation Banner */}
      {lastSavedMsg && (
        <div className="bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-800 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3 animate-in fade-in">
          <div className="flex items-center gap-2.5 text-xs text-amber-900 dark:text-amber-200">
            <CheckCircle2 className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0" />
            <div>
              <span className="font-bold block">Match Result Recorded</span>
              <span>{lastSavedMsg} Open <strong>Preview List</strong> to inspect or export.</span>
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
          <Trophy className="w-6 h-6" />
        </div>
        <div className="space-y-1 max-w-md mx-auto">
          <h3 className="font-bold text-sm text-slate-900 dark:text-white">
            {winLossRecords.length === 0
              ? 'No Match Results Recorded Yet'
              : `${winLossRecords.length} Match Outcome${winLossRecords.length === 1 ? '' : 's'} Stored`}
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
            {winLossRecords.length === 0
              ? 'Click "Record New Match Result" above to log daily competition scores and medals.'
              : 'Created match records are hidden from the main workspace to minimize display usage. Use Preview List to inspect, search, print, or export.'}
          </p>
        </div>
        <div className="pt-1">
          <button
            type="button"
            onClick={() => setShowPreviewModal(true)}
            className="px-4 py-2.5 bg-slate-900 hover:bg-slate-800 dark:bg-slate-800 dark:hover:bg-slate-700 text-white font-bold text-xs rounded-xl shadow-xs transition-all inline-flex items-center gap-2"
          >
            <Table className="w-4 h-4 text-amber-400" />
            <span>Preview List ({winLossRecords.length})</span>
          </button>
        </div>
      </div>

      {/* Delete Confirmation Modal */}
      <DeleteConfirmationModal
        isOpen={Boolean(deleteTarget)}
        title="Erase Tournament Match Result"
        itemName={deleteTarget?.desc || 'Match'}
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />

      {/* Admin Security Purge Modal */}
      <AdminDeleteAllModal
        isOpen={showDeleteAll}
        moduleTitle="Tournament Match Records"
        itemCount={winLossRecords.length}
        onConfirm={deleteAllWinLossRecords}
        onClose={() => setShowDeleteAll(false)}
      />

      {/* Preview Tabular Report Modal */}
      <PreviewListModal
        isOpen={showPreviewModal}
        onClose={() => setShowPreviewModal(false)}
        moduleTitle="Daily Tournament Standings & Match Results"
        data={winLossRecords}
        columns={previewColumns}
        getItemSport={(w) => w.sport}
        getItemId={(w) => w.id}
        renderActions={canDelete ? (r) => (
          <button
            type="button"
            onClick={() => setDeleteTarget({ id: r.id, desc: `${r.athleteOrTeam} vs ${r.opponent}` })}
            className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/50 rounded-lg transition-colors"
            title="Delete Match Record"
            aria-label={`Delete match ${r.athleteOrTeam} vs ${r.opponent}`}
          >
            <Trash2 className="w-4 h-4" />
          </button>
        ) : undefined}
      />

    </div>
  );
};
