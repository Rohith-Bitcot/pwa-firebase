"use client";
import { AuthState } from "@/types/authType";
import { UserFormData, UserAuthData, UserData } from "@/types/userTypes";
import { createSlice, PayloadAction } from "@reduxjs/toolkit";
import Cookies from "js-cookie";

let token = null;
let user = null;

token = Cookies.get("token");
user = Cookies.get("user");

const initialState: any = {
  token: token ?? "",
  isLoading: false,
  user: user ? JSON.parse(user) : undefined,
  userList: [],
  pagination: {
    page: 1,
    perPage: 5,
    total: null,
    hasNextPage: true,
    totalPages: null,
  },
};

const userSlice = createSlice({
  name: "user",
  initialState,
  reducers: {
    login: (state, action: PayloadAction<UserAuthData>) => {
      state.user = { ...state.user, ...action.payload.user };
      Cookies.set("user", JSON.stringify(action.payload.user));
      Cookies.set("token", action.payload.token);
      state.user = action.payload.user;
      state.access_token = action.payload.token;
    },

    logout: (state) => {
      Cookies.remove("token");
      Cookies.remove("user");
      localStorage.clear();
      state.token = "";
      state.refresh_token = "";
      state.user = undefined;
    },
    updateUser: (state, action: PayloadAction<any>) => {
      const newDetails = { ...state.user, ...action.payload };
      Cookies.set("user", JSON.stringify(newDetails));
      state.user = newDetails;
    },
    updateUsersList: (state, action: PayloadAction<any>) => {
      state.userList = action.payload;
    },
    updatePagination: (state, action: PayloadAction<any>) => {
      state.pagination = { ...state.pagination, ...action.payload };
    },
    userManageLoad: (state, action: PayloadAction<any>) => {
      state.isLoading = action.payload;
    },
  },
});

export const {
  login,
  logout,
  updateUser,
  updateUsersList,
  updatePagination,
  userManageLoad,
} = userSlice.actions;
export default userSlice.reducer;
