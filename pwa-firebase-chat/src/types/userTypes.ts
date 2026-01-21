import { StaticImport } from "next/dist/shared/lib/get-img-props";
import { StaticImageData } from "next/image";

export type UserFormData = {
  isLoading?: boolean;
  user: {
    name?: string;
    email: string;
    password: string;
    role?: string | null;
  };
};

export type UserAuthData = {
  token: string;
  user: UserData;
};

export type UserData = {
  id: number;
  email: string;
  createdAt: string;
  updatedAt: string;
  resetToken: string | null;
  resetTokenExpiry: string | null;
  active: boolean;
  address: string | null;
  avatarUrl: string | null;
  experience: number;
  fullname: string;
  role: string;
  specialization: string | null;
  phone: string | null;
  healthRecords: HealthRecordItem[];
};

export type ProfileData = {
  avatarUrl: string;
  fullname: string;
  email: string;
  phone: string;
  address: string;
  healthRecords?: HealthRecordItem[];
  experience?: number;
  specialization?: string | null;
  role?: string;
};
export type HealthRecordItem = {
  record: string | File | Blob;
  fileName?: string;
};

export type GetUserParams = {
  role?: string;
  page: number;
  perPage?: number;
  active?: boolean;
};

export type UserDashboardData = {
  id: number;
  name: string;
  avatarUrl: string;
  data: string | null | undefined;
};
