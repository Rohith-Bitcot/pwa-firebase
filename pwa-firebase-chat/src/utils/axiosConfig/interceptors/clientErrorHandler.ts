"use client";
import * as commonService from "@/utils/CommonService";
import { ErrorType } from "@/types/commonTypes";

export default function clientErrorHandler(error: ErrorType) {
  const message = error?.message || "Seems like something went wrong!";
  commonService.forError(message);
  return error;
}
