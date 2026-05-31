import { useState, FormEvent } from "react";
import { useLocation } from "wouter";
import { useAdminAuth } from "@/hooks/use-admin-auth";

export function AdminLogin() {
  const { login, isAuthenticated } = useAdminAuth();
  const [, navigate] = useLocation();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  if (isAuthenticated) {
    navigate("/admin");
    return null;
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await login(username, password);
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
      <div className="w-full max-w-sm">
        {/* Logo */}
        <div className="flex justify-center mb-8">
          <img src="/logo.jpg" alt="Crew" className="w-16 h-16 object-cover" />
        </div>

        <p className="text-center text-xs tracking-[0.5em] text-white/40 mb-8">
          CREW ADMIN · ACCESO RESTRINGIDO
        </p>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div className="flex flex-col gap-1">
            <label className="text-xs tracking-widest text-white/40">USUARIO</label>
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
              autoComplete="username"
              className="bg-transparent border border-white/20 text-white text-xs tracking-widest px-4 py-3 focus:border-white outline-none transition-colors"
            />
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-xs tracking-widest text-white/40">CONTRASEÑA</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              autoComplete="current-password"
              className="bg-transparent border border-white/20 text-white text-xs tracking-widest px-4 py-3 focus:border-white outline-none transition-colors"
            />
          </div>

          {error && (
            <p className="text-xs tracking-widest text-red-400">{error}</p>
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
