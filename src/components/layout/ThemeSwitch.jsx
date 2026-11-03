import "@/styles/theme-switch.css";

export default function ThemeSwitch({ dark, onChange }) {
  return (
    <label className="theme-switch">
      <input
        type="checkbox"
        role="switch"
        aria-label="Dark mode"
        checked={dark}
        onChange={onChange}
        className="theme-switch-input"
      />
      <span className="theme-switch-sky" aria-hidden="true">
        <span className="theme-switch-clouds" />
        <svg className="theme-switch-stars" viewBox="0 0 60 30" fill="currentColor">
          {[
            [8, 8, 2],
            [28, 5, 1.5],
            [19, 23, 2.2],
            [43, 17, 1.7],
            [51, 6, 1.2],
          ].map(([x, y, r]) => (
            <path
              key={x}
              d={`M${x} ${y - r}q0 ${r} ${r} ${r}q-${r} 0 -${r} ${r}q0 -${r} -${r} -${r}q${r} 0 ${r} -${r}Z`}
            />
          ))}
        </svg>
        <span className="theme-switch-orbit">
          <span className="theme-switch-sun">
            <span className="theme-switch-moon">
              <i />
              <i />
              <i />
            </span>
          </span>
        </span>
      </span>
    </label>
  );
}
