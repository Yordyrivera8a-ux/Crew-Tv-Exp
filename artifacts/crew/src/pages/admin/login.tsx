import { useRef, useState, FormEvent } from "react";
import { useLocation } from "wouter";

const TOKEN_KEY = "crew_admin_token";

export function AdminLogin() {
  const [, navigate] = useLocation();
  const usernameRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  if (localStorage.getItem(TOKEN_KEY)) {
    navigate("/admin");
    return null;
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const r = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: usernameRef.current?.value ?? "",
          password: passwordRef.current?.value ?? "",
        }),
      });
      if (!r.ok) throw new Error();
      const d = await r.json() as { token: string };
      localStorage.setItem(TOKEN_KEY, d.token);
      navigate("/admin");
    } catch {
      setError("Usuario o contraseña incorrectos.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="min-h-screen bg-black flex items-center justify-center"
      style={{ fontFamily: "'Space Mono', monospace" }}
    >
      <div className="w-full max-w-sm px-6">
        <div className="flex justify-center mb-8">
          <img src="/logo.jpg" alt="Crew" className="w-16 h-16 object-cover" />
        </div>

        <p className="text-center text-xs tracking-[0.5em] text-white/40 mb-8">
          CREW ADMIN · ACCESO RESTRINGIDO
        </p>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <label className="text-xs tracking-widest text-white/40">USUARIO</label>
            <input
              ref={usernameRef}
              type="text"
              name="username"
              autoComplete="username"
              defaultValue=""
              required
              className="bg-transparent border border-white/20 text-white text-sm px-4 py-3 focus:border-white outline-none transition-colors"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-xs tracking-widest text-white/40">CONTRASEÑA</label>
            <input
              ref={passwordRef}
              type="password"
              name="password"
              autoComplete="current-password"
              defaultValue=""
              required
              className="bg-transparent border border-white/20 text-white text-sm px-4 py-3 focus:border-white outline-none transition-colors"
            />
          </div>

          {error && (
            <p className="text-xs tracking-widest text-red-400 mt-1">{error}</p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="bg-white text-black text-xs tracking-[0.4em] py-3 font-bold hover:bg-white/80 transition-colors disabled:opacity-50 mt-2"
          >
            {loading ? "VERIFICANDO..." : "ENTRAR"}
          </button>
        </form>
      </div>
    </div>
  );
}
