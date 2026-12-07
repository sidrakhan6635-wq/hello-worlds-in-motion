import { useState, type FormEvent } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { LovableMark } from "@lovable.dev/cloud-auth-js/react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable/index";
import { HelloLogo } from "@/components/HelloLogo";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Sign In — Hello App" },
      { name: "description", content: "Sign in or create your Hello App account." },
      { property: "og:title", content: "Sign In — Hello App" },
      { property: "og:description", content: "Sign in or create your Hello App account." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AuthPage,
});

type AuthView = "signin" | "signup" | "forgot";

function AuthPage() {
  const navigate = useNavigate();
  const [view, setView] = useState<AuthView>("signin");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [checkEmailNotice, setCheckEmailNotice] = useState<string | null>(null);

  const handleOAuth = async (provider: "google" | "lovable") => {
    setSubmitting(true);
    try {
      const result = await lovable.auth.signInWithOAuth(provider, {
        redirect_uri: window.location.origin,
      });
      if (result.error) {
        toast.error(result.error.message || "Sign-in failed.");
        return;
      }
      if (result.redirected) return;
      navigate({ to: "/" });
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const cleanEmail = email.trim();
    if (!cleanEmail) {
      toast.error("Please enter your email.");
      return;
    }
    setSubmitting(true);
    setCheckEmailNotice(null);
    try {
      if (view === "forgot") {
        const { error } = await supabase.auth.resetPasswordForEmail(cleanEmail, {
          redirectTo: `${window.location.origin}/reset-password`,
        });
        if (error) throw error;
        setCheckEmailNotice("Password reset link sent! Check your email inbox.");
        return;
      }
      if (password.length < 6) {
        throw new Error("Password must be at least 6 characters.");
      }
      if (view === "signup") {
        const { data, error } = await supabase.auth.signUp({
          email: cleanEmail,
          password,
          options: {
            emailRedirectTo: window.location.origin,
            data: { full_name: fullName.trim() || cleanEmail.split("@")[0] },
          },
        });
        if (error) throw error;
        if (!data.session) {
          setCheckEmailNotice("Account created! Please check your email to confirm before signing in.");
          return;
        }
        toast.success("Welcome to Hello App!");
        navigate({ to: "/" });
        return;
      }

      const { error } = await supabase.auth.signInWithPassword({
        email: cleanEmail,
        password,
      });
      if (error) throw error;
      toast.success("Welcome back to Hello App!");
      navigate({ to: "/" });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Authentication failed.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col justify-between px-5 py-8 bg-background">
      <div className="space-y-6">
        <div className="flex flex-col items-center text-center pt-4">
          <HelloLogo size="lg" showSubtitle />
        </div>

        <div className="rounded-3xl border border-border bg-card p-5 shadow-feed-card space-y-4">
          <div className="text-center">
            <h1 className="font-display text-xl font-extrabold text-foreground">
              {view === "signin"
                ? "Welcome Back"
                : view === "signup"
                  ? "Join Hello App"
                  : "Reset Password"}
            </h1>
            <p className="text-xs text-muted-foreground mt-1">
              {view === "forgot"
                ? "Enter your email to get a reset link"
                : "Share shayari, photos, and chat with friends"}
            </p>
          </div>

          {checkEmailNotice && (
            <div className="rounded-xl bg-brand-soft p-3 text-xs font-medium text-primary text-center">
              {checkEmailNotice}
            </div>
          )}

          {view !== "forgot" && (
            <div className="space-y-2.5">
              <Button
                type="button"
                variant="outline"
                disabled={submitting}
                onClick={() => handleOAuth("google")}
                className="w-full h-11 rounded-full bg-[#FFFFFF] border-[#747775] text-[#1F1F1F] hover:bg-[#F8F9FA] hover:text-[#1F1F1F] px-3 gap-2.5 text-[14px] leading-5 font-medium"
                style={{ fontFamily: '"Google Sans", var(--font-sans)' }}
              >
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" className="h-[18px] w-[18px]" aria-hidden="true">
                  <path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z" />
                  <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z" />
                  <path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z" />
                  <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z" />
                </svg>
                Continue with Google
              </Button>

              <Button
                type="button"
                variant="outline"
                disabled={submitting}
                onClick={() => handleOAuth("lovable")}
                className="w-full h-11 rounded-full gap-2.5 text-[14px] leading-5 font-medium"
              >
                <LovableMark className="h-[18px] w-[18px]" />
                Continue with Lovable
              </Button>

              <div className="relative py-1">
                <div className="absolute inset-0 flex items-center">
                  <span className="w-full border-t border-border" />
                </div>
                <div className="relative flex justify-center text-xs">
                  <span className="bg-card px-2 text-muted-foreground">or with email</span>
                </div>
              </div>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3">
            {view === "signup" && (
              <div className="space-y-1">
                <Label htmlFor="auth-name">Full Name</Label>
                <Input
                  id="auth-name"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="e.g. Aarav Singh"
                  required
                />
              </div>
            )}
            <div className="space-y-1">
              <Label htmlFor="auth-email">Email</Label>
              <Input
                id="auth-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                required
              />
            </div>
            {view !== "forgot" && (
              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <Label htmlFor="auth-password">Password</Label>
                  {view === "signin" && (
                    <button
                      type="button"
                      onClick={() => setView("forgot")}
                      className="text-xs font-semibold text-primary"
                    >
                      Forgot password?
                    </button>
                  )}
                </div>
                <Input
                  id="auth-password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  minLength={6}
                  required
                />
              </div>
            )}

            <Button
              type="submit"
              disabled={submitting}
              className="w-full h-11 rounded-full bg-hello-gradient font-display text-base font-bold text-primary-foreground shadow-fab"
            >
              {submitting
                ? "Please wait..."
                : view === "signin"
                  ? "Sign In"
                  : view === "signup"
                    ? "Create Account"
                    : "Send Reset Link"}
            </Button>
          </form>

          <div className="text-center text-xs text-muted-foreground pt-1">
            {view === "signin" ? (
              <>
                New to Hello App?{" "}
                <button type="button" onClick={() => setView("signup")} className="font-bold text-primary">
                  Sign Up
                </button>
              </>
            ) : (
              <>
                Already have an account?{" "}
                <button type="button" onClick={() => setView("signin")} className="font-bold text-primary">
                  Sign In
                </button>
              </>
            )}
          </div>
        </div>
      </div>

      <div className="text-center pt-6">
        <Link to="/" className="text-xs font-semibold text-muted-foreground hover:text-primary">
          Continue browsing feed →
        </Link>
      </div>
    </div>
  );
}