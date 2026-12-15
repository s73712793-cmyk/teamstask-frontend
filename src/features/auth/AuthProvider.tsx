import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { toast } from "sonner";

import {
  type AuthChallengeResponse,
  type AuthUser,
  type SecurityQuestionInput,
  fetchCurrentUser,
  getStoredToken,
  loginAccount,
  logoutAccount,
  registerAccount,
  resendOtpCode,
  setStoredToken,
  verifyLoginSecurityAnswer,
  verifyOtpCode,
} from "./authApi";

interface AuthContextValue {
  token: string | null;
  user: AuthUser | null;
  isAuthenticated: boolean;
  isAdmin: boolean;
  loadingSession: boolean;
  authModalOpen: boolean;
  authModalMode: "signin" | "signup";
  openAuthModal: (mode?: "signin" | "signup") => void;
  closeAuthModal: () => void;
  signIn: (email: string, password: string) => Promise<AuthChallengeResponse>;
  signUp: (input: {
    full_name: string;
    email: string;
    password: string;
    job_title?: string;
    security_question: SecurityQuestionInput;
  }) => Promise<AuthChallengeResponse>;
  submitSecurityAnswer: (email: string, answer: string) => Promise<AuthChallengeResponse>;
  submitOtp: (
    email: string,
    code: string,
    purpose: "signup" | "login" | "password_reset"
  ) => Promise<AuthUser>;
  resendOtp: (
    email: string,
    purpose: "signup" | "login" | "password_reset"
  ) => Promise<AuthChallengeResponse>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [token, setToken] = useState<string | null>(() => getStoredToken());
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loadingSession, setLoadingSession] = useState<boolean>(true);
  const [authModalOpen, setAuthModalOpen] = useState<boolean>(false);
  const [authModalMode, setAuthModalMode] = useState<"signin" | "signup">("signin");

  const completeSession = useCallback((nextToken: string, nextUser: AuthUser) => {
    setStoredToken(nextToken);
    setToken(nextToken);
    setUser(nextUser);
    setAuthModalOpen(false);
  }, []);

  useEffect(() => {
    let active = true;

    const hash = window.location.hash || "";
    const hashMatch = hash.match(/token=([^&]+)/);
    if (hashMatch?.[1]) {
      const oauthToken = decodeURIComponent(hashMatch[1]);
      window.history.replaceState(null, "", window.location.pathname + window.location.search);
      setStoredToken(oauthToken);
      setToken(oauthToken);
    }

    const activeToken = hashMatch?.[1] ? decodeURIComponent(hashMatch[1]) : getStoredToken();
    if (!activeToken) {
      setLoadingSession(false);
      return;
    }

    fetchCurrentUser(activeToken)
      .then((res) => {
        if (!active) return;
        setUser(res.user);
      })
      .catch(() => {
        if (!active) return;
        setStoredToken(null);
        setToken(null);
        setUser(null);
      })
      .finally(() => {
        if (active) setLoadingSession(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const openAuthModal = useCallback((mode: "signin" | "signup" = "signin") => {
    setAuthModalMode(mode);
    setAuthModalOpen(true);
  }, []);

  const closeAuthModal = useCallback(() => {
    setAuthModalOpen(false);
  }, []);

  const signIn = useCallback(
    async (email: string, password: string) => {
      const res = await loginAccount({ email, password });
      if (res.token && res.user) {
        completeSession(res.token, res.user);
        toast.success(`Welcome back, ${res.user.full_name}`);
      }
      return res;
    },
    [completeSession]
  );

  const signUp = useCallback(
    async (input: {
      full_name: string;
      email: string;
      password: string;
      job_title?: string;
      security_question: SecurityQuestionInput;
    }) => {
      return registerAccount(input);
    },
    []
  );

  const submitSecurityAnswer = useCallback(
    async (email: string, answer: string) => {
      const res = await verifyLoginSecurityAnswer({ email, answer });
      if (res.token && res.user) {
        completeSession(res.token, res.user);
        toast.success(`Signed in as ${res.user.full_name}`);
      }
      return res;
    },
    [completeSession]
  );

  const submitOtp = useCallback(
    async (email: string, code: string, purpose: "signup" | "login" | "password_reset") => {
      const res = await verifyOtpCode({ email, code, purpose });
      completeSession(res.token, res.user);
      toast.success(
        purpose === "signup"
          ? `Account verified! Welcome, ${res.user.full_name}`
          : `Two-step verified! Welcome back, ${res.user.full_name}`
      );
      return res.user;
    },
    [completeSession]
  );

  const resendOtp = useCallback(
    async (email: string, purpose: "signup" | "login" | "password_reset") => {
      const res = await resendOtpCode({ email, purpose });
      toast.success("A new 6-digit verification code has been sent.");
      return res;
    },
    []
  );

  const signOut = useCallback(async () => {
    const currentToken = token;
    await logoutAccount(currentToken);
    setStoredToken(null);
    setToken(null);
    setUser(null);
    toast.success("Signed out");
  }, [token]);

  const value = useMemo<AuthContextValue>(
    () => ({
      token,
      user,
      isAuthenticated: Boolean(token && user),
      isAdmin: user?.role === "admin",
      loadingSession,
      authModalOpen,
      authModalMode,
      openAuthModal,
      closeAuthModal,
      signIn,
      signUp,
      submitSecurityAnswer,
      submitOtp,
      resendOtp,
      signOut,
    }),
    [
      token,
      user,
      loadingSession,
      authModalOpen,
      authModalMode,
      openAuthModal,
      closeAuthModal,
      signIn,
      signUp,
      submitSecurityAnswer,
      submitOtp,
      resendOtp,
      signOut,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used inside AuthProvider");
  }
  return ctx;
}
