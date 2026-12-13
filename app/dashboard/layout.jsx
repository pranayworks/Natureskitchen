import DashboardFrame from "@/components/owner/DashboardFrame";

export const metadata = { title: "Shop dashboard · Paytoken" };

export default function DashboardLayout({ children }) {
  return <DashboardFrame>{children}</DashboardFrame>;
}
