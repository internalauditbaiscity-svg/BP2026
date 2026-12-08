import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateDurationMinutes,
  isWithinBatangPinoyWindow,
  computeTournamentTally,
  computeMealStats,
  searchMembers,
  computeTrainingSummary,
  filterMembersBySportAndGender,
  isPracticeDefaultActive,
  sortRecordsNewestFirst,
  computeTrainingAttendance
} from './pureLogic';
import { DelegationMember, WinLossRecord, MealRecord, TrainingRecord } from '../types';

test('calculateDurationMinutes calculates correct duration', () => {
  assert.equal(calculateDurationMinutes('08:00', '10:30'), 150);
  assert.equal(calculateDurationMinutes('14:15', '15:45'), 90);
  assert.equal(calculateDurationMinutes('09:00', '09:00'), 0);
  assert.equal(calculateDurationMinutes('23:00', '01:00'), 120); // Spans midnight
  assert.equal(calculateDurationMinutes('', '10:00'), 0);
});

test('isWithinBatangPinoyWindow correctly validates tournament dates (Dec 11-18 2026)', () => {
  assert.equal(isWithinBatangPinoyWindow('2026-12-11'), true);
  assert.equal(isWithinBatangPinoyWindow('2026-12-15'), true);
  assert.equal(isWithinBatangPinoyWindow('2026-12-18'), true);
  assert.equal(isWithinBatangPinoyWindow('2026-12-10'), false);
  assert.equal(isWithinBatangPinoyWindow('2026-12-19'), false);
  assert.equal(isWithinBatangPinoyWindow('2025-12-15'), false);
});

test('computeTournamentTally correctly aggregates medals and wins', () => {
  const records: WinLossRecord[] = [
    { id: '1', date: '2026-12-11', sport: 'Arnis', athleteOrTeam: 'Juan Santos', opponent: 'Cebu City', roundStage: 'Finals', score: '5-2', result: 'Gold', remarks: 'Champion', loggedBy: 'Coach', env: 'live', createdAt: '' },
    { id: '2', date: '2026-12-12', sport: 'Taekwondo', athleteOrTeam: 'Maria Clara', opponent: 'Iloilo City', roundStage: 'Finals', score: '12-14', result: 'Silver', remarks: 'Silver medal', loggedBy: 'Coach', env: 'live', createdAt: '' },
    { id: '3', date: '2026-12-13', sport: 'Athletics', athleteOrTeam: 'Pedro Penduko', opponent: 'Bacolod', roundStage: 'Prelims', score: '1st', result: 'Win', remarks: '', loggedBy: 'Coach', env: 'live', createdAt: '' },
    { id: '4', date: '2026-12-14', sport: 'Futsal', athleteOrTeam: 'Bais Team A', opponent: 'Davao City', roundStage: 'Group', score: '1-3', result: 'Loss', remarks: '', loggedBy: 'Coach', env: 'live', createdAt: '' },
  ];

  const tally = computeTournamentTally(records);
  assert.equal(tally.gold, 1);
  assert.equal(tally.silver, 1);
  assert.equal(tally.bronze, 0);
  assert.equal(tally.totalMedals, 2);
  assert.equal(tally.wins, 2); // Gold counts as win + Win
  assert.equal(tally.losses, 1);
});

test('computeMealStats calculates claiming percentages', () => {
  const meals: MealRecord[] = [
    { id: '1', date: '2026-12-10', mealType: 'Breakfast', memberId: 'm1', memberName: 'Athlete 1', memberRole: 'Athlete', sport: 'Arnis', claimed: true, env: 'live' },
    { id: '2', date: '2026-12-10', mealType: 'Breakfast', memberId: 'm2', memberName: 'Athlete 2', memberRole: 'Athlete', sport: 'Arnis', claimed: false, env: 'live' },
    { id: '3', date: '2026-12-10', mealType: 'Lunch', memberId: 'm1', memberName: 'Athlete 1', memberRole: 'Athlete', sport: 'Arnis', claimed: true, env: 'live' },
  ];

  const stats = computeMealStats(meals);
  assert.equal(stats.total, 3);
  assert.equal(stats.claimed, 2);
  assert.equal(stats.pending, 1);
  assert.equal(stats.claimRate, 67);
  assert.equal(stats.byType['Breakfast'].claimed, 1);
  assert.equal(stats.byType['Breakfast'].pending, 1);
});

test('searchMembers filters properly by term, sport, and role', () => {
  const members: DelegationMember[] = [
    { id: '1', fullName: 'Carlos Yulo Jr', role: 'Athlete', sport: 'Taekwondo', gender: 'Male', age: 15, billetingRoom: 'Room 204', emergencyContact: '09123456789', accreditationNumber: 'BP-BAIS-001', status: 'Active', env: 'live', createdAt: '' },
    { id: '2', fullName: 'Elena Toribio', role: 'Coach', sport: 'Arnis', gender: 'Female', age: 34, billetingRoom: 'Room 101', emergencyContact: '09187654321', accreditationNumber: 'BP-BAIS-002', status: 'Active', env: 'live', createdAt: '' },
    { id: '3', fullName: 'Dr. Roberto Cruz', role: 'Medical Staff', sport: 'General', gender: 'Male', age: 42, billetingRoom: 'Clinic Station', emergencyContact: '09171112233', accreditationNumber: 'BP-BAIS-003', status: 'Active', env: 'live', createdAt: '' },
  ];

  // Search by name
  assert.equal(searchMembers(members, 'Carlos').length, 1);
  // Search by room
  assert.equal(searchMembers(members, '204').length, 1);
  // Search by sport
  assert.equal(searchMembers(members, '', 'Arnis').length, 1);
  // Search by role
  assert.equal(searchMembers(members, '', 'All', 'Medical Staff').length, 1);
});

test('computeTrainingSummary calculates hours and sessions', () => {
  const trainings: TrainingRecord[] = [
    { id: '1', date: '2026-12-10', sport: 'Arnis', drillFocus: 'Anyo Drills', startTime: '06:00', endTime: '08:00', durationMinutes: 120, venue: 'Gym', participantCount: 6, participatingAthletes: [], coachInCharge: 'Coach Elena', notes: '', env: 'live', createdAt: '' },
    { id: '2', date: '2026-12-10', sport: 'Taekwondo', drillFocus: 'Kicking Combos', startTime: '15:00', endTime: '16:30', durationMinutes: 90, venue: 'Arena', participantCount: 4, participatingAthletes: [], coachInCharge: 'Coach Mark', notes: '', env: 'live', createdAt: '' }
  ];

  const summary = computeTrainingSummary(trainings);
  assert.equal(summary.sessionsCount, 2);
  assert.equal(summary.totalMinutes, 210);
  assert.equal(summary.totalHours, '3.5');
  assert.equal(summary.hoursBySport['Arnis'], 2);
  assert.equal(summary.hoursBySport['Taekwondo'], 1.5);
});

test('filterMembersBySportAndGender properly narrows down delegation list', () => {
  const members: DelegationMember[] = [
    { id: '1', fullName: 'Carlos Yulo Jr', role: 'Athlete', sport: 'Taekwondo', gender: 'Male', age: 15, billetingRoom: 'Room 204', emergencyContact: '', accreditationNumber: '', status: 'Active', env: 'live', createdAt: '' },
    { id: '2', fullName: 'Elena Toribio', role: 'Athlete', sport: 'Arnis', gender: 'Female', age: 16, billetingRoom: 'Room 101', emergencyContact: '', accreditationNumber: '', status: 'Active', env: 'live', createdAt: '' },
    { id: '3', fullName: 'Maria Clara', role: 'Athlete', sport: 'Taekwondo', gender: 'Female', age: 14, billetingRoom: 'Room 205', emergencyContact: '', accreditationNumber: '', status: 'Active', env: 'live', createdAt: '' },
    { id: '4', fullName: 'Pedro Santos', role: 'Athlete', sport: 'Arnis', gender: 'Male', age: 15, billetingRoom: 'Room 102', emergencyContact: '', accreditationNumber: '', status: 'Active', env: 'live', createdAt: '' },
  ];

  // All / All
  assert.equal(filterMembersBySportAndGender(members, 'All', 'All').length, 4);
  // Sport Taekwondo / All
  assert.equal(filterMembersBySportAndGender(members, 'Taekwondo', 'All').length, 2);
  // Sport Taekwondo / Female
  const tkdFemales = filterMembersBySportAndGender(members, 'Taekwondo', 'Female');
  assert.equal(tkdFemales.length, 1);
  assert.equal(tkdFemales[0].fullName, 'Maria Clara');
  // All / Male
  assert.equal(filterMembersBySportAndGender(members, 'All', 'Male').length, 2);
  // Arnis / Male
  const arnisMales = filterMembersBySportAndGender(members, 'Arnis', 'Male');
  assert.equal(arnisMales.length, 1);
  assert.equal(arnisMales[0].fullName, 'Pedro Santos');
});

test('isPracticeDefaultActive correctly determines practice mode period before Dec 9 2026', () => {
  // Nov 2026 -> true
  assert.equal(isPracticeDefaultActive(new Date('2026-11-05T12:00:00')), true);
  // Dec 9 2026 23:00 -> true
  assert.equal(isPracticeDefaultActive(new Date('2026-12-09T23:00:00')), true);
  // Dec 10 2026 00:01 (tournament start) -> false
  assert.equal(isPracticeDefaultActive(new Date('2026-12-10T00:01:00')), false);
  // Dec 15 2026 -> false
  assert.equal(isPracticeDefaultActive(new Date('2026-12-15T12:00:00')), false);
});

test('sortRecordsNewestFirst places latest created records at the top without mutating source', () => {
  const records = [
    { id: 'rec_1', createdAt: '2026-12-10T08:00:00.000Z', label: 'Oldest' },
    { id: 'rec_3', createdAt: '2026-12-12T10:30:00.000Z', label: 'Latest' },
    { id: 'rec_2', createdAt: '2026-12-11T09:15:00.000Z', label: 'Middle' },
  ];

  const sorted = sortRecordsNewestFirst(records);
  assert.deepEqual(sorted.map(r => r.label), ['Latest', 'Middle', 'Oldest']);
  // Original array remains unchanged
  assert.deepEqual(records.map(r => r.label), ['Oldest', 'Latest', 'Middle']);

  // Supports timestamp field (audit logs) and date/id fallbacks
  const mixed = [
    { id: 'item_1', date: '2026-12-10' },
    { id: 'item_2', timestamp: '2026-12-12T14:00:00.000Z' },
    { id: 'item_3', date: '2026-12-11' },
  ];
  assert.deepEqual(sortRecordsNewestFirst(mixed).map(r => r.id), ['item_2', 'item_3', 'item_1']);
});

test('computeTrainingAttendance partitions sport athletes into present and absent lists', () => {
  const members: DelegationMember[] = [
    { id: '1', fullName: 'Marco Diaz', role: 'Athlete', sport: 'Arnis', gender: 'Male', age: 15, billetingRoom: 'Room 101', emergencyContact: '', accreditationNumber: 'BP-01', status: 'Active', env: 'live', createdAt: '' },
    { id: '2', fullName: 'Ana Cruz', role: 'Athlete', sport: 'Arnis', gender: 'Female', age: 14, billetingRoom: 'Room 102', emergencyContact: '', accreditationNumber: 'BP-02', status: 'Active', env: 'live', createdAt: '' },
    { id: '3', fullName: 'Beto Reyes', role: 'Athlete', sport: 'Arnis', gender: 'Male', age: 15, billetingRoom: 'Room 103', emergencyContact: '', accreditationNumber: 'BP-03', status: 'Active', env: 'live', createdAt: '' },
    { id: '4', fullName: 'Coach Elena', role: 'Coach', sport: 'Arnis', gender: 'Female', age: 34, billetingRoom: 'Room 100', emergencyContact: '', accreditationNumber: 'BP-04', status: 'Active', env: 'live', createdAt: '' },
    { id: '5', fullName: 'Carlos Yulo', role: 'Athlete', sport: 'Taekwondo', gender: 'Male', age: 15, billetingRoom: 'Room 201', emergencyContact: '', accreditationNumber: 'BP-05', status: 'Active', env: 'live', createdAt: '' },
  ];

  const breakdown = computeTrainingAttendance(
    { sport: 'Arnis', participatingAthletes: ['Marco Diaz', 'Guest Athlete'] },
    members
  );

  assert.equal(breakdown.totalSportAthletes, 3);
  assert.deepEqual(breakdown.present.map(p => p.fullName), ['Guest Athlete', 'Marco Diaz']);
  assert.equal(breakdown.present.find(p => p.fullName === 'Guest Athlete')?.fromRoster, false);
  assert.equal(breakdown.present.find(p => p.fullName === 'Marco Diaz')?.fromRoster, true);
  assert.deepEqual(breakdown.absent.map(a => a.fullName), ['Ana Cruz', 'Beto Reyes']);
});
