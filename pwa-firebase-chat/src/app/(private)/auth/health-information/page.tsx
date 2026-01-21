"use client";
import React from "react";
import dynamic from "next/dynamic";

const HealthInformation = dynamic(
  () => import("@/components/health-information-card/index"),
  { ssr: false }
);

const HealthInformationPage = () => <HealthInformation />;

export default HealthInformationPage;
