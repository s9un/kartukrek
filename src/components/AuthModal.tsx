import { useEffect, useRef, useState } from 'react';
import { LogIn, X } from 'lucide-react';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { trackEvent } from '../utils/analytics';

const GOOGLE_CLIENT_ID = (
  (import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined) ?? ''
).trim();

interface AuthModalProps {
  open: boolean;
  onClose: () => void;
}

declare global {
  interface Window {
    google?: {
      accounts: {
        id: {
          initialize: (config: Record<string, unknown>) => void;
          renderButton: (el: HTMLElement, opts: Record<string, unknown>) => void;
        };
      };
    };
  }
}

async function createGoogleNoncePair(): Promise<{ rawNonce: string; hashedNonce: string }> {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  const rawNonce = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(rawNonce));
  const hashedNonce = Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
  return { rawNonce, hashedNonce };
}

export function AuthModal({ open, onClose }: AuthModalProps) {
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [gisReady, setGisReady] = useState(false);
  const [gisFailed, setGisFailed] = useState(false);
  const btnRef = useRef<HTMLDivElement>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!open || !isSupabaseConfigured || !supabase || !GOOGLE_CLIENT_ID) return;
    const client = supabase;

    let cancelled = false;
    const loadGis = () =>
      new Promise<void>((resolve, reject) => {
        if (window.google?.accounts?.id) return resolve();
        const existing = document.querySelector('script[data-google-gis="true"]');
        if (existing) {
          existing.addEventListener('load', () => resolve(), { once: true });
          existing.addEventListener('error', () => reject(new Error('GIS failed')), { once: true });
          return;
        }
        const s = document.createElement('script');
        s.src = 'https://accounts.google.com/gsi/client';
        s.async = true;
        s.defer = true;
        s.dataset.googleGis = 'true';
        s.onload = () => resolve();
        s.onerror = () => reject(new Error('GIS failed'));
        document.head.appendChild(s);
      });

    (async () => {
      try {
        await loadGis();
        const { rawNonce, hashedNonce } = await createGoogleNoncePair();
        if (cancelled || !btnRef.current || !window.google?.accounts?.id) return;
        btnRef.current.innerHTML = '';
        window.google.accounts.id.initialize({
          client_id: GOOGLE_CLIENT_ID,
          ux_mode: 'popup',
          context: 'signin',
          nonce: hashedNonce,
          callback: async (response: { credential?: string }) => {
            if (!response.credential) {
              setErrorMsg('Login Google dibatalkan atau gagal mendapatkan token.');
              return;
            }
            setErrorMsg(null);
            setLoading(true);
            const { error } = await client.auth.signInWithIdToken({
              provider: 'google',
              token: response.credential,
              nonce: rawNonce,
            });
            setLoading(false);
            if (error) {
              setErrorMsg(error.message);
            } else {
              trackEvent('login_success', { method: 'google_gis' });
              onCloseRef.current();
            }
          },
        });
        window.google.accounts.id.renderButton(btnRef.current, {
          type: 'standard',
          theme: 'outline',
          size: 'large',
          shape: 'pill',
          text: 'continue_with',
          width: 300,
          logo_alignment: 'center',
          locale: 'id',
        });
        setGisReady(true);
        setGisFailed(false);
      } catch {
        if (!cancelled) setGisFailed(true);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [open]);

  if (!open) return null;

  const handleOAuthFallback = async () => {
    if (!supabase) return;
    setErrorMsg(null);
    setLoading(true);
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: window.location.origin + window.location.pathname },
    });
    if (error) {
      setErrorMsg(error.message);
      setLoading(false);
    } else {
      trackEvent('login_success', { method: 'google_oauth' });
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4">
      <div className="animate-pop-in relative w-full max-w-sm rounded-3xl border border-red-400/25 bg-[#180a0d] p-6 text-center shadow-2xl">
        <button
          type="button"
          onClick={onClose}
          aria-label="Tutup"
          className="absolute right-4 top-4 rounded-full bg-white/10 p-1.5 text-slate-300 hover:bg-white/20"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-red-500/20 text-red-300">
          <LogIn className="h-6 w-6" />
        </div>

        <h2 className="font-display text-xl font-bold text-white">Masuk ke KartuKrek</h2>
        <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
          Simpan koleksi kartu dan KKCoin Anda secara otomatis di cloud agar bisa diakses dari perangkat mana saja.
        </p>

        <div className="mt-4 rounded-2xl border border-amber-400/30 bg-amber-500/10 p-3 text-left">
          <p className="text-[11px] font-bold uppercase tracking-wider text-amber-300">
            Bonus Login Harian
          </p>
          <p className="font-display text-lg font-bold text-white">+5 KKCoin Free / hari</p>
          <p className="mt-0.5 text-[11px] text-slate-300">
            Mode tamu hanya 3×/hari dan kartu tidak tersimpan.
          </p>
        </div>

        {errorMsg && (
          <p className="mt-3 rounded-xl border border-red-400/40 bg-red-500/15 px-3 py-2 text-[11px] font-semibold text-red-200">
            {errorMsg}
          </p>
        )}

        <div className="mt-5 flex flex-col items-center gap-2.5">
          {isSupabaseConfigured ? (
            <>
              {GOOGLE_CLIENT_ID && (
                <div
                  ref={btnRef}
                  style={{ colorScheme: 'light' }}
                  className="flex min-h-[40px] w-[300px] justify-center overflow-hidden rounded-full"
                />
              )}
              {(!GOOGLE_CLIENT_ID || gisFailed || !gisReady) && (
                <button
                  type="button"
                  disabled={loading}
                  onClick={handleOAuthFallback}
                  className="h-[40px] w-[300px] rounded-full bg-white text-sm font-bold text-slate-900 hover:bg-slate-100 disabled:opacity-60"
                >
                  {loading ? 'Memproses...' : 'Continue with Google'}
                </button>
              )}
            </>
          ) : (
            <p className="rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-[11px] text-amber-200">
              Supabase belum dikonfigurasi (.env). Saat ini berjalan dalam Mode Tamu lokal.
            </p>
          )}

          <button
            type="button"
            onClick={onClose}
            className="h-[40px] w-[300px] rounded-full border border-white/15 bg-white/5 text-xs font-bold text-slate-200 hover:bg-white/10"
          >
            Lanjut Mode Tamu (Gratis 3×/hari)
          </button>

          <p className="pt-1 text-center text-[11px] leading-relaxed text-slate-400">
            Dengan masuk, Anda menyetujui{' '}
            <a
              href="./terms.html"
              target="_blank"
              rel="noopener noreferrer"
              className="text-amber-300 underline hover:text-amber-200"
            >
              Syarat &amp; Ketentuan
            </a>{' '}
            dan{' '}
            <a
              href="./privacy.html"
              target="_blank"
              rel="noopener noreferrer"
              className="text-amber-300 underline hover:text-amber-200"
            >
              Kebijakan Privasi
            </a>
            .
          </p>
        </div>
      </div>
    </div>
  );
}
