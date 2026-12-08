"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import {
  apiGetCurrentUser,
  apiLogin,
  apiLogout,
  apiGoogleSignIn,
  apiSaveBrandProfile,
  getAuthToken,
  LoginPayload,
  TokenResponse,
  topUpCredits,
  User,
} from "../lib/api";
import type { BrandKitData } from "../lib/brandKitStorage";

interface AuthContextType {
  user: User | null;
  loading: boolean;
  isAuthenticated: boolean;
  isAuthModalOpen: boolean;
  authModalTab: "login" | "signup";
  openLoginModal: () => void;
  openSignupModal: () => void;
  closeAuthModal: () => void;
  setAuthModalTab: (tab: "login" | "signup") => void;
  login: (data: LoginPayload) => Promise<void>;
  signInWithGoogle: (credential: string) => Promise<TokenResponse>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
  saveBrandProfile: (brand: BrandKitData) => Promise<void>;
  topUpTokens: (amount?: number) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState<boolean>(false);
  const [authModalTab, setAuthModalTab] = useState<"login" | "signup">("login");

  // Load existing session on initial mount
  useEffect(() => {
    let isMounted = true;
    const initializeAuth = async () => {
      const token = getAuthToken();
      if (!token) {
        if (isMounted) {
          setUser(null);
          setLoading(false);
        }
        return;
      }

      try {
        const currentUser = await apiGetCurrentUser();
        if (isMounted) {
          setUser(currentUser);
        }
      } catch (err) {
        console.warn("Session token expired or invalid:", err);
        // Clear invalid token
        await apiLogout();
        if (isMounted) {
          setUser(null);
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    initializeAuth();
    return () => {
      isMounted = false;
    };
  }, []);

  const openLoginModal = useCallback(() => {
    setAuthModalTab("login");
    setIsAuthModalOpen(true);
  }, []);

  const openSignupModal = useCallback(() => {
    setAuthModalTab("signup");
    setIsAuthModalOpen(true);
  }, []);

  const closeAuthModal = useCallback(() => {
    setIsAuthModalOpen(false);
  }, []);

  const login = useCallback(async (data: LoginPayload) => {
    const res = await apiLogin(data);
    setUser(res.user);
    setIsAuthModalOpen(false);
  }, []);

  const signInWithGoogle = useCallback(async (credential: string) => {
    const res = await apiGoogleSignIn(credential);
    // Clean start for fresh user: clear any previous browser user's logo/watermark cache
    try {
      localStorage.removeItem("postpulse_logo_config");
      localStorage.removeItem("postpulse_watermark_logo");
    } catch {}
    setUser(res.user);
    setIsAuthModalOpen(false);
    return res;
  }, []);

  const logout = useCallback(async () => {
    try {
      localStorage.removeItem("postpulse_logo_config");
      localStorage.removeItem("postpulse_watermark_logo");
    } catch {}
    await apiLogout();
    setUser(null);
  }, []);

  const refreshUser = useCallback(async () => {
    try {
      const currentUser = await apiGetCurrentUser();
      setUser(currentUser);
    } catch (err) {
      console.warn("Failed to refresh user:", err);
    }
  }, []);

  const saveBrandProfile = useCallback(async (brand: BrandKitData) => {
    const updated = await apiSaveBrandProfile(brand);
    setUser((current) => current?.id === updated.id ? updated : current);
  }, []);

  const topUpTokens = useCallback(async (amount: number = 500) => {
    try {
      const updatedUser = await topUpCredits(amount);
      setUser(updatedUser);
    } catch (err) {
      console.error("Failed to top up tokens:", err);
      throw err;
    }
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isAuthenticated: !!user,
        isAuthModalOpen,
        authModalTab,
        openLoginModal,
        openSignupModal,
        closeAuthModal,
        setAuthModalTab,
        login,
        signInWithGoogle,
        logout,
        refreshUser,
        saveBrandProfile,
        topUpTokens,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextType {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
