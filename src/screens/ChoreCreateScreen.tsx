import React, { useMemo, useState, useEffect } from 'react';
import { View, KeyboardAvoidingView, Platform } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RouteProp } from '@react-navigation/native';
import { useTheme } from '../context/ThemeContext';
import { RootStackParamList } from '../types/navigation';
import { useExpenseStore } from '../state/useExpenseStore';
import { useChoreWizard } from '../hooks/useChoreWizard';
import TopBar from '../components/TopBar';
import { ProgressIndicator } from '../components/billchop/ProgressIndicator';
import Step1_Basics from '../components/chores/ChoreWizardStep1Basics';
import Step2_PeopleAndSchedule from '../components/chores/ChoreWizardStep2PeopleAndSchedule';
import Step3_Review from '../components/chores/ChoreWizardStep3Review';
import { useUserStore } from '../state/useUserStore';
import { useChoreStore } from '../state/useChoreStore';
import { SplitCreatedSuccess } from "../components/SuccessAnimation";

type Nav = NativeStackNavigationProp<RootStackParamList>;

export default function ChoreCreateScreen() {
  const navigation = useNavigation<Nav>();
  const route = useRoute<RouteProp<RootStackParamList, 'ChoreCreate'>>();
  const { colors, isDark } = useTheme();
  const { groups } = useExpenseStore();
  const { friends, currentUser } = useUserStore();
  const { addChore } = useChoreStore();
  const [state, actions] = useChoreWizard();
  const [showSuccess, setShowSuccess] = useState(false);

  // Handle quickChore parameter from Quick Add
  useEffect(() => {
    if (route.params?.quickChore) {
      const { title, category, difficulty, points } = route.params.quickChore;
      actions.updateMany({
        title,
        category,
        points,
        // Set difficulty-related fields if needed
      });
    }
  }, [route.params?.quickChore, actions]);

  const groupOptions = useMemo(() => {
    // Ensure unique groups and limit to 2 to avoid demo-data overload / duplicate keys
    const uniq = new Map<string, { id: string; name: string }>();
    for (const g of groups) {
      if (!g?.id || !g?.name) continue;
      if (!uniq.has(g.id)) uniq.set(g.id, { id: g.id, name: g.name });
    }
    return Array.from(uniq.values()).slice(0, 2);
  }, [groups]);

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={{ flex: 1, backgroundColor: isDark ? '#0B0F13' : '#F7F7F9' }}>
        <TopBar variant="screen" title="Create Chore" showBack />
        <ProgressIndicator currentStep={state.currentStep} stepLabels={["Basics", "People & Schedule", "Review"]} />

        {state.currentStep === 1 && (
          <Step1_Basics state={state} updateField={actions.updateField} onNext={actions.nextStep} groups={groupOptions} />
        )}
        {state.currentStep === 2 && (
          <Step2_PeopleAndSchedule
            state={state}
            updateField={actions.updateField}
            onNext={actions.nextStep}
            onBack={actions.previousStep}
            members={[...(currentUser ? [{ id: currentUser.id, name: currentUser.name || 'You' }] : []), ...friends]}
          />
        )}
        {state.currentStep === 3 && (
          <Step3_Review
            state={state}
            onBack={actions.previousStep}
            onCreate={() => {
              addChore({
                id: Date.now().toString(),
                title: state.title,
                groupId: state.groupId,
                category: state.category,
                points: state.points,
                assignedTo: state.assignmentMode === 'single' ? state.assignees[0] : undefined,
                dueDate: state.dueDate,
                status: 'pending',
                createdAt: new Date(),
                createdBy: currentUser?.id || '',
                rotation: state.assignmentMode === 'rotate' ? { members: state.rotationPool } as any : undefined,
                recurrence: state.recurrence as any,
                reminders: state.reminders as any,
              } as any);
              setShowSuccess(true);
              setTimeout(() => {
                actions.reset();
                navigation.goBack();
              }, 2500);
            }}
            members={[...(currentUser ? [{ id: currentUser.id, name: currentUser.name || 'You' }] : []), ...friends]}
          />
        )}
        {showSuccess && (
          <SplitCreatedSuccess onComplete={() => {
            setShowSuccess(false);
          }} />
        )}
      </View>
    </KeyboardAvoidingView>
  );
}


