import { useState, useMemo } from 'react';

export type CurrencyMode = "selection" | "local" | "home";

interface Currency {
  code: string;
  symbol: string;
}

export const useCurrencyManager = () => {
  const [selectedMode, setSelectedMode] = useState<CurrencyMode>("local");

  const localCurrency: Currency = { code: "USD", symbol: "$" };
  const homeCurrency: Currency = { code: "INR", symbol: "₹" };
  
  const currentCurrency = useMemo(() => 
    selectedMode === "local" ? localCurrency : homeCurrency,
    [selectedMode]
  );
  
  const isHomeCountry = useMemo(() => 
    selectedMode === "home",
    [selectedMode]
  );

  const switchToLocal = () => setSelectedMode("local");
  const switchToHome = () => setSelectedMode("home");
  const showSelection = () => setSelectedMode("selection");

  // Helper to get component-safe mode (excludes "selection")
  const componentMode = useMemo(() => 
    selectedMode === "selection" ? "local" : selectedMode,
    [selectedMode]
  );

  return {
    selectedMode,
    componentMode,
    currentCurrency,
    isHomeCountry,
    localCurrency,
    homeCurrency,
    switchToLocal,
    switchToHome,
    showSelection,
  };
};
