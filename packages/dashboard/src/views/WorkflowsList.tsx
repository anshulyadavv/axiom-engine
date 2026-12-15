import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { api } from '../api';
import { ArrowRight } from 'lucide-react';
import { PageHeader, Button, SearchInput, EmptyState, Badge, LoadingState, Modal } from '../components/ui';
import Form, { FormField, FormLabel, FormControl } from '../components/smoothui/form';

export const WorkflowsList = () => {
  const queryClient = useQueryClient();
  const { data: workflows = [], isLoading } = useQuery({ 
    queryKey: ['workflows'], 
    queryFn: api.getWorkflows 
  });
  
  const [showModal, setShowModal] = useState(false);
  const [name, setName] = useState('');
  const [version, setVersion] = useState(1);
  const [description, setDescription] = useState('');
  const [search, setSearch] = useState('');

  const registerMutation = useMutation({
    mutationFn: () => api.registerWorkflow({ name, version, description }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['workflows'] });
      setShowModal(false);
      setName('');
      setVersion(1);
      setDescription('');
    }
  });

  const filteredWorkflows = workflows.filter((wf: any) => 
    wf.name?.toLowerCase().includes(search.toLowerCase()) || 
    (wf.description && wf.description.toLowerCase().includes(search.toLowerCase()))
  );

  return (
    <div className="page-container">
      {/* Header */}
      <PageHeader
        title="Workflows"
        description="Registered workflow definitions and version schemas."
        actions={
          <Button variant="primary" size="sm" onClick={() => setShowModal(true)}>
            Register Workflow
          </Button>
        }
      />

      {/* Search Input */}
      <div style={{ marginBottom: '1.25rem' }}>
        <SearchInput
          placeholder="Search workflows by name or description..."
          value={search}
          onChange={e => setSearch(e.target.value)}
          onClear={() => setSearch('')}
          fullWidth
        />
      </div>

      {/* Workflows Table */}
      <div className="table-wrapper">
        <div className="table-header-bar">
          <div className="table-header-title">
            <span>Workflow Definitions</span>
            {filteredWorkflows.length > 0 && (
              <Badge variant="neutral">{filteredWorkflows.length} workflows</Badge>
            )}
          </div>
        </div>

        <div className="table-container">
          {isLoading ? (
            <LoadingState message="Loading workflows..." />
          ) : filteredWorkflows.length === 0 ? (
            <EmptyState
              title={search ? 'No matching workflows' : 'No workflows registered'}
              description={search ? `No workflows matched "${search}".` : 'Register a workflow definition to start dispatching runs.'}
              action={
                search ? (
                  <Button variant="secondary" size="sm" onClick={() => setSearch('')}>Clear Filter</Button>
                ) : (
                  <Button variant="primary" size="sm" onClick={() => setShowModal(true)}>
                    Register First Workflow
                  </Button>
                )
              }
            />
          ) : (
            <table>
              <thead>
                <tr>
                  <th>Workflow Name</th>
                  <th>ID</th>
                  <th>Version</th>
                  <th>Description</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredWorkflows.map((wf: any) => (
                  <tr key={wf.id}>
                    <td style={{ fontWeight: 600 }}>
                      <Link to={`/workflows/${wf.id}`} style={{ color: 'var(--text-primary)' }}>
                        {wf.name}
                      </Link>
                    </td>
                    <td className="font-mono text-muted" style={{ fontSize: '12px' }}>
                      {wf.id?.slice(0, 8)}...
                    </td>
                    <td className="tabular-nums">
                      <Badge variant="neutral">v{wf.version}</Badge>
                    </td>
                    <td style={{ color: 'var(--text-secondary)', maxWidth: '300px' }}>
                      {wf.description || '—'}
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <Link to={`/workflows/${wf.id}`}>
                        <Button variant="secondary" size="sm" iconRight={<ArrowRight size={12} className="link-arrow" />}>
                          View Details
                        </Button>
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* Registration Modal */}
      <Modal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        title="Register New Workflow"
        closeDisabled={registerMutation.isPending}
        footer={
          <>
            <Button variant="secondary" onClick={() => setShowModal(false)} disabled={registerMutation.isPending}>
              Cancel
            </Button>
            <Button
              type="submit"
              form="register-workflow-form"
              variant="primary"
              disabled={!name.trim()}
              isLoading={registerMutation.isPending}
            >
              Register Workflow
            </Button>
          </>
        }
      >
        <Form
          id="register-workflow-form"
          onSubmit={(e) => {
            e.preventDefault();
            if (name.trim()) registerMutation.mutate();
          }}
          style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}
        >
          {registerMutation.isError && (
            <div role="alert" style={{ padding: '0.625rem 0.75rem', backgroundColor: 'var(--status-error-bg)', border: '1px solid var(--status-error-border)', borderRadius: 'var(--radius-sm)', color: 'var(--status-error)', fontSize: 'var(--font-size-xs)' }}>
              {registerMutation.error instanceof Error ? registerMutation.error.message : 'Failed to register workflow.'}
            </div>
          )}
          <FormField name="wfName">
            <FormLabel htmlFor="wf-name">Workflow Identifier / Name</FormLabel>
            <FormControl>
              <input
                id="wf-name"
                type="text"
                placeholder="e.g. process_payment"
                value={name}
                onChange={e => setName(e.target.value)}
                autoFocus
              />
            </FormControl>
          </FormField>
          <FormField name="wfVersion">
            <FormLabel htmlFor="wf-version">Version Number</FormLabel>
            <FormControl>
              <input
                id="wf-version"
                type="number"
                min="1"
                value={version}
                onChange={e => setVersion(parseInt(e.target.value) || 1)}
              />
            </FormControl>
          </FormField>
          <FormField name="wfDescription">
            <FormLabel htmlFor="wf-description">Description (Optional)</FormLabel>
            <FormControl>
              <textarea
                id="wf-description"
                placeholder="Description of this workflow..."
                value={description}
                onChange={e => setDescription(e.target.value)}
                rows={3}
              />
            </FormControl>
          </FormField>
        </Form>
      </Modal>
    </div>
  );
};
