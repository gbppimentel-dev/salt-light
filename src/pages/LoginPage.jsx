import Brand from "@/components/layout/Brand";
import LoadingScreen from "@/components/layout/LoadingScreen";
import LandingScene from "@/components/landing/LandingScene";
import LandingInteractions from "@/components/landing/LandingInteractions";
import DailyMessage from "@/components/landing/DailyMessage";
import useDailyMessage from "@/hooks/useDailyMessage";
import useCoverScreen from "@/hooks/useCoverScreen";
import { useAuth } from "@/lib/AuthContext";
import { afterNextPaint, waitForLandingAssets } from "@/lib/landing-startup";
import { useReducedMotion } from "framer-motion";
import { LoaderCircle, ShieldCheck } from "lucide-react";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import "@/styles/landing.css";
import "@/styles/cover-login.css";

function GoogleIcon() {
  return (
    <svg className="google-glyph" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M21.35 12.27c0-.79-.07-1.55-.2-2.27H12v4.3h5.23a4.47 4.47 0 0 1-1.94 2.94v2.78h3.15c1.84-1.69 2.91-4.18 2.91-7.75Z"
      />
      <path
        fill="#34A853"
        d="M12 21.75c2.62 0 4.82-.87 6.43-2.36l-3.15-2.78c-.87.59-1.99.94-3.28.94-2.52 0-4.66-1.7-5.42-3.99H3.32v2.87A9.72 9.72 0 0 0 12 21.75Z"
      />
      <path
        fill="#FBBC05"
        d="M6.58 13.56A5.85 5.85 0 0 1 6.28 12c0-.54.1-1.06.3-1.56V7.57H3.32A9.72 9.72 0 0 0 2.25 12c0 1.57.38 3.06 1.07 4.43l3.26-2.87Z"
      />
      <path
        fill="#EA4335"
        d="M12 6.45c1.43 0 2.72.49 3.73 1.45l2.8-2.8C16.82 3.51 14.62 2.25 12 2.25a9.72 9.72 0 0 0-8.68 5.32l3.26 2.87C7.34 8.15 9.48 6.45 12 6.45Z"
      />
    </svg>
  );
}

export default function LoginPage() {
  useCoverScreen();
  const { signInWithGoogle, user, loading } = useAuth();
  const navigate = useNavigate();
  const reducedMotion = useReducedMotion();
  const loaderRef = useRef(null);
  const [assetsReady, setAssetsReady] = useState(false);
  const [showLoader, setShowLoader] = useState(true);
  const [entered, setEntered] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const finishEntrance = useCallback(() => setEntered(true), []);
  const ready = assetsReady && !loading && !user;
  const { today, message } = useDailyMessage();
  const dateLabel = today.toLocaleDateString("en", {
    weekday: "long",
    month: "long",
    day: "numeric",
  });

  useEffect(() => {
    document.title = "Salt & Light · Rooted in faith. Made to shine.";
    if (!loading && user) navigate("/", { replace: true });
  }, [loading, user, navigate]);

  useLayoutEffect(() => {
    document.documentElement.classList.add("login-viewport");
    return () => {
      document.documentElement.classList.remove("login-viewport");
    };
  }, []);

  useEffect(() => {
    return waitForLandingAssets({
      fonts: document.fonts,
      image: loaderRef.current?.querySelector("img"),
      view: window,
      minimumDuration: reducedMotion ? 0 : 650,
      onReady: () => setAssetsReady(true),
    });
  }, [reducedMotion]);

  useLayoutEffect(() => {
    if (!ready) return;
    return afterNextPaint(window, () => setShowLoader(false));
  }, [ready]);

  async function signIn() {
    if (submitting || loading) return;
    setSubmitting(true);
    setError("");
    try {
      const { error } = await signInWithGoogle();
      if (error) throw error;
    } catch (error) {
      setError(error.message || "We couldn’t open Google. Please try again.");
      setSubmitting(false);
    }
  }

  return (
    <>
      {!entered && (
        <LoadingScreen containerRef={loaderRef} exiting={!showLoader} onExited={finishEntrance} />
      )}
      <main
        className="landing-page"
        data-ready={ready}
        aria-busy={!entered}
        aria-hidden={!entered || undefined}
        inert={entered ? undefined : ""}
      >
        <div className="landing-main">
          <section className="landing-story" aria-labelledby="landing-heading">
            <div className="landing-header-light" aria-hidden="true" />
            <div className="landing-brand landing-reveal">
              <Brand light />
            </div>
            <div className="landing-headline landing-reveal">
              <p className="landing-kicker">
                <span /> A LITTLE MORE FAITH, EVERY DAY
              </p>
              <h1 id="landing-heading">
                <span>Rooted in faith.</span>
                <em>
                  Made to shine.
                  <span className="landing-title-stroke" aria-hidden="true">
                    <svg viewBox="0 0 400 24" preserveAspectRatio="none" focusable="false">
                      <path d="M3 15C116 5 265 4 397 13c-135-4-278-1-394 6Z" fill="currentColor" />
                    </svg>
                  </span>
                </em>
              </h1>
            </div>
            <LandingScene />
          </section>
          <section className="landing-welcome" aria-labelledby="welcome-heading">
            <div className="landing-welcome-header landing-reveal">
              <time className="landing-welcome-date" dateTime={today.toISOString()}>
                {dateLabel}
              </time>
              <DailyMessage message={message} reducedMotion={reducedMotion} />
            </div>
            <div className="landing-contours" aria-hidden="true" />
            <div className="landing-card landing-reveal" data-has-error={Boolean(error)}>
              <p className="landing-kicker">A NEW DAY. A NEW BEGINNING.</p>
              <h2 id="welcome-heading">
                Welcome to <br />
                <em>your daily walk.</em>
              </h2>
              <p className="landing-card-note">Come as you are. Grow from here.</p>
              <DailyMessage
                message={message}
                reducedMotion={reducedMotion}
                className="landing-daily-quote-mobile"
              />
              {error && (
                <p className="landing-error" role="alert">
                  {error}
                </p>
              )}
              <p className="landing-signin-note">
                <ShieldCheck size={13} />
                <span>Secure Sign In.</span>
              </p>
              <div className="landing-card-action">
                <button
                  type="button"
                  onClick={signIn}
                  disabled={submitting || loading || !ready}
                  className="landing-google"
                  aria-busy={submitting || loading}
                >
                  <span className="landing-google-circle" aria-hidden="true" />
                  <span className="landing-google-icon" aria-hidden="true">
                    {submitting || loading ? (
                      <LoaderCircle className="landing-button-spinner" size={19} />
                    ) : (
                      <GoogleIcon />
                    )}
                  </span>
                  <span className="landing-google-label">
                    {submitting
                      ? "Opening Google…"
                      : loading
                        ? "Getting ready…"
                        : "Continue with Google"}
                  </span>
                </button>
              </div>
            </div>
          </section>
        </div>
        <footer className="landing-footer">
          <svg
            className="landing-footer-waves"
            viewBox="0 0 1440 100"
            preserveAspectRatio="none"
            fill="none"
            aria-hidden="true"
            focusable="false"
          >
            <path
              d="M0 61C180 6 296 95 520 61S810 9 995 41s320 25 445-3v62H0Z"
              fill="#3c654f"
              opacity=".24"
            />
            <path
              d="M0 82c230-38 330-10 520-16 235-8 320-41 517-17 165 20 267 25 403 6v45H0Z"
              fill="#234c3b"
              opacity=".55"
            />
            <path
              d="M0 30c190-35 324 45 550 15s359-20 515-3 277 20 375-16"
              stroke="#dec18b"
              strokeOpacity=".12"
              vectorEffect="non-scaling-stroke"
            />
          </svg>
          <p className="landing-credit landing-reveal">
            © {new Date().getFullYear()} LifeCity Church of Christ <span>·</span> Salt & Light
          </p>
          <blockquote className="landing-reveal">
            <p>“So whether you eat or drink or whatever you do, do it all for the glory of God.”</p>
            <cite>1 CORINTHIANS 10:31</cite>
          </blockquote>
        </footer>
      </main>
      {entered && <LandingInteractions reducedMotion={Boolean(reducedMotion)} />}
    </>
  );
}
