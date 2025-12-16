import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useTheme } from '../../context/ThemeContext';
import Animated, { FadeInDown, SlideInRight } from 'react-native-reanimated';

interface FormValidationProps {
  errors: Record<string, string>;
  fieldName: string;
  showValidation?: boolean;
}

export const FormValidation: React.FC<FormValidationProps> = ({
  errors,
  fieldName,
  showValidation = true,
}) => {
  const { colors } = useTheme();
  const error = errors[fieldName];

  if (!error || !showValidation) {
    return null;
  }

  return (
    <Animated.View
      entering={FadeInDown.duration(200)}
      style={styles.container}
    >
      <Text style={[styles.errorText, { color: colors.error }]}>
        {error}
      </Text>
    </Animated.View>
  );
};

interface FormValidationSummaryProps {
  errors: Record<string, string>;
  showValidation?: boolean;
}

export const FormValidationSummary: React.FC<FormValidationSummaryProps> = ({
  errors,
  showValidation = true,
}) => {
  const { colors } = useTheme();
  const errorCount = Object.keys(errors).length;

  if (errorCount === 0 || !showValidation) {
    return null;
  }

  return (
    <Animated.View
      entering={SlideInRight.duration(300)}
      style={[styles.summaryContainer, { backgroundColor: colors.error + '10' }]}
    >
      <Text style={[styles.summaryText, { color: colors.error }]}>
        Please fix {errorCount} error{errorCount > 1 ? 's' : ''} below
      </Text>
    </Animated.View>
  );
};

interface FormFieldProps {
  label: string;
  required?: boolean;
  children: React.ReactNode;
  error?: string;
  showValidation?: boolean;
}

export const FormField: React.FC<FormFieldProps> = ({
  label,
  required = false,
  children,
  error,
  showValidation = true,
}) => {
  const { colors } = useTheme();

  return (
    <View style={styles.fieldContainer}>
      <Text style={[styles.label, { color: colors.textPrimary }]}>
        {label}
        {required && <Text style={{ color: colors.error }}> *</Text>}
      </Text>
      {children}
      {error && showValidation && (
        <Animated.View entering={FadeInDown.duration(200)}>
          <Text style={[styles.fieldError, { color: colors.error }]}>
            {error}
          </Text>
        </Animated.View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginTop: 4,
  },
  errorText: {
    fontSize: 12,
    fontWeight: '500',
  },
  summaryContainer: {
    padding: 12,
    borderRadius: 8,
    marginBottom: 16,
  },
  summaryText: {
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'center',
  },
  fieldContainer: {
    marginBottom: 16,
  },
  label: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 8,
  },
  fieldError: {
    fontSize: 12,
    fontWeight: '500',
    marginTop: 4,
  },
});

export default FormValidation;
