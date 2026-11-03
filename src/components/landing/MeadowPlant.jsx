export default function MeadowPlant({ className = "", mirrored = false }) {
  return (
    <svg
      className={`scene-plant ${className}`.trim()}
      viewBox="0 0 120 180"
      fill="none"
      focusable="false"
    >
      <g transform={mirrored ? "translate(120 0) scale(-1 1)" : undefined} opacity=".84">
        <path
          d="M60 194c-3-42-6-69 3-98s16-57 29-79M43 194c0-20-5-32-15-42m43 42c3-20 12-32 25-40"
          stroke="#a5b38a"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
        <g className="scene-leaf scene-leaf-left">
          <path d="M58 144c-23 1-40-16-41-37 23 2 40 18 41 37Z" fill="#789267" />
          <path d="M57 143q-19-18-34-28" stroke="#bfd0a0" strokeOpacity=".45" />
        </g>
        <g className="scene-leaf scene-leaf-right">
          <path d="M59 132c8-23 30-33 50-29-10 21-30 34-50 29Z" fill="#a4b181" />
          <path d="M61 131q22-13 39-23" stroke="#4e7051" strokeOpacity=".45" />
        </g>
        <g className="scene-leaf scene-leaf-left">
          <path d="M68 80c-22 2-39-15-40-35 22 3 38 18 40 35Z" fill="#91a476" />
          <path d="M67 79Q48 62 35 53" stroke="#d4d8aa" strokeOpacity=".45" />
        </g>
        <g className="scene-leaf scene-leaf-right">
          <path d="M75 60c4-21 22-33 40-32-6 20-21 35-40 32Z" fill="#b2bb8a" />
          <path d="M77 59q18-16 31-25" stroke="#607a53" strokeOpacity=".45" />
        </g>
        <path d="M89 28c-6-11-2-22 9-26 7 12 3 22-9 26Z" fill="#c7bc84" />
        <path d="m90 26 7-18" stroke="#7f8d60" strokeOpacity=".45" />
      </g>
    </svg>
  );
}
