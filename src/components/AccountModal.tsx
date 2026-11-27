import React, { useState } from 'react';
import { X } from 'lucide-react';
import { RssAccountSession } from '../types';

interface AccountModalProps {
  isOpen: boolean;
  session: RssAccountSession | null;
  onClose: () => void;
  onSessionChange: (session: RssAccountSession | null) => void;
}

const API_BASE = 'https://rsscore.cv/api/v1/customer-auth/';
const PROJECT_KEY = 'rss-label-maker';

export const AccountModal: React.FC<AccountModalProps> = ({
  isOpen,
  session,
  onClose,
  onSessionChange,
}) => {
  const [registerMode, setRegisterMode] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState('Sign in with your verified RSS account.');

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password) {
      setStatus('Enter your email address and password.');
      return;
    }
    setBusy(true);
    try {
      if (registerMode) {
        const res = await fetch(`${API_BASE}register`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            display_name: name.trim(),
            email: email.trim(),
            password,
            project_key: PROJECT_KEY,
          }),
        });
        const data = (await res.json()) as { error?: string; email_verification_required?: boolean };
        if (!res.ok) throw new Error(data.error || 'Registration failed.');
        setPassword('');
        setStatus(
          data.email_verification_required
            ? 'Registration received. Open the verification email sent to your inbox, then sign in.'
            : 'Your RSS account is ready. You can now sign in.'
        );
      } else {
        const res = await fetch(`${API_BASE}login`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            email: email.trim(),
            password,
            project_key: PROJECT_KEY,
          }),
        });
        const data = (await res.json()) as {
          error?: string;
          user?: { id: string; email: string; name?: string };
          license?: { app_key?: string; plan?: string; status?: string; expires_at?: string | null };
        };
        if (!res.ok || !data.user) throw new Error(data.error || 'Sign-in failed.');
        onSessionChange({
          id: String(data.user.id),
          email: data.user.email,
          name: data.user.name || email.trim(),
          appKey: data.license?.app_key || PROJECT_KEY,
          plan: data.license?.plan || 'Standard',
          licenseStatus: data.license?.status || 'Active',
          expiresAt: data.license?.expires_at ?? null,
        });
      }
    } catch (err) {
      setStatus(
        err instanceof Error
          ? `${err.message} (Core label creation and printing continue to work offline without an account.)`
          : 'Unable to contact RSS Core account service.'
      );
    } finally {
      setBusy(false);
    }
  };

  const handleResend = async () => {
    if (!email.trim()) {
      setStatus('Enter your email address first.');
      return;
    }
    setBusy(true);
    try {
      const res = await fetch(`${API_BASE}resend-verification`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim(), project_key: PROJECT_KEY }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(data.error || 'Unable to resend verification email.');
      setStatus('If this account still needs verification, a new verification email has been sent.');
    } catch (err) {
      setStatus(err instanceof Error ? err.message : 'Unable to resend verification email.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4 no-print">
      <div className="bg-white dark:bg-[#1E222A] rounded-xl border border-[#E6E8EB] dark:border-[#2E3440] w-full max-w-md p-7 relative shadow-xl">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close RSS account dialog"
          className="absolute right-4 top-4 p-1.5 rounded-md hover:bg-[#F0F1F3] dark:hover:bg-[#2E3440] text-[#77808C] cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="text-[11px] font-bold tracking-wider text-[#C69A43]">RSS ACCOUNT</div>

        {session ? (
          <div className="mt-3 space-y-4">
            <h2 className="text-2xl font-bold text-[#20242B] dark:text-white">
              You are signed in
            </h2>
            <div>
              <div className="text-sm font-semibold text-[#20242B] dark:text-white">
                {session.name}
              </div>
              <div className="text-xs text-[#77808C] dark:text-slate-400">{session.email}</div>
            </div>
            <div className="pt-3 border-t border-[#E6E8EB] dark:border-[#2E3440]">
              <div className="text-[10px] font-bold tracking-wider text-[#98702B]">LICENSE</div>
              <div className="text-sm font-semibold text-[#20242B] dark:text-white mt-1">
                {session.plan} · {session.licenseStatus}
              </div>
              <div className="text-xs text-[#77808C] mt-0.5">
                {session.expiresAt ? `Expires: ${session.expiresAt}` : 'No expiry date returned'}
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                onSessionChange(null);
                onClose();
              }}
              className="w-full py-2.5 rounded-md bg-[#20242B] text-white text-sm font-semibold cursor-pointer"
            >
              Sign out
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-2 space-y-3.5">
            <h2 className="text-2xl font-bold text-[#20242B] dark:text-white">
              Sign in to your RSS account
            </h2>
            <p className="text-xs text-[#77808C] dark:text-slate-400 leading-relaxed">
              Cloud backup, restore, and Premium transliteration licensing link to your RSS Core
              account. Label creation, design, and printing remain free and available offline.
            </p>

            <div className="flex gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  setRegisterMode(false);
                  setStatus('Sign in with your verified RSS account.');
                }}
                className={`px-4 py-1.5 rounded text-xs font-semibold cursor-pointer ${
                  !registerMode
                    ? 'bg-[#20242B] text-white dark:bg-[#C69A43] dark:text-[#20242B]'
                    : 'bg-[#F0F1F3] dark:bg-[#2E3440] text-[#20242B] dark:text-slate-200'
                }`}
              >
                Sign in
              </button>
              <button
                type="button"
                onClick={() => {
                  setRegisterMode(true);
                  setStatus('Create one RSS account to manage your RLM license.');
                }}
                className={`px-4 py-1.5 rounded text-xs font-semibold cursor-pointer ${
                  registerMode
                    ? 'bg-[#20242B] text-white dark:bg-[#C69A43] dark:text-[#20242B]'
                    : 'bg-[#F0F1F3] dark:bg-[#2E3440] text-[#20242B] dark:text-slate-200'
                }`}
              >
                Create account
              </button>
            </div>

            {registerMode && (
              <div>
                <label className="block text-xs font-semibold text-[#404854] dark:text-slate-300 mb-1">
                  Full name
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full rounded-md border border-[#D9DDE2] dark:border-[#373E4C] bg-white dark:bg-[#161920] px-3 py-2 text-sm"
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-[#404854] dark:text-slate-300 mb-1">
                Email address
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-md border border-[#D9DDE2] dark:border-[#373E4C] bg-white dark:bg-[#161920] px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#404854] dark:text-slate-300 mb-1">
                Password
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-md border border-[#D9DDE2] dark:border-[#373E4C] bg-white dark:bg-[#161920] px-3 py-2 text-sm"
              />
              <p className="text-[10px] text-[#89919B] mt-1">Use at least 8 characters.</p>
            </div>

            <button
              type="submit"
              disabled={busy}
              className="w-full py-2.5 rounded-md bg-[#C69A43] hover:bg-[#b58b38] text-[#20242B] font-semibold text-sm cursor-pointer disabled:opacity-50"
            >
              {busy ? 'Connecting…' : registerMode ? 'Create RSS account' : 'Sign in'}
            </button>

            <button
              type="button"
              disabled={busy}
              onClick={handleResend}
              className="w-full py-2 rounded-md border border-[#D9DDE3] dark:border-[#373E4C] text-xs font-medium text-[#404854] dark:text-slate-300 cursor-pointer"
            >
              Resend verification email
            </button>

            <p className="text-xs text-[#68717D] dark:text-slate-400 leading-relaxed">{status}</p>
          </form>
        )}
      </div>
    </div>
  );
};
