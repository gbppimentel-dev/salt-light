import { ArrowLeft, Compass } from "lucide-react";
import { Link } from "react-router-dom";

export default function PageNotFound() {
  return (
    <main className="min-h-screen grid place-items-center p-6">
      <div className="max-w-sm text-center space-y-5">
        <Compass size={42} strokeWidth={1.2} className="text-primary mx-auto" />
        <p className="eyebrow">A SMALL DETOUR · 404</p>
        <h1 className="font-display text-3xl font-semibold tracking-tight">
          Let’s find our way back.
        </h1>
        <p className="text-sm leading-7 text-muted-foreground">
          This path doesn’t lead anywhere. Your next faithful step is still waiting for you.
        </p>
        <Link to="/" className="primary-link">
          <ArrowLeft size={14} /> Back to today
        </Link>
      </div>
    </main>
  );
}
