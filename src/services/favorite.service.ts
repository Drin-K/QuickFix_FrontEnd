import { api } from "@/api/api";
import type {
  CreateFavoriteResponse,
  FavoritesResponse,
  RemoveFavoriteResponse,
} from "@/types/favorite.types";

export const favoriteService = {
  getMyFavorites(): Promise<FavoritesResponse> {
    return api.get<FavoritesResponse>("/users/self/favorites", {
      requireAuth: true,
    });
  },

  addFavorite(providerId: number): Promise<CreateFavoriteResponse> {
    return api.post<CreateFavoriteResponse>("/users/self/favorites", {
      body: { providerId },
      requireAuth: true,
    });
  },

  removeFavorite(providerId: number): Promise<RemoveFavoriteResponse> {
    return api.delete<RemoveFavoriteResponse>(`/users/self/favorites/${providerId}`, {
      requireAuth: true,
    });
  },
};
