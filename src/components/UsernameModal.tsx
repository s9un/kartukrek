import { useState } from 'react';
import { UserCheck } from 'lucide-react';

interface UsernameModalProps {
  open: boolean;
  onSave: (username: string) => Promise<string | null>;
}

export function UsernameModal({ open, onSave }: UsernameModalProps) {
  const [value, setValue] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  if (!open) return null;

  const handleChange = (raw: string) => {
    setValue(raw.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 20));
    setError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (value.length < 3 || value.length > 20) {
      setError('Username wajib 3–20 karakter (huruf kecil & angka saja).');
      return;
    }
    setSaving(true);
    const err = await onSave(value);
    setSaving(false);
    if (err) setError(err);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4">
      <form
        onSubmit={handleSubmit}
        className="animate-pop-in w-full max-w-sm rounded-3xl border border-amber-400/30 bg-[#1a0d10] p-6 text-center shadow-2xl"
      >
        <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-500/20 text-amber-300">
          <UserCheck className="h-6 w-6" />
        </div>
        <h2 className="font-display text-xl font-bold text-white">Buat Username</h2>
        <p className="mt-1 text-xs leading-relaxed text-slate-300">
          Gunakan huruf kecil &amp; angka saja (3–20 karakter, tanpa spasi/tanda baca). Username bersifat permanen dan tidak dapat diganti.
        </p>

        <input
          type="text"
          value={value}
          onChange={(e) => handleChange(e.target.value)}
          placeholder="contoh: budi2026"
          autoFocus
          className="mt-4 w-full rounded-xl border border-white/15 bg-black/40 px-4 py-2.5 text-center text-sm font-bold text-white placeholder-slate-500 focus:border-amber-400 focus:outline-none"
        />
        {error && <p className="mt-2 text-xs font-semibold text-red-400">{error}</p>}

        <button
          type="submit"
          disabled={saving || value.length < 3}
          className="mt-4 w-full rounded-xl bg-amber-500 py-2.5 text-sm font-extrabold text-slate-950 transition hover:bg-amber-400 disabled:opacity-50"
        >
          {saving ? 'Menyimpan...' : 'Simpan Permanen'}
        </button>
      </form>
    </div>
  );
}
