import { api } from "@/api/api";

export type AvailabilitySlotApiItem = {
  id: number;
  startTime: string;
  endTime: string;
  isBooked: boolean;
  createdAt: string;
  updatedAt: string;
};

export type AvailabilitySlot = {
  id: number;
  startTime: string;
  endTime: string;
  isBooked: boolean;
  createdAt: string;
  updatedAt: string;
};

export type CreateAvailabilitySlotPayload = {
  startTime: string;
  endTime: string;
};

export const availabilityService = {
  list(): Promise<AvailabilitySlot[]> {
    return api.get<AvailabilitySlot[]>("/providers/self/availability", {
      requireAuth: true,
    });
  },

  create(payload: CreateAvailabilitySlotPayload): Promise<AvailabilitySlot> {
    return api.post<AvailabilitySlot>("/providers/self/availability", {
      body: payload,
      requireAuth: true,
    });
  },

  remove(slotId: number): Promise<void> {
    return api.delete<void>(`/providers/self/availability/${slotId}`, {
      requireAuth: true,
    });
  },
};
