import React, { useState } from 'react';
import { View, Text, TextInput, Pressable, Modal, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useUserStore } from '../state/useUserStore';
import { User } from '../types';

interface AddFriendModalProps {
  visible: boolean;
  onClose: () => void;
  onAddFriend: (friend: User) => void;
  isDark?: boolean;
}

export default function AddFriendModal({ visible, onClose, onAddFriend, isDark = false }: AddFriendModalProps) {
  const { friends, addFriend } = useUserStore();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [activeTab, setActiveTab] = useState<'search' | 'invite' | 'manual'>('search');

  const filteredFriends = friends.filter(friend => 
    friend.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    friend.email.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleAddManualFriend = () => {
    if (!name.trim()) {
      Alert.alert('Error', 'Please enter a name');
      return;
    }

    const newFriend: User = {
      id: `friend_${Date.now()}`,
      name: name.trim(),
      email: email.trim() || `${name.toLowerCase().replace(/\s+/g, '')}@example.com`,
      phoneNumber: phone.trim(),
      avatar: '',
      isActive: true,
      createdAt: new Date()
    };

    addFriend(newFriend);
    onAddFriend(newFriend);
    
    // Reset form
    setName('');
    setEmail('');
    setPhone('');
    setActiveTab('search');
  };

  const handleInviteFriend = () => {
    if (!email.trim()) {
      Alert.alert('Error', 'Please enter an email address');
      return;
    }

    // Mock invite functionality
    Alert.alert(
      'Invite Sent',
      `Invitation sent to ${email}. They'll appear in your friends list once they join.`,
      [{ text: 'OK', onPress: () => setEmail('') }]
    );
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
    >
      <View style={{
        flex: 1,
        backgroundColor: isDark ? '#111827' : '#FFFFFF'
      }}>
        {/* Header */}
        <View style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: 20,
          paddingTop: 60,
          borderBottomWidth: 1,
          borderBottomColor: isDark ? '#374151' : '#E5E7EB'
        }}>
          <Text style={{
            fontSize: 20,
            fontWeight: '600',
            color: isDark ? '#FFFFFF' : '#111827'
          }}>
            Connect Friends
          </Text>
          <Pressable onPress={onClose}>
            <Ionicons name="close" size={24} color={isDark ? '#FFFFFF' : '#111827'} />
          </Pressable>
        </View>

        {/* Tab Selector */}
        <View style={{
          flexDirection: 'row',
          padding: 20,
          backgroundColor: isDark ? '#1F2937' : '#F9FAFB'
        }}>
          {[
            { id: 'search', label: '🔍 Find Friends', icon: 'search' },
            { id: 'invite', label: '📤 Invite', icon: 'mail' },
            { id: 'manual', label: '👤 Add Manually', icon: 'person-add' }
          ].map((tab) => (
            <Pressable
              key={tab.id}
              onPress={() => setActiveTab(tab.id as any)}
              style={{
                flex: 1,
                alignItems: 'center',
                paddingVertical: 12,
                paddingHorizontal: 8,
                marginHorizontal: 4,
                borderRadius: 8,
                backgroundColor: activeTab === tab.id ? '#3B82F6' : 'transparent'
              }}
            >
              <Ionicons
                name={tab.icon as any}
                size={20}
                color={activeTab === tab.id ? '#FFFFFF' : (isDark ? '#9CA3AF' : '#6B7280')}
              />
              <Text style={{
                fontSize: 12,
                fontWeight: '500',
                color: activeTab === tab.id ? '#FFFFFF' : (isDark ? '#9CA3AF' : '#6B7280'),
                marginTop: 4
              }}>
                {tab.label}
              </Text>
            </Pressable>
          ))}
        </View>

        {/* Content */}
        <View style={{ flex: 1, padding: 20 }}>
          {activeTab === 'search' && (
            <View>
              <TextInput
                placeholder="Start typing to discover friends"
                placeholderTextColor={isDark ? '#9CA3AF' : '#6B7280'}
                value={searchTerm}
                onChangeText={setSearchTerm}
                style={{
                  backgroundColor: isDark ? '#374151' : '#F9FAFB',
                  borderRadius: 12,
                  padding: 16,
                  fontSize: 16,
                  color: isDark ? '#FFFFFF' : '#111827',
                  marginBottom: 20
                }}
              />
              
              {filteredFriends.length > 0 ? (
                filteredFriends.map(friend => (
                  <Pressable
                    key={friend.id}
                    onPress={() => onAddFriend(friend)}
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      padding: 16,
                      borderRadius: 12,
                      backgroundColor: isDark ? '#1F2937' : '#FFFFFF',
                      marginBottom: 12,
                      borderWidth: 1,
                      borderColor: isDark ? '#374151' : '#E5E7EB'
                    }}
                  >
                    <View style={{
                      width: 40,
                      height: 40,
                      borderRadius: 20,
                      backgroundColor: '#3B82F6',
                      alignItems: 'center',
                      justifyContent: 'center',
                      marginRight: 12
                    }}>
                      <Text style={{ color: 'white', fontWeight: '600' }}>
                        {friend.name.charAt(0)}
                      </Text>
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={{
                        fontSize: 16,
                        fontWeight: '500',
                        color: isDark ? '#FFFFFF' : '#111827'
                      }}>
                        {friend.name}
                      </Text>
                      <Text style={{
                        fontSize: 12,
                        color: '#6B7280'
                      }}>
                        {friend.email}
                      </Text>
                    </View>
                    <Ionicons name="add-circle" size={24} color="#3B82F6" />
                  </Pressable>
                ))
              ) : (
                <View style={{
                  alignItems: 'center',
                  padding: 40
                }}>
                  <Ionicons name="search" size={48} color="#9CA3AF" />
                  <Text style={{
                    fontSize: 16,
                    color: '#9CA3AF',
                    marginTop: 16,
                    textAlign: 'center'
                  }}>
                    {searchTerm ? 'No friends found' : 'Start typing to search friends'}
                  </Text>
                </View>
              )}
            </View>
          )}

          {activeTab === 'invite' && (
            <View>
              <Text style={{
                fontSize: 16,
                fontWeight: '500',
                color: isDark ? '#FFFFFF' : '#111827',
                marginBottom: 16
              }}>
                Send invitation by email
              </Text>
              
              <TextInput
                placeholder="Enter email address"
                placeholderTextColor={isDark ? '#9CA3AF' : '#6B7280'}
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
                autoCapitalize="none"
                style={{
                  backgroundColor: isDark ? '#374151' : '#F9FAFB',
                  borderRadius: 12,
                  padding: 16,
                  fontSize: 16,
                  color: isDark ? '#FFFFFF' : '#111827',
                  marginBottom: 20
                }}
              />

              <Pressable
                onPress={handleInviteFriend}
                style={{
                  backgroundColor: '#3B82F6',
                  borderRadius: 12,
                  padding: 16,
                  alignItems: 'center'
                }}
              >
                <Text style={{
                  fontSize: 16,
                  fontWeight: '600',
                  color: '#FFFFFF'
                }}>
                  Send Invitation
                </Text>
              </Pressable>
            </View>
          )}

          {activeTab === 'manual' && (
            <View>
              <Text style={{
                fontSize: 16,
                fontWeight: '500',
                color: isDark ? '#FFFFFF' : '#111827',
                marginBottom: 16
              }}>
                Add friend manually
              </Text>

              <TextInput
                placeholder="Full name *"
                placeholderTextColor={isDark ? '#9CA3AF' : '#6B7280'}
                value={name}
                onChangeText={setName}
                style={{
                  backgroundColor: isDark ? '#374151' : '#F9FAFB',
                  borderRadius: 12,
                  padding: 16,
                  fontSize: 16,
                  color: isDark ? '#FFFFFF' : '#111827',
                  marginBottom: 16
                }}
              />

              <TextInput
                placeholder="Email (optional)"
                placeholderTextColor={isDark ? '#9CA3AF' : '#6B7280'}
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
                autoCapitalize="none"
                style={{
                  backgroundColor: isDark ? '#374151' : '#F9FAFB',
                  borderRadius: 12,
                  padding: 16,
                  fontSize: 16,
                  color: isDark ? '#FFFFFF' : '#111827',
                  marginBottom: 16
                }}
              />

              <TextInput
                placeholder="Phone (optional)"
                placeholderTextColor={isDark ? '#9CA3AF' : '#6B7280'}
                value={phone}
                onChangeText={setPhone}
                keyboardType="phone-pad"
                style={{
                  backgroundColor: isDark ? '#374151' : '#F9FAFB',
                  borderRadius: 12,
                  padding: 16,
                  fontSize: 16,
                  color: isDark ? '#FFFFFF' : '#111827',
                  marginBottom: 20
                }}
              />

              <Pressable
                onPress={handleAddManualFriend}
                style={{
                  backgroundColor: '#3B82F6',
                  borderRadius: 12,
                  padding: 16,
                  alignItems: 'center'
                }}
              >
                <Text style={{
                  fontSize: 16,
                  fontWeight: '600',
                  color: '#FFFFFF'
                }}>
                  Add Friend
                </Text>
              </Pressable>
            </View>
          )}
        </View>
      </View>
    </Modal>
  );
}