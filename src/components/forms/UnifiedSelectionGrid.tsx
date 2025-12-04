import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useTheme } from '../../context/ThemeContext';
import Animated, { FadeInUp } from 'react-native-reanimated';

interface SelectionOption {
  id: string;
  label: string;
  icon?: string;
  color?: string;
  description?: string;
}

interface UnifiedSelectionGridProps {
  options: SelectionOption[];
  selectedValue: string;
  onSelect: (value: string) => void;
  columns?: number;
  title?: string;
  subtitle?: string;
}

export const UnifiedSelectionGrid: React.FC<UnifiedSelectionGridProps> = ({
  options,
  selectedValue,
  onSelect,
  columns = 2,
  title,
  subtitle,
}) => {
  const { colors } = useTheme();

  return (
    <View style={styles.container}>
      {(title || subtitle) && (
        <View style={styles.header}>
          {title && (
            <Text style={[styles.title, { color: colors.textPrimary }]}>
              {title}
            </Text>
          )}
          {subtitle && (
            <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
              {subtitle}
            </Text>
          )}
        </View>
      )}
      
      <View style={styles.grid}>
        {Array.from({ length: Math.ceil(options.length / columns) }, (_, rowIndex) => {
          const startIndex = rowIndex * columns;
          const endIndex = Math.min(startIndex + columns, options.length);
          const rowOptions = options.slice(startIndex, endIndex);
          
          return (
            <View key={rowIndex} style={styles.row}>
              {rowOptions.map((option, index) => {
                const isSelected = selectedValue === option.id;
                const isLastInRow = index === rowOptions.length - 1;
                
                return (
                  <Animated.View
                    key={option.id}
                    entering={FadeInUp.delay(index * 100)}
                    style={{ flex: 1, marginRight: isLastInRow ? 0 : 6 }}
                  >
                    <TouchableOpacity
                      style={styles.option}
                      onPress={() => onSelect(option.id)}
                      activeOpacity={0.8}
                    >
                      {isSelected ? (
                        <LinearGradient
                          colors={[option.color || colors.primary, option.color || colors.primary]}
                          style={styles.optionGradient}
                          start={{ x: 0, y: 0 }}
                          end={{ x: 1, y: 1 }}
                        >
                          {/* Icon */}
                          {option.icon && (
                            <View style={styles.iconContainerSelected}>
                              <Ionicons 
                                name={option.icon as any} 
                                size={16} 
                                color="white"
                              />
                            </View>
                          )}

                          {/* Content */}
                          <View style={styles.content}>
                            <Text style={styles.labelSelected}>
                              {option.label}
                            </Text>
                            
                            {option.description && (
                              <Text style={styles.descriptionSelected}>
                                {option.description}
                              </Text>
                            )}
                          </View>

                          {/* Selection indicator */}
                          <View style={styles.checkmark}>
                            <Ionicons name="checkmark-circle" size={16} color="white" />
                          </View>
                        </LinearGradient>
                      ) : (
                        <View style={[
                          styles.optionUnselected,
                          {
                            backgroundColor: colors.surface,
                            borderColor: colors.border,
                          }
                        ]}>
                          {/* Icon */}
                          {option.icon && (
                            <View style={[
                              styles.iconContainerUnselected,
                              { backgroundColor: (option.color || colors.primary) + '20' }
                            ]}>
                              <Ionicons 
                                name={option.icon as any} 
                                size={16} 
                                color={option.color || colors.primary}
                              />
                            </View>
                          )}

                          {/* Content */}
                          <View style={styles.content}>
                            <Text style={[
                              styles.labelUnselected,
                              { color: colors.textPrimary }
                            ]}>
                              {option.label}
                            </Text>
                            
                            {option.description && (
                              <Text style={[
                                styles.descriptionUnselected,
                                { color: colors.textSecondary }
                              ]}>
                                {option.description}
                              </Text>
                            )}
                          </View>
                        </View>
                      )}
                    </TouchableOpacity>
                  </Animated.View>
                );
              })}
            </View>
          );
        })}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginBottom: 16,
  },
  header: {
    marginBottom: 12,
  },
  title: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 13,
    fontWeight: '500',
    lineHeight: 18,
  },
  grid: {
    flexDirection: 'column',
  },
  row: {
    flexDirection: 'row',
    marginBottom: 8,
  },
  option: {
    borderRadius: 12,
    overflow: 'hidden',
    minHeight: 56,
    position: 'relative',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 3,
    elevation: 2,
  },
  // Selected state styles
  optionGradient: {
    padding: 10,
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 56,
  },
  iconContainerSelected: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: 'rgba(255,255,255,0.3)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  labelSelected: {
    fontSize: 13,
    fontWeight: '700',
    color: 'white',
    textAlign: 'center',
    marginBottom: 2,
  },
  descriptionSelected: {
    fontSize: 10,
    color: 'rgba(255,255,255,0.8)',
    textAlign: 'center',
    lineHeight: 12,
  },
  checkmark: {
    position: 'absolute',
    top: 6,
    right: 6,
  },
  // Unselected state styles
  optionUnselected: {
    padding: 10,
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 56,
    borderWidth: 1.5,
    borderColor: '#E5E7EB',
  },
  iconContainerUnselected: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  labelUnselected: {
    fontSize: 13,
    fontWeight: '600',
    textAlign: 'center',
    marginBottom: 2,
  },
  descriptionUnselected: {
    fontSize: 10,
    textAlign: 'center',
    lineHeight: 12,
  },
  content: {
    alignItems: 'center',
    flex: 1,
  },
});

export default UnifiedSelectionGrid;
