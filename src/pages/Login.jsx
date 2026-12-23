import React, { useState } from 'react';
import { Lock, Mail, Eye, EyeOff, LogIn, Sparkles, AlertCircle } from 'lucide-react';
import { useRole } from '../context/RoleContext';

const Login = () => {
  const { login } = useRole();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!identifier.trim() || !password) {
      setError('Please enter your email/username and password.');
      return;
    }
    setLoading(true);
    try {
      await login(identifier.trim(), password);
    } catch (err) {
      setError(err.message || 'Invalid credentials');
    } finally {
      setLoading(false);
    }
  };

  const fillDemo = (email) => {
    setIdentifier(email);
    setPassword('Wecome@123');
    setError('');
  };

  return (
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      background: 'linear-gradient(135deg, #00338d 0%, #005eb8 50%, #0091da 100%)',
      padding: 24
    }}>
      <div style={{
        width: '100%',
        maxWidth: 440,
        backgroundColor: 'white',
        borderRadius: 16,
        boxShadow: '0 25px 50px -12px rgba(0,0,0,0.35)',
        overflow: 'hidden'
      }}>
        <div style={{ padding: '28px 32px 20px', borderBottom: '1px solid var(--border-color)', textAlign: 'center' }}>
          <img src="/kpmg-logo.svg" alt="KPMG Logo" style={{ height: 34, marginBottom: 12 }} />
          <h1 style={{ fontSize: '1.5rem', color: 'var(--primary-blue)', margin: '0 0 6px', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 8 }}>
            <Sparkles size={20} color="var(--accent-purple)" /> Automation Hub
          </h1>
          <p style={{ fontSize: '0.88rem', color: 'var(--text-muted)', margin: 0 }}>
            Sign in with your office email or username
          </p>
        </div>

        <form onSubmit={handleSubmit} style={{ padding: '28px 32px' }}>
          {error && (
            <div style={{
              display: 'flex', alignItems: 'center', gap: 8, padding: '10px 14px',
              backgroundColor: 'rgba(231,76,60,0.1)', color: '#C0392B',
              borderRadius: 8, fontSize: '0.85rem', marginBottom: 16
            }}>
              <AlertCircle size={16} /> {error}
            </div>
          )}

          <div className="form-group" style={{ marginBottom: 16 }}>
            <label className="form-label">Office Email or Username</label>
            <div style={{ position: 'relative' }}>
              <Mail size={16} color="var(--text-muted)" style={{ position: 'absolute', left: 12, top: 13 }} />
              <input
                type="text"
                className="form-control"
                style={{ paddingLeft: 38 }}
                placeholder="e.g. vikramkumar4@kpmg.com or vikramkumar4"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                autoFocus
              />
            </div>
          </div>

          <div className="form-group" style={{ marginBottom: 20 }}>
            <label className="form-label">Password</label>
            <div style={{ position: 'relative' }}>
              <Lock size={16} color="var(--text-muted)" style={{ position: 'absolute', left: 12, top: 13 }} />
              <input
                type={showPassword ? 'text' : 'password'}
                className="form-control"
                style={{ paddingLeft: 38, paddingRight: 38 }}
                placeholder="Enter password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                style={{ position: 'absolute', right: 10, top: 10, color: 'var(--text-muted)', background: 'none', border: 'none', cursor: 'pointer' }}
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="btn-primary"
            style={{ width: '100%', justifyContent: 'center', padding: '12px', fontSize: '0.95rem', opacity: loading ? 0.7 : 1 }}
          >
            <LogIn size={18} /> {loading ? 'Signing in...' : 'Sign In'}
          </button>

          <div style={{ marginTop: 20, paddingTop: 16, borderTop: '1px solid var(--border-color)' }}>
            <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: 8 }}>
              Quick Testing Accounts (Default password: <strong>Wecome@123</strong>):
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {[
                { label: 'Vikram (Admin)', email: 'vikramkumar4@kpmg.com' },
                { label: 'Ses Priye (Approver)', email: 'sespriye@kpmg.com' },
                { label: 'Shantanu Rawat (Associate Partner)', email: 'shantanurawat@kpmg.com' },
                { label: 'Solomon Sam (Manager)', email: 'solomonpsam@kpmg.com' },
                { label: 'Sukhvinder (Developer)', email: 'sukhvindersingh@kpmg.com' },
                { label: 'Shreya Vats (Employee)', email: 'shreyavats@kpmg.com' },
              ].map((acc) => (
                <button
                  key={acc.email}
                  type="button"
                  onClick={() => fillDemo(acc.email)}
                  style={{
                    fontSize: '0.75rem',
                    padding: '4px 10px',
                    borderRadius: 14,
                    border: '1px solid var(--border-color)',
                    backgroundColor: 'var(--bg-color)',
                    color: 'var(--primary-blue)',
                    cursor: 'pointer',
                    fontWeight: 600
                  }}
                >
                  {acc.label}
                </button>
              ))}
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};

export default Login;
