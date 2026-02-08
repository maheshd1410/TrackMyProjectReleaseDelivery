import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Heart, Lock, Mail, AlertCircle } from 'lucide-react';
import './Login.css';

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      await login(email, password);
      navigate('/dashboard');
    } catch (err) {
      setError(err.message || 'Login failed. Please check your credentials.');
    } finally {
      setLoading(false);
    }
  };

  const demoAccounts = [
    { email: 'admin@healthcare.com', password: 'admin123', role: 'Admin' },
    { email: 'john@healthcare.com', password: 'manager123', role: 'Manager' },
    { email: 'sarah@healthcare.com', password: 'member123', role: 'Member' }
  ];

  return (
    <div className="login-container">
      <div className="login-card">
        <div className="login-header">
          <div className="login-logo">
            <Heart size={48} />
          </div>
          <h1>HealthPM</h1>
          <p>Healthcare Project Management System</p>
        </div>

        <form onSubmit={handleSubmit} className="login-form">
          {error && (
            <div className="alert alert-error">
              <AlertCircle size={20} />
              {error}
            </div>
          )}

          <div className="form-group">
            <label className="form-label">
              <Mail size={18} />
              Email Address
            </label>
            <input
              type="email"
              className="form-control"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="your.email@healthcare.com"
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label">
              <Lock size={18} />
              Password
            </label>
            <input
              type="password"
              className="form-control"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              required
            />
          </div>

          <button 
            type="submit" 
            className="btn btn-primary btn-lg" 
            style={{ width: '100%' }}
            disabled={loading}
          >
            {loading ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        <div className="demo-accounts">
          <p className="demo-title">Demo Accounts</p>
          {demoAccounts.map((account, index) => (
            <div key={index} className="demo-account">
              <div className="demo-account-info">
                <strong>{account.role}</strong>
                <span>{account.email}</span>
              </div>
              <button
                type="button"
                className="btn btn-sm btn-secondary"
                onClick={() => {
                  setEmail(account.email);
                  setPassword(account.password);
                }}
              >
                Auto-fill
              </button>
            </div>
          ))}
        </div>
      </div>

      <div className="login-footer">
        <p>&copy; 2025 HealthPM. Designed for Healthcare Engineering Teams.</p>
      </div>
    </div>
  );
};

export default Login;
