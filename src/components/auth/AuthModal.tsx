import { useState, type FormEvent } from "react";
import { Github, KeyRound, Mail, ShieldCheck, UserPlus } from "lucide-react";

import { useAuth } from "@/features/auth/AuthProvider";
import { getOAuthAuthorizeUrl } from "@/features/auth/authApi";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";

const SECURITY_QUESTIONS = [
  { key: "childhood_city", text: "What city were you born in or grew up in?" },
  { key: "first_pet", text: "What was the name of your first pet or childhood nickname?" },
  { key: "favorite_teacher", text: "Who was your favorite teacher or mentor?" },
  { key: "dream_destination", text: "What is your favorite place or travel destination?" },
];

type Step = "form" | "security_question" | "otp";

export function AuthModal() {
  const {
    authModalOpen,
    authModalMode,
    openAuthModal,
    closeAuthModal,
    signIn,
    signUp,
    submitSecurityAnswer,
    submitOtp,
    resendOtp,
  } = useAuth();

  const [step, setStep] = useState<Step>("form");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Credentials & profile fields
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [jobTitle, setJobTitle] = useState("");

  // Sign-up security question
  const [questionKey, setQuestionKey] = useState(SECURITY_QUESTIONS[0].key);
  const [securityAnswer, setSecurityAnswer] = useState("");

  // Login security challenge
  const [challengeEmail, setChallengeEmail] = useState("");
  const [challengeQuestionText, setChallengeQuestionText] = useState("");
  const [loginAnswer, setLoginAnswer] = useState("");

  // OTP challenge
  const [otpPurpose, setOtpPurpose] = useState<"signup" | "login" | "password_reset">("signup");
  const [otpCode, setOtpCode] = useState("");
  const [devOtpHint, setDevOtpHint] = useState<string | null>(null);

  const resetChallengeState = () => {
    setStep("form");
    setErrorMsg(null);
    setOtpCode("");
    setLoginAnswer("");
    setDevOtpHint(null);
  };

  const switchMode = (nextMode: "signin" | "signup") => {
    resetChallengeState();
    openAuthModal(nextMode);
  };

  const handleCredentialSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSubmitting(true);

    try {
      if (authModalMode === "signup") {
        const selectedQuestion =
          SECURITY_QUESTIONS.find((q) => q.key === questionKey) || SECURITY_QUESTIONS[0];
        const res = await signUp({
          full_name: fullName,
          email,
          password,
          job_title: jobTitle || undefined,
          security_question: {
            question_key: selectedQuestion.key,
            question_text: selectedQuestion.text,
            answer: securityAnswer,
          },
        });
        setChallengeEmail(res.email || email.trim().toLowerCase());
        setOtpPurpose(res.purpose || "signup");
        setDevOtpHint(res.dev_otp || null);
        setStep("otp");
      } else {
        const res = await signIn(email, password);
        if (res.requires_security_question) {
          setChallengeEmail(res.email || email.trim().toLowerCase());
          setChallengeQuestionText(
            res.question_text || "Answer your security verification question"
          );
          setStep("security_question");
        } else if (res.requires_otp) {
          setChallengeEmail(res.email || email.trim().toLowerCase());
          setOtpPurpose(res.purpose || "login");
          setDevOtpHint(res.dev_otp || null);
          setStep("otp");
        }
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Authentication failed");
    } finally {
      setSubmitting(false);
    }
  };

  const handleSecurityAnswerSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSubmitting(true);
    try {
      const res = await submitSecurityAnswer(challengeEmail, loginAnswer);
      if (res.requires_otp) {
        setOtpPurpose(res.purpose || "login");
        setDevOtpHint(res.dev_otp || null);
        setStep("otp");
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Verification failed");
    } finally {
      setSubmitting(false);
    }
  };

  const handleOtpSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSubmitting(true);
    try {
      await submitOtp(challengeEmail, otpCode, otpPurpose);
      resetChallengeState();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Invalid OTP code");
    } finally {
      setSubmitting(false);
    }
  };

  const handleResendOtp = async () => {
    setErrorMsg(null);
    setSubmitting(true);
    try {
      const res = await resendOtp(challengeEmail, otpPurpose);
      setDevOtpHint(res.dev_otp || null);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Could not resend OTP");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog
      open={authModalOpen}
      onOpenChange={(open) => {
        if (!open) {
          resetChallengeState();
          closeAuthModal();
        }
      }}
    >
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            {step === "otp" ? (
              <>
                <Mail className="size-5 text-primary" /> Verify 6-Digit OTP
              </>
            ) : step === "security_question" ? (
              <>
                <ShieldCheck className="size-5 text-primary" /> Security Verification
              </>
            ) : authModalMode === "signup" ? (
              <>
                <UserPlus className="size-5 text-primary" /> Create TeamSync Account
              </>
            ) : (
              <>
                <KeyRound className="size-5 text-primary" /> Sign In to TeamSync
              </>
            )}
          </DialogTitle>
          <DialogDescription>
            {step === "otp"
              ? `Enter the 6-digit verification code sent to ${challengeEmail}.`
              : step === "security_question"
                ? `Answer your account verification question for ${challengeEmail}.`
                : authModalMode === "signup"
                  ? "Register with email, set a security question, and verify with OTP�or continue with OAuth."
                  : "Sign in as a team member or administrator with multi-step verification."}
          </DialogDescription>
        </DialogHeader>

        {errorMsg && (
          <div className="rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs text-destructive">
            {errorMsg}
          </div>
        )}

        {step === "form" && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  window.location.href = getOAuthAuthorizeUrl("google");
                }}
              >
                <span className="mr-1.5 font-semibold">G</span> Google
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  window.location.href = getOAuthAuthorizeUrl("google");
                }}
              >
                <span className="mr-1.5 font-semibold">G</span> Google
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  window.location.href = getOAuthAuthorizeUrl("google");
                }}
              >
                <span className="mr-1.5 font-semibold">G</span> Google
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  window.location.href = getOAuthAuthorizeUrl("github");
                }}
              >
                <Github className="mr-1.5 size-4" /> GitHub
              </Button>
            </div>

            <div className="relative text-center text-xs text-muted-foreground">
              <span className="bg-background px-2">or continue with email</span>
            </div>

            <form onSubmit={handleCredentialSubmit} className="space-y-3">
              {authModalMode === "signup" && (
                <>
                  <Input
                    placeholder="Full name"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    required
                  />
                  <Input
                    placeholder="Role / Job title (optional)"
                    value={jobTitle}
                    onChange={(e) => setJobTitle(e.target.value)}
                  />
                </>
              )}

              <Input
                type="email"
                placeholder="Email address"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
              <Input
                type="password"
                placeholder="Password (min 6 characters)"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />

              {authModalMode === "signup" && (
                <div className="space-y-2 rounded-md border border-border p-3">
                  <label className="block text-xs font-medium text-foreground">
                    Security Verification Question
                  </label>
                  <select
                    className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
                    value={questionKey}
                    onChange={(e) => setQuestionKey(e.target.value)}
                  >
                    {SECURITY_QUESTIONS.map((q) => (
                      <option key={q.key} value={q.key}>
                        {q.text}
                      </option>
                    ))}
                  </select>
                  <Input
                    placeholder="Your security answer"
                    value={securityAnswer}
                    onChange={(e) => setSecurityAnswer(e.target.value)}
                    required
                  />
                </div>
              )}

              <Button type="submit" className="w-full" disabled={submitting}>
                {submitting
                  ? "Please wait..."
                  : authModalMode === "signup"
                    ? "Sign Up & Send OTP"
                    : "Sign In"}
              </Button>
            </form>

            <div className="text-center text-xs text-muted-foreground">
              {authModalMode === "signin" ? (
                <>
                  Need an account?{" "}
                  <button
                    type="button"
                    className="font-medium text-primary underline-offset-4 hover:underline"
                    onClick={() => switchMode("signup")}
                  >
                    Sign up
                  </button>
                </>
              ) : (
                <>
                  Already have an account?{" "}
                  <button
                    type="button"
                    className="font-medium text-primary underline-offset-4 hover:underline"
                    onClick={() => switchMode("signin")}
                  >
                    Sign in
                  </button>
                </>
              )}
            </div>
          </div>
        )}

        {step === "security_question" && (
          <form onSubmit={handleSecurityAnswerSubmit} className="space-y-4">
            <p className="rounded-md bg-muted px-3 py-2 text-sm font-medium text-foreground">
              {challengeQuestionText}
            </p>
            <Input
              placeholder="Enter your answer"
              value={loginAnswer}
              onChange={(e) => setLoginAnswer(e.target.value)}
              required
              autoFocus
            />
            <div className="flex gap-2">
              <Button type="button" variant="outline" onClick={resetChallengeState}>
                Back
              </Button>
              <Button type="submit" className="flex-1" disabled={submitting}>
                {submitting ? "Verifying..." : "Verify Answer"}
              </Button>
            </div>
          </form>
        )}

        {step === "otp" && (
          <form onSubmit={handleOtpSubmit} className="space-y-4">
            {devOtpHint && (
              <p className="rounded-md border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-xs text-foreground">
                Dev OTP Code: <strong className="font-mono">{devOtpHint}</strong>
              </p>
            )}
            <Input
              inputMode="numeric"
              maxLength={6}
              placeholder="Enter 6-digit OTP"
              value={otpCode}
              onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
              required
              autoFocus
            />
            <div className="flex items-center justify-between gap-2">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                disabled={submitting}
                onClick={handleResendOtp}
              >
                Resend OTP
              </Button>
              <div className="flex gap-2">
                <Button type="button" variant="outline" onClick={resetChallengeState}>
                  Cancel
                </Button>
                <Button type="submit" disabled={submitting || otpCode.length !== 6}>
                  {submitting ? "Verifying..." : "Verify OTP"}
                </Button>
              </div>
            </div>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
