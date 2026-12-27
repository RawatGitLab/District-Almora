import React, { useState } from "react";
import { Compass, AlertTriangle, Loader2, KeyRound } from "lucide-react";

interface LoginProps {
  theme: "light" | "dark";
  onLoginSuccess: () => void;
}

export default function Login({ theme, onLoginSuccess }: LoginProps) {
  const [username, setUsername] = useState<string>("");
  const [password, setPassword] = useState<string>("");
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!username || !password) {
      setError("Please enter both username and password.");
      return;
    }

    setLoading(true);
    setError(null);

    setTimeout(() => {
      const envUsername = (import.meta as any).env?.VITE_GIS_PORTAL_USERNAME;
      const envPassword = (import.meta as any).env?.VITE_GIS_PORTAL_PASSWORD;

      const isPlaceholderOrEmpty = (val: string | undefined) => {
        if (!val) return true;
        const clean = val.trim().toLowerCase();
        return clean === "" || clean.includes("enter") || clean.includes("username") || clean.includes("password") || clean.includes("your");
      };

      const finalExpectedUsername = isPlaceholderOrEmpty(envUsername) ? "admin" : envUsername;
      const finalExpectedPassword = isPlaceholderOrEmpty(envPassword) ? "admin" : envPassword;

      if (username === finalExpectedUsername && password === finalExpectedPassword) {
        localStorage.setItem("gis_portal_token", "almorageoportal-authenticated-token");
        onLoginSuccess();
      } else {
        setError("The user name or password is incorrect. Default demo credentials are admin / admin.");
      }
      setLoading(false);
    }, 600);
  };

  const handleClear = () => {
    setUsername("");
    setPassword("");
    setError(null);
  };

  return (
    <div className="fixed inset-0 z-[2000] bg-black/35 flex items-center justify-center p-4 select-none">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="w2k-login-title"
        className="w2k-window w-full max-w-[430px] p-[2px]"
      >
        {/* Classic Windows 2000 Title Bar */}
        <div className="w2k-titlebar h-[22px] px-1.5 flex items-center justify-between">
          <div className="flex items-center gap-1.5 min-w-0">
            <KeyRound className="w-3.5 h-3.5 text-[#ffff99] shrink-0" />
            <span id="w2k-login-title" className="truncate">
              Log On to Almora Geoportal
            </span>
          </div>
          <div className="flex items-center gap-[2px] shrink-0">
            <button
              type="button"
              onClick={handleClear}
              className="w2k-winbtn text-[10px] font-bold"
              title="Reset fields"
              aria-label="Help"
            >
              ?
            </button>
          </div>
        </div>

        {/* Classic Windows 2000 Logon Banner */}
        <div
          className="relative h-[86px] px-4 py-2 flex items-center justify-between border-b-2 border-b-[#808080] overflow-hidden"
          style={{
            background:
              theme === "dark"
                ? "linear-gradient(135deg, #071947 0%, #1c4480 55%, #2b5b84 100%)"
                : "linear-gradient(135deg, #0a246a 0%, #1f55a6 52%, #7da7d9 100%)",
          }}
        >
          {/* Decorative horizontal grid lines matching Win2k logon banner */}
          <div
            className="absolute inset-x-0 bottom-0 h-[5px]"
            style={{
              background:
                "linear-gradient(90deg, #ff3300 0%, #ffcc00 33%, #33cc33 66%, #3399ff 100%)",
            }}
          />
          <div className="relative z-10 text-white">
            <div className="text-[11px] font-normal opacity-90 tracking-wide">
              District Planning &amp; Administration
            </div>
            <div className="text-[22px] font-bold leading-tight tracking-tight drop-shadow-[1px_1px_0_rgba(0,0,0,0.5)]">
              Almora GIS <span className="font-normal text-[17px]">2000</span>
            </div>
            <div className="text-[10px] opacity-90">
              Uttarakhand · District Code 064
            </div>
          </div>
          <div className="relative z-10 w-[52px] h-[52px] bg-[#d4d0c8] border-2 border-t-white border-l-white border-r-[#404040] border-b-[#404040] flex items-center justify-center shrink-0">
            <Compass className="w-8 h-8 text-[#0a246a]" />
          </div>
        </div>

        {/* Form Body */}
        <form onSubmit={handleLoginSubmit} className="p-4 space-y-3">
          {error && (
            <div className="w2k-tooltip p-2 flex items-start gap-2 text-[11px] leading-snug">
              <AlertTriangle className="w-4 h-4 text-[#cc6600] shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <div className="flex items-center gap-3">
            <label
              htmlFor="login-username"
              className="w-[88px] shrink-0 text-[11px] text-left cursor-pointer"
            >
              <u>U</u>ser name:
            </label>
            <input
              id="login-username"
              type="text"
              required
              autoFocus
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="admin"
              className="w2k-input flex-1 h-[22px] px-1.5"
            />
          </div>

          <div className="flex items-center gap-3">
            <label
              htmlFor="login-password"
              className="w-[88px] shrink-0 text-[11px] text-left cursor-pointer"
            >
              <u>P</u>assword:
            </label>
            <input
              id="login-password"
              type={showPassword ? "text" : "password"}
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="admin"
              className="w2k-input flex-1 h-[22px] px-1.5"
            />
          </div>

          <div className="flex items-center gap-3">
            <span className="w-[88px] shrink-0 text-[11px]">Domain:</span>
            <div className="w2k-sunken-gray flex-1 h-[22px] px-1.5 flex items-center text-[11px] opacity-85">
              ALMORA_DIST_064 (Local GIS)
            </div>
          </div>

          <div className="flex items-center gap-3 pt-0.5">
            <span className="w-[88px] shrink-0" />
            <label className="inline-flex items-center gap-1.5 text-[11px] cursor-pointer">
              <input
                type="checkbox"
                checked={showPassword}
                onChange={(e) => setShowPassword(e.target.checked)}
                className="w-[13px] h-[13px] accent-[#0a246a]"
              />
              <span>Show password</span>
            </label>
          </div>

          <div className="w2k-divider-h my-2" />

          {/* Dialog Buttons */}
          <div className="flex items-center justify-between pt-1">
            <span className="text-[10px] opacity-75">
              Authorized access only
            </span>
            <div className="flex items-center gap-2">
              <button
                type="submit"
                disabled={loading}
                className="w2k-btn w2k-btn-default min-w-[75px] h-[23px] px-3 inline-flex items-center justify-center gap-1"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-3 h-3 animate-spin" />
                    <span>Checking...</span>
                  </>
                ) : (
                  <span>OK</span>
                )}
              </button>
              <button
                type="button"
                onClick={handleClear}
                disabled={loading}
                className="w2k-btn min-w-[75px] h-[23px] px-3"
              >
                Clear
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
