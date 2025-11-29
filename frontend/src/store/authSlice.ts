// src/store/authSlice.ts
import { createAsyncThunk, createSlice, PayloadAction } from "@reduxjs/toolkit";
import api from "@/api/client";

export type UserRole =
  | "SUPER_ADMIN"
  | "HR"
  | "BRANCH_MANAGER"
  | "EMPLOYEE"
  | "GUEST"
  | string;

export interface UserInfo {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  image?: string | null;
}

interface AuthState {
  accessToken: string | null;
  userInfo: UserInfo | null;
  user: UserInfo | null;
  loader: boolean;
  errorMessage: string | null;
  successMessage: string | null;
}

const initialState: AuthState = {
  accessToken: null,
  userInfo: null,
  user: null,
  loader: false,
  errorMessage: null,
  successMessage: null,
};

// 🔑 Real backend login
export const login = createAsyncThunk<
  { accessToken: string; user: UserInfo },
  { email: string; password: string },
  { rejectValue: string }
>("auth/login", async ({ email, password }, { rejectWithValue }) => {
  try {
    const res = await api.post("/auth/login", { email, password });

    const { accessToken, user, assignments } = res.data as {
      accessToken: string;
      user: { id: number; name: string; email: string; isActive: boolean };
      assignments?: {
        role?: { code: string; scope: string; name: string };
        company?: any;
        branch?: any;
      }[];
    };

    // main role বের করি – GLOBAL থাকলে সেটা, না হলে প্রথম assignment
    const mainRole =
      assignments?.find((a) => a.role?.scope === "GLOBAL")?.role?.code ||
      assignments?.[0]?.role?.code ||
      "GUEST";

    const mappedUser: UserInfo = {
      id: String(user.id),
      name: user.name,
      email: user.email,
      role: mainRole,
      image: null,
    };

    // token save for axios interceptor
    localStorage.setItem("accessToken", accessToken);

    return { accessToken, user: mappedUser };
  } catch (err: any) {
    const msg =
      err?.response?.data?.message ||
      err?.message ||
      "Unable to login. Please try again.";
    return rejectWithValue(msg);
  }
});

const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {
    logout(state) {
      state.accessToken = null;
      state.userInfo = null;
      state.user = null;
      state.errorMessage = null;
      state.successMessage = null;
      localStorage.removeItem("accessToken");
    },
    messageClear(state) {
      state.errorMessage = null;
      state.successMessage = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(login.pending, (state) => {
        state.loader = true;
        state.errorMessage = null;
        state.successMessage = null;
      })
      .addCase(
        login.fulfilled,
        (
          state,
          action: PayloadAction<{ accessToken: string; user: UserInfo }>,
        ) => {
          state.loader = false;
          state.accessToken = action.payload.accessToken;
          state.userInfo = action.payload.user;
          state.user = action.payload.user;
          state.successMessage = "Login successful";
        },
      )
      .addCase(login.rejected, (state, action) => {
        state.loader = false;
        state.errorMessage =
          (action.payload as string) ||
          action.error.message ||
          "Unable to login. Please try again.";
      });
  },
});

export const { logout, messageClear } = authSlice.actions;
export default authSlice.reducer;
