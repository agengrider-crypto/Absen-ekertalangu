import { createContext, useContext, useEffect, useState, useCallback } from "react";
import { api } from "@/lib/api";
import { clearActiveRole } from "@/lib/roles";
import { readCachedUser, writeCachedUser, clearCachedUser } from "@/lib/sessionCache";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  // Sesi terakhir di perangkat dipakai lebih dulu supaya halaman langsung
  // tampil; verifikasi ke server berjalan di belakang. `null` hanya dipakai
  // saat belum pernah login di perangkat ini.
  const [user, setUserState] = useState(() => readCachedUser());
  const [verified, setVerified] = useState(false);
  const [connectionError, setConnectionError] = useState(false);

  const setUser = useCallback((next) => {
    setUserState(next);
    if (next && typeof next === "object") writeCachedUser(next);
    else if (next === false) clearCachedUser();
  }, []);

  const refresh = useCallback(async () => {
    try {
      const { data } = await api.get("/auth/me", { timeout: 25000, __noRetry: true });
      setUser(data);
      setVerified(true);
      setConnectionError(false);
      return data;
    } catch (error) {
      if (error.response?.status !== 401) {
        setVerified(true);
        setConnectionError(true);
        return readCachedUser();
      }

      // Fallback: coba perpanjang sesi via refresh token (tetap login saat refresh web)
      try {
        await api.post("/auth/refresh", null, { timeout: 25000 });
        const { data } = await api.get("/auth/me", { timeout: 25000, __noRetry: true });
        setUser(data);
        setVerified(true);
        setConnectionError(false);
        return data;
      } catch (refreshError) {
        if (refreshError.response?.status === 401) {
          setUser(false);
          setConnectionError(false);
        } else {
          setConnectionError(true);
        }
        setVerified(true);
        return readCachedUser();
      }
    }
  }, [setUser]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const logout = useCallback(async () => {
    try {
      await api.post("/auth/logout");
    } catch {
      /* ignore */
    }
    clearActiveRole();
    setUser(false);
    setVerified(true);
  }, [setUser]);

  return (
    <AuthContext.Provider value={{ user, setUser, refresh, logout, verified, connectionError }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
