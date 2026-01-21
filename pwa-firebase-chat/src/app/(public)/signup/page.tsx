"use client";

import React, { useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Card } from "@/components/ui/Card";
import { FaUser, FaUserMd } from "react-icons/fa";
import SimpleReactValidator from "simple-react-validator";
import { signup } from "@/store/actions/userActions";
import { forError, forSuccess } from "@/utils/CommonService";
import { RegisterRes, RegisterType } from "@/types/authType";
import { useAppDispatch } from "@/store/hooks";

type Role = "client" | "practitioner" | null;

const DefaultForm = {
  fullName: "",
  email: "",
  password: "",
  confirmPassword: "",
  role: "",
};

export default function SignupPage() {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const [role, setRole] = useState<Role>(null);
  const [formData, setFormData] = useState(DefaultForm);
  const [forceUpdate, setForceUpdate] = useState(0);
  const [isLoading, setIsLoading] = useState(false);

  const validator = useRef(
    new SimpleReactValidator({
      className: "text-sm text-red-500 mt-1",
      messages: {
        email: "Please enter a valid email address.",
        required: "This field is required.",
        min: "Password must be at least :min characters.",
        in: "Passwords do not match.",
      },
    })
  );
  const handleRoleSelect = (selectedRole: Role) => {
    setRole(selectedRole);
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));

    if (validator.current.allValid() === false) {
      validator.current.showMessageFor(name);
      setForceUpdate(forceUpdate + 1);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!role) return;
    setIsLoading(true);
    if (
      validator.current.allValid() &&
      formData?.password === formData?.confirmPassword
    ) {
      const payload: RegisterType = {
        fullname: formData?.fullName,
        email: formData?.email,
        password: formData?.password,
        role: role,
      };
      try {
        const response = (await dispatch(signup(payload))) as RegisterRes;
        if (response?.success) {
          forSuccess(
            response?.data?.message ||
            `Account created successfully. Please log in.`
          );
          router.push("/login");
        } else {
          forError(response?.data?.message || "Error creating account");
        }
      } catch (error) {
        console.log(error);
        forError("Error logging in");
      }
    } else {
      validator.current.showMessages();
      setForceUpdate(forceUpdate + 1);
    }
    setIsLoading(false);
  };

  return (
    <div className="min-h-screen w-full bg-[#f3f3f3] flex items-center justify-center p-0">
      <div className="w-full h-full min-h-screen md:h-auto max-w-[390px] bg-white overflow-hidden shadow-2xl relative flex flex-col">
        <div className="flex-1 p-8 flex flex-col justify-center animate-in fade-in zoom-in-95 duration-500">
          <div className="text-center space-y-2 mb-8">
            <div className="bg-[#2030DC] w-12 h-12 rounded-xl flex items-center justify-center text-white text-xs font-bold mx-auto mb-4 shadow-lg shadow-blue-500/20">
              PWA
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-black">
              Create Account
            </h1>
            <p className="text-gray-500 text-sm">Join us today</p>
          </div>

          {!role ? (
            <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-700">
              <div className="grid grid-cols-2 gap-4">
                <Card
                  onClick={() => handleRoleSelect("client")}
                  className="flex flex-col items-center justify-center gap-3 border-none !bg-[#F8F8F8] hover:!bg-[#F0F0F0] transition-all cursor-pointer h-32 rounded-2xl group shadow-none"
                >
                  <div className="p-3 rounded-full bg-blue-100 text-[#007AFF] group-hover:scale-110 transition-transform duration-300">
                    <FaUser size={20} />
                  </div>
                  <span className="font-bold text-sm text-black">Client</span>
                </Card>

                <Card
                  onClick={() => handleRoleSelect("practitioner")}
                  className="flex flex-col items-center justify-center gap-3 border-none !bg-[#F8F8F8] hover:!bg-[#F0F0F0] transition-all cursor-pointer h-32 rounded-2xl group shadow-none"
                >
                  <div className="p-3 rounded-full bg-blue-50 text-[#00ACE8] group-hover:scale-110 transition-transform duration-300">
                    <FaUserMd size={20} />
                  </div>
                  <span className="font-bold text-sm text-black">
                    Practitioner
                  </span>
                </Card>
              </div>

              <div className="text-center mt-10">
                <p className="text-sm text-gray-500">
                  Already have an account?{" "}
                  <Link
                    href="/login"
                    className="font-semibold text-[#007AFF] hover:underline transition-colors"
                  >
                    Login
                  </Link>
                </p>
              </div>
            </div>
          ) : (
            <form
              onSubmit={handleSubmit}
              className="space-y-6 animate-in fade-in slide-in-from-right-8 duration-500"
            >
              <div className="flex items-center justify-between mb-2">
                <button
                  type="button"
                  onClick={() => setRole(null)}
                  className="text-sm text-gray-400 hover:text-black flex items-center gap-1 font-medium transition-colors"
                >
                  ← Back
                </button>
                <span className="text-xs font-bold px-3 py-1 rounded-full bg-blue-50 text-[#007AFF] capitalize tracking-wide">
                  {role}
                </span>
              </div>

              <div className="space-y-4">
                <Input
                  label="Full Name"
                  name="fullName"
                  placeholder="John Doe"
                  value={formData.fullName}
                  onChange={handleChange}
                  className="!bg-[#F8F8F8] !border-none"
                  error={
                    validator.current.message(
                      "fullName",
                      formData.fullName,
                      "required"
                    )
                      ? validator.current.getErrorMessages().fullName
                      : undefined
                  }
                />
                <Input
                  label="Email Address"
                  name="email"
                  type="email"
                  placeholder="john@example.com"
                  value={formData.email}
                  onChange={handleChange}
                  className="!bg-[#F8F8F8] !border-none"
                  error={
                    validator.current.message(
                      "email",
                      formData.email,
                      "required|email"
                    )
                      ? validator.current.getErrorMessages().email
                      : undefined
                  }
                />
                <Input
                  label="Password"
                  name="password"
                  type="password"
                  placeholder="••••••••"
                  value={formData.password}
                  onChange={handleChange}
                  className="!bg-[#F8F8F8] !border-none"
                  error={
                    validator.current.message(
                      "password",
                      formData.password,
                      "required|min:6"
                    )
                      ? validator.current.getErrorMessages().password
                      : undefined
                  }
                />
                <Input
                  label="Confirm Password"
                  name="confirmPassword"
                  type="password"
                  placeholder="••••••••"
                  value={formData.confirmPassword}
                  onChange={handleChange}
                  className="!bg-[#F8F8F8] !border-none"
                  error={
                    validator.current.message(
                      "confirmPassword",
                      formData.confirmPassword,
                      `required|in:${formData.password}`
                    )
                      ? validator.current.getErrorMessages().confirmPassword
                      : undefined
                  }
                />
              </div>

              <div className="pt-2">
                <Button type="submit" fullWidth isLoading={isLoading}>
                  Create Account
                </Button>
              </div>

              <p className="text-center text-sm text-gray-500 mt-6">
                Already have an account?{" "}
                <Link
                  href="/login"
                  className="font-semibold text-[#007AFF] hover:underline"
                >
                  Login
                </Link>
              </p>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
