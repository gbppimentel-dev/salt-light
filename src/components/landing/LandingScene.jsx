import { useEffect, useId, useRef } from "react";
import MeadowPlant from "@/components/landing/MeadowPlant";

const terrain = [
  {
    name: "far",
    path: "M-80 228C80 210 180 230 295 192S440 145 570 188 750 158 860 172s170 40 220 24v194H-80Z",
    fill: "#718b69",
  },
  {
    name: "middle",
    path: "M-80 280C80 217 180 235 300 260S470 270 580 234s240-32 500 48v108H-80Z",
    fill: "#3b6850",
  },
  {
    name: "front",
    path: "M-80 333C100 277 240 328 400 302s230-30 420 9 190-8 260 7v72H-80Z",
    fill: "#244f3d",
  },
  {
    name: "near",
    path: "M-80 354C110 320 270 356 470 340s310-10 610 16v34H-80Z",
    fill: "#163c30",
  },
];

const particles = [
  [14, 82, 11, -28, 7, -1],
  [25, 69, -9, -35, 9, -5],
  [36, 91, 16, -31, 8, -3],
  [49, 76, -12, -42, 10, -7],
  [62, 88, 14, -32, 8, -4],
  [74, 64, -8, -28, 9, -2],
  [84, 84, 12, -38, 7, -6],
  [93, 73, -14, -30, 10, -8],
];

export default function LandingScene({ period = "day", skyHeight }) {
  const id = useId().replaceAll(":", "");
  const root = useRef(null);
  const night = period === "night";
  const evening = period === "evening";
  const nightTerrain = ["#405a50", "#294d41", "#1c3e34", "#142f28"];

  useEffect(() => {
    const scene = root.current;
    function visibilityChanged() {
      scene.dataset.paused = String(document.hidden);
    }
    visibilityChanged();
    document.addEventListener("visibilitychange", visibilityChanged);
    return () => document.removeEventListener("visibilitychange", visibilityChanged);
  }, []);

  return (
    <div
      className="landing-scene"
      data-period={period}
      style={skyHeight == null ? undefined : { "--day-sky-height": `${skyHeight}%` }}
      ref={root}
      aria-hidden="true"
    >
      <svg className="scene-sky" viewBox="0 0 200 200" fill="none" focusable="false">
        <defs>
          <radialGradient id={`${id}-glow`}>
            <stop stopColor="#ebce89" stopOpacity=".17" />
            <stop offset="1" stopColor="#ebce89" stopOpacity="0" />
          </radialGradient>
          {night && (
            <mask id={`${id}-moon`}>
              <rect width="200" height="200" fill="white" />
              <circle cx="126" cy="74" r="57" fill="black" />
            </mask>
          )}
        </defs>
        <circle cx="100" cy="100" r="100" fill={`url(#${id}-glow)`} />
        <g className="scene-sun">
          <circle
            cx="100"
            cy="100"
            r="64"
            fill={night ? "#d9dfbd" : evening ? "#e3b884" : "#e5c47d"}
            mask={night ? `url(#${id}-moon)` : undefined}
          />
          <circle
            className="scene-orbit"
            cx="100"
            cy="100"
            r="83"
            stroke="#e5c47d"
            strokeOpacity=".24"
            strokeDasharray="1.5 11"
          />
          <circle cx="100" cy="100" r="97" stroke="#e5c47d" strokeOpacity=".1" />
        </g>
      </svg>

      {terrain.map((layer, index) => (
        <svg
          key={layer.name}
          className={`scene-terrain scene-terrain-${layer.name}`}
          viewBox="0 0 1000 360"
          preserveAspectRatio="none"
          focusable="false"
        >
          {index === 0 && (
            <defs>
              <linearGradient id={`${id}-hill`} x1="0" y1="0" x2="0" y2="1">
                <stop stopColor={night ? "#516b5c" : evening ? "#9b9c76" : "#8fa37d"} />
                <stop offset="1" stopColor={night ? "#29473b" : "#456b50"} />
              </linearGradient>
            </defs>
          )}
          <path
            d={layer.path}
            fill={index === 0 ? `url(#${id}-hill)` : night ? nightTerrain[index] : layer.fill}
          />
        </svg>
      ))}

      <svg
        className="scene-path"
        viewBox="0 0 1000 360"
        preserveAspectRatio="none"
        focusable="false"
      >
        <defs>
          <linearGradient id={`${id}-path`} x1="0" y1="0" x2="0" y2="1">
            <stop stopColor="#d6c38e" stopOpacity=".16" />
            <stop offset="1" stopColor="#ead59a" stopOpacity=".62" />
          </linearGradient>
        </defs>
        <path
          d="M610 218c-92 39-118 66-54 89 59 22 70 44-14 83H412c139-40 156-62 104-84-67-29-37-52 94-88Z"
          fill={`url(#${id}-path)`}
        />
      </svg>

      <svg
        className="scene-meadow"
        viewBox="0 0 1000 360"
        preserveAspectRatio="none"
        fill="none"
        focusable="false"
      >
        <path
          d="M-50 278c170-35 278 38 452 2s362-5 648 22M-50 306c194-32 306 30 500 1s367-7 600 21"
          stroke="#b7c393"
          strokeOpacity=".12"
          strokeWidth="1.2"
          vectorEffect="non-scaling-stroke"
        />
      </svg>

      <svg className="scene-birds" viewBox="0 0 120 40" fill="none" focusable="false">
        <g stroke="#d2c791" strokeWidth="2" strokeLinecap="round">
          <g transform="translate(28 25)">
            <path className="scene-wing scene-wing-left" d="M0 0Q-7-8-14-3" />
            <path className="scene-wing scene-wing-right" d="M0 0Q7-8 14-3" />
          </g>
          <g transform="translate(86 12) scale(.72)" style={{ "--wing-delay": "-0.65s" }}>
            <path className="scene-wing scene-wing-left" d="M0 0Q-7-8-14-3" />
            <path className="scene-wing scene-wing-right" d="M0 0Q7-8 14-3" />
          </g>
        </g>
      </svg>

      <MeadowPlant className="scene-plant-left" />
      <MeadowPlant className="scene-plant-right" mirrored />

      <div className="scene-fireflies">
        {particles.map(([left, top, x, y, duration, delay], index) => (
          <i
            key={index}
            style={{
              left: `${left}%`,
              top: `${top}%`,
              "--drift-x": `${x}px`,
              "--drift-y": `${y}px`,
              "--float-duration": `${duration}s`,
              "--float-delay": `${delay}s`,
            }}
          />
        ))}
      </div>
    </div>
  );
}
