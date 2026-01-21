"use client";
import * as API from "./server-apis";
import clientErrorHandler from "@/utils/axiosConfig/interceptors/clientErrorHandler";

const handleError = (res: any) => {
  if (!res.success) {
    clientErrorHandler(res);
  }
};

export const post = async (
  url: string,
  body: object | FormData,
  config?: object
) => {
  const res = await API.post(url, body, config ?? {});
  handleError(res);
  return res;
};

export const get = async (url: string, params?: object) => {
  const res = await API.get(url, params ?? {});
  handleError(res);
  return res;
};

export const put = async (url: string, body: object) => {
  const res = await API.put(url, body);
  handleError(res);
  return res;
};

// export const Delete = async (url: string, params: object) => {
//   const res = await API.Delete(url, params);
//   handleError(res);
//   return res;
// };

export const patch = async (url: string, body: object) => {
  const res = await API.patch(url, body);
  handleError(res);
  return res;
};
