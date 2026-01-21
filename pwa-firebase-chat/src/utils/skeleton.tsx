"use client"
import Skeleton from "react-loading-skeleton";
import "react-loading-skeleton/dist/skeleton.css";

export const RenderSkeleton = () => {
    return (
        <div
            style={{
                background: "white",
                border: "1px solid #ebebebff",
                borderRadius: "16px",
                padding: "16px",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: "16px",
                width: "100%",
                marginBottom: "12px",
            }}
        >
            <div
                style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "16px",
                    flex: 1,
                }}
            >
                {/* Avatar Skeleton */}
                <Skeleton
                    circle
                    width={36}
                    height={36}
                    highlightColor="#ebebebff"
                    containerClassName="flex-shrink-0"
                />

                {/* Text Skeleton */}
                <div
                    style={{
                        display: "flex",
                        flexDirection: "column",
                        gap: "4px",
                        width: "100%",
                    }}
                >
                    <Skeleton
                        width={140}
                        height={14}
                        style={{ marginBottom: 4 }}
                        highlightColor="#ebebebff"
                    />
                    <Skeleton width={100} height={12} highlightColor="#ebebebff" />
                </div>
            </div>

            <Skeleton
                width={90}
                height={36}
                borderRadius={20}
                highlightColor="#ebebebff"
            />
        </div>
    );
};