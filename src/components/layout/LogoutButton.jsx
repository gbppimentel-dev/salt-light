import { LoaderCircle, LogOut } from "lucide-react";
import { useRef, useState } from "react";
import { toast } from "sonner";

export default function LogoutButton({ onSignOut, preview = false }) {
  const lock = useRef(false);
  const [pending, setPending] = useState(false);
  const label = preview ? "Exit Preview" : "Log Out";

  async function leave() {
    if (lock.current) return;
    lock.current = true;
    setPending(true);
    try {
      await onSignOut();
    } catch (error) {
      toast.error(error.message || "Could not log out. Please try again.");
    } finally {
      lock.current = false;
      setPending(false);
    }
  }

  return (
    <span className="logout-slot">
      <button
        type="button"
        className="logout-button"
        onClick={leave}
        disabled={pending}
        aria-busy={pending}
        aria-label={pending ? "Logging out" : label}
      >
        <span className="logout-icon" aria-hidden="true">
          {pending ? <LoaderCircle className="animate-spin" size={18} /> : <LogOut size={18} />}
        </span>
        <span className="logout-label" aria-hidden="true">
          {pending ? "Leaving…" : label}
        </span>
      </button>
    </span>
  );
}
