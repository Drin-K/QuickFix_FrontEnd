import { api } from "@/api/api";
import type { AuthUser } from "@/services/auth.service";

export type MeResponse = AuthUser & {
  phone?: string | null;
  tenant?: { id: number; name: string } | null;
  provider?: {
    id: number;
    type: "company" | "individual";
    displayName: string;
    description: string | null;
    cityId: number | null;
    address: string | null;
    isVerified: boolean;
    averageRating: string | null;
  } | null;
};

export type UpdateMePayload = {
  fullName: string;
  phone?: string | null;
};

export type ChangePasswordPayload = {
  currentPassword: string;
  newPassword: string;
};

export type ChangePasswordResponse = {
  message: string;
};

export const getMe = (): Promise<MeResponse> =>
  api.get<MeResponse>("/users/self", { requireAuth: true });

export const updateMe = (payload: UpdateMePayload): Promise<MeResponse> =>
  api.patch<MeResponse>("/users/self", {
    body: payload,
    requireAuth: true,
  });

export const changePassword = (
  payload: ChangePasswordPayload,
): Promise<ChangePasswordResponse> =>
  api.put<ChangePasswordResponse>("/users/self/password", {
    body: payload,
    requireAuth: true,
  });
