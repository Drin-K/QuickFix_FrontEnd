import { ApiError, api } from "@/api/api";
import type {
  BookingApiItem,
  BookingAssistPayload,
  BookingAssistResponse,
  BookingStatus,
  CreateBookingPayload,
} from "@/types/booking.types";

export const createBooking = (
  payload: CreateBookingPayload,
): Promise<BookingApiItem> =>
  api.post<BookingApiItem>("/bookings", {
    body: payload,
    requireAuth: true,
  });

export const getMyBookings = (): Promise<BookingApiItem[]> =>
  api.get<BookingApiItem[]>("/bookings/my", { requireAuth: true });

export const getProviderBookings = (): Promise<BookingApiItem[]> =>
  api.get<BookingApiItem[]>("/provider/bookings", { requireAuth: true });

export const updateBookingStatus = (
  bookingId: number,
  status: BookingStatus,
): Promise<BookingApiItem> =>
  api.patch<BookingApiItem>(`/provider/bookings/${bookingId}/status`, {
    body: { status },
    requireAuth: true,
  });

export const assistBookingWithAi = async (
  payload: BookingAssistPayload,
): Promise<BookingAssistResponse> => {
  try {
    return await api.post<BookingAssistResponse>("/bookings/assist", {
      body: payload,
      requireAuth: true,
    });
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) {
      return api.post<BookingAssistResponse>("/ai/triage", {
        body: payload,
        requireAuth: true,
      });
    }

    throw error;
  }
};

