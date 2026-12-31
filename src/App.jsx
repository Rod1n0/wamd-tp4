import React, { useState, useEffect, useCallback } from 'react';
import Navbar from './components/Navbar';
import ProductList from './components/ProductList';
import Cart from './components/Cart';
import AuthModal from './components/AuthModal';
import api from './services/api';
import './App.css';

function App() {
  const [activeTab, setActiveTab] = useState('catalog');
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [authNotice, setAuthNotice] = useState('');

  const [theme, setTheme] = useState(() => {
    try {
      return localStorage.getItem('dztech_theme') || 'dark';
    } catch {
      return 'dark';
    }
  });

  const [auth, setAuth] = useState(() => {
    try {
      const savedToken = localStorage.getItem('dztech_auth_token');
      const savedUser = localStorage.getItem('dztech_auth_user');
      return {
        token: savedToken || null,
        user: savedUser ? JSON.parse(savedUser) : null,
      };
    } catch {
      return { token: null, user: null };
    }
  });

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    try {
      localStorage.setItem('dztech_theme', theme);
    } catch {
      // Ignore storage errors in restricted browsing modes
    }
  }, [theme]);

  const clearSession = useCallback((noticeMessage = '') => {
    setAuth({ user: null, token: null });
    try {
      localStorage.removeItem('dztech_auth_token');
      localStorage.removeItem('dztech_auth_user');
    } catch {
      // Ignore storage errors
    }
    if (noticeMessage) {
      setAuthNotice(noticeMessage);
    }
  }, []);

  // Verify persisted JWT token against GET /api/auth/me on initial load
  useEffect(() => {
    if (!auth.token) return;
    let cancelled = false;

    api
      .getCurrentUser(auth.token)
      .then((res) => {
        if (!cancelled && res?.user) {
          setAuth((prev) => ({ ...prev, user: res.user }));
          try {
            localStorage.setItem('dztech_auth_user', JSON.stringify(res.user));
          } catch {
            // Ignore storage errors
          }
        }
      })
      .catch((err) => {
        if (!cancelled && err.status === 401) {
          clearSession('Your previous session expired. Please sign in again.');
        }
      });

    return () => {
      cancelled = true;
    };
  }, [auth.token, clearSession]);

  const handleToggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  const handleAuthSuccess = ({ user, token }) => {
    setAuthNotice('');
    setAuth({ user, token });
    try {
      localStorage.setItem('dztech_auth_token', token);
      localStorage.setItem('dztech_auth_user', JSON.stringify(user));
    } catch {
      // Ignore storage errors
    }
  };

  const handleLogout = () => {
    clearSession('');
  };

  const handleAuthExpired = useCallback(() => {
    clearSession('Your session expired or token is invalid. Please sign in again.');
    setShowAuthModal(true);
  }, [clearSession]);

  return (
    <div className="app-shell">
      <Navbar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        theme={theme}
        onToggleTheme={handleToggleTheme}
        user={auth.user}
        onOpenAuth={() => setShowAuthModal(true)}
        onLogout={handleLogout}
      />

      <main className="main-container">
        {authNotice && (
          <div className="error-banner" role="alert">
            <span>{authNotice}</span>
            <button
              type="button"
              className="btn-secondary btn-sm"
              onClick={() => setAuthNotice('')}
            >
              Dismiss
            </button>
          </div>
        )}

        {activeTab === 'catalog' ? (
          <ProductList
            user={auth.user}
            token={auth.token}
            onAuthExpired={handleAuthExpired}
          />
        ) : (
          <Cart onContinueShopping={() => setActiveTab('catalog')} />
        )}
      </main>

      {showAuthModal && (
        <AuthModal
          onClose={() => setShowAuthModal(false)}
          onAuthSuccess={handleAuthSuccess}
        />
      )}
    </div>
  );
}

export default App;
