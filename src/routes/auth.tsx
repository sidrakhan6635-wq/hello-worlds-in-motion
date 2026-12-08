import { useState, type FormEvent } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [{ title: "Sign In – Hello App" }],
  }),
  component: AuthPage,
});

function AuthPage() {
  const navigate = useNavigate();
  const [isSignUp, setIsSignUp] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLoading(true);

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
            {isSignUp ? "नया अकाउंट बनाएं" : "अपने अकाउंट में लॉगिन करें"}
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
          <input
            type="password"
            placeholder="पासवर्ड (कम से कम 6 अक्षर)"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full rounded-xl border border-gray-300 p-3.5"
            minLength={6}
            required
          />
          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-blue-600 p-3.5 font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
          >
            {loading
              ? "कृपया प्रतीक्षा करें..."
              : isSignUp
              ? "अकाउंट बनाएं (Sign Up)"
              : "लॉगिन करें (Sign In)"}
          </button>
        </form>

        <p className="text-center text-sm text-gray-600">
          {isSignUp ? "पहले से अकाउंट है?" : "नया अकाउंट बनाना चाहते हैं?"}{" "}
          <button
            type="button"
            onClick={() => setIsSignUp(!isSignUp)}
            className="font-semibold text-blue-600 underline"
          >
            {isSignUp ? "लॉगिन करें" : "यहाँ क्लिक करें"}
          </button>
        </p>
      </div>
    </div>
  );
}
