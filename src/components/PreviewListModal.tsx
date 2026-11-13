import React, { useState, useMemo, useEffect } from 'react';
import { 
  X, 
  Printer, 
  Download, 
  Search, 
  Filter, 
  CheckSquare, 
  Square, 
  Table,
  FileText
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { sortRecordsNewestFirst } from '../utils/pureLogic';
import { SportType } from '../types';

export interface PreviewColumn<T = any> {
  header: string;
  accessor: (item: T) => React.ReactNode;
  csvAccessor?: (item: T) => string;
  width?: string;
  align?: 'left' | 'center' | 'right';
  className?: string;
}

export interface DetailField {
  label: string;
  value: React.ReactNode;
}

interface PreviewListModalProps<T = any> {
  isOpen: boolean;
  onClose: () => void;
  moduleTitle: string;
  data: T[];
  columns: PreviewColumn<T>[];
  getItemSport?: (item: T) => string | undefined;
  getItemGender?: (item: T) => string | undefined;
  getItemId?: (item: T) => string;
  getDetailFields?: (item: T) => DetailField[];
  renderDetailExtra?: (item: T) => React.ReactNode;
  suppressAutoAttendanceField?: boolean;
  exportColumns?: PreviewColumn<T>[];
  renderActions?: (item: T) => React.ReactNode;
  extraFilters?: React.ReactNode;
  hideScopeToggle?: boolean;
  hideSportFilter?: boolean;
  categoryName?: string;
  canPrint?: boolean;
  canExportCsv?: boolean;
}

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

function formatDetailTimestamp(val: unknown): string {
  if (typeof val !== 'string' || !val.trim()) return '-';
  const parsed = Date.parse(val);
  if (!Number.isNaN(parsed) && val.includes('T')) {
    return new Date(parsed).toLocaleString();
  }
  return val;
}

export function PreviewListModal<T = any>({
  isOpen,
  onClose,
  moduleTitle,
  data,
  columns,
  getItemSport,
  getItemGender,
  getItemId,
  getDetailFields,
  renderDetailExtra,
  suppressAutoAttendanceField = false,
  exportColumns,
  renderActions,
  extraFilters,
  hideScopeToggle = false,
  hideSportFilter = false,
  categoryName = 'Record',
  canPrint: canPrintProp,
  canExportCsv: canExportCsvProp,
}: PreviewListModalProps<T>) {
  const auth = useAuth();
  const effectiveCanPrint = canPrintProp !== undefined ? canPrintProp : (auth?.canPrint ?? true);
  const effectiveCanExportCsv = canExportCsvProp !== undefined ? canExportCsvProp : (auth?.canExportCsv ?? true);

  const [searchQuery, setSearchQuery] = useState('');
  const [sportFilter, setSportFilter] = useState<string>('All');
  const [genderFilter, setGenderFilter] = useState<string>('All');
  const [scopeFilter, setScopeFilter] = useState<'All' | 'Sports' | 'General'>('All');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [detailItemId, setDetailItemId] = useState<string | null>(null);

  // Derive unique ID for an item
  const getId = (item: T, idx: number): string => {
    if (getItemId) return getItemId(item);
    if ((item as any).id) return (item as any).id;
    return `item_${idx}`;
  };

  // Clear detail state when preview modal closes
  useEffect(() => {
    if (!isOpen) {
      setDetailItemId(null);
    }
  }, [isOpen]);

  // Close detail popup card on Escape key before closing parent modal
  useEffect(() => {
    if (!detailItemId) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        setDetailItemId(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [detailItemId]);

  // Ensure latest created record is always on top of the list
  const sortedData = useMemo(() => sortRecordsNewestFirst(data), [data]);

  // Filtered dataset (preserves newest-first order)
  const filteredData = useMemo(() => {
    return sortedData.filter((item) => {
      const sport = getItemSport ? getItemSport(item) : (item as any).sport;

      // Scope filter: Sports vs General
      if (!hideScopeToggle) {
        if (scopeFilter === 'Sports' && (!sport || sport === 'General')) {
          return false;
        }
        if (scopeFilter === 'General' && sport && sport !== 'General') {
          return false;
        }
      }

      // Sport filter
      if (!hideSportFilter && sportFilter !== 'All' && sport !== sportFilter) {
        return false;
      }

      // Gender filter (when getItemGender is provided)
      if (getItemGender && genderFilter !== 'All') {
        const g = getItemGender(item);
        if (g !== genderFilter) {
          return false;
        }
      }

      // Search query across all item values
      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase();
        const rowText = Object.values(item as any)
          .map(v => typeof v === 'object' ? JSON.stringify(v) : String(v))
          .join(' ')
          .toLowerCase();
        if (!rowText.includes(query)) {
          return false;
        }
      }

      return true;
    });
  }, [sortedData, sportFilter, genderFilter, scopeFilter, searchQuery, getItemSport, getItemGender, hideScopeToggle, hideSportFilter]);

  // Resolve active detail item from live filteredData (or sortedData) so mutations reflect immediately
  const activeDetailEntry = useMemo(() => {
    if (!detailItemId) return null;
    for (let idx = 0; idx < filteredData.length; idx++) {
      const item = filteredData[idx];
      if (getId(item, idx) === detailItemId) {
        return { item, rowNumber: idx + 1 };
      }
    }
    for (let idx = 0; idx < sortedData.length; idx++) {
      const item = sortedData[idx];
      if (getId(item, idx) === detailItemId) {
        return { item, rowNumber: idx + 1 };
      }
    }
    return null;
  }, [detailItemId, filteredData, sortedData]);

  if (!isOpen) return null;

  // Checkbox multi-select logic
  const allFilteredSelected = filteredData.length > 0 && filteredData.every((item, idx) => selectedIds.has(getId(item, idx)));

  const handleToggleSelectAll = () => {
    if (allFilteredSelected) {
      setSelectedIds(new Set());
    } else {
      const next = new Set<string>();
      filteredData.forEach((item, idx) => next.add(getId(item, idx)));
      setSelectedIds(next);
    }
  };

  const handleToggleRow = (id: string) => {
    setSelectedIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  // Export selected / filtered to CSV
  const handleExportCSV = () => {
    if (!effectiveCanExportCsv) {
      alert('Export to CSV function has been restricted by the Administrator for your user account.');
      return;
    }

    const exportItems = selectedIds.size > 0 
      ? filteredData.filter((item, idx) => selectedIds.has(getId(item, idx)))
      : filteredData;

    if (exportItems.length === 0) {
      alert('No records to export.');
      return;
    }

    const csvCols = exportColumns && exportColumns.length > 0 ? exportColumns : columns;
    const headers = csvCols.map(c => `"${c.header.replace(/"/g, '""')}"`).join(',');
    const rows = exportItems.map(item => {
      return csvCols.map(col => {
        let val = '';
        if (col.csvAccessor) {
          val = col.csvAccessor(item);
        } else {
          const rendered = col.accessor(item);
          val = typeof rendered === 'string' || typeof rendered === 'number' 
            ? String(rendered) 
            : '';
        }
        return `"${val.replace(/"/g, '""')}"`;
      }).join(',');
    });

    const csvContent = [headers, ...rows].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `bais_batang_pinoy_${moduleTitle.toLowerCase().replace(/[^a-z0-9]/g, '_')}_preview.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handlePrint = () => {
    if (!effectiveCanPrint) {
      alert('Print Report function has been restricted by the Administrator for your user account.');
      return;
    }
    window.print();
  };

  // Build supplemental metadata fields for the Full Record Detail Popup Card
  const getMetadataFields = (item: T): DetailField[] => {
    const raw = item as Record<string, any>;
    const extras: DetailField[] = [];

    if (Array.isArray(raw.participantNames) && raw.participantNames.length > 0) {
      extras.push({
        label: `Full Participant Roster (${raw.participantNames.length})`,
        value: raw.participantNames.join(', '),
      });
    }
    if (!suppressAutoAttendanceField && Array.isArray(raw.participatingAthletes) && raw.participatingAthletes.length > 0) {
      extras.push({
        label: `Attending Athletes (${raw.participatingAthletes.length})`,
        value: raw.participatingAthletes.join(', '),
      });
    }
    if (raw.dietaryNotes) {
      extras.push({ label: 'Dietary Notes', value: String(raw.dietaryNotes) });
    }
    if (raw.createdAt) {
      extras.push({ label: 'Created Timestamp', value: formatDetailTimestamp(raw.createdAt) });
    }
    if (raw.updatedAt) {
      extras.push({ label: 'Last Updated', value: formatDetailTimestamp(raw.updatedAt) });
    }
    if (raw.lastRoleUpdate) {
      extras.push({ label: 'Last Role Update', value: formatDetailTimestamp(raw.lastRoleUpdate) });
    }
    if (raw.env) {
      extras.push({ label: 'Database Environment', value: String(raw.env).toUpperCase() });
    }
    if (raw.id) {
      extras.push({ label: 'Record ID', value: <span className="font-mono text-xs">{String(raw.id)}</span> });
    }

    return extras;
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-950/80 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="bg-white dark:bg-slate-900 rounded-3xl max-w-6xl w-full max-h-[92vh] border border-slate-200 dark:border-slate-800 shadow-2xl flex flex-col overflow-hidden text-left">
        
        {/* Header Bar */}
        <div className="bg-slate-900 text-white p-5 flex items-center justify-between gap-4 border-b border-slate-800 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="p-2.5 bg-emerald-600/30 text-emerald-400 rounded-2xl shrink-0 border border-emerald-500/30">
              <Table className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
                <span className="font-bold text-emerald-400 uppercase tracking-wider">
                  Preview List
                </span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">
                  {filteredData.length} {filteredData.length === 1 ? categoryName : `${categoryName}s`}
                </span>
                <span aria-hidden="true">·</span>
                <span>Latest created first</span>
              </div>
              <h3 className="text-lg font-extrabold text-white mt-0.5 truncate">
                {moduleTitle} • Master Report Preview
              </h3>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {!effectiveCanPrint && !effectiveCanExportCsv && (
              <span className="text-[11px] text-slate-400 italic hidden sm:inline">
                Print & Export restricted
              </span>
            )}
            {effectiveCanPrint && (
              <button
                onClick={handlePrint}
                className="px-3 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs rounded-xl border border-slate-700 transition-colors flex items-center gap-1.5 whitespace-nowrap"
                title="Print display report"
              >
                <Printer className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Print</span>
              </button>
            )}
            {effectiveCanExportCsv && (
              <button
                onClick={handleExportCSV}
                className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-xs transition-colors flex items-center gap-1.5 whitespace-nowrap"
                title="Export as CSV"
              >
                <Download className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Export CSV</span>
                {selectedIds.size > 0 && <span className="bg-emerald-800 px-1.5 py-0.2 rounded-full text-[10px] tabular-nums">({selectedIds.size})</span>}
              </button>
            )}
            <button
              onClick={onClose}
              className="p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-xl transition-colors ml-1"
              aria-label="Close dialog"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Filter Toolbar */}
        <div className="p-4 bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs shrink-0">
          
          <div className="flex flex-wrap items-center gap-2 flex-1 min-w-[260px]">
            {/* Search Input */}
            <div className="relative flex-1 min-w-[200px] max-w-sm">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search across records..."
                className="w-full pl-8 pr-3 py-1.5 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500 outline-hidden"
              />
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
            </div>

            {/* Scope Toggle: All vs Sports vs General Delegation */}
            {!hideScopeToggle && (
              <div className="flex items-center rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-0.5">
                {(['All', 'Sports', 'General'] as const).map(scope => (
                  <button
                    key={scope}
                    type="button"
                    onClick={() => setScopeFilter(scope)}
                    className={`px-2.5 py-1 text-[11px] font-bold rounded-lg transition-all whitespace-nowrap ${
                      scopeFilter === scope
                        ? 'bg-emerald-600 text-white shadow-xs'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    {scope === 'General' ? 'General Delegation' : scope}
                  </button>
                ))}
              </div>
            )}

            {/* Sport Discipline Filter */}
            {!hideSportFilter && (
              <div className="flex items-center gap-1.5">
                <Filter className="w-3.5 h-3.5 text-slate-400" />
                <select
                  value={sportFilter}
                  onChange={(e) => setSportFilter(e.target.value)}
                  className="px-2.5 py-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-xs font-semibold focus:ring-2 focus:ring-emerald-500 outline-hidden"
                >
                  <option value="All">All Disciplines & Sports</option>
                  {ALL_SPORTS.map(s => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>
            )}

            {/* Gender Filter (when supported by module) */}
            {getItemGender && (
              <select
                value={genderFilter}
                onChange={(e) => setGenderFilter(e.target.value)}
                aria-label="Filter preview records by gender"
                className="px-2.5 py-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-xs font-semibold focus:ring-2 focus:ring-emerald-500 outline-hidden"
              >
                <option value="All">All Genders</option>
                <option value="Male">Male</option>
                <option value="Female">Female</option>
              </select>
            )}

            {/* Optional Module-Specific Filters */}
            {extraFilters}
          </div>

          {/* Multiple Selection Action */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleToggleSelectAll}
              className="px-3 py-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 font-bold text-xs flex items-center gap-1.5 transition-colors whitespace-nowrap"
            >
              {allFilteredSelected ? (
                <CheckSquare className="w-3.5 h-3.5 text-emerald-600" />
              ) : (
                <Square className="w-3.5 h-3.5 text-slate-400" />
              )}
              <span>{allFilteredSelected ? 'Deselect All' : 'Select All Filtered'}</span>
            </button>
            {selectedIds.size > 0 && (
              <span className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400 px-2 py-1 bg-emerald-50 dark:bg-emerald-950/60 rounded-lg border border-emerald-200 dark:border-emerald-800 tabular-nums whitespace-nowrap">
                {selectedIds.size} selected
              </span>
            )}
          </div>

        </div>

        {/* Tabular Body (Scrollable) */}
        <div className="overflow-auto flex-1 bg-white dark:bg-slate-900 text-left">
          {filteredData.length === 0 ? (
            <div className="py-20 text-center space-y-2">
              <Table className="w-10 h-10 text-slate-300 dark:text-slate-600 mx-auto" />
              <h4 className="font-bold text-slate-700 dark:text-slate-300 text-sm">No Matching Records</h4>
              <p className="text-xs text-slate-400 max-w-sm mx-auto">
                No items match the selected filter or search criteria, or no records have been created yet.
              </p>
            </div>
          ) : (
            <table className="table-fixed w-full min-w-[900px] text-left text-xs border-collapse">
              <thead className="bg-slate-100 dark:bg-slate-800/95 text-slate-700 dark:text-slate-300 uppercase tracking-wider text-[11px] font-bold sticky top-0 z-10 shadow-xs backdrop-blur-sm">
                <tr>
                  <th className="py-3 px-3.5 w-11 text-left align-top">
                    <button
                      type="button"
                      onClick={handleToggleSelectAll}
                      className="text-slate-500 hover:text-emerald-600"
                      aria-label="Toggle all rows"
                    >
                      {allFilteredSelected ? (
                        <CheckSquare className="w-4 h-4 text-emerald-600" />
                      ) : (
                        <Square className="w-4 h-4" />
                      )}
                    </button>
                  </th>
                  <th className="py-3 px-3 w-12 text-left align-top text-slate-400 font-mono tabular-nums">#</th>
                  {columns.map((col, cIdx) => (
                    <th 
                      key={cIdx} 
                      className="py-3 px-3.5 text-left align-top break-words [overflow-wrap:anywhere]"
                      style={col.width ? { width: col.width } : undefined}
                    >
                      {col.header}
                    </th>
                  ))}
                  {renderActions && (
                    <th className="py-3 px-3.5 w-28 text-left align-top">Actions</th>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredData.map((item, rIdx) => {
                  const id = getId(item, rIdx);
                  const isSelected = selectedIds.has(id);
                  return (
                    <tr 
                      key={id}
                      onClick={() => setDetailItemId(id)}
                      title="Click row to review full record"
                      className={`transition-colors cursor-pointer ${
                        isSelected 
                          ? 'bg-emerald-50/80 dark:bg-emerald-950/30 hover:bg-emerald-100/60 dark:hover:bg-emerald-950/50' 
                          : rIdx % 2 === 0 
                            ? 'bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800/50' 
                            : 'bg-slate-50/40 dark:bg-slate-800/20 hover:bg-slate-100/70 dark:hover:bg-slate-800/60'
                      }`}
                    >
                      <td
                        className="py-3 px-3.5 text-left align-top"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => handleToggleRow(id)}
                          aria-label={`Select row ${rIdx + 1}`}
                          className="w-4 h-4 text-emerald-600 rounded-sm border-slate-300 dark:border-slate-700 focus:ring-emerald-500 cursor-pointer"
                        />
                      </td>
                      <td className="py-3 px-3 text-left align-top text-slate-400 font-mono tabular-nums text-[11px]">
                        {rIdx + 1}
                      </td>
                      {columns.map((col, cIdx) => {
                        const sanitizedClass = col.className
                          ? col.className.replace(/\bwhitespace-nowrap\b/g, '').replace(/\btext-(?:justify|center|right)\b/g, '')
                          : '';
                        return (
                          <td 
                            key={cIdx} 
                            className={`py-3 px-3.5 text-left align-top break-words [overflow-wrap:anywhere] whitespace-normal max-w-md ${sanitizedClass}`}
                          >
                            {col.accessor(item)}
                          </td>
                        );
                      })}
                      {renderActions && (
                        <td
                          className="py-3 px-3.5 text-left align-top break-words [overflow-wrap:anywhere]"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <div className="flex flex-wrap items-start gap-1">
                            {renderActions(item)}
                          </div>
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>

        {/* Footer Summary */}
        <div className="bg-slate-50 dark:bg-slate-800/70 p-3.5 px-6 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400 shrink-0 text-left">
          <div className="flex flex-wrap items-center gap-3">
            <span>Total records in module: <strong className="text-slate-900 dark:text-white tabular-nums">{data.length}</strong></span>
            <span>•</span>
            <span>Filtered report view: <strong className="text-emerald-600 dark:text-emerald-400 tabular-nums">{filteredData.length}</strong></span>
            {selectedIds.size > 0 && (
              <>
                <span>•</span>
                <span>Selected: <strong className="text-emerald-600 dark:text-emerald-400 tabular-nums">{selectedIds.size}</strong></span>
              </>
            )}
          </div>
          <div className="text-[11px] text-slate-400">
            Click any row to review full record • Checkboxes select for CSV
          </div>
        </div>

      </div>

      {/* Full Record Detail Popup Card (layered over Preview Modal) */}
      {activeDetailEntry && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center p-3 sm:p-6 bg-slate-950/70 backdrop-blur-xs animate-in fade-in duration-150"
          onClick={() => setDetailItemId(null)}
        >
          <div
            className="bg-white dark:bg-slate-900 rounded-2xl max-w-2xl w-full max-h-[86vh] border border-slate-200 dark:border-slate-700 shadow-2xl flex flex-col overflow-hidden text-left"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-label={`Full ${categoryName} Record Review`}
          >
            {/* Detail Header */}
            <div className="bg-slate-900 text-white px-5 py-4 flex items-start justify-between gap-3 border-b border-slate-800 shrink-0">
              <div className="flex items-start gap-3 min-w-0">
                <div className="p-2 bg-emerald-600/20 text-emerald-400 rounded-xl border border-emerald-500/30 shrink-0">
                  <FileText className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
                    <span className="font-bold text-emerald-400 uppercase tracking-wider">
                      Full {categoryName} Review
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">Row #{activeDetailEntry.rowNumber}</span>
                  </div>
                  <h4 className="text-base font-extrabold text-white mt-0.5 break-words [overflow-wrap:anywhere]">
                    {moduleTitle}
                  </h4>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setDetailItemId(null)}
                className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded-xl transition-colors shrink-0"
                aria-label="Close full record review"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Detail Body */}
            <div className="overflow-y-auto flex-1 p-5 space-y-5 text-left">
              <div className="divide-y divide-slate-100 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
                {columns.map((col, idx) => (
                  <div
                    key={idx}
                    className="grid grid-cols-1 sm:grid-cols-3 gap-1 sm:gap-4 p-3.5 bg-white dark:bg-slate-900 text-left align-top"
                  >
                    <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 text-left align-top break-words [overflow-wrap:anywhere]">
                      {col.header}
                    </div>
                    <div className="sm:col-span-2 text-xs text-slate-900 dark:text-slate-100 text-left align-top break-words [overflow-wrap:anywhere] whitespace-normal">
                      {col.accessor(activeDetailEntry.item)}
                    </div>
                  </div>
                ))}
                {getDetailFields && getDetailFields(activeDetailEntry.item).map((field, idx) => (
                  <div
                    key={`detail-${idx}`}
                    className="grid grid-cols-1 sm:grid-cols-3 gap-1 sm:gap-4 p-3.5 bg-white dark:bg-slate-900 text-left align-top"
                  >
                    <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 text-left align-top break-words [overflow-wrap:anywhere]">
                      {field.label}
                    </div>
                    <div className="sm:col-span-2 text-xs text-slate-900 dark:text-slate-100 text-left align-top break-words [overflow-wrap:anywhere] whitespace-normal">
                      {field.value}
                    </div>
                  </div>
                ))}
              </div>

              {/* Optional Custom Detail Breakdown (e.g. Side-by-Side Attendance) */}
              {renderDetailExtra && renderDetailExtra(activeDetailEntry.item)}

              {/* Supplemental Record Metadata & Full Arrays */}
              {(() => {
                const extras = getMetadataFields(activeDetailEntry.item);
                if (extras.length === 0) return null;
                return (
                  <div className="space-y-2 text-left">
                    <h5 className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      Record Details & Audit Metadata
                    </h5>
                    <div className="divide-y divide-slate-100 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden bg-slate-50/60 dark:bg-slate-800/30">
                      {extras.map((field, idx) => (
                        <div
                          key={idx}
                          className="grid grid-cols-1 sm:grid-cols-3 gap-1 sm:gap-4 p-3 text-left align-top"
                        >
                          <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 text-left align-top break-words [overflow-wrap:anywhere]">
                            {field.label}
                          </div>
                          <div className="sm:col-span-2 text-xs text-slate-800 dark:text-slate-200 text-left align-top break-words [overflow-wrap:anywhere] whitespace-normal">
                            {field.value}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })()}
            </div>

            {/* Detail Footer */}
            <div className="bg-slate-50 dark:bg-slate-800/70 px-5 py-3.5 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 shrink-0">
              <div className="flex flex-wrap items-center gap-2">
                {renderActions && renderActions(activeDetailEntry.item)}
              </div>
              <button
                type="button"
                onClick={() => setDetailItemId(null)}
                className="px-4 py-2 bg-slate-900 hover:bg-slate-800 dark:bg-slate-700 dark:hover:bg-slate-600 text-white font-bold text-xs rounded-xl transition-colors ml-auto"
              >
                Close Review
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
