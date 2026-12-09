import { useState, type FormEvent } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Sign In – Hello App" },
      { name: "description", content: "Sign in, create an account, or reset your Hello App password." },
      { property: "og:title", content: "Sign In – Hello App" },
      { property: "og:description", content: "Access your Hello App account or request a password reset email." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AuthPage,
});

function AuthPage() {
  const navigate = useNavigate();
  const [isSignUp, setIsSignUp] = useState(false);
  const [isForgotPassword, setIsForgotPassword] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLoading(true);

    if (isForgotPassword) {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/reset-password`,
      });
      setLoading(false);
      if (error) {
        toast.error(error.message);
      } else {
        toast.success("Password reset link sent. Please check your email.");
      }
      return;
    }

    if (isSignUp) {
      const { error } = await supabase.auth.signUp({ email, password });
      setLoading(false);
      if (error) {
        toast.error(error.message);
      } else {
        toast.success("अकाउंट बन गया! अब लॉगिन करें।");
        setIsSignUp(false);
      }
    } else {
      const { error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });
      setLoading(false);
      if (error) {
        toast.error("ईमेल या पासवर्ड गलत है, कृपया जांचें");
      } else {
        toast.success("लॉगिन सफल!");
        navigate({ to: "/" });
      }
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100 p-4">
      <div className="w-full max-w-md space-y-6 rounded-2xl bg-white p-8 shadow-lg">
        <div className="text-center space-y-1">
          <h1 className="text-3xl font-bold text-gray-900">Hello App</h1>
          <p className="text-sm text-gray-500">
            {isForgotPassword
              ? "Enter your email to receive a password reset link"
              : isSignUp
                ? "नया अकाउंट बनाएं"
                : "अपने अकाउंट में लॉगिन करें"}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <input
            type="email"
            placeholder="अपना ईमेल (Gmail) डालें"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full rounded-xl border border-gray-300 p-3.5"
            required
          />
          {!isForgotPassword && (
            <input
              type="password"
              placeholder="पासवर्ड (कम से कम 6 अक्षर)"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-xl border border-gray-300 p-3.5"
              minLength={6}
              required
            />
          )}
          {!isSignUp && !isForgotPassword && (
            <div className="text-right">
              <button
                type="button"
                onClick={() => setIsForgotPassword(true)}
                className="text-sm font-semibold text-blue-600 underline"
              >
                Forgot Password?
              </button>
            </div>
          )}
          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-blue-600 p-3.5 font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
          >
            {loading
              ? "कृपया प्रतीक्षा करें..."
              : isForgotPassword
                ? "Send Reset Link"
                : isSignUp
                  ? "अकाउंट बनाएं (Sign Up)"
                  : "लॉगिन करें (Sign In)"}
          </button>
        </form>

        <p className="text-center text-sm text-gray-600">
          {isForgotPassword
            ? "Remembered your password?"
            : isSignUp
              ? "पहले से अकाउंट है?"
              : "नया अकाउंट बनाना चाहते हैं?"}{" "}
          <button
            type="button"
            onClick={() => {
              if (isForgotPassword) {
                setIsForgotPassword(false);
                setIsSignUp(false);
              } else {
                setIsSignUp(!isSignUp);
              }
            }}
            className="font-semibold text-blue-600 underline"
          >
            {isForgotPassword ? "Back to Sign In" : isSignUp ? "लॉगिन करें" : "यहाँ क्लिक करें"}
          </button>
        </p>
      </div>
    </div>
  );
}
