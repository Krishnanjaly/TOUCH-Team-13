/**
 * LoginScreen.jsx
 * File Location: TOUCH/frontend/src/screens/LoginScreen.jsx
 * 
 * Firebase Authentication screen with Email/Password and Google Sign-In.
 * Toggles between Login and Sign Up modes.
 */

import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';
import {
  ArrowLeft,
  Mail,
  Lock,
  User,
  Eye,
  EyeOff,
  LogIn,
  UserPlus,
  AlertCircle,
  Loader2,
  Hand,
  ArrowRight
} from 'lucide-react';

const LoginScreen = () => {
  const { navigateTo } = useApp();
  const { login, signup, loginWithGoogle, authError, clearError } = useAuth();

  const [isSignUp, setIsSignUp] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: ''
  });

  const handleNavigationAfterAuth = (user, isNewUser = false) => {
    const userId = user?.uid || user?.email || 'user';
    const userOnboardedKey = `touch_onboarded_${userId}`;
    const hasUserOnboarded = localStorage.getItem(userOnboardedKey) || localStorage.getItem('touch_onboarded');

    if (!hasUserOnboarded || isNewUser) {
      // First time user login -> Show tutorial (onboarding)
      navigateTo('onboarding');
    } else {
      // Existing user -> Skip tutorial, go straight to home
      navigateTo('home');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    clearError();

    try {
      let result;
      if (isSignUp) {
        result = await signup(formData.email, formData.password, formData.name);
      } else {
        result = await login(formData.email, formData.password);
      }

      if (result && result.success) {
        handleNavigationAfterAuth(result.user, isSignUp);
      }
    } catch (err) {
      console.error('Sign in / Sign up error:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setGoogleLoading(true);
    clearError();

    try {
      const result = await loginWithGoogle();
      if (result && result.success) {
        handleNavigationAfterAuth(result.user);
      }
    } catch (err) {
      console.error('Google sign in error:', err);
    } finally {
      setGoogleLoading(false);
    }
  };

  const toggleMode = () => {
    setIsSignUp(!isSignUp);
    clearError();
  };

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col">
      {/* Background effects */}
      <div className="fixed inset-0 pointer-events-none">
        <div className="absolute top-0 left-1/4 w-96 h-96 bg-cyan-500/5 rounded-full blur-3xl" />
        <div className="absolute bottom-0 right-1/4 w-80 h-80 bg-blue-600/5 rounded-full blur-3xl" />
      </div>

      {/* Top bar */}
      <div className="relative z-10 px-4 sm:px-8 py-4">
        <button
          onClick={() => navigateTo('landing')}
          className="flex items-center gap-2 text-sm text-slate-400 hover:text-white font-medium transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Home</span>
        </button>
      </div>

      {/* Main content */}
      <div className="relative z-10 flex-1 flex items-center justify-center px-4 pb-12">
        <div className="w-full max-w-md space-y-8">

          {/* Branding */}
          <div className="text-center space-y-4">
            {/* Animated mini braille logo */}
            <div className="inline-flex items-center justify-center w-20 h-20 rounded-3xl bg-gradient-to-tr from-cyan-950 via-slate-900 to-blue-950 border border-cyan-500/30 shadow-2xl shadow-cyan-950/50 mx-auto">
              <div className="grid grid-cols-2 gap-2">
                {[1,2,3,4,5,6].map(dot => (
                  <div
                    key={dot}
                    className={`w-3 h-3 rounded-full transition-all ${
                      [1,2,4].includes(dot)
                        ? 'bg-cyan-400 shadow-md shadow-cyan-400/50'
                        : 'bg-slate-700'
                    }`}
                  />
                ))}
              </div>
            </div>

            <div>
              <h1 className="text-3xl font-black tracking-wider text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 via-blue-400 to-indigo-300">
                TOUCH
              </h1>
              <p className="text-xs text-slate-400 mt-1 uppercase tracking-widest font-semibold">
                Tactile Output Using Contextual Hand Braille
              </p>
            </div>
          </div>

          {/* Auth Card */}
          <div className="bg-slate-900/70 backdrop-blur-xl border border-slate-800 rounded-3xl p-6 sm:p-8 shadow-2xl space-y-6">
            {/* Title */}
            <div className="text-center">
              <h2 className="text-xl font-bold text-slate-100">
                {isSignUp ? 'Create Your Account' : 'Welcome Back'}
              </h2>
              <p className="text-xs text-slate-400 mt-1">
                {isSignUp ? 'Sign up to start using TOUCH' : 'Log in to your TOUCH account'}
              </p>
            </div>

            {/* Google Sign-In */}
            <button
              onClick={handleGoogleSignIn}
              disabled={googleLoading}
              className="w-full py-3.5 px-6 rounded-xl bg-slate-950 border border-slate-700 hover:border-slate-600 text-slate-200 font-semibold text-sm flex items-center justify-center gap-3 transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {googleLoading ? (
                <Loader2 className="w-5 h-5 animate-spin" />
              ) : (
                <>
                  {/* Google "G" icon */}
                  <svg className="w-5 h-5" viewBox="0 0 24 24">
                    <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z" />
                    <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                    <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
                    <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
                  </svg>
                  <span>Continue with Google</span>
                </>
              )}
            </button>

            {/* Divider */}
            <div className="flex items-center gap-3">
              <div className="flex-1 h-px bg-slate-800" />
              <span className="text-xs text-slate-500 font-medium">or continue with email</span>
              <div className="flex-1 h-px bg-slate-800" />
            </div>

            {/* Error message */}
            {authError && (
              <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-red-950/60 border border-red-800/50 text-red-300 text-xs">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{authError}</span>
              </div>
            )}

            {/* Email/Password form */}
            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Name (Sign Up only) */}
              {isSignUp && (
                <div className="space-y-1.5">
                  <label className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                    <User className="w-3.5 h-3.5 text-cyan-400" />
                    <span>Full Name</span>
                  </label>
                  <input
                    type="text"
                    required={isSignUp}
                    value={formData.name}
                    onChange={e => setFormData({ ...formData, name: e.target.value })}
                    placeholder="Enter your name"
                    className="w-full px-4 py-3 rounded-xl bg-slate-950 border border-slate-700 text-slate-100 focus:outline-none focus:border-cyan-400 focus:ring-1 focus:ring-cyan-400/30 text-sm font-medium placeholder:text-slate-600 transition-all"
                  />
                </div>
              )}

              {/* Email */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                  <Mail className="w-3.5 h-3.5 text-cyan-400" />
                  <span>Email Address</span>
                </label>
                <input
                  type="email"
                  required
                  value={formData.email}
                  onChange={e => setFormData({ ...formData, email: e.target.value })}
                  placeholder="you@example.com"
                  className="w-full px-4 py-3 rounded-xl bg-slate-950 border border-slate-700 text-slate-100 focus:outline-none focus:border-cyan-400 focus:ring-1 focus:ring-cyan-400/30 text-sm font-medium placeholder:text-slate-600 transition-all"
                />
              </div>

              {/* Password */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                  <Lock className="w-3.5 h-3.5 text-cyan-400" />
                  <span>Password</span>
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={formData.password}
                    onChange={e => setFormData({ ...formData, password: e.target.value })}
                    placeholder={isSignUp ? 'Minimum 6 characters' : 'Enter your password'}
                    minLength={isSignUp ? 6 : undefined}
                    className="w-full px-4 py-3 pr-12 rounded-xl bg-slate-950 border border-slate-700 text-slate-100 focus:outline-none focus:border-cyan-400 focus:ring-1 focus:ring-cyan-400/30 text-sm font-medium placeholder:text-slate-600 transition-all"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300 transition-colors cursor-pointer p-1"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* Submit */}
              <button
                type="submit"
                disabled={isLoading}
                className="w-full py-4 px-6 rounded-2xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-slate-950 font-bold text-base shadow-xl shadow-cyan-500/20 flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed transform active:scale-95"
              >
                {isLoading ? (
                  <Loader2 className="w-5 h-5 animate-spin" />
                ) : (
                  <>
                    {isSignUp ? <UserPlus className="w-5 h-5" /> : <LogIn className="w-5 h-5" />}
                    <span>{isSignUp ? 'Create Account' : 'Log In'}</span>
                  </>
                )}
              </button>
            </form>

            {/* Toggle Login/Signup & Quick Guest Access */}
            <div className="text-center pt-2 space-y-3">
              <p className="text-xs text-slate-400">
                {isSignUp ? 'Already have an account?' : "Don't have an account?"}
                <button
                  type="button"
                  onClick={toggleMode}
                  className="text-cyan-400 hover:text-cyan-300 font-bold ml-1.5 cursor-pointer transition-colors"
                >
                  {isSignUp ? 'Log In' : 'Sign Up'}
                </button>
              </p>

              <div className="pt-2 border-t border-slate-900">
                <button
                  type="button"
                  onClick={async () => {
                    clearError();
                    const result = await login('guest@touch.app', 'guest123');
                    if (result && result.success) {
                      handleNavigationAfterAuth(result.user);
                    }
                  }}
                  className="text-xs text-slate-400 hover:text-cyan-300 font-medium cursor-pointer underline transition-colors"
                >
                  Continue as Guest / Demo User
                </button>
              </div>
            </div>
          </div>

          {/* Footer */}
          <p className="text-center text-[11px] text-slate-600 font-mono">
            TOUCH – Tactile Output Using Contextual Hand Braille • NodeMCU Wi-Fi System
          </p>
        </div>
      </div>
    </div>
  );
};

export default LoginScreen;
