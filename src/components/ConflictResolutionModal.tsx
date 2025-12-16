/**
 * Conflict Resolution Modal
 * 
 * Displays conflict information and allows users to resolve conflicts manually.
 * 
 * @module components/ConflictResolutionModal
 */

import React, { useState } from 'react';
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { groupsService } from '../services/facade/groupsService';
import { useTheme } from '../context/ThemeContext';

interface ConflictResolutionModalProps {
  visible: boolean;
  conflict: ConflictRecord | null;
  onResolve: (resolvedData: any) => void;
  onCancel: () => void;
}

type ConflictRecord = {
  id: string;
  collection: string;
  localVersion: number;
  remoteVersion: number;
  localData: Record<string, any>;
  remoteData: Record<string, any>;
  changedFields: {
    overlapping: string[];
    localOnly: string[];
    remoteOnly: string[];
  };
};

/**
 * Conflict Resolution Modal Component
 * 
 * Shows side-by-side comparison of local and remote changes,
 * highlighting conflicting fields.
 * 
 * @example
 * ```tsx
 * const [conflict, setConflict] = useState<Conflict | null>(null);
 * 
 * <ConflictResolutionModal
 *   visible={conflict !== null}
 *   conflict={conflict}
 *   onResolve={(resolvedData) => {
 *     updateExpense(conflict.documentId, resolvedData);
 *     setConflict(null);
 *   }}
 *   onCancel={() => setConflict(null)}
 * />
 * ```
 */
export function ConflictResolutionModal({
  visible,
  conflict,
  onResolve,
  onCancel
}: ConflictResolutionModalProps) {
  const { isDark } = useTheme();
  const [selectedResolution, setSelectedResolution] = useState<'local' | 'remote' | null>(null);

  if (!conflict) return null;

  const handleResolve = () => {
    if (!selectedResolution) return;

    const resolutionType = selectedResolution === 'local' ? 'accept_local' : 'accept_remote';
    const resolvedData = groupsService.conflicts.resolveManually(
      conflict.id,
      resolutionType
    );

    onResolve(resolvedData);
    setSelectedResolution(null);
  };

  const handleCancel = () => {
    setSelectedResolution(null);
    onCancel();
  };

  const formatFieldName = (field: string): string => {
    return field
      .replace(/([A-Z])/g, ' $1')
      .replace(/^./, str => str.toUpperCase())
      .trim();
  };

  const formatValue = (value: any): string => {
    if (value === null || value === undefined) return 'Not set';
    if (typeof value === 'object') return JSON.stringify(value, null, 2);
    if (typeof value === 'boolean') return value ? 'Yes' : 'No';
    return String(value);
  };

  const backgroundColor = isDark ? '#1F2937' : '#FFFFFF';
  const textColor = isDark ? '#F9FAFB' : '#111827';
  const subtextColor = isDark ? '#9CA3AF' : '#6B7280';

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={true}
      onRequestClose={handleCancel}
    >
      <View style={styles.overlay}>
        <View style={[styles.container, { backgroundColor }]}>
          {/* Header */}
          <View style={styles.header}>
            <View style={styles.headerIcon}>
              <Ionicons name="warning" size={24} color="#F59E0B" />
            </View>
            <Text style={[styles.headerTitle, { color: textColor }]}>
              Conflict Detected
            </Text>
            <Text style={[styles.headerSubtitle, { color: subtextColor }]}>
              Someone else modified this {conflict.collection.slice(0, -1)} while you were editing
            </Text>
          </View>

          {/* Content */}
          <ScrollView style={styles.content}>
            {/* Version info */}
            <View style={styles.versionInfo}>
              <Text style={[styles.versionText, { color: subtextColor }]}>
                Your version: {conflict.localVersion} → Server version: {conflict.remoteVersion}
              </Text>
            </View>

            {/* Conflicting fields */}
            {conflict.changedFields.overlapping.length > 0 && (
              <View style={styles.section}>
                <Text style={[styles.sectionTitle, { color: textColor }]}>
                  Conflicting Changes ({conflict.changedFields.overlapping.length})
                </Text>
                
                {conflict.changedFields.overlapping.map((field) => (
                  <View key={field} style={styles.fieldComparison}>
                    <Text style={[styles.fieldName, { color: textColor }]}>
                      {formatFieldName(field)}
                    </Text>
                    
                    <View style={styles.comparisonRow}>
                      {/* Local (Your Changes) */}
                      <View style={styles.comparisonColumn}>
                        <Text style={styles.comparisonLabel}>Your Change</Text>
                        <View style={[
                          styles.comparisonValue,
                          selectedResolution === 'local' && styles.selectedValue
                        ]}>
                          <Text style={[styles.valueText, { color: textColor }]}>
                            {formatValue(conflict.localData[field])}
                          </Text>
                        </View>
                      </View>

                      {/* Arrow */}
                      <View style={styles.arrowContainer}>
                        <Ionicons name="swap-horizontal" size={20} color={subtextColor} />
                      </View>

                      {/* Remote (Server Changes) */}
                      <View style={styles.comparisonColumn}>
                        <Text style={styles.comparisonLabel}>Server Change</Text>
                        <View style={[
                          styles.comparisonValue,
                          selectedResolution === 'remote' && styles.selectedValue
                        ]}>
                          <Text style={[styles.valueText, { color: textColor }]}>
                            {formatValue(conflict.remoteData[field])}
                          </Text>
                        </View>
                      </View>
                    </View>
                  </View>
                ))}
              </View>
            )}

            {/* Resolution options */}
            <View style={styles.section}>
              <Text style={[styles.sectionTitle, { color: textColor }]}>
                Choose Resolution
              </Text>

              {/* Keep your changes */}
              <TouchableOpacity
                style={[
                  styles.resolutionOption,
                  selectedResolution === 'local' && styles.selectedOption
                ]}
                onPress={() => setSelectedResolution('local')}
              >
                <View style={styles.radioButton}>
                  {selectedResolution === 'local' && (
                    <View style={styles.radioButtonInner} />
                  )}
                </View>
                <View style={styles.optionContent}>
                  <Text style={[styles.optionTitle, { color: textColor }]}>
                    Keep My Changes
                  </Text>
                  <Text style={[styles.optionDescription, { color: subtextColor }]}>
                    Overwrite server changes with your local changes
                  </Text>
                </View>
              </TouchableOpacity>

              {/* Keep server changes */}
              <TouchableOpacity
                style={[
                  styles.resolutionOption,
                  selectedResolution === 'remote' && styles.selectedOption
                ]}
                onPress={() => setSelectedResolution('remote')}
              >
                <View style={styles.radioButton}>
                  {selectedResolution === 'remote' && (
                    <View style={styles.radioButtonInner} />
                  )}
                </View>
                <View style={styles.optionContent}>
                  <Text style={[styles.optionTitle, { color: textColor }]}>
                    Keep Server Changes
                  </Text>
                  <Text style={[styles.optionDescription, { color: subtextColor }]}>
                    Discard your changes and use the server version
                  </Text>
                </View>
              </TouchableOpacity>
            </View>
          </ScrollView>

          {/* Actions */}
          <View style={styles.actions}>
            <TouchableOpacity
              style={[styles.button, styles.cancelButton]}
              onPress={handleCancel}
            >
              <Text style={styles.cancelButtonText}>Cancel</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.button,
                styles.resolveButton,
                !selectedResolution && styles.disabledButton
              ]}
              onPress={handleResolve}
              disabled={!selectedResolution}
            >
              <Text style={styles.resolveButtonText}>
                Resolve Conflict
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  container: {
    width: '100%',
    maxWidth: 500,
    maxHeight: '80%',
    borderRadius: 16,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  header: {
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
    alignItems: 'center',
  },
  headerIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#FEF3C7',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '700',
    marginBottom: 4,
  },
  headerSubtitle: {
    fontSize: 14,
    textAlign: 'center',
  },
  content: {
    flex: 1,
    padding: 20,
  },
  versionInfo: {
    padding: 12,
    backgroundColor: '#F3F4F6',
    borderRadius: 8,
    marginBottom: 20,
  },
  versionText: {
    fontSize: 12,
    textAlign: 'center',
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 12,
  },
  fieldComparison: {
    marginBottom: 16,
    padding: 12,
    backgroundColor: '#F9FAFB',
    borderRadius: 8,
  },
  fieldName: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
  },
  comparisonRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  comparisonColumn: {
    flex: 1,
  },
  comparisonLabel: {
    fontSize: 11,
    color: '#6B7280',
    marginBottom: 4,
    fontWeight: '600',
  },
  comparisonValue: {
    padding: 8,
    backgroundColor: '#FFFFFF',
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  selectedValue: {
    borderColor: '#3B82F6',
    borderWidth: 2,
  },
  valueText: {
    fontSize: 13,
  },
  arrowContainer: {
    paddingHorizontal: 8,
    paddingTop: 16,
  },
  resolutionOption: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: 16,
    borderWidth: 2,
    borderColor: '#E5E7EB',
    borderRadius: 12,
    marginBottom: 12,
  },
  selectedOption: {
    borderColor: '#3B82F6',
    backgroundColor: '#EFF6FF',
  },
  radioButton: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#D1D5DB',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
    marginTop: 2,
  },
  radioButtonInner: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#3B82F6',
  },
  optionContent: {
    flex: 1,
  },
  optionTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
  },
  optionDescription: {
    fontSize: 13,
    lineHeight: 18,
  },
  actions: {
    flexDirection: 'row',
    padding: 20,
    gap: 12,
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
  },
  button: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelButton: {
    backgroundColor: '#F3F4F6',
  },
  cancelButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#374151',
  },
  resolveButton: {
    backgroundColor: '#3B82F6',
  },
  disabledButton: {
    backgroundColor: '#D1D5DB',
    opacity: 0.6,
  },
  resolveButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
});

