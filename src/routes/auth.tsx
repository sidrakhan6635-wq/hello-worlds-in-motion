import { useState, type FormEvent } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { HelloLogo } from "@/components/HelloLogo";
import { LegalLinks } from "@/components/LegalLinks";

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

type AuthView = "signin" | "signup";

function formatIdentifierToEmail(raw: string): string {
  const cleaned = raw.trim();
  const digitsOnly = cleaned.replace(/\D/g, "");
  if (!cleaned.includes("@") && digitsOnly.length >= 10) {
    return `${digitsOnly.slice(-10)}@helloapp.in`;
  }
  return cleaned.toLowerCase();
}

function AuthPage() {
  const navigate = useNavigate();
  const [view, setView] = useState<AuthView>("signin");
  const [fullName, setFullName] = useState("");
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const rawInput = identifier.trim();
    if (!rawInput) {
      toast.error("Please enter your Mobile Number or Email.");
      return;
    }
    if (password.length < 6) {
      toast.error("Password must be at least 6 characters.");
      return;
    }

    const mappedEmail = formatIdentifierToEmail(rawInput);
    const digitsOnly = rawInput.replace(/\D/g, "");
    const isPhone = !rawInput.includes("@") && digitsOnly.length >= 10;

    setSubmitting(true);
    try {
      if (view === "signup") {
        const displayName =
          fullName.trim() || (isPhone ? `User ${digitsOnly.slice(-4)}` : rawInput.split("@")[0]);
        const { data, error } = await supabase.auth.signUp({
          email: mappedEmail,
          password,
          options: {
            data: {
              full_name: displayName,
              phone: isPhone ? digitsOnly.slice(-10) : undefined,
            },
          },
        });
        if (error) throw error;

        if (!data.session) {
          const { error: signInErr } = await supabase.auth.signInWithPassword({
            email: mappedEmail,
            password,
          });
          if (signInErr) {
            toast.info("Account created! Please turn off 'Confirm email' in Supabase Auth settings to log in without email.");
            setView("signin");
            return;
          }
        }

        toast.success("Welcome to Hello App!");
        navigate({ to: "/" });
        return;
      }

      const { error } = await supabase.auth.signInWithPassword({
        email: mappedEmail,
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
              {view === "signin" ? "Welcome Back" : "Join Hello App"}
            </h1>
            <p className="text-xs text-muted-foreground mt-1">
              Login with your Mobile Number & Password
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3">
            {view === "signup" && (
              <div className="space-y-1">
                <Label htmlFor="auth-name">Username</Label>
                <Input
                  id="auth-name"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder= "Username"
                  required
                />
              </div>
            )}
            <div className="space-y-1">
              <Label htmlFor="auth-identifier">Mobile Number</Label>
              <Input
                id="auth-identifier"
                type="text"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder= "Mobile Number"
                required
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="auth-password">Password</Label>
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

            <Button
              type="submit"
              disabled={submitting}
              className="w-full h-11 rounded-full bg-hello-gradient font-display text-base font-bold text-primary-foreground shadow-fab"
            >
              {submitting
                ? "Please wait..."
                : view === "signin"
                  ? "Sign In"
                  : "Create Account"}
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
        <LegalLinks />
        <Link to="/" className="text-xs font-semibold text-muted-foreground hover:text-primary">
          Continue browsing feed →
        </Link>
      </div>
    </div>
  );
}
