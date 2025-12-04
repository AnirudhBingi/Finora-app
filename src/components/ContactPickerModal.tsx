/**
 * Contact Picker Modal
 * 
 * A searchable modal for selecting and sharing contacts in chat.
 * Replaces the Alert-based contact picker with a full-featured UI.
 */

import React, { useState, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Modal,
  Pressable,
  ActivityIndicator,
  StyleSheet,
  Image,
} from 'react-native';
import OptimizedFlatList from './OptimizedFlatList';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Contacts from 'expo-contacts';
import { useTheme } from '../context/ThemeContext';

export interface Contact {
  id: string;
  name: string;
  phoneNumbers?: Array<{ number: string; label: string }>;
  emails?: Array<{ email: string; label: string }>;
  imageUri?: string;
}

export interface SelectedContact {
  contact: Contact;
  selectedPhone?: string;
  selectedEmail?: string;
}

interface ContactPickerModalProps {
  visible: boolean;
  onClose: () => void;
  onSelect: (selectedContact: SelectedContact) => void;
}

export default function ContactPickerModal({
  visible,
  onClose,
  onSelect,
}: ContactPickerModalProps) {
  const { colors, isDark } = useTheme();
  const insets = useSafeAreaInsets();
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [filteredContacts, setFilteredContacts] = useState<Contact[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [selectedContact, setSelectedContact] = useState<Contact | null>(null);
  const [permissionGranted, setPermissionGranted] = useState(false);

  // Load contacts on mount
  useEffect(() => {
    if (visible) {
      loadContacts();
    } else {
      // Reset state when modal closes
      setSearchQuery('');
      setSelectedContact(null);
      setFilteredContacts([]);
    }
  }, [visible]);

  // Filter contacts based on search query
  useEffect(() => {
    if (!searchQuery.trim()) {
      setFilteredContacts(contacts);
      return;
    }

    const query = searchQuery.toLowerCase().trim();
    const filtered = contacts.filter((contact) => {
      const nameMatch = contact.name.toLowerCase().includes(query);
      const phoneMatch = contact.phoneNumbers?.some((phone) =>
        phone.number.replace(/\D/g, '').includes(query.replace(/\D/g, ''))
      );
      const emailMatch = contact.emails?.some((email) =>
        email.email.toLowerCase().includes(query)
      );
      return nameMatch || phoneMatch || emailMatch;
    });

    setFilteredContacts(filtered);
  }, [searchQuery, contacts]);

  const loadContacts = async () => {
    try {
      setLoading(true);

      // Request permissions
      const { status } = await Contacts.requestPermissionsAsync();
      if (status !== 'granted') {
        setPermissionGranted(false);
        setLoading(false);
        return;
      }

      setPermissionGranted(true);

      // Fetch contacts
      const { data } = await Contacts.getContactsAsync({
        fields: [
          Contacts.Fields.Name,
          Contacts.Fields.PhoneNumbers,
          Contacts.Fields.Emails,
          Contacts.Fields.Image,
        ],
        sort: Contacts.SortTypes.FirstName,
      });

      // Transform to our Contact format
      const transformedContacts: Contact[] = data
        .filter((contact) => contact.name) // Only contacts with names
        .map((contact) => ({
          id: contact.id,
          name: contact.name || 'Unknown',
          phoneNumbers: contact.phoneNumbers?.map((phone) => ({
            number: phone.number || '',
            label: phone.label || 'mobile',
          })),
          emails: contact.emails?.map((email) => ({
            email: email.email || '',
            label: email.label || 'home',
          })),
          imageUri: contact.image?.uri,
        }));

      setContacts(transformedContacts);
      setFilteredContacts(transformedContacts);
    } catch (error) {
      console.error('Failed to load contacts:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSelectContact = (contact: Contact) => {
    setSelectedContact(contact);
  };

  const handleShareContact = (phone?: string, email?: string) => {
    if (!selectedContact) return;

    onSelect({
      contact: selectedContact,
      selectedPhone: phone,
      selectedEmail: email,
    });
    onClose();
  };

  const renderContactItem = ({ item }: { item: Contact }) => {
    const isSelected = selectedContact?.id === item.id;

    return (
      <TouchableOpacity
        style={[
          styles.contactItem,
          {
            backgroundColor: isSelected
              ? colors.primary + '20'
              : colors.surface,
            borderColor: isSelected ? colors.primary : colors.border,
          },
        ]}
        onPress={() => handleSelectContact(item)}
      >
        <View style={styles.contactItemContent}>
          {item.imageUri ? (
            <Image
              source={{ uri: item.imageUri }}
              style={styles.contactAvatar}
            />
          ) : (
            <View
              style={[
                styles.contactAvatar,
                { backgroundColor: colors.primary + '30' },
              ]}
            >
              <Text
                style={[styles.contactAvatarText, { color: colors.primary }]}
              >
                {item.name.charAt(0).toUpperCase()}
              </Text>
            </View>
          )}

          <View style={styles.contactInfo}>
            <Text
              style={[styles.contactName, { color: colors.textPrimary }]}
              numberOfLines={1}
            >
              {item.name}
            </Text>
            {item.phoneNumbers && item.phoneNumbers.length > 0 && (
              <Text
                style={[styles.contactDetail, { color: colors.textSecondary }]}
                numberOfLines={1}
              >
                📞 {item.phoneNumbers[0].number}
              </Text>
            )}
            {item.emails && item.emails.length > 0 && (
              <Text
                style={[styles.contactDetail, { color: colors.textSecondary }]}
                numberOfLines={1}
              >
                ✉️ {item.emails[0].email}
              </Text>
            )}
          </View>

          {isSelected && (
            <Ionicons name="checkmark-circle" size={24} color={colors.primary} />
          )}
        </View>
      </TouchableOpacity>
    );
  };

  const renderContactDetail = () => {
    if (!selectedContact) return null;

    return (
      <View
        style={[
          styles.contactDetailView,
          {
            backgroundColor: colors.surface,
            borderTopColor: colors.border,
          },
        ]}
      >
        <View style={styles.contactDetailHeader}>
          <View style={styles.contactDetailAvatar}>
            {selectedContact.imageUri ? (
              <Image
                source={{ uri: selectedContact.imageUri }}
                style={styles.contactDetailAvatarImage}
              />
            ) : (
              <View
                style={[
                  styles.contactDetailAvatarImage,
                  { backgroundColor: colors.primary + '30' },
                ]}
              >
                <Text
                  style={[
                    styles.contactDetailAvatarText,
                    { color: colors.primary },
                  ]}
                >
                  {selectedContact.name.charAt(0).toUpperCase()}
                </Text>
              </View>
            )}
          </View>
          <Text
            style={[styles.contactDetailName, { color: colors.textPrimary }]}
          >
            {selectedContact.name}
          </Text>
        </View>

        <View style={styles.contactDetailFields}>
          {selectedContact.phoneNumbers && selectedContact.phoneNumbers.length > 0 && (
            <View style={styles.contactFieldSection}>
              <Text
                style={[
                  styles.contactFieldLabel,
                  { color: colors.textSecondary },
                ]}
              >
                Phone Numbers
              </Text>
              {selectedContact.phoneNumbers.map((phone, index) => (
                <TouchableOpacity
                  key={index}
                  style={[
                    styles.contactFieldItem,
                    { backgroundColor: colors.input },
                  ]}
                  onPress={() => handleShareContact(phone.number)}
                >
                  <Ionicons
                    name="call-outline"
                    size={20}
                    color={colors.primary}
                    style={{ marginRight: 12 }}
                  />
                  <View style={{ flex: 1 }}>
                    <Text
                      style={[styles.contactFieldValue, { color: colors.textPrimary }]}
                    >
                      {phone.number}
                    </Text>
                    <Text
                      style={[
                        styles.contactFieldLabel,
                        { color: colors.textSecondary, fontSize: 12 },
                      ]}
                    >
                      {phone.label}
                    </Text>
                  </View>
                  <Ionicons name="chevron-forward" size={20} color={colors.textSecondary} />
                </TouchableOpacity>
              ))}
            </View>
          )}

          {selectedContact.emails && selectedContact.emails.length > 0 && (
            <View style={styles.contactFieldSection}>
              <Text
                style={[
                  styles.contactFieldLabel,
                  { color: colors.textSecondary },
                ]}
              >
                Email Addresses
              </Text>
              {selectedContact.emails.map((email, index) => (
                <TouchableOpacity
                  key={index}
                  style={[
                    styles.contactFieldItem,
                    { backgroundColor: colors.input },
                  ]}
                  onPress={() => handleShareContact(undefined, email.email)}
                >
                  <Ionicons
                    name="mail-outline"
                    size={20}
                    color={colors.primary}
                    style={{ marginRight: 12 }}
                  />
                  <View style={{ flex: 1 }}>
                    <Text
                      style={[styles.contactFieldValue, { color: colors.textPrimary }]}
                    >
                      {email.email}
                    </Text>
                    <Text
                      style={[
                        styles.contactFieldLabel,
                        { color: colors.textSecondary, fontSize: 12 },
                      ]}
                    >
                      {email.label}
                    </Text>
                  </View>
                  <Ionicons name="chevron-forward" size={20} color={colors.textSecondary} />
                </TouchableOpacity>
              ))}
            </View>
          )}

          {(!selectedContact.phoneNumbers || selectedContact.phoneNumbers.length === 0) &&
            (!selectedContact.emails || selectedContact.emails.length === 0) && (
              <View style={styles.emptyContactFields}>
                <Ionicons
                  name="information-circle-outline"
                  size={24}
                  color={colors.textSecondary}
                />
                <Text
                  style={[styles.emptyContactFieldsText, { color: colors.textSecondary }]}
                >
                  No phone numbers or emails available for this contact
                </Text>
              </View>
            )}
        </View>
      </View>
    );
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <Pressable
        style={[
          styles.modalBackdrop,
          { backgroundColor: isDark ? 'rgba(0,0,0,0.7)' : 'rgba(0,0,0,0.5)' },
        ]}
        onPress={onClose}
      >
        <Pressable
          style={[
            styles.modalContent,
            {
              backgroundColor: colors.surface,
              paddingBottom: insets.bottom || 20,
            },
          ]}
          onPress={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <View
            style={[
              styles.modalHeader,
              { borderBottomColor: colors.border },
            ]}
          >
            <Text style={[styles.modalTitle, { color: colors.textPrimary }]}>
              Share Contact
            </Text>
            <TouchableOpacity
              onPress={onClose}
              style={styles.closeButton}
              accessibilityLabel="Close"
            >
              <Ionicons name="close" size={24} color={colors.textPrimary} />
            </TouchableOpacity>
          </View>

          {/* Search Bar */}
          <View style={[styles.searchContainer, { backgroundColor: colors.input }]}>
            <Ionicons
              name="search"
              size={20}
              color={colors.textSecondary}
              style={{ marginRight: 12 }}
            />
            <TextInput
              style={[styles.searchInput, { color: colors.textPrimary }]}
              placeholder="Search contacts..."
              placeholderTextColor={colors.placeholder}
              value={searchQuery}
              onChangeText={setSearchQuery}
              autoCapitalize="none"
              autoCorrect={false}
            />
            {searchQuery.length > 0 && (
              <TouchableOpacity onPress={() => setSearchQuery('')}>
                <Ionicons
                  name="close-circle"
                  size={20}
                  color={colors.textSecondary}
                />
              </TouchableOpacity>
            )}
          </View>

          {/* Content */}
          {loading ? (
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="large" color={colors.primary} />
              <Text
                style={[styles.loadingText, { color: colors.textSecondary }]}
              >
                Loading contacts...
              </Text>
            </View>
          ) : !permissionGranted ? (
            <View style={styles.permissionContainer}>
              <Ionicons
                name="lock-closed-outline"
                size={48}
                color={colors.textSecondary}
              />
              <Text
                style={[styles.permissionText, { color: colors.textPrimary }]}
              >
                Contacts permission is required
              </Text>
              <Text
                style={[styles.permissionSubtext, { color: colors.textSecondary }]}
              >
                Please allow access to your contacts to share them
              </Text>
              <TouchableOpacity
                style={[styles.permissionButton, { backgroundColor: colors.primary }]}
                onPress={loadContacts}
              >
                <Text
                  style={[styles.permissionButtonText, { color: colors.textInverse }]}
                >
                  Grant Permission
                </Text>
              </TouchableOpacity>
            </View>
          ) : (
            <>
              <OptimizedFlatList
                data={filteredContacts}
                renderItem={renderContactItem}
                keyExtractor={(item) => item.id}
                style={styles.contactsList}
                contentContainerStyle={styles.contactsListContent}
                ListEmptyComponent={
                  <View style={styles.emptyContainer}>
                    <Ionicons
                      name="people-outline"
                      size={48}
                      color={colors.textSecondary}
                    />
                    <Text
                      style={[styles.emptyText, { color: colors.textSecondary }]}
                    >
                      {searchQuery
                        ? 'No contacts found'
                        : 'No contacts available'}
                    </Text>
                  </View>
                }
              />
              {renderContactDetail()}
            </>
          )}
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalBackdrop: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  modalContent: {
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '90%',
    minHeight: '60%',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '700',
  },
  closeButton: {
    padding: 4,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 16,
    marginTop: 12,
    marginBottom: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 12,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 40,
  },
  loadingText: {
    marginTop: 12,
    fontSize: 14,
  },
  permissionContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 32,
    paddingVertical: 40,
  },
  permissionText: {
    fontSize: 18,
    fontWeight: '600',
    marginTop: 16,
    textAlign: 'center',
  },
  permissionSubtext: {
    fontSize: 14,
    marginTop: 8,
    textAlign: 'center',
  },
  permissionButton: {
    marginTop: 24,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 12,
  },
  permissionButtonText: {
    fontSize: 16,
    fontWeight: '600',
  },
  contactsList: {
    flex: 1,
  },
  contactsListContent: {
    paddingHorizontal: 16,
    paddingBottom: 16,
  },
  contactItem: {
    borderRadius: 12,
    marginBottom: 8,
    borderWidth: 1,
    overflow: 'hidden',
  },
  contactItemContent: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
  },
  contactAvatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    marginRight: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  contactAvatarText: {
    fontSize: 20,
    fontWeight: '600',
  },
  contactInfo: {
    flex: 1,
  },
  contactName: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
  },
  contactDetail: {
    fontSize: 14,
    marginTop: 2,
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
  },
  emptyText: {
    marginTop: 16,
    fontSize: 16,
  },
  contactDetailView: {
    borderTopWidth: 1,
    paddingTop: 16,
    paddingHorizontal: 16,
    maxHeight: 300,
  },
  contactDetailHeader: {
    alignItems: 'center',
    marginBottom: 20,
  },
  contactDetailAvatar: {
    marginBottom: 12,
  },
  contactDetailAvatarImage: {
    width: 80,
    height: 80,
    borderRadius: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  contactDetailAvatarText: {
    fontSize: 32,
    fontWeight: '700',
  },
  contactDetailName: {
    fontSize: 20,
    fontWeight: '700',
  },
  contactDetailFields: {
    marginTop: 8,
  },
  contactFieldSection: {
    marginBottom: 20,
  },
  contactFieldLabel: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  contactFieldItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 12,
    marginBottom: 8,
  },
  contactFieldValue: {
    fontSize: 16,
    fontWeight: '500',
    marginBottom: 2,
  },
  emptyContactFields: {
    alignItems: 'center',
    paddingVertical: 24,
  },
  emptyContactFieldsText: {
    marginTop: 8,
    fontSize: 14,
    textAlign: 'center',
  },
});

