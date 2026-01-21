import { useState, useEffect, useCallback } from "react";

interface LocationData {
  lat: number;
  lon: number;
  street?: string;
  district?: string;
  city?: string;
  state?: string;
  country?: string;
  displayText?: string;
}

interface UseLocationReturn {
  location: LocationData | null;
  isLoading: boolean;
  error: string | null;
}

export const useLocation = (): UseLocationReturn => {
  const [location, setLocation] = useState<LocationData | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const getCacheKey = (lat: number, lon: number): string => {
    const roundedLat = lat.toFixed(4);
    const roundedLon = lon.toFixed(4);
    return `geocode_${roundedLat}_${roundedLon}`;
  };

  const getCachedGeocode = (
    lat: number,
    lon: number,
    allowExpired: boolean = false
  ): LocationData | null => {
    try {
      const cacheKey = getCacheKey(lat, lon);
      const cached = localStorage.getItem(cacheKey);
      if (cached) {
        const locationData = JSON.parse(cached) as LocationData;
        const cacheTime = localStorage.getItem(`${cacheKey}_time`);
        if (cacheTime) {
          const age = Date.now() - parseInt(cacheTime, 10);
          const isValid = age < 7 * 24 * 60 * 60 * 1000;
          if (isValid || allowExpired) {
            return locationData;
          }
        } else {
          return locationData;
        }
      }
    } catch (err) {
      console.log("Failed to get cached geocode:", err);
    }
    return null;
  };

  const cacheGeocode = (
    lat: number,
    lon: number,
    locationData: LocationData
  ): void => {
    try {
      const cacheKey = getCacheKey(lat, lon);
      localStorage.setItem(cacheKey, JSON.stringify(locationData));
      localStorage.setItem(`${cacheKey}_time`, Date.now().toString());
    } catch (err) {
      console.log("Failed to cache geocode:", err);
    }
  };

  const reverseGeocode = useCallback(
    async (lat: number, lon: number): Promise<LocationData> => {
      const isOffline = !navigator.onLine;
      const cached = getCachedGeocode(lat, lon, isOffline);
      if (cached) {
        return cached;
      }

      if (isOffline) {
        const fallback: LocationData = {
          lat,
          lon,
          displayText: `${lat.toFixed(4)}, ${lon.toFixed(4)}`,
        };
        return fallback;
      }

      try {
        const response = await fetch(
          `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lon}&zoom=16&addressdetails=1`,
          {
            headers: {
              "User-Agent": "TelemedicineApp/1.0",
            },
          }
        );

        if (!response.ok) throw new Error("Geocoding failed");

        const data = await response.json();

        const street =
          data.address?.road ||
          data.address?.street ||
          data.address?.pedestrian ||
          data.address?.highway ||
          data.address?.path ||
          "";

        const district =
          data.address?.suburb ||
          data.address?.neighbourhood ||
          data.address?.quarter ||
          data.address?.district ||
          data.address?.locality ||
          data.address?.sublocality ||
          "";

        const city =
          data.address?.city ||
          data.address?.town ||
          data.address?.village ||
          data.address?.municipality ||
          data.address?.county ||
          "";

        const state = data.address?.state || data.address?.state_district || "";

        const country = data.address?.country || "";

        const parts = [];

        if (street) parts.push(street);
        if (district) parts.push(district);
        if (city) parts.push(city);
        if (state) parts.push(state);

        const displayText =
          parts.length > 0
            ? parts.join(", ")
            : `${lat.toFixed(4)}, ${lon.toFixed(4)}`;

        const locationData: LocationData = {
          lat,
          lon,
          street,
          district,
          city,
          state,
          country,
          displayText,
        };

        cacheGeocode(lat, lon, locationData);

        return locationData;
      } catch (err) {
        console.log("Reverse geocoding failed:", err);
        const expiredCache = getCachedGeocode(lat, lon, true);
        if (expiredCache) {
          return expiredCache;
        }
        return {
          lat,
          lon,
          displayText: `${lat.toFixed(4)}, ${lon.toFixed(4)}`,
        };
      }
    },
    []
  );

  const getLocation = useCallback(() => {
    if (!navigator.geolocation) {
      setError("Geolocation is not supported by your browser");
      setIsLoading(false);
      return;
    }
    setIsLoading(true);
    setError(null);
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const coords = {
          lat: position.coords.latitude,
          lon: position.coords.longitude,
        };

        localStorage.setItem("hasAskedLocationPermission", "true");
        window.dispatchEvent(new CustomEvent("locationPermissionChanged"));
        const locationData = await reverseGeocode(coords.lat, coords.lon);
        setLocation(locationData);
        setIsLoading(false);
        localStorage.setItem("userLocation", JSON.stringify(locationData));
      },
      (err) => {
        setIsLoading(false);

        window.dispatchEvent(new CustomEvent("locationPermissionChanged"));

        if (err.code === err.PERMISSION_DENIED) {
          setError("Location permission denied");
        } else if (err.code === err.POSITION_UNAVAILABLE) {
          setError("Location unavailable");
        } else if (err.code === err.TIMEOUT) {
          setError("Location request timed out");
        } else {
          setError("Unable to get location");
        }
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0,
      }
    );
  }, [reverseGeocode]);

  useEffect(() => {
    if (navigator.permissions) {
      const checkPermission = async () => {
        const result = await navigator.permissions.query({
          name: "geolocation",
        });
        return result;
      };
      checkPermission().then((result) => {
        if (result.state === "granted") {
          return getLocation();
        }
        if (result.state === "prompt") {
          return getLocation();
        }
      });
    }
  }, [getLocation]);

  useEffect(() => {
    const hasAskedPermission = localStorage.getItem(
      "hasAskedLocationPermission"
    );
    const cachedLocation = localStorage.getItem("userLocation");

    if (cachedLocation) {
      try {
        setLocation(JSON.parse(cachedLocation));
      } catch (e) {
        console.log("Failed to parse cached location:", e);
      }
    }

    if (!hasAskedPermission && navigator.geolocation) {
      getLocation();
    }

    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === "userLocation" && e.newValue) {
        try {
          setLocation(JSON.parse(e.newValue));
        } catch (error) {
          console.log("Failed to parse location from storage event:", error);
        }
      }
    };

    const handleLocationUpdate = (e: CustomEvent) => {
      if (e.detail) {
        setLocation(e.detail);
      }
    };

    window.addEventListener("storage", handleStorageChange as EventListener);
    window.addEventListener(
      "locationUpdated",
      handleLocationUpdate as EventListener
    );

    return () => {
      window.removeEventListener(
        "storage",
        handleStorageChange as EventListener
      );
      window.removeEventListener(
        "locationUpdated",
        handleLocationUpdate as EventListener
      );
    };
  }, [getLocation]);

  return {
    location,
    isLoading,
    error,
  };
};
