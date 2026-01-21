import { InternalAxiosRequestConfig } from "axios";

const authInterceptor = async (config: InternalAxiosRequestConfig) => {
  const { cookies: nextCookies } = await import("next/headers");
  const cookieStroe = await nextCookies();
  const token = cookieStroe.get("token")?.value;
  const refresh_token = cookieStroe.get("refresh_token")?.value;
  if (token) {
    if (config?.url === "/refresh") {
      config.headers["Authorization"] = `Bearer ${refresh_token}`;
    } else {
      config.headers["Authorization"] = `Bearer ${token}`;
    }
  }
  return config;
};
export default authInterceptor;
