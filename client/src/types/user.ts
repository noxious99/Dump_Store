export interface LoginPayload {
  identifier: string;
  password: string;
}

export interface SignupPayload {
  username: string;
  email: string;
  password: string;
  currency?: string;
}

export interface User {
  name: string;
  email: string;
  avatar: string;
}

export interface ResetPasswordPayload {
  token: string;
  newPassword: string;
}

export interface ApiResponse<T> {
  success: boolean;
  token: string;
  msg: T;
}


export interface Profile {
  username: string;
  email: string;
  name: string;
  avatar: string;
  created_at?: string;
  preferences: { currency: string };
}

export interface ProfileCounts {
  /** Expenses and income together. */
  records: number;
  goals: number;
  ious: number;
}
