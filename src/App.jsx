import React, { useState, useEffect, useCallback } from 'react';
import Home from './components/Home';
import LoadingScreen from './components/LoadingScreen';
import WordHunt from './components/WordHunt';
import CodeDebugging from './components/CodeDebugging';
import CodeRush from './components/CodeRush';
import TechPicto from './components/TechPicto';
import EventSelection from './components/EventSelection';
import AdminDashboard from './components/AdminDashboard';
import PasswordRecovery from './components/PasswordRecovery';
import { supabase } from './supabase';

const ALLOWED_ADMIN_ROLES = new Set(['admin', 'primary_admin']);

function App() {
  const [gameState, setGameState] = useState('home'); // 'home', 'loading', 'event-selection', 'word-hunt', 'admin-login', 'password-recovery', 'admin'
  const [session, setSession] = useState(null);
  const [recoveryError, setRecoveryError] = useState('');

  const adminRole = session?.user?.app_metadata?.role ?? null;
  const isAuthorizedAdmin = Boolean(session && ALLOWED_ADMIN_ROLES.has(adminRole));

  // Restore session, handle recovery link errors, and listen for auth state changes
  useEffect(() => {
    let active = true;

    const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ''));
    const errorCode = hashParams.get('error_code');
    const errorParam = hashParams.get('error');
    if (errorParam || errorCode) {
      setRecoveryError('Recovery link is invalid or has expired. Please request a new one.');
      setGameState('admin-login');
      window.history.replaceState(null, '', window.location.pathname + window.location.search);
    }

    supabase.auth.getSession().then(({ data }) => {
      if (active) {
        setSession(data?.session ?? null);
      }
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, nextSession) => {
      setSession(nextSession);
      if (event === 'PASSWORD_RECOVERY' && nextSession) {
        setRecoveryError('');
        setGameState('password-recovery');
      }
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  // Development-only hotkey for Admin Dashboard (never bypasses auth or role checks)
  useEffect(() => {
    if (!import.meta.env.DEV) return;

    const handleKeyDown = (e) => {
      if (e.ctrlKey && e.shiftKey && e.key === 'L') {
        e.preventDefault();
        setGameState(isAuthorizedAdmin ? 'admin' : 'admin-login');
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isAuthorizedAdmin]);

  const handleAdminSignOut = useCallback(async () => {
    await supabase.auth.signOut();
    setSession(null);
    setGameState('home');
  }, []);

  const handleStart = (target) => {
    if (target === 'admin-login') {
      setGameState(isAuthorizedAdmin ? 'admin' : 'admin-login');
    } else {
      setGameState('loading');
    }
  };

  const handleLoadingComplete = () => {
    setGameState('event-selection');
  };

  const handleSelectEvent = (eventId) => {
    if (eventId === 'word-hunt') {
      setGameState('word-hunt');
    } else if (eventId === 'code-debugging') {
      setGameState('code-debugging');
    } else if (eventId === 'code-rush') {
      setGameState('code-rush');
    } else if (eventId === 'tech-picto') {
      setGameState('tech-picto');
    }
  };

  const handleBack = () => {
    setGameState('event-selection');
  };

  const handleFinishEvent = () => {
    setGameState('event-selection');
  };

  return (
    <div className="App overflow-x-hidden">
      {gameState === 'home' && <Home onStart={handleStart} />}
      {gameState === 'loading' && <LoadingScreen onComplete={handleLoadingComplete} />}
      {gameState === 'event-selection' && <EventSelection onSelect={handleSelectEvent} />}
      {gameState === 'word-hunt' && <WordHunt onBack={handleBack} onFinish={handleFinishEvent} />}
      {gameState === 'code-debugging' && <CodeDebugging onBack={handleBack} onFinish={handleFinishEvent} />}
      {gameState === 'code-rush' && <CodeRush onBack={handleBack} onFinish={handleFinishEvent} />}
      {gameState === 'tech-picto' && <TechPicto onBack={handleBack} onFinish={handleFinishEvent} />}
      {(gameState === 'admin-login' ||
        (gameState === 'admin' && !isAuthorizedAdmin) ||
        (gameState === 'password-recovery' && !session)) && (
        <React.Suspense fallback={null}>
          {React.createElement(React.lazy(() => import('./components/AdminLogin')), {
            initialError: recoveryError,
            onLogin: (newSession) => {
              setRecoveryError('');
              setSession(newSession);
              setGameState('admin');
            },
            onCancel: () => {
              setRecoveryError('');
              setGameState('home');
            }
          })}
        </React.Suspense>
      )}
      {gameState === 'password-recovery' && session && (
        <PasswordRecovery
          onComplete={() => {
            setSession(null);
            setRecoveryError('');
            setGameState('admin-login');
          }}
          onCancel={handleAdminSignOut}
        />
      )}
      {gameState === 'admin' && isAuthorizedAdmin && (
        <AdminDashboard
          onBack={handleAdminSignOut}
          onSignOut={handleAdminSignOut}
          adminRole={adminRole}
        />
      )}
    </div>
  );
}

export default App;
