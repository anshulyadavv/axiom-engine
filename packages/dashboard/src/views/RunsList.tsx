import { useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link, useSearchParams } from 'react-router-dom';
import { api } from '../api';
import { formatDistanceToNow } from 'date-fns';
import { ArrowRight } from 'lucide-react';
import { PageHeader, Button, SearchInput, EmptyState, Badge, LoadingState, type BadgeVariant } from '../components/ui';
import Select from '../components/smoothui/select';
import { FluidHoverHighlight } from '../components/smoothui/fluid-hover-highlight';
import { useFluidHover, useRegisterFluidHoverItem } from '../components/smoothui/lib/use-fluid-hover';

const FilterTabButton = ({
  tab,
  index,
  isActive,
  registerItem,
  onSelect,
}: {
  tab: string;
  index: number;
  isActive: boolean;
  registerItem: ReturnType<typeof useFluidHover>['registerItem'];
  onSelect: (tab: string) => void;
}) => {
  const ref = useRef<HTMLButtonElement>(null);
  useRegisterFluidHoverItem(registerItem, index, ref);

  return (
    <button
      ref={ref}
      type="button"
      aria-pressed={isActive}
      className={`filter-tab relative z-10 ${isActive ? 'active' : ''}`}
      onClick={() => onSelect(tab)}
    >
      {tab.charAt(0).toUpperCase() + tab.slice(1)}
    </button>
  );
};

export const RunsList = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const activeStatus = searchParams.get('status') || 'all';
  const [search, setSearch] = useState('');

  const { data: runsResponse, isLoading } = useQuery({
    queryKey: ['runs', activeStatus],
    queryFn: () => api.getRuns(activeStatus === 'all' ? undefined : activeStatus),
    refetchInterval: 5000,
  });

  const runs = runsResponse?.data || [];

  const filteredRuns = runs.filter((run: any) => {
    const term = search.toLowerCase();
    const idMatches = run.id?.toLowerCase().includes(term);
    const wfMatches = run.workflow_id?.toLowerCase().includes(term) || run.workflow_name?.toLowerCase().includes(term);
    return idMatches || wfMatches;
  });

  const statusTabs = ['all', 'running', 'completed', 'failed', 'cancelled'];
  const statusOptions = statusTabs.map((s) => ({
    value: s,
    label: s === 'all' ? 'All statuses' : s.charAt(0).toUpperCase() + s.slice(1),
  }));

  const filterContainerRef = useRef<HTMLDivElement>(null);
  const fluidHover = useFluidHover(filterContainerRef, { axis: 'x' });

  const handleStatusChange = (status: string) => {
    if (status === 'all') {
      searchParams.delete('status');
    } else {
      searchParams.set('status', status);
    }
    setSearchParams(searchParams);
  };

  const getStatusDetails = (status: string): { variant: BadgeVariant; label: string } => {
    switch (status) {
      case 'completed': return { variant: 'success', label: 'Completed' };
      case 'failed': return { variant: 'error', label: 'Failed' };
      case 'cancelled': return { variant: 'warning', label: 'Cancelled' };
      case 'running': return { variant: 'info', label: 'Running' };
      default: return { variant: 'neutral', label: status.charAt(0).toUpperCase() + status.slice(1) };
    }
  };

  return (
    <div className="page-container">
      <PageHeader
        title="Executions"
        description="Searchable execution log and checkpoint records."
        actions={
          <Link to="/workflows">
            <Button variant="primary" size="sm">
              Submit Workflow
            </Button>
          </Link>
        }
      />

      {/* Controls: Search & Status Filter Tabs */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '1rem', flexWrap: 'wrap', marginBottom: '1.25rem' }}>
        <div style={{ flex: 1, minWidth: '240px', maxWidth: '420px' }}>
          <SearchInput
            placeholder="Filter by Run ID or Workflow..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onClear={() => setSearch('')}
          />
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <div className="sm:hidden">
            <Select
              aria-label="Filter runs by status"
              options={statusOptions}
              value={activeStatus}
              onValueChange={handleStatusChange}
              size="sm"
            />
          </div>
          <div
            ref={filterContainerRef}
            className="filter-tab-bar relative hidden sm:inline-flex"
            {...fluidHover.handlers}
          >
            <FluidHoverHighlight className="z-0 rounded-sm bg-foreground/5" hover={fluidHover} />
            {statusTabs.map((tab, idx) => (
              <FilterTabButton
                key={tab}
                tab={tab}
                index={idx}
                isActive={activeStatus === tab}
                registerItem={fluidHover.registerItem}
                onSelect={handleStatusChange}
              />
            ))}
          </div>
        </div>
      </div>

      {/* Runs Table */}
      <div className="table-wrapper">
        <div className="table-header-bar">
          <div className="table-header-title">
            <span>Workflow Executions</span>
            {filteredRuns.length > 0 && (
              <Badge variant="neutral">{filteredRuns.length} runs</Badge>
            )}
          </div>
        </div>

        <div className="table-container">
          {isLoading ? (
            <LoadingState message="Loading executions..." />
          ) : filteredRuns.length === 0 ? (
            <EmptyState
              title={search ? 'No matching executions' : 'No executions found'}
              description={search ? `No runs matched "${search}".` : `No workflow executions currently match status "${activeStatus}".`}
              action={
                search ? (
                  <Button variant="secondary" size="sm" onClick={() => setSearch('')}>Clear Filter</Button>
                ) : activeStatus !== 'all' ? (
                  <Button variant="secondary" size="sm" onClick={() => handleStatusChange('all')}>Show All Runs</Button>
                ) : (
                  <Link to="/workflows">
                    <Button variant="primary" size="sm">Start an Execution</Button>
                  </Link>
                )
              }
            />
          ) : (
            <table>
              <thead>
                <tr>
                  <th>Workflow</th>
                  <th>Run ID</th>
                  <th>Status</th>
                  <th style={{ textAlign: 'right' }}>Duration</th>
                  <th style={{ textAlign: 'right' }}>Attempts</th>
                  <th>Started</th>
                  <th style={{ textAlign: 'right' }}>Action</th>
                </tr>
              </thead>
              <tbody>
                {filteredRuns.map((run: any) => {
                  const statusInfo = getStatusDetails(run.status);
                  const duration = run.completed_at && (run.started_at || run.created_at)
                    ? new Date(run.completed_at).getTime() - new Date(run.started_at || run.created_at).getTime()
                    : null;

                  return (
                    <tr key={run.id}>
                      <td style={{ fontWeight: 500 }}>
                        <Link to={`/workflows/${run.workflow_id}`}>
                          {run.workflow_name || run.workflow_id?.slice(0, 16) || 'Workflow'}
                        </Link>
                      </td>
                      <td className="font-mono">
                        <Link to={`/runs/${run.id}`} style={{ color: 'var(--accent)' }}>
                          {run.id}
                        </Link>
                      </td>
                      <td>
                        <Badge variant={statusInfo.variant}>
                          {statusInfo.label}
                        </Badge>
                      </td>
                      <td className="tabular-nums" style={{ textAlign: 'right', color: 'var(--text-secondary)' }}>
                        {duration != null ? `${duration}ms` : '—'}
                      </td>
                      <td className="tabular-nums" style={{ textAlign: 'right', color: 'var(--text-secondary)' }}>
                        {run.attempts ?? 1}
                      </td>
                      <td className="tabular-nums" style={{ color: 'var(--text-muted)', fontSize: '12px' }}>
                        {run.started_at || run.created_at
                          ? formatDistanceToNow(new Date(run.started_at || run.created_at), { addSuffix: true })
                          : '—'}
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        <Link to={`/runs/${run.id}`}>
                          <Button variant="ghost" size="sm" iconRight={<ArrowRight size={12} className="link-arrow" />}>
                            Inspect
                          </Button>
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
};
