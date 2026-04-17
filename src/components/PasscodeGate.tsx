import { useState } from "react";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { useAuth } from "@/hooks/useAuth";

export function PasscodeGate() {
  const { tryPasscode, loading, error } = useAuth();
  const [code, setCode] = useState("");

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-50 to-brand-50 p-4">
      <div className="w-full max-w-sm bg-white rounded-2xl shadow-xl border border-slate-200 p-8">
        <div className="flex items-center gap-3 mb-6">
          <div className="h-10 w-10 rounded-lg bg-brand-600 flex items-center justify-center text-white font-bold">X</div>
          <div>
            <div className="font-semibold text-slate-900">Xocket · YC Pipeline</div>
            <div className="text-xs text-slate-500">Team access only</div>
          </div>
        </div>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            await tryPasscode(code);
          }}
          className="space-y-3"
        >
          <label className="text-sm font-medium text-slate-700">Passcode</label>
          <Input
            type="password"
            autoFocus
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="Enter team passcode"
          />
          {error && <div className="text-xs text-rose-600">{error}</div>}
          <Button type="submit" className="w-full" disabled={loading || !code}>
            {loading ? "Checking…" : "Unlock"}
          </Button>
        </form>
        <div className="mt-6 text-[11px] text-slate-400 leading-relaxed">
          Passcode is stored in Supabase <code className="bg-slate-100 px-1 rounded">app_settings</code>.
          Change it any time from the Settings page.
        </div>
      </div>
    </div>
  );
}
