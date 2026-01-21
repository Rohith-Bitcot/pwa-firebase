"use client";
import React, { useState, useRef, useMemo } from "react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import {
  FaUser,
  FaFileAlt,
  FaTimes,
  FaPlus,
  FaFileMedical,
  FaEdit,
  FaCamera,
  FaSignOutAlt,
} from "react-icons/fa";
import Image from "next/image";
import { imageUpload, UpdateProfile } from "@/store/actions/userActions";
import { useAppDispatch } from "@/store/hooks";
import { HealthRecordItem, ProfileData } from "@/types/userTypes";
import { RootState } from "@/store/store";
import { useAppSelector } from "@/store/hooks";
import { forError, forSuccess } from "@/utils/CommonService";
import {
  convertFileToBase64,
  validateFile,
} from "@/utils/helper-functions/page";
import * as authReducer from "@/store/reducers/userReducer";
import { ThreeDots } from "react-loader-spinner";
import { setUserOnfirebase } from "@/store/actions/chat-action";
import { logout } from "@/store/reducers/userReducer";
import { useRouter } from "next/navigation";
import { PRIVATE_PATH } from "@/utils/constant";

export default function ProfilePage({ data }: any) {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const { user } = useAppSelector((state: RootState) => state.user);
  const initialProfile = {
    fullname: data?.fullname,
    email: data?.email,
    phone: data?.phone,
    address: data?.address,
    avatarUrl: data?.avatarUrl,
    experience: data?.experience,
    specialization: data?.specialization,
    role: data?.role,
    healthRecords: data?.healthRecords,
  };

  const [profiledata, setProfiledata] = useState<ProfileData | null>(
    initialProfile
  );
  const [isEditing, setIsEditing] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [recordFile, setRecordFile] = useState<File | null>(null);
  const [avatarFile, setAvatarFile] = useState<File | Blob>(new File([], ""));
  const [isAddRecordModalOpen, setIsAddRecordModalOpen] = useState(false);

  const handleAddRecord = async () => {
    if (recordFile) {
      setProfiledata((prev) => {
        if (!prev) return null;
        return {
          ...prev,
          healthRecords: [
            ...(prev.healthRecords || []),
            {
              record: recordFile,
            },
          ],
        };
      });
      setRecordFile(null);
      setIsAddRecordModalOpen(false);
    }
  };

  const handleLocalImageUpload = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];
    if (file) {
      if (!validateFile(file)) return;
      setAvatarFile(file);
      const base64String = await convertFileToBase64(file);
      try {
        setProfiledata((prev) => {
          if (!prev) return null;
          return {
            ...prev,
            avatarUrl: base64String,
          };
        });
      } catch (error) {
        return error;
      }
    }
  };

  const handleFileSelection = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (!validateFile(file)) {
        e.target.value = "";
        return;
      }
      setRecordFile(file);
    }
  };

  const triggerFileInput = () => {
    fileInputRef.current?.click();
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setProfiledata((prev: any) => {
      if (!prev) return null;
      return {
        ...prev,
        [name]: value,
      };
    });
  };

  const handleAPIImageUpload = async (file: File | Blob) => {
    if (!file) return;
    const formData = new FormData();
    formData.append("image", file);
    try {
      const response: any = await dispatch(imageUpload(formData));
      if (response?.success) {
        return response.data.data.image;
      }
    } catch (error) {
      return error;
    }
  };

  const handleEdit = async () => {
    if (!isEditing) {
      setIsEditing(true);
      return;
    }
    if (isEditing) {
      if (!profiledata) return;
      setIsLoading(true);
      let payload: ProfileData = {
        fullname: profiledata?.fullname,
        email: profiledata?.email,
        phone: profiledata?.phone,
        address: profiledata?.address,
        avatarUrl: profiledata?.avatarUrl,
      };

      if (avatarFile && avatarFile.size > 0) {
        try {
          const avatarResponse = await handleAPIImageUpload(avatarFile);
          payload = { ...payload, avatarUrl: avatarResponse };
        } catch (error) {
          forError(error as string);
        }
      }

      if (user?.role === "client") {
        if (
          profiledata?.healthRecords &&
          profiledata?.healthRecords.length > 0
        ) {
          try {
            const processedHealthRecords = await Promise.all(
              profiledata?.healthRecords.map(async (item: HealthRecordItem) => {
                if (
                  typeof item?.record === "string" &&
                  item.record.startsWith("http")
                ) {
                  return { record: item.record };
                }
                if (item?.record) {
                  const uploadedUrl = await handleAPIImageUpload(
                    item?.record as File | Blob
                  );
                  return { record: uploadedUrl };
                }
                return item;
              })
            );
            payload = {
              ...payload,
              healthRecords: processedHealthRecords,
            };
          } catch (error) {
            forError(error as string);
          }
        }
      }
      if (user?.role === "practitioner") {
        payload = {
          ...payload,
          experience: profiledata?.experience ? +profiledata?.experience : 0,
          specialization: profiledata?.specialization,
        };
      }
      const response: any = await dispatch(UpdateProfile(payload));
      if (response?.success) {
        const resultData = response?.data?.data?.user;
        dispatch(setUserOnfirebase(resultData));
        setProfiledata(() => ({
          fullname: resultData?.fullname,
          email: resultData?.email,
          phone: resultData?.phone,
          address: resultData?.address,
          avatarUrl: resultData?.avatarUrl,
          experience: +resultData?.experience,
          specialization: resultData?.specialization,
          role: resultData?.role,
          healthRecords: resultData?.healthRecords,
        }));
        dispatch(authReducer.updateUser(resultData));
        forSuccess("Profile updated successfully");
        router.push(PRIVATE_PATH.HOME);
      }
      setIsLoading(false);
      setIsEditing(false);
    }
  };

  const handleRemoveRecord = (indexToRemove: number) => {
    setProfiledata((prev) => {
      if (!prev) return null;
      return {
        ...prev,
        healthRecords: prev?.healthRecords?.filter(
          (_, index) => index !== indexToRemove
        ),
      };
    });
  };

  const handleLogout = () => {
    dispatch(logout());
    forSuccess("Logged out successfully");
    router.push("/login");
  };

  const ClientSections = () => (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-8 duration-700">
      <section>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-sm font-bold text-black italic uppercase tracking-widest px-1">
            Health Records
          </h2>
          {/* Only show Add button if editing */}
          {isEditing && (
            <button
              onClick={() => {
                setRecordFile(null); // Ensure modal is fresh
                setIsAddRecordModalOpen(true);
              }}
              className="text-xs flex items-center gap-1 text-[#007AFF] font-bold bg-blue-50 px-3 py-1.5 rounded-full hover:bg-blue-100 transition-colors"
            >
              <FaPlus size={10} /> Add New
            </button>
          )}
        </div>

        {/* FILE LIST AREA */}
        <div className="flex flex-wrap gap-3">
          {profiledata?.healthRecords &&
            profiledata.healthRecords.length > 0 ? (
            profiledata.healthRecords.map((item, index) => (
              <div
                key={index}
                className="relative group bg-white border border-gray-200 pl-3 pr-4 py-3 rounded-xl shadow-sm flex items-center gap-3 min-w-[160px] max-w-[220px]"
              >
                {/* File Icon */}
                <div className="w-8 h-8 rounded-lg bg-blue-50 text-[#007AFF] flex items-center justify-center shrink-0">
                  <FaFileAlt size={14} />
                </div>

                {/* File Name */}
                <div className="min-w-0 flex-1">
                  <p
                    className="text-[11px] font-bold text-black truncate"
                    title={item.fileName}
                  >
                    {/* Fallback to 'Record X' if fileName is missing from API data */}
                    {item.fileName || `Record ${index + 1}`}
                  </p>
                  <p className="text-[9px] text-gray-400 font-bold uppercase">
                    PDF/JPG
                  </p>
                </div>

                {/* DELETE BUTTON (Top Right 'X') */}
                {isEditing && (
                  <button
                    type="button"
                    onClick={() => handleRemoveRecord(index)}
                    className="absolute -top-2 -right-2 bg-white text-gray-400 border border-gray-100 shadow-md rounded-full p-1.5 hover:text-red-500 hover:scale-110 transition-all z-10"
                  >
                    <FaTimes size={10} />
                  </button>
                )}
              </div>
            ))
          ) : (
            /* Empty State */
            <div className="w-full py-8 text-center border-2 border-dashed border-gray-100 rounded-2xl">
              <p className="text-xs text-gray-400 font-medium">
                No records added yet
              </p>
            </div>
          )}
        </div>
      </section>
    </div>
  );

  const profileImage = useMemo(() => {
    if (isEditing) {
      return `data:image/png;base64,${profiledata?.avatarUrl}`
    }
    if (!isEditing && profiledata?.avatarUrl && profiledata?.avatarUrl?.toLowerCase()?.includes("http")) {
      return profiledata?.avatarUrl;
    }
    return null;
  }, [profiledata?.avatarUrl]);

  return (
    <div className="min-h-screen w-full bg-[#f3f3f3] flex justify-center p-0">
      <div className="w-full h-full min-h-screen md:h-auto max-w-[390px] bg-white overflow-hidden shadow-2xl relative flex flex-col">
        <div className="flex-1 overflow-y-auto pb-24 scrollbar-hide">
          {/* Floating Header Background for visual depth */}
          <div className="bg-[#111] h-32 w-full absolute top-0 left-0 opacity-5 hidden md:block"></div>

          {/* Profile Header */}
          <div className="pt-12 pb-8 px-6 flex flex-col items-center relative">
            <div className="relative mb-8">
              <div className="w-32 h-32 rounded-[2.5rem] bg-[#F8F8F8] p-1.5 shadow-xl overflow-hidden border-4 border-white">
                <div className="w-full h-full rounded-[2rem] bg-white flex items-center justify-center text-gray-300 overflow-hidden relative">
                  {profileImage !== null &&
                    profileImage !== undefined ? (
                    <Image
                      src={profileImage}
                      alt="Profile"
                      fill
                      className="object-cover"
                    />
                  ) : (
                    <FaUser size={50} />
                  )}
                </div>
              </div>
              <button
                className="absolute -bottom-2 -right-2 bg-[#007AFF] text-white p-3 rounded-2xl shadow-lg hover:scale-110 active:scale-95 transition-all z-10 border-4 border-white"
                onClick={triggerFileInput}
                aria-label="Upload Profile Picture"
                disabled={!isEditing}
                title="Upload Profile Picture"
              >
                <FaCamera size={16} />
              </button>
              <input
                type="file"
                ref={fileInputRef}
                onChange={handleLocalImageUpload}
                accept="image/*"
                className="hidden"
              />
            </div>

            <div className="text-center space-y-2">
              <h3 className="text-3xl font-black text-black tracking-tight">
                {user?.fullname || ""}
              </h3>
              <div className="inline-flex items-center px-4 py-1 rounded-full text-[10px] font-black bg-blue-50 text-[#007AFF] uppercase tracking-widest">
                {user?.role || "Loading..."}
              </div>
            </div>

            <button
              onClick={() => handleEdit()}
              className={`mt-10 px-8 py-3 rounded-2xl text-[11px] font-black transition-all shadow-lg flex items-center gap-3 active:scale-95 ${isEditing
                ? "bg-[#007AFF] text-white shadow-blue-500/30"
                : "bg-black text-white hover:bg-gray-900 shadow-black/10"
                }`}
            >
              {!isEditing && <FaEdit size={12} />}
              {isEditing ? (
                isLoading ? (
                  <ThreeDots
                    height="20"
                    width="50"
                    radius="9"
                    color="#fff"
                    ariaLabel="three-dots-loading"
                    wrapperStyle={{ display: "block" }}
                    visible={true}
                  />
                ) : (
                  "Save Changes"
                )
              ) : (
                "Edit Profile"
              )}
            </button>
          </div>

          <div className="px-6 space-y-10 mt-6 animate-in fade-in slide-in-from-bottom-4 duration-700">
            {/* Personal Info */}
            <section>
              <div className="mb-6 px-1">
                <h2 className="text-[10px] font-black text-gray-400 uppercase tracking-[0.2em]">
                  Personal Details
                </h2>
              </div>
              <div className="space-y-5">
                <Input
                  label="Full Name"
                  name="fullname"
                  placeholder="John Doe"
                  value={profiledata?.fullname || ""}
                  onChange={handleChange}
                  disabled={!isEditing}
                  className="!bg-[#F8F8F8] !border-none !text-black font-bold placeholder:text-gray-300"
                />
                <Input
                  label="Email"
                  name="email"
                  placeholder="john@example.com"
                  value={profiledata?.email || ""}
                  onChange={handleChange}
                  disabled={!!profiledata?.email}
                  className="!bg-[#F8F8F8] !border-none !text-black font-bold placeholder:text-gray-300"
                />
                <Input
                  label="Phone"
                  name="phone"
                  placeholder="+1 234 567 890"
                  value={profiledata?.phone || ""}
                  onChange={handleChange}
                  disabled={!isEditing}
                  className="!bg-[#F8F8F8] !border-none !text-black font-bold placeholder:text-gray-300"
                />
                <Input
                  label="Address"
                  name="address"
                  placeholder="123 Main St"
                  value={profiledata?.address || ""}
                  onChange={handleChange}
                  disabled={!isEditing}
                  className="!bg-[#F8F8F8] !border-none !text-black font-bold placeholder:text-gray-300"
                />
              </div>
            </section>
            {/* Role Specific Sections */}
            <div className="pb-12">
              {user?.role === "practitioner" ? (
                <>
                  <Input
                    label="Experience"
                    name="experience"
                    type="text"
                    placeholder="3 years"
                    value={profiledata?.experience || ""}
                    onChange={handleChange}
                    disabled={!isEditing}
                    className="!bg-[#F8F8F8] !border-none !text-black font-bold placeholder:text-gray-300"
                  />
                  <Input
                    label="Specialisation"
                    name="specialization"
                    placeholder="+1 234 567 890"
                    value={profiledata?.specialization || ""}
                    onChange={handleChange}
                    disabled={!isEditing}
                    className="!bg-[#F8F8F8] !border-none !text-black font-bold placeholder:text-gray-300"
                  />
                </>
              ) : (
                <ClientSections />
              )}
            </div>
            <button
              onClick={handleLogout}
              className=" cursor-pointer mt-10 px-8 py-3 rounded-2xl text-[11px] font-black transition-all shadow-lg flex items-center gap-3 active:scale-95 bg-[#e13d10] text-white shadow-blue-500/30 mx-auto"
            >
              <FaSignOutAlt size={20} />
              Logout
            </button>
          </div>
        </div>
      </div>
      <Modal
        isOpen={isAddRecordModalOpen}
        onClose={() => setIsAddRecordModalOpen(false)}
        title="Add Health Record"
      >
        <div className="space-y-6">
          {/* <Input
            label="Record Title"
            placeholder="e.g. Blood Test Report"
            value={recordTitle || ""}
            onChange={(e) => setRecordTitle(e.target.value)}
            autoFocus
          /> */}
          <div className="group">
            <label className="block text-sm font-medium text-black mb-2 group-focus-within:text-[#007AFF] transition-colors">
              File Attachment
            </label>
            <div
              className={`relative border-2 border-dashed rounded-2xl p-8 transition-all text-center cursor-pointer ${recordFile
                ? "border-[#007AFF] bg-blue-50/30"
                : "border-gray-200 hover:border-[#007AFF] hover:bg-blue-50/50"
                }`}
            >
              <input
                type="file"
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                onChange={handleFileSelection}
                accept=".pdf,.jpg,.jpeg,.png"
              />
              <div className="flex flex-col items-center gap-3 pointer-events-none">
                <div
                  className={`w-12 h-12 rounded-2xl flex items-center justify-center transition-colors ${recordFile
                    ? "bg-[#007AFF] text-white"
                    : "bg-gray-100 text-gray-400 group-hover:text-[#007AFF] group-hover:bg-blue-100"
                    }`}
                >
                  <FaFileMedical size={24} />
                </div>
                <div className="space-y-1">
                  <p
                    className={`text-sm font-bold transition-colors ${recordFile ? "text-[#007AFF]" : "text-gray-600"
                      }`}
                  >
                    {recordFile ? recordFile?.name : "Tap to upload file"}
                  </p>
                  <p className="text-[10px] uppercase tracking-wide font-bold text-gray-400">
                    {recordFile
                      ? (recordFile.size / 1024 / 1024).toFixed(2) + " MB"
                      : "PDF, JPG up to 10MB"}
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="pt-2 flex gap-3">
            <Button
              type="button"
              className="flex-[2] rounded-xl shadow-lg shadow-blue-500/20"
              onClick={handleAddRecord}
              disabled={!isEditing}
            >
              Save Record
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
