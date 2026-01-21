import { forError } from "../CommonService";

export const convertFileToBase64 = (blob: Blob): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = reader.result as string;
      const base64 = result.split(",")[1];
      resolve(base64);
    };
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
};
const MAX_FILE_SIZE = 500 * 1024;

export const validateFile = (file: File) => {
  if (file.size > MAX_FILE_SIZE) {
    forError("Please upload a file smaller than 500KB.");
    return false;
  }
  return true;
};
