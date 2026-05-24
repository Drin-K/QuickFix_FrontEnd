import { ApiError, api } from "@/api/api";
import type {
  BookingApiItem,
  BookingAssistPayload,
  BookingAssistResponse,
  BookingStatus,
  CreateBookingPayload,
} from "@/types/booking.types";

type BookingsApiResponse =
  | BookingApiItem[]
  | {
      bookings?: BookingApiItem[];
      data?: BookingApiItem[];
    }
  | null;

const normalizeBookingsResponse = (response: BookingsApiResponse): BookingApiItem[] => {
  if (Array.isArray(response)) {
    return response;
  }

  if (response?.bookings && Array.isArray(response.bookings)) {
    return response.bookings;
  }

  if (response?.data && Array.isArray(response.data)) {
    return response.data;
  }

  return [];
};

export const createBooking = (payload: CreateBookingPayload): Promise<BookingApiItem> =>
  api.post<BookingApiItem>("/bookings", {
    body: payload,
    requireAuth: true,
  });

export const getMyBookings = async (): Promise<BookingApiItem[]> => {
  const response = await api.get<BookingsApiResponse>("/bookings", {
    requireAuth: true,
    tenantId: null,
  });

  return normalizeBookingsResponse(response);
};

export const getProviderBookings = async (): Promise<BookingApiItem[]> => {
  const response = await api.get<BookingsApiResponse>("/providers/self/bookings", {
    requireAuth: true,
  });

  return normalizeBookingsResponse(response);
};

export const updateBookingStatus = (
  bookingId: number,
  status: BookingStatus,
): Promise<BookingApiItem> =>
  api.patch<BookingApiItem>(`/providers/self/bookings/${bookingId}`, {
    body: { status },
    requireAuth: true,
  });

export const assistBookingWithAi = async (
  payload: BookingAssistPayload,
): Promise<BookingAssistResponse> => {
  try {
    return await api.post<BookingAssistResponse>("/bookings/assistance-analyses", {
      body: payload,
      requireAuth: true,
    });
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) {
      return api.post<BookingAssistResponse>("/ai/triage-results", {
        body: payload,
        requireAuth: true,
      });
    }

    throw error;
  }
};
