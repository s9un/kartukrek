import { Check, Coins, Copy, ExternalLink, X } from 'lucide-react';
import { useState } from 'react';

interface SaweriaModalProps {
  open: boolean;
  username: string | null;
  onClose: () => void;
}

export function SaweriaModal({ open, username, onClose }: SaweriaModalProps) {
  const [copied, setCopied] = useState(false);
  if (!open) return null;

  const saweriaUrl = (import.meta.env.VITE_SAWERIA_URL as string | undefined) || 'https://saweria.co/';
  const code = `KKCoin:${username || 'username_anda'}`;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failure
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4">
      <div className="animate-pop-in relative w-full max-w-sm rounded-3xl border border-amber-400/30 bg-[#1a0d10] p-6 shadow-2xl">
        <button
          type="button"
          onClick={onClose}
          aria-label="Tutup"
          className="absolute right-4 top-4 rounded-full bg-white/10 p-1.5 text-slate-300 hover:bg-white/20"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="flex items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-amber-500/20 text-amber-300">
            <Coins className="h-5 w-5" />
          </div>
          <div>
            <h2 className="font-display text-lg font-bold text-white">Top-Up KKCoin Paid</h2>
            <p className="text-xs text-amber-200">Rp 500 = 1 KKCoin Paid</p>
          </div>
        </div>

        <div className="mt-4 rounded-2xl border border-white/10 bg-black/35 p-3">
          <p className="text-[11px] text-slate-400">Wajib cantumkan kode ini di pesan Saweria:</p>
          <div className="mt-2 flex items-center justify-between gap-2 rounded-xl bg-white/5 px-3 py-2">
            <code className="text-sm font-extrabold text-amber-300">{code}</code>
            <button
              type="button"
              onClick={handleCopy}
              className="rounded-lg bg-amber-500/20 p-1.5 text-amber-200 hover:bg-amber-500/30"
              aria-label="Salin kode"
            >
              {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
            </button>
          </div>
        </div>

        <ul className="mt-3 space-y-1 text-[11px] text-slate-300">
          <li>• Contoh: Rp 1.000 = 2 KKCoin Paid, Rp 10.000 = 20 KKCoin Paid.</li>
          <li>• Huruf besar/kecil &amp; spasi setelah &ldquo;:&rdquo; bebas (tetap terbaca otomatis).</li>
          <li>• Nominal tidak kelipatan Rp 500 dibulatkan ke bawah.</li>
          <li>• Pembelian bersifat non-refundable.</li>
        </ul>

        <a
          href={saweriaUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-500 to-red-600 py-2.5 text-sm font-extrabold text-white shadow-lg transition hover:brightness-110"
        >
          Buka Saweria
          <ExternalLink className="h-4 w-4" />
        </a>
      </div>
    </div>
  );
}
