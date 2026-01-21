"use server";
import axios from "@/utils/axiosConfig";

export const post = async (
  url: string,
  body: object | FormData,
  config?: object
) => await axios.post(url, body, config);

export const get = async (url: string, params?: object) =>
  await axios.get(url, { params });

export const put = async (url: string, body: object) =>
  await axios.put(url, body);

export const Delete = async (url: string, params: object) =>
  await axios.delete(url, { params });

export const patch = async (url: string, body: object) =>
  await axios.patch(url, body);
