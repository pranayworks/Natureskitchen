import { COMPANY, GRIEVANCE } from "@/lib/site";

// Grievance Officer and contact details, shared by the Privacy, Terms and Refund pages.
export default function GrievanceContact() {
  return (
    <div className="card" style={{ margin: "12px 0" }}>
      <strong>Grievance Officer{GRIEVANCE.name ? `: ${GRIEVANCE.name}` : ""}</strong>
      <div>{COMPANY.name}{COMPANY.address ? `, ${COMPANY.address}` : ""}, {COMPANY.city}, India</div>
      {GRIEVANCE.email && <div>Email: <a href={`mailto:${GRIEVANCE.email}`}>{GRIEVANCE.email}</a></div>}
      {GRIEVANCE.phone && <div>Phone / WhatsApp: <a href={`tel:${GRIEVANCE.phone}`}>{GRIEVANCE.phone}</a></div>}
      {!GRIEVANCE.email && !GRIEVANCE.phone && <div>Use our <a href="/contact">contact page</a>.</div>}
    </div>
  );
}
