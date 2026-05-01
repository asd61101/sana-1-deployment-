import { useEffect, useState } from "react";
import { getAppConfigRequest } from "../services/products";

const EMPTY_CONFIG = {
  datePresets: [],
  modules: {
    products: { statusOptions: [] },
    expenses: { categoryOptions: [] },
    testing: { statusOptions: [] },
    shipments: { shipmentStatusOptions: [], paymentStatusOptions: [] },
  },
};

export default function useAppConfig() {
  const [config, setConfig] = useState(EMPTY_CONFIG);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let mounted = true;

    const loadConfig = async () => {
      try {
        const response = await getAppConfigRequest();
        if (!mounted) return;
        setConfig(response?.data || EMPTY_CONFIG);
      } catch (fetchError) {
        if (!mounted) return;
        setError(
          fetchError instanceof Error
            ? fetchError.message
            : "Unable to load app config.",
        );
        setConfig(EMPTY_CONFIG);
      } finally {
        if (mounted) setIsLoading(false);
      }
    };

    loadConfig();

    return () => {
      mounted = false;
    };
  }, []);

  return { config, isLoading, error };
}
