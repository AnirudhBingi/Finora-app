import React, { useMemo } from 'react';
import { View, Text, Modal, Pressable, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useProfileStore } from '../state/stores/useProfileStore';
import { useFriendsStore } from '../state/stores/useFriendsStore';
import { useGroupStore } from '../state/stores/useGroupStore';
import { useTheme } from '../context/ThemeContext';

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
  const { currentUser } = useProfileStore();
  const { friends } = useFriendsStore();
  const { groups } = useGroupStore();
  const { colors, isDark } = useTheme();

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
      <View style={{ flex: 1, backgroundColor: isDark ? 'rgba(0,0,0,0.6)' : 'rgba(0,0,0,0.4)', justifyContent: 'flex-end' }}>
        <View style={{ backgroundColor: colors.surface, borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 16, maxHeight: '80%' }}>
          <View style={{ width: 40, height: 4, backgroundColor: colors.border, borderRadius: 2, alignSelf: 'center', marginBottom: 10 }} />
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
            <Text style={{ color: colors.textPrimary, fontSize: 18, fontWeight: '700' }}>{title || 'Select People'}</Text>
            <Pressable onPress={onClose}>
              <Ionicons name="close" size={22} color={colors.textPrimary} />
            </Pressable>
          </View>

          {mode !== 'friends' && mode !== 'groups' && (
            <View style={{ flexDirection: 'row', marginBottom: 8 }}>
              <Pressable onPress={() => setTab('friends')} style={{ flex: 1, paddingVertical: 10, borderRadius: 10, backgroundColor: tab === 'friends' ? colors.primary : 'transparent', alignItems: 'center', marginRight: 6, borderWidth: 1, borderColor: tab === 'friends' ? 'transparent' : colors.border }}>
                <Text style={{ color: tab === 'friends' ? colors.textInverse : colors.textPrimary, fontWeight: '600' }}>Friends</Text>
              </Pressable>
              <Pressable onPress={() => setTab('groups')} style={{ flex: 1, paddingVertical: 10, borderRadius: 10, backgroundColor: tab === 'groups' ? colors.primary : 'transparent', alignItems: 'center', marginLeft: 6, borderWidth: 1, borderColor: tab === 'groups' ? 'transparent' : colors.border }}>
                <Text style={{ color: tab === 'groups' ? colors.textInverse : colors.textPrimary, fontWeight: '600' }}>Groups</Text>
              </Pressable>
            </View>
          )}

          <ScrollView showsVerticalScrollIndicator={false} style={{ marginTop: 8 }}>
            {tab === 'friends' && friendList.map(f => (
              <Pressable key={f.id} onPress={() => toggleFriend(f.id)} style={{ padding: 12, borderRadius: 12, backgroundColor: selectedFriendIds.includes(f.id) ? colors.primary + '33' : colors.surfaceVariant, borderWidth: 1, borderColor: selectedFriendIds.includes(f.id) ? colors.primary : colors.border, marginBottom: 8, flexDirection: 'row', justifyContent: 'space-between' }}>
                <Text style={{ color: colors.textPrimary, fontWeight: '600' }}>{f.name}</Text>
                {selectedFriendIds.includes(f.id) && <Ionicons name="checkmark-circle" size={20} color={colors.primary} />}
              </Pressable>
            ))}

            {tab === 'groups' && groupList.map(g => (
              <Pressable key={g.id} onPress={() => setSelectedGroupId(g.id)} style={{ padding: 12, borderRadius: 12, backgroundColor: selectedGroupId === g.id ? colors.primary + '33' : colors.surfaceVariant, borderWidth: 1, borderColor: selectedGroupId === g.id ? colors.primary : colors.border, marginBottom: 8, flexDirection: 'row', justifyContent: 'space-between' }}>
                <Text style={{ color: colors.textPrimary, fontWeight: '600' }}>{g.name}</Text>
                {selectedGroupId === g.id && <Ionicons name="checkmark-circle" size={20} color={colors.primary} />}
              </Pressable>
            ))}
          </ScrollView>

          <View style={{ flexDirection: 'row', gap: 10, marginTop: 12 }}>
            <Pressable onPress={onClose} style={{ flex: 1, padding: 12, borderRadius: 12, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surfaceVariant, alignItems: 'center' }}>
              <Text style={{ color: colors.textPrimary, fontWeight: '600' }}>Cancel</Text>
            </Pressable>
            <Pressable onPress={handleApply} style={{ flex: 1, padding: 12, borderRadius: 12, backgroundColor: colors.primary, alignItems: 'center' }}>
              <Text style={{ color: colors.textInverse, fontWeight: '700' }}>Apply</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}


