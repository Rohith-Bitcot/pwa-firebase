export const UseShareHealthTip = async (message: string): Promise<boolean> => {
  if (!navigator.share) {
    console.error("Web Share API not supported on this browser.");
    return false;
  }

  try {
    await navigator.share({
      title: "Health Tip",
      text: message,
    });
    return true;
  } catch (err: any) {
    console.log(err);
    return false;
  }
};
