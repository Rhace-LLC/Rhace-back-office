import { useEffect, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import {
  AlertCircle,
  CheckCircle,
  Eye,
  EyeOff,
  KeyRound,
  Loader2Icon,
} from "lucide-react";
import { parseError } from "@/api-services/utils/parseError";
import { Button } from "@/components/ui/button";
import { acceptInvite, setStaffPassword } from "@/api-services/auth.service";
import { authField, authLabel } from "@/pages/auth/authTokens";

/**
 * Staff invite landing page.
 *
 * Link: /accept-invite?inviteToken=…&resetToken=…
 *  1. Accepts the invite with `inviteToken` (automatically, once).
 *  2. If the link carries a `resetToken`, the staff member sets their own
 *     password right here (POST /auth/staff/set-password/) and goes to login.
 *  3. Older links without a `resetToken` keep the previous behaviour: the
 *     staff member gets temporary login details by email.
 */

type Step = "accepting" | "accept-error" | "set-password" | "done" | "legacy-done";

const MIN_PASSWORD_LENGTH = 8;

export default function AcceptInvite() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const inviteToken = searchParams.get("inviteToken");
  const resetToken = searchParams.get("resetToken");

  const [step, setStep] = useState<Step>("accepting");
  const [acceptError, setAcceptError] = useState("");

  const handleAccept = async () => {
    if (!inviteToken) {
      setAcceptError("Invalid or missing invite token.");
      setStep("accept-error");
      return;
    }

    try {
      setStep("accepting");
      setAcceptError("");
      await acceptInvite(inviteToken);
      setStep(resetToken ? "set-password" : "legacy-done");
    } catch (err: unknown) {
      setAcceptError(
        parseError(err) || "Failed to accept invite. Please try again."
      );
      setStep("accept-error");
    }
  };

  // Guards against React StrictMode's double effect invocation (and any
  // remount) firing the one-time acceptance request twice. The invite token is
  // single-use, so a duplicate call reports it as expired/already accepted.
  const attemptedTokenRef = useRef<string | null>(null);

  useEffect(() => {
    if (!inviteToken) {
      setAcceptError("Invalid or missing invite token.");
      setStep("accept-error");
      return;
    }

    // Already attempted this token (e.g. StrictMode's second effect run).
    if (attemptedTokenRef.current === inviteToken) return;

    attemptedTokenRef.current = inviteToken;
    handleAccept();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inviteToken]);

  return (
    <div className="flex min-h-screen w-full items-center justify-center bg-page px-4 py-10">
      <div className="flex min-h-[60vh] w-full max-w-xl flex-col items-center justify-center space-y-6 rounded-md border border-line bg-surface p-8 text-center shadow-md sm:p-10">
        {step === "accepting" && (
          <div className="flex flex-col items-center gap-3">
            <Loader2Icon className="h-8 w-8 animate-spin text-brand" />
            <p className="text-sm font-medium text-ink-muted">
              Accepting your invite...
            </p>
          </div>
        )}

        {step === "accept-error" && (
          <div className="flex flex-col items-center gap-3">
            <AlertCircle className="h-10 w-10 text-danger" />
            <p className="font-medium text-ink-secondary">{acceptError}</p>
            <Button variant="outline" onClick={handleAccept}>
              Retry
            </Button>
            {/* The invite token is single-use: someone who accepted and then
                refreshed before setting a password can still use the reset
                token. The server validates it either way. */}
            {resetToken && (
              <button
                type="button"
                onClick={() => setStep("set-password")}
                className="text-sm font-medium text-brand transition-colors hover:text-brand-hover"
              >
                Already accepted? Set your password
              </button>
            )}
          </div>
        )}

        {step === "set-password" && resetToken && (
          <SetPasswordForm
            passwordToken={resetToken}
            onDone={() => setStep("done")}
          />
        )}

        {step === "done" && (
          <div className="flex flex-col items-center gap-3">
            <CheckCircle className="h-10 w-10 text-success" />
            <p className="font-medium text-ink-secondary">
              You're all set! Your password has been saved.
            </p>
            <p className="max-w-md text-sm leading-5 text-ink-muted">
              Log in with your email and the password you just created.
            </p>
            <div className="mt-5">
              <Button
                onClick={() => navigate("/login", { replace: true })}
                className="h-10 px-8"
              >
                Proceed to Login
              </Button>
            </div>
          </div>
        )}

        {step === "legacy-done" && (
          <div className="flex flex-col items-center gap-3">
            <CheckCircle className="h-10 w-10 text-success" />
            <p className="font-medium text-ink-secondary">
              Invite accepted successfully! You may now log in.
            </p>
            <p className="max-w-md text-sm leading-5 text-ink-muted">
              Shortly, you will receive an email containing your temporary login
              credentials. Please make sure to change your password after you
              log in.
            </p>
            <div className="mt-5">
              <Button
                onClick={() => navigate("/login", { replace: true })}
                className="h-10 px-8"
              >
                Proceed to Login
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Set password ─────────────────────────────────────────────────────────

interface SetPasswordFormProps {
  passwordToken: string;
  onDone: () => void;
}

function SetPasswordForm({ passwordToken, onDone }: SetPasswordFormProps) {
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [errors, setErrors] = useState<{ password?: string; confirm?: string }>(
    {}
  );
  const [submitError, setSubmitError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const validate = () => {
    const next: typeof errors = {};
    if (!password) next.password = "Password is required";
    else if (password.length < MIN_PASSWORD_LENGTH)
      next.password = `Use at least ${MIN_PASSWORD_LENGTH} characters`;
    if (!confirm) next.confirm = "Confirm your password";
    else if (password !== confirm) next.confirm = "Passwords do not match";
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    try {
      setSubmitting(true);
      setSubmitError("");
      await setStaffPassword({
        password_token: passwordToken,
        new_password: password,
        confirm_password: confirm,
      });
      toast.success("Password set successfully");
      onDone();
    } catch (err: unknown) {
      setSubmitError(
        parseError(err) ||
          "Couldn't set your password. The link may have expired. Ask your manager to resend the invite."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="w-full max-w-sm space-y-5 text-left">
      <div className="flex flex-col items-center gap-3 text-center">
        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-success-soft">
          <KeyRound className="h-6 w-6 text-success" />
        </div>
        <div>
          <p className="text-lg font-semibold text-ink">Invite accepted</p>
          <p className="mt-1 text-sm leading-5 text-ink-muted">
            Create a password to finish setting up your account.
          </p>
        </div>
      </div>

      <PasswordField
        id="new_password"
        label="New Password"
        placeholder="Enter a password"
        value={password}
        onChange={setPassword}
        shown={showPassword}
        onToggle={() => setShowPassword((s) => !s)}
        error={errors.password}
        autoComplete="new-password"
      />

      <PasswordField
        id="confirm_password"
        label="Confirm Password"
        placeholder="Re-enter password"
        value={confirm}
        onChange={setConfirm}
        shown={showConfirm}
        onToggle={() => setShowConfirm((s) => !s)}
        error={errors.confirm}
        autoComplete="new-password"
      />

      {submitError && (
        <div className="rounded-md border border-danger-line bg-danger-soft p-3 text-sm text-danger">
          {submitError}
        </div>
      )}

      <Button type="submit" disabled={submitting} className="h-11 w-full">
        {submitting && <Loader2Icon className="h-4 w-4 animate-spin" />}
        {submitting ? "Saving..." : "Set Password"}
      </Button>
    </form>
  );
}

interface PasswordFieldProps {
  id: string;
  label: string;
  placeholder: string;
  value: string;
  onChange: (value: string) => void;
  shown: boolean;
  onToggle: () => void;
  error?: string;
  autoComplete?: string;
}

function PasswordField({
  id,
  label,
  placeholder,
  value,
  onChange,
  shown,
  onToggle,
  error,
  autoComplete,
}: PasswordFieldProps) {
  return (
    <div>
      <label htmlFor={id} className={authLabel}>
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          name={id}
          type={shown ? "text" : "password"}
          placeholder={placeholder}
          autoComplete={autoComplete}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className={`${authField} pr-11`}
        />
        <button
          type="button"
          aria-label={shown ? "Hide password" : "Show password"}
          onClick={onToggle}
          className="absolute inset-y-0 right-0 flex w-11 items-center justify-center text-ink-subtle transition-colors hover:text-ink"
        >
          {shown ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
        </button>
      </div>
      {error && <small className="mt-1 block text-xs text-danger">{error}</small>}
    </div>
  );
}
