import axiosInstance from "@/utils/axiosInstance";
import type { LoginPayload, SignupPayload, User, ApiResponse } from "@/types/user";

export const loginApi = async (
  payload: LoginPayload
): Promise<ApiResponse<User>> => {
  const res = await axiosInstance.post<ApiResponse<User>>("/v1/user/login", payload);
  return res.data;
};

export const signupApi = async (
  payload: SignupPayload
): Promise<ApiResponse<User>> => {
  const res = await axiosInstance.post<ApiResponse<User>>("/v1/user/register", payload);
  return res.data;
};

/** Swap a still-valid session for a fresh one, so active users stay signed in. */
export const refreshSessionApi = async (): Promise<{ success: boolean; token: string }> => {
  const res = await axiosInstance.post("/v1/user/session");
  return res.data;
};
