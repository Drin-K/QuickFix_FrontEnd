import { PagePlaceholder } from "@/components/common/PagePlaceholder";
import { ClientLayout } from "@/layouts/ClientLayout";

export const DashboardPage = () => {
  return (
    <ClientLayout>
      <PagePlaceholder
        eyebrow="Dashboard"
        title="Manage bookings, requests and provider activity."
      />
    </ClientLayout>
  );
};
