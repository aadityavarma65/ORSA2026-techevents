import React, { useState } from 'react';
import { ShieldCheck, X } from 'lucide-react';
import { supabase } from '../supabase';

const ALLOWED_ROLES = new Set(['admin', 'primary_admin']);

const AdminLogin = ({ onLogin, onCancel, initialError = '' }) => {
    const [mode, setMode] = useState('login'); // 'login' | 'forgot'
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState(initialError);
    const [message, setMessage] = useState('');
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setMessage('');
        setLoading(true);

        try {
            const { data, error: authError } = await supabase.auth.signInWithPassword({
                email: email.trim(),
                password,
            });

            if (authError || !data?.session) {
                setError('ACCESS DENIED: Invalid Credentials');
                setTimeout(() => setError(''), 3000);
                return;
            }

            const role = data.session.user?.app_metadata?.role;
            if (!ALLOWED_ROLES.has(role)) {
                await supabase.auth.signOut();
                setError('ACCESS DENIED: Admin role required');
                setTimeout(() => setError(''), 3000);
                return;
            }

            onLogin(data.session);
        } catch {
            setError('ACCESS DENIED: Authentication failed');
            setTimeout(() => setError(''), 3000);
        } finally {
            setLoading(false);
        }
    };

    const handleForgotPassword = async (e) => {
        e.preventDefault();
        setError('');
        setMessage('');

        const trimmedEmail = email.trim();
        if (!trimmedEmail) {
            setError('Please enter your registered email');
            return;
        }

        setLoading(true);
        try {
            const { error: resetError } = await supabase.auth.resetPasswordForEmail(
                trimmedEmail,
                { redirectTo: window.location.origin }
            );

            if (resetError) {
                setError('Unable to send recovery email. Please try again.');
                return;
            }

            setMessage('If this email is registered, a recovery link has been sent.');
        } catch {
            setError('Unable to send recovery email. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm">
            <div className="bg-[#0a0a0f] border border-cyan-500/30 p-8 rounded-2xl w-full max-w-sm shadow-[0_0_50px_rgba(6,182,212,0.15)] relative animate-in fade-in zoom-in duration-300">
                <button
                    onClick={onCancel}
                    className="absolute top-4 right-4 text-gray-500 hover:text-red-500 transition-colors"
                >
                    <X size={20} />
                </button>

                <div className="flex flex-col items-center gap-4 mb-8">
                    <div className="w-16 h-16 bg-cyan-500/10 rounded-full flex items-center justify-center border border-cyan-500/50 shadow-[0_0_20px_rgba(6,182,212,0.2)]">
                        <ShieldCheck size={32} className="text-cyan-400" />
                    </div>
                    <div className="text-center">
                        <h2 className="text-xl font-black text-white gaming-font tracking-widest uppercase italic">
                            {mode === 'forgot' ? 'Reset Password' : 'Admin Access'}
                        </h2>
                        <p className="text-[10px] text-gray-500 uppercase tracking-[0.2em] mt-1">
                            {mode === 'forgot' ? 'Enter Your Registered Email' : 'Authorized Personnel Only'}
                        </p>
                    </div>
                </div>

                {mode === 'login' ? (
                    <form onSubmit={handleSubmit} className="space-y-4">
                        <div>
                            <label className="text-[10px] text-gray-500 gaming-font uppercase tracking-widest block mb-1 ml-1">Admin Email</label>
                            <input
                                type="email"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                className="w-full bg-black/40 border border-white/10 rounded-lg px-4 py-3 text-sm text-white focus:border-cyan-500 focus:outline-none transition-colors font-mono tracking-wider"
                                placeholder="Enter Email"
                                autoComplete="email"
                                required
                                autoFocus
                            />
                        </div>
                        <div>
                            <label className="text-[10px] text-gray-500 gaming-font uppercase tracking-widest block mb-1 ml-1">Password</label>
                            <input
                                type="password"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                className="w-full bg-black/40 border border-white/10 rounded-lg px-4 py-3 text-sm text-white focus:border-cyan-500 focus:outline-none transition-colors font-mono tracking-wider"
                                placeholder="Enter Password"
                                autoComplete="current-password"
                                required
                            />
                        </div>

                        <div className="flex justify-end">
                            <button
                                type="button"
                                onClick={() => {
                                    setMode('forgot');
                                    setError('');
                                    setMessage('');
                                }}
                                className="text-[10px] text-cyan-400 hover:text-cyan-300 gaming-font uppercase tracking-widest transition-colors"
                            >
                                Forgot Password?
                            </button>
                        </div>

                        {error && (
                            <p className="text-red-500 text-[10px] gaming-font uppercase tracking-widest text-center animate-pulse font-bold">
                                {error}
                            </p>
                        )}

                        <button
                            type="submit"
                            disabled={loading}
                            className="w-full bg-cyan-600 hover:bg-cyan-500 disabled:opacity-50 disabled:cursor-not-allowed text-black font-bold py-3 rounded-lg gaming-font uppercase tracking-widest transition-all mt-2"
                        >
                            {loading ? 'Authenticating...' : 'Authenticate'}
                        </button>
                    </form>
                ) : (
                    <form onSubmit={handleForgotPassword} className="space-y-4">
                        <div>
                            <label className="text-[10px] text-gray-500 gaming-font uppercase tracking-widest block mb-1 ml-1">Admin Email</label>
                            <input
                                type="email"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                className="w-full bg-black/40 border border-white/10 rounded-lg px-4 py-3 text-sm text-white focus:border-cyan-500 focus:outline-none transition-colors font-mono tracking-wider"
                                placeholder="Enter Email"
                                autoComplete="email"
                                required
                                autoFocus
                            />
                        </div>

                        {error && (
                            <p className="text-red-500 text-[10px] gaming-font uppercase tracking-widest text-center font-bold">
                                {error}
                            </p>
                        )}

                        {message && (
                            <p className="text-emerald-400 text-[10px] gaming-font uppercase tracking-widest text-center font-bold">
                                {message}
                            </p>
                        )}

                        <button
                            type="submit"
                            disabled={loading}
                            className="w-full bg-cyan-600 hover:bg-cyan-500 disabled:opacity-50 disabled:cursor-not-allowed text-black font-bold py-3 rounded-lg gaming-font uppercase tracking-widest transition-all mt-2"
                        >
                            {loading ? 'Sending...' : 'Send Recovery Link'}
                        </button>

                        <button
                            type="button"
                            onClick={() => {
                                setMode('login');
                                setError('');
                                setMessage('');
                            }}
                            className="w-full text-[10px] text-gray-400 hover:text-white gaming-font uppercase tracking-widest transition-colors pt-1"
                        >
                            Back to Login
                        </button>
                    </form>
                )}
            </div>
        </div>
    );
};

export default AdminLogin;
