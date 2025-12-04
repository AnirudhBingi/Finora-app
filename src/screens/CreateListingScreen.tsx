import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  StyleSheet,
  Alert,
  Switch,
  Modal
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { useUserStore } from '../state/useUserStore';
import { useTheme } from '../context/ThemeContext';
import PhotoUpload from '../components/PhotoUpload';
import { RoomListing, MarketplaceItem } from '../types';

type ListingType = 'room' | 'marketplace';

export default function CreateListingScreen() {
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  const { currentUser, settings, createRoomListing, createMarketplaceItem } = useUserStore();
  const { colors, isDark } = useTheme();
  
  const [listingType, setListingType] = useState<ListingType>('room');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('');
  const [location, setLocation] = useState('');
  const [photos, setPhotos] = useState<string[]>([]);
  const [showEscrowModal, setShowEscrowModal] = useState(false);
  const [useEscrow, setUseEscrow] = useState(false);
  const [escrowAmount, setEscrowAmount] = useState('');
  
  // Room-specific fields
  const [rent, setRent] = useState('');
  const [deposit, setDeposit] = useState('');
  const [roomType, setRoomType] = useState<RoomType>('private');
  const [availableDate, setAvailableDate] = useState('');
  const [utilities, setUtilities] = useState(false);
  const [furnished, setFurnished] = useState(false);
  const [parking, setParking] = useState(false);
  
  // Marketplace-specific fields
  const [condition, setCondition] = useState<ConditionType>('good');
  const [category, setCategory] = useState<CategoryType>('furniture');
  const [negotiable, setNegotiable] = useState(false);
  const [pickupOnly, setPickupOnly] = useState(true);
  
  // Prefer theme context over settings

  type RoomType = 'private' | 'shared';
  type ConditionType = 'new' | 'like_new' | 'good' | 'fair';
  type CategoryType = 'furniture' | 'electronics' | 'kitchen' | 'clothing' | 'books' | 'other';

  const roomTypes: Array<{
    key: RoomType;
    label: string;
    icon: keyof typeof Ionicons.glyphMap;
  }> = [
    { key: 'private', label: 'Private Room', icon: 'home' },
    { key: 'shared', label: 'Shared Room', icon: 'people' }
  ];

  const conditions: Array<{
    key: ConditionType;
    label: string;
    color: string;
  }> = [
    { key: 'new', label: 'New', color: '#10B981' },
    { key: 'like_new', label: 'Like New', color: '#3B82F6' },
    { key: 'good', label: 'Good', color: '#F59E0B' },
    { key: 'fair', label: 'Fair', color: '#EF4444' }
  ];

  const categories: Array<{
    key: CategoryType;
    label: string;
    icon: keyof typeof Ionicons.glyphMap;
  }> = [
    { key: 'furniture', label: 'Furniture', icon: 'bed' },
    { key: 'electronics', label: 'Electronics', icon: 'laptop' },
    { key: 'kitchen', label: 'Kitchen', icon: 'restaurant' },
    { key: 'clothing', label: 'Clothing', icon: 'shirt' },
    { key: 'books', label: 'Books', icon: 'library' },
    { key: 'other', label: 'Other', icon: 'ellipsis-horizontal' }
  ];

  const handleCreateListing = () => {
    if (!title.trim() || !description.trim() || !location.trim()) {
      Alert.alert('Missing Information', 'Please fill in all required fields.');
      return;
    }

    if (listingType === 'room' && !rent.trim()) {
      Alert.alert('Missing Information', 'Please enter the rent amount.');
      return;
    }

    if (listingType === 'marketplace' && !price.trim()) {
      Alert.alert('Missing Information', 'Please enter the price.');
      return;
    }

    if (photos.length === 0) {
      Alert.alert('Missing Photos', 'Please add at least one photo.');
      return;
    }

    const listingData = {
      title: title.trim(),
      description: description.trim(),
      location,
      photos,
      userId: currentUser?.id || '1',
      userName: currentUser?.name || 'Unknown User',
      userProfilePicture: currentUser?.profilePicture,
    };

    if (listingType === 'room') {
      const roomListing: Omit<RoomListing, 'id' | 'createdAt' | 'updatedAt'> = {
        ...listingData,
        rent: parseFloat(rent),
        deposit: deposit ? parseFloat(deposit) : 0,
        roomType,
        availableDate: availableDate || new Date().toISOString(),
        utilities: utilities ? 1 : 0,
        furnished,
        parking,
        city: location.split(',')[0]?.trim() || '',
        state: location.split(',')[1]?.trim() || '',
        zipCode: '',
        neighborhood: '',
        amenities: [],
        rules: [],
        useEscrow,
        escrowAmount: useEscrow ? parseFloat(escrowAmount) : 0,
      };

      createRoomListing({
        ...roomListing,
        createdAt: new Date(),
        updatedAt: new Date()
      });
    } else {
      const marketplaceItem: Omit<MarketplaceItem, 'id' | 'createdAt' | 'updatedAt'> = {
        ...listingData,
        price: parseFloat(price),
        condition,
        category,
        negotiable,
        pickupOnly,
        city: location.split(',')[0]?.trim() || '',
        state: location.split(',')[1]?.trim() || '',
        useEscrow,
        escrowAmount: useEscrow ? parseFloat(escrowAmount) : 0,
      };

      createMarketplaceItem({
        ...marketplaceItem,
        createdAt: new Date(),
        updatedAt: new Date()
      });
    }

    Alert.alert(
      'Success!',
      `Your ${listingType} listing has been created.`,
      [
        {
          text: 'OK',
          onPress: () => navigation.goBack()
        }
      ]
    );
  };

  const renderRoomFields = () => (
    <View style={styles.section}>
      <Text style={[styles.sectionTitle, { color: isDark ? '#F9FAFB' : '#111827' }]}>
        Room Details
      </Text>
      
      <View style={styles.field}>
        <Text style={[styles.fieldLabel, { color: isDark ? '#D1D5DB' : '#6B7280' }]}>
          Room Type *
        </Text>
        <View style={styles.optionsContainer}>
          {roomTypes.map((type) => (
            <TouchableOpacity
              key={type.key}
              style={[
                styles.optionButton,
                { backgroundColor: isDark ? '#374151' : '#F9FAFB' },
                roomType === type.key && { backgroundColor: '#3B82F6' }
              ]}
              onPress={() => setRoomType(type.key as 'shared' | 'private')}
            >
              <Ionicons 
                                    name={type.icon} 
                size={20} 
                color={roomType === type.key ? 'white' : isDark ? '#9CA3AF' : '#6B7280'} 
              />
              <Text style={[
                styles.optionText,
                { color: roomType === type.key ? 'white' : isDark ? '#9CA3AF' : '#6B7280' }
              ]}>
                {type.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      <View style={styles.field}>
        <Text style={[styles.fieldLabel, { color: isDark ? '#D1D5DB' : '#6B7280' }]}>
          Monthly Rent *
        </Text>
        <TextInput
          style={[
            styles.textInput,
            { 
              backgroundColor: isDark ? '#374151' : '#F9FAFB',
              color: isDark ? '#F9FAFB' : '#111827'
            }
          ]}
          placeholder="Enter monthly rent"
          placeholderTextColor={isDark ? '#9CA3AF' : '#6B7280'}
          value={rent}
          onChangeText={setRent}
          keyboardType="numeric"
        />
      </View>

      <View style={styles.field}>
        <Text style={[styles.fieldLabel, { color: isDark ? '#D1D5DB' : '#6B7280' }]}>
          Security Deposit
        </Text>
        <TextInput
          style={[
            styles.textInput,
            { 
              backgroundColor: isDark ? '#374151' : '#F9FAFB',
              color: isDark ? '#F9FAFB' : '#111827'
            }
          ]}
          placeholder="Enter security deposit amount"
          placeholderTextColor={isDark ? '#9CA3AF' : '#6B7280'}
          value={deposit}
          onChangeText={setDeposit}
          keyboardType="numeric"
        />
      </View>

      <View style={styles.field}>
        <Text style={[styles.fieldLabel, { color: isDark ? '#D1D5DB' : '#6B7280' }]}>
          Available Date
        </Text>
        <TextInput
          style={[
            styles.textInput,
            { 
              backgroundColor: isDark ? '#374151' : '#F9FAFB',
              color: isDark ? '#F9FAFB' : '#111827'
            }
          ]}
          placeholder="e.g., September 1, 2024"
          placeholderTextColor={isDark ? '#9CA3AF' : '#6B7280'}
          value={availableDate}
          onChangeText={setAvailableDate}
        />
      </View>

      <View style={styles.field}>
        <Text style={[styles.fieldLabel, { color: isDark ? '#D1D5DB' : '#6B7280' }]}>
          Amenities
        </Text>
        <View style={styles.switchContainer}>
          <View style={styles.switchRow}>
            <Text style={[styles.switchLabel, { color: isDark ? '#F9FAFB' : '#111827' }]}>
              Utilities Included
            </Text>
            <Switch
              value={utilities}
              onValueChange={setUtilities}
              trackColor={{ false: isDark ? '#374151' : '#E5E7EB', true: '#3B82F6' }}
              thumbColor={utilities ? 'white' : isDark ? '#9CA3AF' : '#F9FAFB'}
            />
          </View>
          <View style={styles.switchRow}>
            <Text style={[styles.switchLabel, { color: isDark ? '#F9FAFB' : '#111827' }]}>
              Furnished
            </Text>
            <Switch
              value={furnished}
              onValueChange={setFurnished}
              trackColor={{ false: isDark ? '#374151' : '#E5E7EB', true: '#3B82F6' }}
              thumbColor={furnished ? 'white' : isDark ? '#9CA3AF' : '#F9FAFB'}
            />
          </View>
          <View style={styles.switchRow}>
            <Text style={[styles.switchLabel, { color: isDark ? '#F9FAFB' : '#111827' }]}>
              Parking Available
            </Text>
            <Switch
              value={parking}
              onValueChange={setParking}
              trackColor={{ false: isDark ? '#374151' : '#E5E7EB', true: '#3B82F6' }}
              thumbColor={parking ? 'white' : isDark ? '#9CA3AF' : '#F9FAFB'}
            />
          </View>
        </View>
      </View>
    </View>
  );

  const renderMarketplaceFields = () => (
    <View style={styles.section}>
      <Text style={[styles.sectionTitle, { color: isDark ? '#F9FAFB' : '#111827' }]}>
        Item Details
      </Text>
      
      <View style={styles.field}>
        <Text style={[styles.fieldLabel, { color: isDark ? '#D1D5DB' : '#6B7280' }]}>
          Price *
        </Text>
        <TextInput
          style={[
            styles.textInput,
            { 
              backgroundColor: isDark ? '#374151' : '#F9FAFB',
              color: isDark ? '#F9FAFB' : '#111827'
            }
          ]}
          placeholder="Enter price"
          placeholderTextColor={isDark ? '#9CA3AF' : '#6B7280'}
          value={price}
          onChangeText={setPrice}
          keyboardType="numeric"
        />
      </View>

      <View style={styles.field}>
        <Text style={[styles.fieldLabel, { color: isDark ? '#D1D5DB' : '#6B7280' }]}>
          Category
        </Text>
        <View style={styles.optionsContainer}>
          {categories.map((cat) => (
            <TouchableOpacity
              key={cat.key}
              style={[
                styles.optionButton,
                { backgroundColor: isDark ? '#374151' : '#F9FAFB' },
                category === cat.key && { backgroundColor: '#3B82F6' }
              ]}
              onPress={() => setCategory(cat.key)}
            >
              <Ionicons 
                                    name={cat.icon} 
                size={20} 
                color={category === cat.key ? 'white' : isDark ? '#9CA3AF' : '#6B7280'} 
              />
              <Text style={[
                styles.optionText,
                { color: category === cat.key ? 'white' : isDark ? '#9CA3AF' : '#6B7280' }
              ]}>
                {cat.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      <View style={styles.field}>
        <Text style={[styles.fieldLabel, { color: isDark ? '#D1D5DB' : '#6B7280' }]}>
          Condition
        </Text>
        <View style={styles.optionsContainer}>
          {conditions.map((cond) => (
            <TouchableOpacity
              key={cond.key}
              style={[
                styles.optionButton,
                { backgroundColor: isDark ? '#374151' : '#F9FAFB' },
                condition === cond.key && { backgroundColor: cond.color }
              ]}
                                      onPress={() => setCondition(cond.key)}
            >
              <Text style={[
                styles.optionText,
                { color: condition === cond.key ? 'white' : isDark ? '#9CA3AF' : '#6B7280' }
              ]}>
                {cond.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      <View style={styles.field}>
        <Text style={[styles.fieldLabel, { color: isDark ? '#D1D5DB' : '#6B7280' }]}>
          Options
        </Text>
        <View style={styles.switchContainer}>
          <View style={styles.switchRow}>
            <Text style={[styles.switchLabel, { color: isDark ? '#F9FAFB' : '#111827' }]}>
              Price Negotiable
            </Text>
            <Switch
              value={negotiable}
              onValueChange={setNegotiable}
              trackColor={{ false: isDark ? '#374151' : '#E5E7EB', true: '#3B82F6' }}
              thumbColor={negotiable ? 'white' : isDark ? '#9CA3AF' : '#F9FAFB'}
            />
          </View>
          <View style={styles.switchRow}>
            <Text style={[styles.switchLabel, { color: isDark ? '#F9FAFB' : '#111827' }]}>
              Pickup Only
            </Text>
            <Switch
              value={pickupOnly}
              onValueChange={setPickupOnly}
              trackColor={{ false: isDark ? '#374151' : '#E5E7EB', true: '#3B82F6' }}
              thumbColor={pickupOnly ? 'white' : isDark ? '#9CA3AF' : '#F9FAFB'}
            />
          </View>
        </View>
      </View>
    </View>
  );

  return (
    <View style={[styles.container, { paddingTop: insets.top, backgroundColor: colors.background }]}>
      {/* Header */}
      <View style={[styles.header, { backgroundColor: colors.surface, borderBottomColor: colors.border }]}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation.goBack()}
        >
          <Ionicons name="arrow-back" size={24} color={colors.textPrimary} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: colors.textPrimary }]}>
          Create Listing
        </Text>
        <TouchableOpacity
          style={[styles.createButton, { backgroundColor: colors.primary }]}
          onPress={handleCreateListing}
        >
          <Text style={[styles.createButtonText, { color: colors.textInverse }]}>Create</Text>
        </TouchableOpacity>
      </View>

      <ScrollView style={[styles.content, { backgroundColor: colors.background }]}>
        {/* Listing Type Selector */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
            Listing Type
          </Text>
          <View style={styles.optionsContainer}>
            <TouchableOpacity
              style={[
                styles.optionButton,
                { backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1 },
                listingType === 'room' && { backgroundColor: colors.primary, borderColor: 'transparent' }
              ]}
              onPress={() => setListingType('room')}
            >
              <Ionicons 
                name="home" 
                size={20} 
                color={listingType === 'room' ? colors.textInverse : colors.textSecondary} 
              />
              <Text style={[
                styles.optionText,
                { color: listingType === 'room' ? colors.textInverse : colors.textSecondary }
              ]}>
                Room
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.optionButton,
                { backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1 },
                listingType === 'marketplace' && { backgroundColor: colors.primary, borderColor: 'transparent' }
              ]}
              onPress={() => setListingType('marketplace')}
            >
              <Ionicons 
                name="bag" 
                size={20} 
                color={listingType === 'marketplace' ? colors.textInverse : colors.textSecondary} 
              />
              <Text style={[
                styles.optionText,
                { color: listingType === 'marketplace' ? colors.textInverse : colors.textSecondary }
              ]}>
                Marketplace
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Basic Information */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
            Basic Information
          </Text>
          
          <View style={styles.field}>
            <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>
              Title *
            </Text>
            <TextInput
              style={[
                styles.textInput,
                { 
                  backgroundColor: colors.input,
                  color: colors.textPrimary,
                  borderWidth: 1,
                  borderColor: colors.border
                }
              ]}
              placeholder={`Enter ${listingType} title`}
              placeholderTextColor={colors.placeholder}
              value={title}
              onChangeText={setTitle}
            />
          </View>

          <View style={styles.field}>
            <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>
              Description *
            </Text>
            <TextInput
              style={[
                styles.textArea,
                { 
                  backgroundColor: colors.input,
                  color: colors.textPrimary,
                  borderWidth: 1,
                  borderColor: colors.border
                }
              ]}
              placeholder={`Describe your ${listingType}...`}
              placeholderTextColor={colors.placeholder}
              value={description}
              onChangeText={setDescription}
              multiline
              numberOfLines={4}
            />
          </View>

          <View style={styles.field}>
            <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>
              Location *
            </Text>
            <TextInput
              style={[
                styles.textInput,
                { 
                  backgroundColor: colors.input,
                  color: colors.textPrimary,
                  borderWidth: 1,
                  borderColor: colors.border
                }
              ]}
              placeholder="City, State"
              placeholderTextColor={colors.placeholder}
              value={location}
              onChangeText={setLocation}
            />
          </View>
        </View>

        {/* Photos */}
        <PhotoUpload
          photos={photos}
          onPhotosChange={setPhotos}
          maxPhotos={6}
          title="Photos"
          isDark={isDark}
        />

        {/* Type-specific fields */}
        {listingType === 'room' ? renderRoomFields() : renderMarketplaceFields()}

        {/* Escrow Section */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
            Security & Escrow
          </Text>
          
          <View style={styles.switchRow}>
            <Text style={[styles.switchLabel, { color: colors.textPrimary }]}>
              Use Escrow Protection
            </Text>
            <Switch
              value={useEscrow}
              onValueChange={setUseEscrow}
              trackColor={{ false: colors.border, true: colors.primary }}
              thumbColor={useEscrow ? colors.textInverse : colors.card}
            />
          </View>
          
          {useEscrow && (
            <View style={styles.field}>
              <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>
                Escrow Amount
              </Text>
              <TextInput
                style={[
                  styles.textInput,
                  { 
                    backgroundColor: colors.input,
                    color: colors.textPrimary,
                    borderWidth: 1,
                    borderColor: colors.border
                  }
                ]}
                placeholder="Enter escrow amount"
                placeholderTextColor={colors.placeholder}
                value={escrowAmount}
                onChangeText={setEscrowAmount}
                keyboardType="numeric"
              />
            </View>
          )}
        </View>
      </ScrollView>

      {/* Escrow Info Modal */}
      <Modal
        visible={showEscrowModal}
        animationType="slide"
        presentationStyle="pageSheet"
      >
        <View style={[styles.modalContainer, { backgroundColor: colors.modal }]}>
          <View style={styles.modalHeader}>
            <Text style={[styles.modalTitle, { color: colors.textPrimary }]}>
              Escrow Protection
            </Text>
            <TouchableOpacity onPress={() => setShowEscrowModal(false)}>
              <Ionicons name="close" size={24} color={colors.textPrimary} />
            </TouchableOpacity>
          </View>
          
          <View style={styles.modalContent}>
            <Text style={[styles.modalText, { color: colors.textSecondary }]}>
              Escrow protection holds the buyer's payment until both parties confirm the transaction is complete. This helps prevent scams and ensures a safe transaction.
            </Text>
            
            <View style={styles.modalFeature}>
              <Ionicons name="shield-checkmark" size={20} color="#10B981" />
              <Text style={[styles.modalFeatureText, { color: colors.textPrimary }]}>
                Secure payment processing
              </Text>
            </View>
            
            <View style={styles.modalFeature}>
              <Ionicons name="time" size={20} color="#F59E0B" />
              <Text style={[styles.modalFeatureText, { color: colors.textPrimary }]}>
                Funds held until pickup/delivery
              </Text>
            </View>
            
            <View style={styles.modalFeature}>
              <Ionicons name="refresh" size={20} color="#3B82F6" />
              <Text style={[styles.modalFeatureText, { color: colors.textPrimary }]}>
                Easy refund process if needed
              </Text>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  backButton: {
    padding: 8,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  createButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
  },
  createButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  content: {
    flex: 1,
  },
  section: {
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 16,
  },
  field: {
    marginBottom: 16,
  },
  fieldLabel: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 8,
  },
  textInput: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 8,
    fontSize: 16,
  },
  textArea: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 8,
    fontSize: 16,
    height: 100,
    textAlignVertical: 'top',
  },
  optionsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  optionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 8,
    gap: 8,
    minWidth: 100,
  },
  optionText: {
    fontSize: 14,
    fontWeight: '600',
  },
  switchContainer: {
    gap: 12,
  },
  switchRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  switchLabel: {
    fontSize: 16,
  },
  modalContainer: {
    flex: 1,
    paddingTop: 50,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '600',
  },
  modalContent: {
    flex: 1,
    padding: 20,
  },
  modalText: {
    fontSize: 16,
    lineHeight: 24,
    marginBottom: 20,
  },
  modalFeature: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    gap: 12,
  },
  modalFeatureText: {
    fontSize: 16,
  },
}); 