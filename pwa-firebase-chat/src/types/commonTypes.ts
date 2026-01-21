export type AnyType<T> = T | undefined | null | void | [];

export type ApiResponse = {
  success: boolean;
  status?: number;
  message?: string;
  data?: any;
};

export type RequestMethod = "get" | "post" | "put" | "patch" | "del";

export type ErrorType = {
  message: string;
  status: number;
  success: boolean;
};
