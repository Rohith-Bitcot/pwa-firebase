"use client";

import React, { useState, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import SimpleReactValidator from "simple-react-validator";
import { login } from "@/store/actions/userActions";
import { useAppDispatch } from "@/store/hooks";
import { forError, forSuccess } from "@/utils/CommonService";
import { LoginResponse } from "@/types/authType";
import { PRIVATE_PATH } from "@/utils/constant";

export default function LoginPage() {
  const DefaultForm = {
    email: "",
    password: "",
  };
  const dispatch = useAppDispatch();
  const router = useRouter();
  const [formData, setFormData] = useState(DefaultForm);
  const [forceUpdate, setForceUpdate] = useState(0);
  const [isLoading, setIsLoading] = useState(false);

  // Initialize validator
  const validator = useRef(
    new SimpleReactValidator({
      className: "text-sm text-red-500 mt-1",
      messages: {
        email: "Please enter a valid email address.",
        required: "This field is required.",
        min: "Password must be at least :min characters.",
      },
    })
  );

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));

    // Only show messages for this field if the validator has already been triggered (e.g. after a failed submit)
    if (validator.current.allValid() === false) {
      validator.current.showMessageFor(name);
      setForceUpdate((prev) => prev + 1);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    if (validator.current.allValid()) {
      try {
        const response = (await dispatch(login(formData))) as LoginResponse;
        if (response?.success) {
          forSuccess(response?.data?.message || "Logged in successfully.");
          if (!response?.data?.data?.user?.address && !response?.data?.data?.user?.phone) {
            router.push(PRIVATE_PATH.PROFILE);
            setIsLoading(false);
            return;
          }

          router.push(PRIVATE_PATH.HOME);
        } else {
          forError(response?.data?.message || "Error logging in");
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
          <div className="text-center space-y-2 mb-10">
            <div className="bg-[#2030DC] w-12 h-12 rounded-xl flex items-center justify-center text-white text-xs font-bold mx-auto mb-4 shadow-lg shadow-blue-500/20">
              PWA
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-black">
              Welcome Back
            </h1>
            <p className="text-gray-500 text-sm">Sign in to continue</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6" noValidate>
            <div className="space-y-5">
              <Input
                label="Email Address"
                name="email"
                type="email"
                placeholder="john@example.com"
                value={formData.email}
                onChange={handleChange}
                error={
                  validator.current.message(
                    "email",
                    formData.email,
                    "required|email"
                  )
                    ? validator.current.getErrorMessages().email
                    : undefined
                }
                className="!bg-[#F8F8F8] !border-none"
              />
              <Input
                label="Password"
                name="password"
                type="password"
                placeholder="••••••••"
                value={formData.password}
                onChange={handleChange}
                error={
                  validator.current.message(
                    "password",
                    formData.password,
                    "required|min:6"
                  )
                    ? validator.current.getErrorMessages().password
                    : undefined
                }
                className="!bg-[#F8F8F8] !border-none"
              />
              <div className="flex justify-end">
                <Link
                  href="/forgot-password"
                  hidden
                  className="text-sm font-medium text-[#007AFF] hover:underline"
                >
                  Forgot password?
                </Link>
              </div>
            </div>

            <div className="pt-4">
              <Button type="submit" fullWidth isLoading={isLoading}>
                Sign In
              </Button>
            </div>

            <div className="text-center mt-8">
              <p className="text-sm text-gray-500">
                {"Don't have an account?"}
                <Link
                  href="/signup"
                  className="font-semibold text-[#007AFF] hover:underline"
                >
                  Sign up
                </Link>
              </p>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
