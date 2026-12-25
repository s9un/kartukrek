import { useEffect, useRef } from 'react';
import { LogIn, X } from 'lucide-react';
import { isSupabaseConfigured, supabase } from '../lib/supabase';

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
  const bytes = new Uint8Array(24);
  crypto.getRandomValues(bytes);
  const rawNonce = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(rawNonce));
  const hashedNonce = Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
  return { rawNonce, hashedNonce };
}

export function AuthModal({ open, onClose }: AuthModalProps) {
  const btnRef = useRef<HTMLDivElement>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!open || !isSupabaseConfigured || !supabase) return;
    const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined;
    if (!clientId || !btnRef.current) return;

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
          client_id: clientId,
          nonce: hashedNonce,
          callback: async (response: { credential?: string }) => {
            if (!response.credential || !supabase) return;
            const { error } = await supabase.auth.signInWithIdToken({
              provider: 'google',
              token: response.credential,
              nonce: rawNonce,
            });
            if (!error) onCloseRef.current();
          },
        });
        window.google.accounts.id.renderButton(btnRef.current, {
          theme: 'outline',
          size: 'large',
          shape: 'pill',
          width: 300,
          text: 'continue_with',
        });
      } catch {
        // Fallback OAuth button below handles errors cleanly
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [open]);

  if (!open) return null;

  const handleOAuthFallback = async () => {
    if (!supabase) return;
    await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: window.location.origin },
    });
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
        <p className="mt-1.5 text-xs text-slate-300">
          Akun terhubung dengan ekosistem <span className="font-bold text-amber-300">sgun-core</span>. Koleksi kartu & KKCoin tersimpan di cloud.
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

        <div className="mt-5 flex flex-col items-center gap-2.5">
          {isSupabaseConfigured ? (
            <>
              <div
                ref={btnRef}
                style={{ colorScheme: 'light' }}
                className="flex min-h-[40px] w-[300px] justify-center overflow-hidden rounded-full"
              />
              {!import.meta.env.VITE_GOOGLE_CLIENT_ID && (
                <button
                  type="button"
                  onClick={handleOAuthFallback}
                  className="h-[40px] w-[300px] rounded-full bg-white text-sm font-bold text-slate-900 hover:bg-slate-100"
                >
                  Continue with Google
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
        </div>
      </div>
    </div>
  );
}
