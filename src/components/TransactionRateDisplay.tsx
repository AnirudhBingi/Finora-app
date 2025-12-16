import React, { useState, useEffect } from 'react';
import { View, Text } from 'react-native';
import { useEnhancedCurrencyService } from '../hooks/useEnhancedCurrencyService';

type Props = {
  amount: number;
  from: string;
  to: string;
  date: Date;
};

// Use the consolidated currency service for conversion

const TransactionRateDisplay = ({ amount, from, to, date }: Props) => {
  const [converted, setConverted] = useState<number | null>(null);
  const enhancedCurrencyService = useEnhancedCurrencyService();

  useEffect(() => {
    // Historical conversion support is handled via locked rates in EnhancedCurrencyService when needed
    if (!enhancedCurrencyService) {
      setConverted(null);
      return;
    }
    let isMounted = true;
    enhancedCurrencyService.convertAmount(amount, from, to).then((value) => {
      if (isMounted) {
        setConverted(value);
      }
    }).catch(() => {
      if (isMounted) {
        setConverted(null);
      }
    });
    return () => {
      isMounted = false;
    };
  }, [amount, from, to, date, enhancedCurrencyService]);

  return (
    <View>
      <Text>{amount} {from} = {converted?.toFixed(2)} {to} (on {date.toLocaleDateString()})</Text>
    </View>
  );
};

export default TransactionRateDisplay; 