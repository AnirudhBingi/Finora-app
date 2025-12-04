import React, { useState, useEffect } from 'react';
import { View, Text, Button, StyleSheet } from 'react-native';
import { useEnhancedCurrencyService } from '../hooks/useEnhancedCurrencyService';

type Props = {
  from: string;
  to: string;
  compact?: boolean;
};

// Use the consolidated currency service for rates

const ExchangeRateDisplay = ({ from, to, compact = false }: Props) => {
  const [rate, setRate] = useState<number | null>(null);
  const enhancedCurrencyService = useEnhancedCurrencyService();

  useEffect(() => {
    if (!enhancedCurrencyService) {
      setRate(null);
      return;
    }
    let isMounted = true;
    enhancedCurrencyService.getExchangeRate(from, to)
      .then((value) => {
        if (isMounted) {
          setRate(value);
        }
      })
      .catch(() => {
        if (isMounted) {
          setRate(null);
        }
      });
    return () => {
      isMounted = false;
    };
  }, [from, to, enhancedCurrencyService]);

  const refresh = () => {
    if (!enhancedCurrencyService) {
      return;
    }
    enhancedCurrencyService.getExchangeRate(from, to).then(setRate).catch(() => setRate(null));
  };

  if (compact) {
    return <Text>1 {from} = {rate?.toFixed(4)} {to}</Text>;
  }

  return (
    <View style={styles.container}>
      <Text>Exchange Rate: 1 {from} = {rate?.toFixed(4)} {to}</Text>
      <Button title="Refresh" onPress={refresh} />
    </View>
  );
};

const styles = StyleSheet.create({
  container: { padding: 8, backgroundColor: '#f0f0f0', borderRadius: 4 },
});

export default ExchangeRateDisplay; 