import Logo from "@/components/brand/Logo";

// Full-screen loading screen: the Paytoken logo in the middle, with the yellow "token" pill pulsing
// and a token-ticket bar filling underneath. Works on light and dark screens; calm when the phone asks for less motion.
export default function PaytokenLoader({ label = "Loading…" }) {
  return (
    <div className="pt-loader" role="status" aria-live="polite">
      <div className="pt-loader-mark">
        <span className="pt-loader-ring" aria-hidden="true" />
        <Logo variant="onLight" height={40} title="Paytoken" className="pt-loader-logo" />
      </div>
      <div className="pt-loader-bar" aria-hidden="true"><span /></div>
      <p className="pt-loader-text">{label}</p>
    </div>
  );
}
