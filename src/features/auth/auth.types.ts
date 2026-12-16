import type { UserRole } from "../../types/common.types";
import type { ApiResponse } from "../../types/api.types";

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  createdAt: string;
  updatedAt: string;
}

export interface RegisterRequest {
  name: string;
  email: string;
  password: string;
  role: UserRole;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface AuthPayload {
  user: User;
  accessToken: string;
}

export type RegisterResponse = ApiResponse<AuthPayload>;
export type LoginResponse = RegisterResponse;

export type CurrentUserResponse = ApiResponse<{
  user: User;
}>;
