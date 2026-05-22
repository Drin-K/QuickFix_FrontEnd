export type BookingStatus = "pending" | "confirmed" | "completed";

export type BookingReview = {
  id: number;
  rating: number;
  comment: string | null;
  createdAt: string;
};

export type BookingListItem = {
  id: number;
  serviceTitle: string;
  providerName: string;
  bookingDate: string;
  status: BookingStatus;
  totalPrice: number;
};

export type CreateBookingPayload = {
  serviceId: number;
  bookingDate: string;
  notes?: string;
};

export type CreateReviewPayload = {
  bookingId: number;
  rating: number;
  comment?: string;
};

export type ReviewApiItem = {
  id: number;
  tenantId: number;
  bookingId: number;
  clientUserId: number;
  providerId: number;
  rating: number;
  comment: string | null;
  createdAt: string;
  provider: {
    id: number;
    displayName: string;
    averageRating: string | null;
  } | null;
};

export type BookingApiItem = {
  id: number;
  tenantId: number;
  bookingDate: string;
  totalPrice: string | number | null;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
  status: {
    id: number;
    name: string;
  } | null;
  service: {
    id: number;
    title: string;
    basePrice: string;
  } | null;
  provider: {
    id: number;
    displayName: string;
  } | null;
  client: {
    id: number;
    fullName: string;
    email: string;
  } | null;
  review: BookingReview | null;
};

export type BookingAssistPayload = {
  problemDescription: string;
  budgetHint?: number;
  currency?: string;
  maxRecommendedServices?: number;
};

export type BookingAssistUrgency = "low" | "medium" | "high" | "emergency";

export type BookingAssistRecommendedService = {
  id: number;
  tenantId: number;
  title: string;
  description: string | null;
  category: {
    id: number;
    name: string;
  };
  provider: {
    id: number;
    displayName: string;
    averageRating: number | null;
    isVerified: boolean;
  };
  basePrice: number;
  matchScore: number;
  reason: string;
};

export type BookingAssistResponse = {
  ticket: {
    title: string;
    category: {
      id: number;
      name: string;
    } | null;
    urgency: BookingAssistUrgency;
    complexityScore: number;
    expectedDurationHours: number;
    suggestedMaterials: string[];
  };
  estimate: {
    currency: string;
    min: number;
    max: number;
    confidence: "low" | "medium" | "high";
    reasoning: string;
  };
  recommendedServices: BookingAssistRecommendedService[];
  triageReasoning: string;
  personalization?: {
    applied: boolean;
    favoriteProvidersUsed: number;
    categoryHistoryUsed: number;
  };
  modelSource: "openai" | "fallback";
  generatedAt: string;
  bookingFlow?: {
    tenantId: number;
    suggestedAction: "select_service_and_book" | "provide_more_problem_details";
  };
};
