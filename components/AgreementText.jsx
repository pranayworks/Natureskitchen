import { agreementSections } from "@/lib/agreement";

// The shop service agreement, filled in for one shop (or blank when `shop` is left out).
export default function AgreementText({ shop }) {
  return (
    <div className="agreement-text">
      {agreementSections(shop).map((s) => (
        <section key={s.title}>
          <h3>{s.title}</h3>
          {s.items && <ul>{s.items.map((i) => <li key={i}>{i}</li>)}</ul>}
          {(s.paras || []).map((p) => <p key={p}>{p}</p>)}
        </section>
      ))}
    </div>
  );
}
