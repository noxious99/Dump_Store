import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import type { RootState } from "../../store/store";
import { loginApi, signupApi, refreshSessionApi } from "./userApi";
import type { LoginPayload, SignupPayload } from "@/types/user";
import { errorMessage } from "@/utils/apiError";
import { readCache } from "@/utils/readCache";
import { getUserFromToken } from "@/utils/utils-functions";
import { getCachedCurrency, getCachedCurrencyOrNull, setCachedCurrency, clearCachedCurrency, isSupportedCurrency } from "@/utils/currency";

interface userState {
  loading: boolean,
  id: string,
  username: string,
  name: string,
  avatar: string,
  email: string,
  currency: string,
  token: string,
  error: unknown,
}

const initialState: userState = {
  loading: true,
  id: "",
  username: "",
  name: "",
  avatar: "",
  email: "",
  currency: getCachedCurrency(),
  token: "",
  error: ""
}

// Fresh login/signup: the token was just issued by the server, so it wins.
// Tokens issued before the currency feature don't carry it — keep the cached value then.
const currencyFromFreshToken = (tokenCurrency: string | undefined): string => {
  if (isSupportedCurrency(tokenCurrency)) {
    setCachedCurrency(tokenCurrency as string)
    return tokenCurrency as string
  }
  return getCachedCurrency()
}

// Rehydrate (page reload, no server contact): the cache wins — it reflects
// preference changes made after the token was issued. Token is only a fallback.
const currencyFromRehydrate = (tokenCurrency: string | undefined): string => {
  const cached = getCachedCurrencyOrNull()
  if (cached) return cached
  return currencyFromFreshToken(tokenCurrency)
}

export const loginUser = createAsyncThunk("user/login", async (payload: LoginPayload, { rejectWithValue }) => {
  try {
    const res = await loginApi(payload)
    if (!res.success) {
      return rejectWithValue(res)
    }
    return res
  } catch (error) {
    return rejectWithValue(errorMessage(error, "Login failed"));
  }
}
)


export const signupUser = createAsyncThunk("user/register", async (payload: SignupPayload, { rejectWithValue }) => {
  try {
    const res = await signupApi(payload)
    if (!res.success) {
      return rejectWithValue(res)
    }
    return res
  } catch (error) {
    return rejectWithValue(errorMessage(error, "Couldn't create your account"));
  }
}
)


export const rehydrateUser = createAsyncThunk("user/rehydrate", async (_, { rejectWithValue }) => {
  const token = localStorage.getItem("ACCESS_TOKEN");
  if (!token) return rejectWithValue("No token found");

  const info = getUserFromToken(token);
  if (!info) {
    return rejectWithValue("Token invalid or expired")
  };

  return { user: info.user, token };
});

/** Tokens older than this are renewed when the app opens. */
const RENEW_AFTER_SECONDS = 24 * 60 * 60;

/**
 * Keep an active user signed in: once the token is a day old, trade it for a
 * new one. A failure is ignored, since the current token still works.
 * `force` renews now, after a profile change the token should carry.
 */
export const renewSession = createAsyncThunk("user/renew", async (force: boolean | undefined, { rejectWithValue }) => {
  const token = localStorage.getItem("ACCESS_TOKEN");
  const issuedAt = token ? getUserFromToken(token)?.iat : undefined;
  if (!issuedAt || (!force && Date.now() / 1000 - issuedAt < RENEW_AFTER_SECONDS)) return null;
  try {
    return (await refreshSessionApi()).token;
  } catch {
    return rejectWithValue(null);
  }
});

export const userSlice = createSlice({
  name: 'user',
  initialState,
  reducers: {
    setCurrency: (state, action: { payload: string }) => {
      if (isSupportedCurrency(action.payload)) {
        state.currency = action.payload
        setCachedCurrency(action.payload)
      }
    },
    logout: (state) => {
      state.token = ""
      state.name = ""
      state.email = ""
      state.username = ""
      state.avatar = ""
      state.currency = "USD"
      localStorage.removeItem("ACCESS_TOKEN");
      clearCachedCurrency();
      readCache.clear();
      state.id = ""
    }
  },
  extraReducers: (builder) => {
    builder
      .addCase(loginUser.pending, (state) => {
        state.loading = true
      })
      .addCase(loginUser.fulfilled, (state, action) => {
        state.loading = false;
        if (action.payload && action.payload.token) {
          state.token = action.payload.token;
          localStorage.setItem("ACCESS_TOKEN", action.payload.token);
          readCache.clear(); // may belong to whoever used this device before
          const info = getUserFromToken(action.payload.token)
          state.id = info?.user.id ?? ""
          state.name = info?.user.name ?? ""
          state.username = info?.user.username ?? ""
          state.avatar = info?.user.avatar ?? ""
          state.email = info?.user.email ?? ""
          state.currency = currencyFromFreshToken(info?.user.currency)
        }
      })
      .addCase(loginUser.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || "Something went wrong";
      })
      .addCase(signupUser.pending, (state) => {
        state.loading = true
      })
      .addCase(signupUser.fulfilled, (state, action) => {
        state.loading = false;
        if (action.payload && action.payload.token) {
          state.token = action.payload.token;
          localStorage.setItem("ACCESS_TOKEN", action.payload.token);
          readCache.clear(); // may belong to whoever used this device before
          const info = getUserFromToken(action.payload.token)
          state.id = info?.user.id ?? ""
          state.name = info?.user.name ?? ""
          state.username = info?.user.username ?? ""
          state.avatar = info?.user.avatar ?? ""
          state.email = info?.user.email ?? ""
          state.currency = currencyFromFreshToken(info?.user.currency)
        }
      })
      .addCase(signupUser.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || "Something went wrong";
      })
      .addCase(rehydrateUser.pending, (state) => {
        state.loading = true;
      })
      .addCase(rehydrateUser.fulfilled, (state, action) => {
        state.loading = false;
        state.id = action.payload.user.id;
        state.username = action.payload.user.username;
        state.name = action.payload.user.name;
        state.avatar = action.payload.user.avatar;
        state.email = action.payload.user.email;
        state.currency = currencyFromRehydrate(action.payload.user.currency);
        state.token = action.payload.token;
      })
      .addCase(renewSession.fulfilled, (state, action) => {
        if (!action.payload || !state.token) return;
        state.token = action.payload;
        localStorage.setItem("ACCESS_TOKEN", action.payload);
        // The profile may have changed on another device
        const info = getUserFromToken(action.payload);
        if (!info) return;
        state.name = info.user.name;
        state.username = info.user.username;
        state.avatar = info.user.avatar;
        state.email = info.user.email;
      })
      .addCase(rehydrateUser.rejected, (state, action) => {
        state.loading = false;
        state.token = "";
        state.error = action.payload as string;
      });
  }
})



export const { logout, setCurrency } = userSlice.actions;
export const selectUser = (state: RootState) => state.user

export default userSlice.reducer