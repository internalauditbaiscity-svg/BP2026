import { DelegationMember, MealRecord, WinLossRecord, CheckInRecord, TrainingRecord } from '../types';

/**
 * Calculates duration in minutes from HH:MM start and end times.
 */
export function calculateDurationMinutes(startTime: string, endTime: string): number {
  if (!startTime || !endTime) return 0;
  const [startH, startM] = startTime.split(':').map(Number);
  const [endH, endM] = endTime.split(':').map(Number);
  
  if (isNaN(startH) || isNaN(startM) || isNaN(endH) || isNaN(endM)) return 0;
  
  const startTotal = startH * 60 + startM;
  let endTotal = endH * 60 + endM;
  
  // If practice spans past midnight
  if (endTotal < startTotal) {
    endTotal += 24 * 60;
  }
  
  return Math.max(0, endTotal - startTotal);
}

/**
 * Validates if a date falls within the 2026 Batang Pinoy tournament window (Dec 11 - 18, 2026)
 * Or general test dates in practice mode.
 */
export function isWithinBatangPinoyWindow(dateStr: string): boolean {
  if (!dateStr) return false;
  const match = dateStr.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return false;
  const [, year, month, day] = match.map(Number);
  if (year !== 2026 || month !== 12) return false;
  return day >= 11 && day <= 18;
}

/**
 * Computes medal and win-loss statistics for Bais City delegation
 */
export function computeTournamentTally(records: WinLossRecord[]) {
  let wins = 0;
  let losses = 0;
  let draws = 0;
  let gold = 0;
  let silver = 0;
  let bronze = 0;

  for (const r of records) {
    if (r.result === 'Win') wins++;
    else if (r.result === 'Loss') losses++;
    else if (r.result === 'Draw') draws++;
    else if (r.result === 'Gold') { gold++; wins++; }
    else if (r.result === 'Silver') { silver++; }
    else if (r.result === 'Bronze') { bronze++; }
  }

  const totalMatches = wins + losses + draws;
  const winRate = totalMatches > 0 ? Math.round((wins / totalMatches) * 100) : 0;
  const totalMedals = gold + silver + bronze;

  return { wins, losses, draws, gold, silver, bronze, totalMatches, winRate, totalMedals };
}

/**
 * Computes meal claiming statistics by meal type
 */
export function computeMealStats(meals: MealRecord[], targetRole?: string) {
  const filtered = targetRole ? meals.filter(m => m.memberRole === targetRole) : meals;
  const total = filtered.length;
  const claimed = filtered.filter(m => m.claimed).length;
  const pending = total - claimed;
  const claimRate = total > 0 ? Math.round((claimed / total) * 100) : 0;

  const byType: Record<string, { total: number; claimed: number; pending: number }> = {
    Breakfast: { total: 0, claimed: 0, pending: 0 },
    'AM Snack': { total: 0, claimed: 0, pending: 0 },
    Lunch: { total: 0, claimed: 0, pending: 0 },
    'PM Snack': { total: 0, claimed: 0, pending: 0 },
    Dinner: { total: 0, claimed: 0, pending: 0 },
    'Sports Drink': { total: 0, claimed: 0, pending: 0 },
    Vitamins: { total: 0, claimed: 0, pending: 0 },
  };

  for (const m of filtered) {
    if (!byType[m.mealType]) {
      byType[m.mealType] = { total: 0, claimed: 0, pending: 0 };
    }
    byType[m.mealType].total++;
    if (m.claimed) {
      byType[m.mealType].claimed++;
    } else {
      byType[m.mealType].pending++;
    }
  }

  return { total, claimed, pending, claimRate, byType };
}

/**
 * Filter members based on a search query across name, sport, role, room, accreditation
 */
export function searchMembers(members: DelegationMember[], query: string, sportFilter?: string, roleFilter?: string): DelegationMember[] {
  const q = query.trim().toLowerCase();
  return members.filter(m => {
    if (sportFilter && sportFilter !== 'All' && m.sport !== sportFilter) return false;
    if (roleFilter && roleFilter !== 'All' && m.role !== roleFilter) return false;
    if (!q) return true;
    return (
      m.fullName.toLowerCase().includes(q) ||
      m.sport.toLowerCase().includes(q) ||
      m.role.toLowerCase().includes(q) ||
      m.billetingRoom.toLowerCase().includes(q) ||
      m.accreditationNumber.toLowerCase().includes(q)
    );
  });
}

/**
 * Calculate total training coverage hours and drills count
 */
export function computeTrainingSummary(trainings: TrainingRecord[]) {
  const totalMinutes = trainings.reduce((acc, t) => acc + (t.durationMinutes || 0), 0);
  const totalHours = (totalMinutes / 60).toFixed(1);
  const sessionsCount = trainings.length;

  const hoursBySport: Record<string, number> = {};
  for (const t of trainings) {
    hoursBySport[t.sport] = (hoursBySport[t.sport] || 0) + (t.durationMinutes || 0) / 60;
  }

  return { totalMinutes, totalHours, sessionsCount, hoursBySport };
}

/**
 * Filter delegation members by sport and gender for athlete intake and selection
 */
export function filterMembersBySportAndGender(
  members: DelegationMember[],
  sportFilter: string = 'All',
  genderFilter: string = 'All'
): DelegationMember[] {
  return members.filter((m) => {
    if (sportFilter !== 'All' && m.sport !== sportFilter) return false;
    if (genderFilter !== 'All' && m.gender !== genderFilter) return false;
    return true;
  });
}

/**
 * Validates whether the current date is in the practice default period (until Dec 9, 2026 23:59:59)
 */
export function isPracticeDefaultActive(currentDate: Date = new Date()): boolean {
  const cutoff = new Date('2026-12-09T23:59:59');
  return currentDate <= cutoff;
}

/**
 * Extracts a numeric epoch timestamp in ms for sorting any record newest-first.
 * Checks createdAt, timestamp, claimedAt, date, and trailing/embedded epoch digits in id.
 */
function extractRecordTimestampMs(record: any): number {
  if (!record || typeof record !== 'object') return 0;

  const candidates = [record.createdAt, record.timestamp, record.claimedAt, record.date];
  for (const val of candidates) {
    if (typeof val === 'string' && val.trim()) {
      const parsed = Date.parse(val);
      if (!Number.isNaN(parsed)) {
        return parsed;
      }
    } else if (typeof val === 'number' && Number.isFinite(val)) {
      return val;
    }
  }

  // Fallback: extract embedded Date.now() millisecond epoch (13 digits) from id if present
  if (typeof record.id === 'string') {
    const match = record.id.match(/(\d{13})/);
    if (match) {
      const epoch = Number(match[1]);
      if (Number.isFinite(epoch)) return epoch;
    }
  }

  return 0;
}

/**
 * Returns a new array sorted globally by creation timestamp newest-first.
 */
export function sortRecordsNewestFirst<T>(records: T[]): T[] {
  return [...records].sort((a, b) => {
    const timeDiff = extractRecordTimestampMs(b) - extractRecordTimestampMs(a);
    if (timeDiff !== 0) return timeDiff;

    const aStr = String((a as any)?.createdAt || (a as any)?.timestamp || (a as any)?.date || (a as any)?.id || '');
    const bStr = String((b as any)?.createdAt || (b as any)?.timestamp || (b as any)?.date || (b as any)?.id || '');
    return bStr.localeCompare(aStr);
  });
}

export interface TrainingAttendanceEntry {
  fullName: string;
  sport: string;
  billetingRoom?: string;
  accreditationNumber?: string;
  fromRoster: boolean;
}

export interface TrainingAttendanceBreakdown {
  present: TrainingAttendanceEntry[];
  absent: TrainingAttendanceEntry[];
  totalSportAthletes: number;
}

/**
 * Compares a training session's participatingAthletes against Athletes assigned to
 * the session's sport in the delegation roster, returning sorted Present and Absent lists.
 */
export function computeTrainingAttendance(
  session: Pick<TrainingRecord, 'sport' | 'participatingAthletes'>,
  members: DelegationMember[]
): TrainingAttendanceBreakdown {
  const sportAthletes = members.filter(
    (m) => m.role === 'Athlete' && (session.sport === 'General' || m.sport === session.sport)
  );

  const attendedNames = (session.participatingAthletes || [])
    .map((name) => name.trim())
    .filter(Boolean);
  const attendedLowerSet = new Set(attendedNames.map((n) => n.toLowerCase()));

  const present: TrainingAttendanceEntry[] = [];
  const absent: TrainingAttendanceEntry[] = [];
  const matchedLowerSet = new Set<string>();

  for (const athlete of sportAthletes) {
    const normalized = athlete.fullName.trim().toLowerCase();
    const entry: TrainingAttendanceEntry = {
      fullName: athlete.fullName,
      sport: athlete.sport,
      billetingRoom: athlete.billetingRoom,
      accreditationNumber: athlete.accreditationNumber,
      fromRoster: true,
    };

    if (attendedLowerSet.has(normalized)) {
      if (!matchedLowerSet.has(normalized)) {
        present.push(entry);
        matchedLowerSet.add(normalized);
      }
    } else {
      absent.push(entry);
    }
  }

  // Preserve any recorded participant names not present in current sport athlete roster
  for (const rawName of attendedNames) {
    const normalized = rawName.toLowerCase();
    if (!matchedLowerSet.has(normalized)) {
      matchedLowerSet.add(normalized);
      present.push({
        fullName: rawName,
        sport: session.sport,
        fromRoster: false,
      });
    }
  }

  present.sort((a, b) => a.fullName.localeCompare(b.fullName));
  absent.sort((a, b) => a.fullName.localeCompare(b.fullName));

  return {
    present,
    absent,
    totalSportAthletes: sportAthletes.length,
  };
}

