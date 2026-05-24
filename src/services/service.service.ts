import { api } from "@/api/api";
import type {
  CategoriesApiResponse,
  ProviderHighlight,
  ServiceApiCategory,
  ServiceApiDetails,
  ServiceApiListItem,
  ServiceCategory,
  ServiceMutationPayload,
  ServicesApiListResponse,
  Statistic,
} from "@/types/service.types";

type GetServicesParams = {
  tenantId?: number | null;
};

type ServiceDetail = {
  id: string;
  title: string;
  description: string;
  icon: string;
  category: string;
  provider: string;
  price: string;
  availability: string;
  location: string;
  responseTime: string;
  highlights: string[];
};

const serviceCategories: ServiceCategory[] = [
  {
    id: "electrical",
    title: "Electrical",
    description: "Troubleshooting, wiring, lighting and urgent electrical repairs.",
    icon: "⚡",
  },
  {
    id: "plumbing",
    title: "Plumbing",
    description: "Leaks, pipe repairs, installations and emergency water fixes.",
    icon: "🔧",
  },
  {
    id: "home-care",
    title: "Home Care",
    description: "Routine maintenance, painting, assembly and property upkeep.",
    icon: "🏠",
  },
];

const serviceDetails: ServiceDetail[] = [
  {
    id: "electrical",
    title: "Electrical Repairs and Installations",
    description:
      "Fast support for power faults, fixture installation, rewiring, and general electrical maintenance for homes and apartments.",
    icon: "⚡",
    category: "Electrical",
    provider: "Arber Kola",
    price: "Starting from EUR 25",
    availability: "Available today",
    location: "Prishtine",
    responseTime: "Usually replies in under 15 minutes",
    highlights: [
      "Fault diagnostics",
      "Lighting installation",
      "Socket and switch repairs",
    ],
  },
  {
    id: "plumbing",
    title: "Plumbing Repairs and Emergency Fixes",
    description:
      "Book help for leaking pipes, blocked drains, bathroom fixtures, and urgent water issues with transparent pricing.",
    icon: "🔧",
    category: "Plumbing",
    provider: "Nora Plumbing Co.",
    price: "Starting from EUR 20",
    availability: "Emergency slots open",
    location: "Prizren",
    responseTime: "Usually replies in under 10 minutes",
    highlights: ["Pipe leak repair", "Drain unclogging", "Bathroom fixture replacement"],
  },
  {
    id: "home-care",
    title: "Home Maintenance and Care",
    description:
      "Reliable help for painting touch-ups, furniture assembly, home upkeep, and small repairs around the property.",
    icon: "🏠",
    category: "Home Care",
    provider: "Mira Home Services",
    price: "Starting from EUR 18",
    availability: "Next available tomorrow",
    location: "Ferizaj",
    responseTime: "Usually replies in under 30 minutes",
    highlights: ["Furniture assembly", "Minor wall repairs", "Seasonal maintenance"],
  },
];

export const getServices = ({
  tenantId,
}: GetServicesParams = {}): Promise<ServicesApiListResponse> =>
  api.get<ServicesApiListResponse>("/services", {
    tenantId,
  });

const normalizeCategoriesResponse = (
  response: CategoriesApiResponse | ServiceApiCategory[] | { data: ServiceApiCategory[] },
): CategoriesApiResponse => {
  if (Array.isArray(response)) {
    return { categories: response };
  }

  if ("categories" in response && Array.isArray(response.categories)) {
    return response;
  }

  if ("data" in response && Array.isArray(response.data)) {
    return { categories: response.data };
  }

  return { categories: [] };
};

export const getCategories = async ({
  tenantId,
}: GetServicesParams = {}): Promise<CategoriesApiResponse> => {
  const response = await api.get<
    CategoriesApiResponse | ServiceApiCategory[] | { data: ServiceApiCategory[] }
  >("/categories", {
    tenantId,
  });

  return normalizeCategoriesResponse(response);
};

export const getServiceById = (
  serviceId: number,
  tenantId?: number | null,
): Promise<ServiceApiDetails> =>
  api.get<ServiceApiDetails>(`/services/${serviceId}`, {
    tenantId,
  });

const normalizeServicesResponse = (
  response:
    | ServicesApiListResponse
    | { data: ServicesApiListResponse["services"] }
    | ServicesApiListResponse["services"],
): ServicesApiListResponse["services"] => {
  if (Array.isArray(response)) {
    return response;
  }

  if ("services" in response && Array.isArray(response.services)) {
    return response.services;
  }

  if ("data" in response && Array.isArray(response.data)) {
    return response.data;
  }

  return [];
};

const normalizeServiceResponse = (
  response:
    | ServiceApiListItem
    | ServiceApiDetails
    | { data: ServiceApiListItem | ServiceApiDetails },
): ServiceApiListItem | ServiceApiDetails => {
  if ("data" in response) {
    return response.data;
  }

  return response;
};

export const serviceService = {
  async getMyServices(): Promise<ServicesApiListResponse["services"]> {
    const response = await api.get<
      | ServicesApiListResponse
      | { data: ServicesApiListResponse["services"] }
      | ServicesApiListResponse["services"]
    >("/providers/self/services", {
      requireAuth: true,
    });

    return normalizeServicesResponse(response);
  },

  async getMyService(serviceId: number): Promise<ServiceApiListItem | ServiceApiDetails> {
    const response = await api.get<
      | ServiceApiListItem
      | ServiceApiDetails
      | { data: ServiceApiListItem | ServiceApiDetails }
    >(`/providers/self/services/${serviceId}`, {
      requireAuth: true,
    });

    return normalizeServiceResponse(response);
  },

  create(payload: ServiceMutationPayload): Promise<ServiceApiListItem> {
    return api.post<ServiceApiListItem>("/providers/self/services", {
      body: payload,
      requireAuth: true,
    });
  },

  update(
    serviceId: number,
    payload: ServiceMutationPayload,
  ): Promise<ServiceApiListItem> {
    return api.patch<ServiceApiListItem>(`/providers/self/services/${serviceId}`, {
      body: payload,
      requireAuth: true,
    });
  },

  remove(serviceId: number): Promise<void> {
    return api.delete<void>(`/providers/self/services/${serviceId}`, {
      requireAuth: true,
    });
  },
};

export const homeService = {
  getServiceCategories(): ServiceCategory[] {
    return serviceCategories;
  },

  getStats(): Statistic[] {
    return [
      { label: "Verified professionals", value: "250+" },
      { label: "Bookings completed", value: "4.8k" },
      { label: "Average rating", value: "4.9/5" },
    ];
  },

  getFeaturedProviders(): ProviderHighlight[] {
    return [
      {
        name: "Arber Kola",
        specialty: "Certified Electrician",
        rating: 4.9,
        city: "Prishtine",
      },
      {
        name: "Nora Plumbing Co.",
        specialty: "Emergency Plumbing",
        rating: 4.8,
        city: "Prizren",
      },
      {
        name: "Mira Home Services",
        specialty: "Maintenance & Repairs",
        rating: 5,
        city: "Ferizaj",
      },
    ];
  },

  getServiceById(id: string): ServiceDetail | undefined {
    return serviceDetails.find((service) => service.id === id);
  },
};
