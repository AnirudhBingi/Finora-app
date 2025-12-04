import React from 'react';
import { View, Text } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Animated, { FadeInUp } from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { useTheme } from '../context/ThemeContext';

interface CompatibilityFactor {
  label: string;
  matches: boolean;
  detail?: string;
}

interface CompatibilityCardProps {
  compatibilityPercentage: number;
  matchingFactors: CompatibilityFactor[];
  mismatchingFactors?: CompatibilityFactor[];
  compact?: boolean;
}

export default function CompatibilityCard({
  compatibilityPercentage,
  matchingFactors,
  mismatchingFactors = [],
  compact = false,
}: CompatibilityCardProps) {
  const { colors } = useTheme();

  const getCompatibilityColor = (percentage: number): [string, string] => {
    if (percentage >= 80) return ['#10B981', '#059669']; // Green - Excellent
    if (percentage >= 60) return ['#3B82F6', '#2563EB']; // Blue - Good
    if (percentage >= 40) return ['#F59E0B', '#D97706']; // Orange - Fair
    return ['#EF4444', '#DC2626']; // Red - Poor
  };

  const getCompatibilityLabel = (percentage: number) => {
    if (percentage >= 80) return 'Excellent Match!';
    if (percentage >= 60) return 'Good Match';
    if (percentage >= 40) return 'Fair Match';
    return 'Low Compatibility';
  };

  const compatibilityGradient = getCompatibilityColor(compatibilityPercentage);

  if (compact) {
    // Compact mode - just show percentage
    return (
      <View style={{
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: compatibilityGradient[0] + '20',
        paddingVertical: 6,
        paddingHorizontal: 10,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: compatibilityGradient[0] + '40',
      }}>
        <Ionicons name="people" size={14} color={compatibilityGradient[0]} />
        <Text style={{
          fontSize: 13,
          fontWeight: '700',
          color: compatibilityGradient[0],
          marginLeft: 6,
        }}>
          {compatibilityPercentage}% Compatible
        </Text>
      </View>
    );
  }

  // Full card mode
  return (
    <Animated.View entering={FadeInUp}>
      <LinearGradient
        colors={compatibilityGradient}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={{
          borderRadius: 16,
          padding: 20,
          shadowColor: compatibilityGradient[0],
          shadowOffset: { width: 0, height: 4 },
          shadowOpacity: 0.3,
          shadowRadius: 8,
          elevation: 5,
        }}
      >
        {/* Header */}
        <View style={{ alignItems: 'center', marginBottom: 16 }}>
          <View style={{
            width: 64,
            height: 64,
            borderRadius: 32,
            backgroundColor: 'rgba(255,255,255,0.2)',
            alignItems: 'center',
            justifyContent: 'center',
            marginBottom: 12,
          }}>
            <Ionicons name="people" size={32} color="white" />
          </View>
          <Text style={{
            fontSize: 16,
            fontWeight: '600',
            color: 'rgba(255,255,255,0.9)',
            marginBottom: 4,
          }}>
            COMPATIBILITY SCORE
          </Text>
          <Text style={{
            fontSize: 48,
            fontWeight: '800',
            color: 'white',
            lineHeight: 48,
          }}>
            {compatibilityPercentage}%
          </Text>
          <Text style={{
            fontSize: 14,
            fontWeight: '600',
            color: 'rgba(255,255,255,0.9)',
            marginTop: 4,
          }}>
            {getCompatibilityLabel(compatibilityPercentage)}
          </Text>
        </View>

        {/* Matching Factors */}
        {matchingFactors.length > 0 && (
          <View style={{
            backgroundColor: 'rgba(255,255,255,0.15)',
            borderRadius: 12,
            padding: 12,
            marginBottom: mismatchingFactors.length > 0 ? 12 : 0,
          }}>
            <Text style={{
              fontSize: 13,
              fontWeight: '700',
              color: 'white',
              marginBottom: 8,
            }}>
              ✅ What Matches
            </Text>
            {matchingFactors.map((factor, index) => (
              <View key={index} style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 6 }}>
                <Ionicons name="checkmark-circle" size={16} color="white" style={{ marginRight: 8 }} />
                <Text style={{
                  fontSize: 13,
                  color: 'white',
                  flex: 1,
                }}>
                  {factor.label}
                  {factor.detail && (
                    <Text style={{ fontSize: 11, opacity: 0.8 }}>
                      {' '}• {factor.detail}
                    </Text>
                  )}
                </Text>
              </View>
            ))}
          </View>
        )}

        {/* Mismatching Factors */}
        {mismatchingFactors.length > 0 && (
          <View style={{
            backgroundColor: 'rgba(255,255,255,0.1)',
            borderRadius: 12,
            padding: 12,
          }}>
            <Text style={{
              fontSize: 13,
              fontWeight: '700',
              color: 'rgba(255,255,255,0.9)',
              marginBottom: 8,
            }}>
              ⚠️ Differences
            </Text>
            {mismatchingFactors.map((factor, index) => (
              <View key={index} style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 6 }}>
                <Ionicons name="alert-circle" size={16} color="rgba(255,255,255,0.7)" style={{ marginRight: 8 }} />
                <Text style={{
                  fontSize: 13,
                  color: 'rgba(255,255,255,0.8)',
                  flex: 1,
                }}>
                  {factor.label}
                  {factor.detail && (
                    <Text style={{ fontSize: 11, opacity: 0.7 }}>
                      {' '}• {factor.detail}
                    </Text>
                  )}
                </Text>
              </View>
            ))}
          </View>
        )}

        {/* Footer Note */}
        <Text style={{
          fontSize: 11,
          color: 'rgba(255,255,255,0.7)',
          textAlign: 'center',
          marginTop: 12,
          fontStyle: 'italic',
        }}>
          Based on {matchingFactors.length + mismatchingFactors.length} compatibility factors
        </Text>
      </LinearGradient>
    </Animated.View>
  );
}

// Utility to convert algorithm results to UI-friendly format
export function formatCompatibilityFactors(
  matchingFactors: string[],
  mismatchingFactors: string[]
): {
  matching: CompatibilityFactor[];
  mismatching: CompatibilityFactor[];
} {
  return {
    matching: matchingFactors.map(factor => ({
      label: factor,
      matches: true,
    })),
    mismatching: mismatchingFactors.map(factor => ({
      label: factor,
      matches: false,
    })),
  };
}

