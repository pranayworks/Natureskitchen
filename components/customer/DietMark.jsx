// The standard Indian food mark: green square with a dot for veg, brown-red with a triangle for non-veg, yellow-brown for egg.
export default function DietMark({ diet, label }) {
  if (!diet) return null;
  return <span className={`diet-mark ${diet}`} role="img" aria-label={label || diet} title={label || diet}><i /></span>;
}
