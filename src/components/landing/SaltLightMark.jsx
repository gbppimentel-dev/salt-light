export default function SaltLightMark({ className = "" }) {
  return (
    <img
      className={`salt-light-mark ${className}`.trim()}
      src="/brand-mark.png"
      width="64"
      height="64"
      alt=""
      aria-hidden="true"
      draggable="false"
    />
  );
}
