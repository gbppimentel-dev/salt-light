import SaltLightMark from "@/components/landing/SaltLightMark";
import { Link } from "react-router-dom";

export default function Brand({ light = false, rays = false }) {
  return (
    <Link to="/" className={`brand ${light ? "brand-light" : ""}`} aria-label="Salt and Light home">
      <span className="brand-mark">
        {rays && <span className="brand-lighthouse-rays" aria-hidden="true" />}
        <SaltLightMark />
      </span>
      <span>
        salt <i>&</i> light<span className="brand-caption">A LITTLE MORE, EVERY DAY</span>
      </span>
    </Link>
  );
}
