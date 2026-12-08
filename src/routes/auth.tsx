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
  const [phone, setPhone] = useState("");
  const [otp, setOtp] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [loading, setLoading] = useState(false);

  // 1. Mobile OTP भेजने का कोड
  const handleSendOtp = async (e: FormEvent) => {
    e.preventDefault();
    const cleaned = phone.replace(/\D/g, "");
    if (cleaned.length !== 10) {
      toast.error("कृपया सही 10 अंकों का मोबाइल नंबर डालें");
      return;
    }

    setLoading(true);
    const { error } = await supabase.auth.signInWithOtp({
      phone: `+91${cleaned}`,
    });
    setLoading(false);

    if (error) {
      toast.error(error.message);
    } else {
      setOtpSent(true);
      toast.success("आपके नंबर पर OTP भेज दिया गया है!");
    }
  };

  // 2. OTP वेरिफाई करने का कोड
  const handleVerifyOtp = async (e: FormEvent) => {
    e.preventDefault();
    const cleaned = phone.replace(/\D/g, "");
    setLoading(true);

    const { error } = await supabase.auth.verifyOtp({
      phone: `+91${cleaned}`,
      token: otp,
      type: "sms",
    });
    setLoading(false);

    if (error) {
      toast.error("गलत OTP, कृपया दोबारा जांचें");
    } else {
      toast.success("लॉगिन सफल!");
      navigate({ to: "/" });
    }
  };

  // 3. Google (Gmail) से लॉगिन करने का कोड
  const handleGoogleLogin = async () => {
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: window.location.origin,
      },
    });
    if (error) {
      toast.error(error.message);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center p-4 bg-gray-50">
      <div className="w-full max-w-md space-y-6 rounded-xl bg-white p-6 shadow-md">
        <h2 className="text-center text-2xl font-bold">Hello App - लॉगिन</h2>

        {!otpSent ? (
          <form onSubmit={handleSendOtp} className="space-y-4">
            <input
              type="tel"
              placeholder="10 अंकों का मोबाइल नंबर"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full rounded-lg border p-3"
              required
            />
            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-lg bg-blue-600 p-3 text-white font-semibold"
            >
              {loading ? "भेजा जा रहा है..." : "Get OTP"}
            </button>
          </form>
        ) : (
          <form onSubmit={handleVerifyOtp} className="space-y-4">
            <input
              type="text"
              placeholder="6 अंकों का OTP डालें"
              value={otp}
              onChange={(e) => setOtp(e.target.value)}
              className="w-full rounded-lg border p-3"
              required
            />
            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-lg bg-green-600 p-3 text-white font-semibold"
            >
              {loading ? "जांच हो रही है..." : "Verify OTP"}
            </button>
          </form>
        )}

        <div className="relative flex py-2 items-center">
          <div className="flex-grow border-t border-gray-300"></div>
          <span className="flex-shrink mx-4 text-gray-400">या</span>
          <div className="flex-grow border-t border-gray-300"></div>
        </div>

        <button
          onClick={handleGoogleLogin}
          type="button"
          className="w-full rounded-lg border border-gray-300 bg-white p-3 font-semibold text-gray-700 hover:bg-gray-50"
        >
          Continue with Google
        </button>
      </div>
    </div>
  );
}
