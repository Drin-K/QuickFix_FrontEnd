import { ServicesOverviewSection } from "@/components/services/ServicesOverviewSection";
import { ClientLayout } from "@/layouts/ClientLayout";

const clientServices = [
  {
    title: "Electrical Repairs",
    meta: "Booking-ready category",
    status: "Available now",
  },
  {
    title: "Plumbing Support",
    meta: "Popular with urgent requests",
    status: "Available now",
  },
  {
    title: "Home Care",
    meta: "Recurring service option",
    status: "Available this week",
  },
];

export const ClientServicesPage = () => {
  return (
    <ClientLayout>
      <ServicesOverviewSection
        eyebrow="Client marketplace"
        title="Choose marketplace services you want to book as a client."
        records={clientServices}
      />
    </ClientLayout>
  );
};
