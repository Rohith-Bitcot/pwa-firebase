import ProfilePage from "@/components/profile-page/page";
import * as API from "@/store/server-api-action/server-apis";
import { API_ENDPOINTS } from "@/utils/constant";

export default async function Profile() {
  const profileData = await API.get(API_ENDPOINTS.GET_PROFILE);
  return <ProfilePage data={profileData?.data?.data?.user || {}} />;
}
