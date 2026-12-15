import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api, type UserInfo } from '../api';
import { X } from 'lucide-react';
import { Badge } from './ui/Badge';
import { Button } from './ui/Button';
import Form, { FormField, FormLabel, FormControl } from './smoothui/form';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({ isOpen, onClose }) => {
  const queryClient = useQueryClient();
  const [isBootstrap, setIsBootstrap] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [bootstrapSecret, setBootstrapSecret] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const { data: user, refetch: refetchUser } = useQuery<UserInfo | null>({
    queryKey: ['auth_me'],
    queryFn: api.getMe,
  });

  // Handle escape key to close modal
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  // Reset state on open/close
  useEffect(() => {
    if (!isOpen) {
      setErrorMsg(null);
      setSuccessMsg(null);
    }
  }, [isOpen]);

  const loginMutation = useMutation({
    mutationFn: () => api.login(email, password),
    onSuccess: () => {
      setSuccessMsg('Authenticated successfully');
      setErrorMsg(null);
      refetchUser();
      queryClient.invalidateQueries();
      setTimeout(() => {
        setSuccessMsg(null);
        onClose();
      }, 700);
    },
    onError: (err: any) => {
      setErrorMsg(err.message || 'Login failed: please check your credentials');
      setSuccessMsg(null);
    }
  });

  const bootstrapMutation = useMutation({
    mutationFn: () => api.bootstrapAdmin(email, password, bootstrapSecret || undefined),
    onSuccess: () => {
      setSuccessMsg('Administrator account initialized and authenticated.');
      setErrorMsg(null);
      refetchUser();
      queryClient.invalidateQueries();
      setTimeout(() => {
        setSuccessMsg(null);
        onClose();
      }, 800);
    },
    onError: (err: any) => {
      setErrorMsg(err.message || 'Bootstrap failed');
      setSuccessMsg(null);
    }
  });

  const logoutMutation = useMutation({
    mutationFn: api.logout,
    onSuccess: () => {
      refetchUser();
      queryClient.invalidateQueries();
      onClose();
    }
  });

  if (!isOpen) return null;

  const isPending = loginMutation.isPending || bootstrapMutation.isPending || logoutMutation.isPending;

  const modalContent = (
    <div
      className="modal-overlay"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="modal-content"
        role="dialog"
        aria-modal="true"
        aria-label={user ? 'Account Session' : isBootstrap ? 'Bootstrap First Admin' : 'Sign in'}
        style={{ maxWidth: '440px' }}
      >
        {/* Header */}
        <div className="modal-header">
          <div>
            <div style={{ fontSize: 'var(--font-size-base)', fontWeight: 600, color: 'var(--text-primary)' }}>
              {user ? 'Account Session' : isBootstrap ? 'Bootstrap First Admin' : 'Sign in'}
            </div>
            <div style={{ fontSize: 'var(--font-size-xs)', color: 'var(--text-muted)', fontWeight: 400 }}>
              {user ? 'Control plane session' : isBootstrap ? 'Create the primary admin account' : 'Authentication required'}
            </div>
          </div>
          <Button 
            type="button"
            variant="ghost"
            size="sm"
            onClick={onClose}
            aria-label="Close modal"
            icon={<X size={16} />}
          />
        </div>

        {/* Body */}
        <div className="modal-body" style={{ padding: '1.25rem' }}>
          {user ? (
            <div>
              <div style={{ 
                background: 'var(--bg-surface-elevated)', 
                border: '1px solid var(--border-default)', 
                borderRadius: 'var(--radius-md)', 
                padding: '1rem', 
                marginBottom: '1.25rem' 
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.75rem' }}>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontWeight: 600, color: 'var(--text-primary)', wordBreak: 'break-all', fontSize: 'var(--font-size-sm)' }}>
                      {user.email}
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginTop: '2px' }}>
                      <Badge variant="neutral" withDot={false} style={{ fontSize: '10px', padding: '1px 5px' }}>
                        {user.role}
                      </Badge>
                      <span style={{ fontSize: '11px', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
                        Tenant: {user.tenant_id.slice(0, 8)}...
                      </span>
                    </div>
                  </div>
                </div>

                <div style={{ 
                  fontSize: '11px', 
                  color: 'var(--text-secondary)', 
                  borderTop: '1px solid var(--border-subtle)', 
                  paddingTop: '0.75rem',
                  lineHeight: '1.4'
                }}>
                  Argon2id password hashing, HttpOnly session cookie, and CSRF token verification.
                </div>
              </div>

              <Button 
                type="button"
                variant="secondary"
                size="md"
                style={{ width: '100%', color: 'var(--status-error)' }}
                onClick={() => logoutMutation.mutate()}
                disabled={isPending}
                isLoading={logoutMutation.isPending}
              >
                Sign out
              </Button>
            </div>
          ) : (
            <div>
              {errorMsg && (
                <div role="alert" style={{ 
                  padding: '0.75rem 1rem', 
                  background: 'var(--status-error-bg)', 
                  border: '1px solid var(--status-error-border)', 
                  borderRadius: 'var(--radius-md)', 
                  color: 'var(--status-error)', 
                  fontSize: 'var(--font-size-xs)', 
                  marginBottom: '1rem' 
                }}>
                  {errorMsg}
                </div>
              )}

              {successMsg && (
                <div role="status" style={{ 
                  padding: '0.75rem 1rem', 
                  background: 'var(--status-success-bg)', 
                  border: '1px solid var(--status-success-border)', 
                  borderRadius: 'var(--radius-md)', 
                  color: 'var(--status-success)', 
                  fontSize: 'var(--font-size-xs)', 
                  marginBottom: '1rem' 
                }}>
                  {successMsg}
                </div>
              )}

              <Form onSubmit={(e) => {
                e.preventDefault();
                if (isBootstrap) bootstrapMutation.mutate();
                else loginMutation.mutate();
              }}>
                <FormField name="email" className="mb-4">
                  <FormLabel htmlFor="auth-email">Email Address</FormLabel>
                  <FormControl>
                    <input 
                      id="auth-email"
                      type="email" 
                      value={email} 
                      onChange={e => setEmail(e.target.value)} 
                      required 
                      autoFocus
                      placeholder="admin@axiom.local"
                    />
                  </FormControl>
                </FormField>

                <FormField name="password" className={isBootstrap ? 'mb-4' : 'mb-5'}>
                  <FormLabel htmlFor="auth-password">Password</FormLabel>
                  <FormControl>
                    <input 
                      id="auth-password"
                      type="password" 
                      value={password} 
                      onChange={e => setPassword(e.target.value)} 
                      required 
                      placeholder={isBootstrap ? "At least 8 characters" : "••••••••••••"}
                    />
                  </FormControl>
                </FormField>

                {isBootstrap && (
                  <FormField name="bootstrapSecret" className="mb-5">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.25rem' }}>
                      <FormLabel htmlFor="auth-secret" style={{ margin: 0 }}>Bootstrap Secret</FormLabel>
                      <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>(Optional)</span>
                    </div>
                    <FormControl>
                      <input 
                        id="auth-secret"
                        type="password" 
                        value={bootstrapSecret} 
                        onChange={e => setBootstrapSecret(e.target.value)} 
                        placeholder="Leave empty if none set in environment"
                      />
                    </FormControl>
                  </FormField>
                )}

                <Button 
                  type="submit" 
                  variant="primary"
                  size="md"
                  style={{ width: '100%' }}
                  disabled={isPending}
                  isLoading={isPending}
                >
                  {isBootstrap ? (isPending ? 'Initializing...' : 'Initialize Administrator') : (isPending ? 'Signing In...' : 'Sign In')}
                </Button>
              </Form>

              <div style={{ marginTop: '1rem', textAlign: 'center' }}>
                <Button 
                  type="button" 
                  variant="ghost"
                  size="sm"
                  style={{ color: 'var(--accent)' }}
                  onClick={() => { 
                    setIsBootstrap(!isBootstrap); 
                    setErrorMsg(null); 
                  }}
                >
                  {isBootstrap ? 'Already initialized? Sign In' : 'First time? Bootstrap First Admin'}
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );

  return createPortal(modalContent, document.body);
};
