import { useMemo, useState } from 'react';
import { Complaint, ComplaintStatus, SeverityLevel } from '../types';
import { SEVERITY_META } from '../utils/statusConfig';

export type SortOption = 'NEWEST' | 'OLDEST' | 'SEVERITY_DESC' | 'COST_DESC';

export interface FilterState {
  query: string;
  status: ComplaintStatus | 'ALL';
  severity: SeverityLevel | 'ALL';
  village: string;
  sortBy: SortOption;
}

export function useFilteredComplaints(complaints: Complaint[]) {
  const [filters, setFilters] = useState<FilterState>({
    query: '',
    status: 'ALL',
    severity: 'ALL',
    village: 'ALL',
    sortBy: 'NEWEST',
  });

  const villages = useMemo(() => {
    const set = new Set(complaints.map((c) => c.village));
    return Array.from(set).sort();
  }, [complaints]);

  const filtered = useMemo(() => {
    const q = filters.query.trim().toLowerCase();
    const list = complaints.filter((c) => {
      if (filters.status !== 'ALL' && c.status !== filters.status) return false;
      const effectiveSeverity = c.verifiedSeverity || c.reportedSeverity;
      if (filters.severity !== 'ALL' && effectiveSeverity !== filters.severity) {
        return false;
      }
      if (filters.village !== 'ALL' && c.village !== filters.village) {
        return false;
      }
      if (!q) return true;
      return (
        c.id.toLowerCase().includes(q) ||
        c.roadName.toLowerCase().includes(q) ||
        c.village.toLowerCase().includes(q) ||
        c.landmark.toLowerCase().includes(q) ||
        (c.assignedContractorName || '').toLowerCase().includes(q)
      );
    });

    return [...list].sort((a, b) => {
      if (filters.sortBy === 'NEWEST') {
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      }
      if (filters.sortBy === 'OLDEST') {
        return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
      }
      if (filters.sortBy === 'SEVERITY_DESC') {
        const wA = SEVERITY_META[a.verifiedSeverity || a.reportedSeverity].weight;
        const wB = SEVERITY_META[b.verifiedSeverity || b.reportedSeverity].weight;
        return wB - wA;
      }
      if (filters.sortBy === 'COST_DESC') {
        return (b.estimatedCostINR || 0) - (a.estimatedCostINR || 0);
      }
      return 0;
    });
  }, [complaints, filters]);

  const resetFilters = () =>
    setFilters({
      query: '',
      status: 'ALL',
      severity: 'ALL',
      village: 'ALL',
      sortBy: 'NEWEST',
    });

  return {
    filters,
    setFilters,
    villages,
    filtered,
    resetFilters,
  };
}
