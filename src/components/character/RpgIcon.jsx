import { Compass } from "lucide-react";
import { useState } from "react";
import "@/styles/rpg-icons.css";

export default function RpgIcon({ src, size = 32, label = "", className = "", eager = false }) {
  const [failedSource, setFailedSource] = useState(null);
  const valid = typeof src === "string" && src.startsWith("/rpg/") && /\.(png|svg)$/.test(src);
  const family = valid ? src.split("/").at(-2) : undefined;
  return valid && failedSource !== src ? (
    <img
      src={src}
      alt={label}
      aria-hidden={label ? undefined : true}
      width={size}
      height={size}
      className={`rpg-icon ${className}`}
      data-family={family}
      data-art-version={src.startsWith("/rpg/v2/") ? "2" : "1"}
      style={{ width: size, height: size }}
      loading={eager ? "eager" : "lazy"}
      decoding="async"
      draggable={false}
      onError={() => setFailedSource(src)}
    />
  ) : (
    <Compass
      size={size}
      className={`rpg-icon rpg-icon-fallback ${className}`}
      aria-label={label || undefined}
      aria-hidden={label ? undefined : true}
      role={label ? "img" : undefined}
    />
  );
}
