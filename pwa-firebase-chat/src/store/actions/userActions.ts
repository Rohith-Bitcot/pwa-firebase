"use client";
import * as API from "../server-api-action/client-apis";
import { AppDispatch } from "../store";
import * as authReducer from "../reducers/userReducer";
import { Login, RegisterType } from "@/types/authType";
import { setUserOnfirebase } from "./chat-action";
import { API_ENDPOINTS } from "@/utils/constant";
import { GetUserParams, ProfileData } from "@/types/userTypes";
import { auth as firebaseAuth } from "../../firebase-service/config";
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword
} from "firebase/auth";

export const login = (form: Login) => async (dispatch: AppDispatch) => {
  try {
    const res = await API.post(API_ENDPOINTS.SIGN_IN, form);
    console.log(API_ENDPOINTS.SIGN_IN);

    if (res?.data?.success) {
      // 1. Sign in to Firebase Auth to satisfy Firestore rules
      try {
        await signInWithEmailAndPassword(firebaseAuth, form.email, form.password);
        console.log("Firebase Auth: Login successful");
      } catch (fbError: any) {
        console.warn("Firebase Auth: Login failed (user might not exist in Firebase yet). Error:", fbError.message);
        // Optional: you could try to create the user here if they exist in your backend but not Firebase
      }

      dispatch(authReducer.login(res?.data?.data));
    }
    return res;
  } catch (err) {
    return err;
  }
};

export const signup = (form: RegisterType) => async (dispatch: AppDispatch) => {
  try {
    const res = await API.post(API_ENDPOINTS.SIGN_UP, form);

    if (res?.data?.success) {
      // 1. Create user in Firebase Auth
      try {
        await createUserWithEmailAndPassword(firebaseAuth, form.email, form.password);
        console.log("Firebase Auth: Signup successful");
      } catch (fbError: any) {
        console.error("Firebase Auth: Signup failed:", fbError.message);
      }
    }

    return res;
  } catch (err) {
    return err;
  }
};

export const imageUpload = (form: FormData) => async () => {
  try {
    const res = await API.post(API_ENDPOINTS.IMAGE_UPLOAD, form, {
      headers: {
        "Content-Type": "multipart/form-data",
      },
    });
    return res;
  } catch (err) {
    return err;
  }
};

export const UpdateProfile = (form: ProfileData) => async () => {
  try {
    const response = await API.patch(API_ENDPOINTS.UPDATE_PROFILE, form);
    return response;
  } catch (error) {
    console.log(error);
    return error;
  }
};

export const GetAllUsers = (params: GetUserParams) => async () => {
  try {
    const response = await API.get(API_ENDPOINTS.GET_ALL_USERS, params);
    return response;
  } catch (error) {
    console.log(error);
    return error;
  }
};
