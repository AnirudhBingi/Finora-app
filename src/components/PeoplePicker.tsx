import React, { useMemo } from 'react';
import { View, Text, Modal, Pressable, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useUserStore } from '../state/useUserStore';
import { useExpenseStore } from '../state/useExpenseStore';

export interface PeoplePickerResult {
  selectedFriendIds?: string[];
  selectedGroupId?: string;
}

interface PeoplePickerProps {
  visible: boolean;
  mode?: 'friends' | 'groups' | 'both';
  multi?: boolean; // only applies to friends mode
  title?: string;
  onClose: () => void;
  onSelect: (result: PeoplePickerResult) => void;
}

export default function PeoplePicker({ visible, onClose, onSelect, mode = 'both', multi = true, title }: PeoplePickerProps) {
  const { currentUser, friends } = useUserStore();
  const { groups } = useExpenseStore();

  const friendList = useMemo(() => friends || [], [friends]);
  const groupList = useMemo(() => groups || [], [groups]);

  const [tab, setTab] = React.useState<'friends' | 'groups'>(mode === 'groups' ? 'groups' : 'friends');
  const [selectedFriendIds, setSelectedFriendIds] = React.useState<string[]>(currentUser?.id ? [currentUser.id] : []);
  const [selectedGroupId, setSelectedGroupId] = React.useState<string | undefined>(undefined);

  React.useEffect(() => {
    if (mode === 'groups') setTab('groups'); else setTab('friends');
  }, [mode]);

  function toggleFriend(id: string) {
    if (!multi) {
      setSelectedFriendIds([id]);
      return;
    }
    setSelectedFriendIds(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
  }

  function handleApply() {
    onSelect({ selectedFriendIds: tab === 'friends' ? selectedFriendIds : undefined, selectedGroupId: tab === 'groups' ? selectedGroupId : undefined });
    onClose();
  }

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'flex-end' }}>
        <View style={{ backgroundColor: '#111827', borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 16, maxHeight: '80%' }}>
          <View style={{ width: 40, height: 4, backgroundColor: '#6B7280', borderRadius: 2, alignSelf: 'center', marginBottom: 10 }} />
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
            <Text style={{ color: '#F9FAFB', fontSize: 18, fontWeight: '700' }}>{title || 'Select People'}</Text>
            <Pressable onPress={onClose}>
              <Ionicons name="close" size={22} color="#F9FAFB" />
            </Pressable>
          </View>

          {mode !== 'friends' && mode !== 'groups' && (
            <View style={{ flexDirection: 'row', marginBottom: 8 }}>
              <Pressable onPress={() => setTab('friends')} style={{ flex: 1, paddingVertical: 10, borderRadius: 10, backgroundColor: tab === 'friends' ? '#3B82F6' : 'transparent', alignItems: 'center', marginRight: 6, borderWidth: 1, borderColor: tab === 'friends' ? 'transparent' : '#374151' }}>
                <Text style={{ color: tab === 'friends' ? '#fff' : '#E5E7EB', fontWeight: '600' }}>Friends</Text>
              </Pressable>
              <Pressable onPress={() => setTab('groups')} style={{ flex: 1, paddingVertical: 10, borderRadius: 10, backgroundColor: tab === 'groups' ? '#3B82F6' : 'transparent', alignItems: 'center', marginLeft: 6, borderWidth: 1, borderColor: tab === 'groups' ? 'transparent' : '#374151' }}>
                <Text style={{ color: tab === 'groups' ? '#fff' : '#E5E7EB', fontWeight: '600' }}>Groups</Text>
              </Pressable>
            </View>
          )}

          <ScrollView showsVerticalScrollIndicator={false} style={{ marginTop: 8 }}>
            {tab === 'friends' && friendList.map(f => (
              <Pressable key={f.id} onPress={() => toggleFriend(f.id)} style={{ padding: 12, borderRadius: 12, backgroundColor: selectedFriendIds.includes(f.id) ? '#2563EB33' : '#1F2937', borderWidth: 1, borderColor: selectedFriendIds.includes(f.id) ? '#2563EB' : '#374151', marginBottom: 8, flexDirection: 'row', justifyContent: 'space-between' }}>
                <Text style={{ color: '#F9FAFB', fontWeight: '600' }}>{f.name}</Text>
                {selectedFriendIds.includes(f.id) && <Ionicons name="checkmark-circle" size={20} color="#3B82F6" />}
              </Pressable>
            ))}

            {tab === 'groups' && groupList.map(g => (
              <Pressable key={g.id} onPress={() => setSelectedGroupId(g.id)} style={{ padding: 12, borderRadius: 12, backgroundColor: selectedGroupId === g.id ? '#2563EB33' : '#1F2937', borderWidth: 1, borderColor: selectedGroupId === g.id ? '#2563EB' : '#374151', marginBottom: 8, flexDirection: 'row', justifyContent: 'space-between' }}>
                <Text style={{ color: '#F9FAFB', fontWeight: '600' }}>{g.name}</Text>
                {selectedGroupId === g.id && <Ionicons name="checkmark-circle" size={20} color="#3B82F6" />}
              </Pressable>
            ))}
          </ScrollView>

          <View style={{ flexDirection: 'row', gap: 10, marginTop: 12 }}>
            <Pressable onPress={onClose} style={{ flex: 1, padding: 12, borderRadius: 12, borderWidth: 1, borderColor: '#374151', backgroundColor: '#1F2937', alignItems: 'center' }}>
              <Text style={{ color: '#E5E7EB', fontWeight: '600' }}>Cancel</Text>
            </Pressable>
            <Pressable onPress={handleApply} style={{ flex: 1, padding: 12, borderRadius: 12, backgroundColor: '#3B82F6', alignItems: 'center' }}>
              <Text style={{ color: 'white', fontWeight: '700' }}>Apply</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}


