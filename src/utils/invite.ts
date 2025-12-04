/**
 * ✅ CONVERTED: From services/inviteService.ts
 * Invite utility functions for sharing app invites
 */

import * as Linking from 'expo-linking';
import * as Sharing from 'expo-sharing';
import * as MailComposer from 'expo-mail-composer';
import * as SMS from 'expo-sms';
import { Alert } from 'react-native';

const buildInviteMessage = () => {
  const link = Linking.createURL('/invite', { scheme: 'billchop' });
  return {
    subject: 'Join me on BillChop',
    body: `Let's split bills and track expenses together on BillChop. Join using my link: ${link}`,
    link,
  };
};

export async function shareInvite(channel: 'email' | 'sms' | 'share') {
  const { subject, body } = buildInviteMessage();

  if (channel === 'email') {
    const available = await MailComposer.isAvailableAsync();
    if (!available) throw new Error('Email unavailable');
    await MailComposer.composeAsync({ subject, body });
    return;
  }

  if (channel === 'sms') {
    const { result } = await SMS.sendSMSAsync([], body);
    if (result !== 'sent' && result !== 'unknown') throw new Error('SMS not sent');
    return;
  }

  if (!(await Sharing.isAvailableAsync())) throw new Error('Sharing unavailable');
  await Sharing.shareAsync(undefined as any, { dialogTitle: subject, mimeType: 'text/plain', UTI: 'public.plain-text' } as any).catch(async () => {
    try {
      await Linking.openURL(`mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`);
    } catch {
      Alert.alert('Share', body);
    }
  });
}

export async function openInviteQRCode(navigation: any) {
  try {
    navigation.navigate('QRInvite', {});
  } catch {
    const { link } = buildInviteMessage();
    Alert.alert('Invite Link', link);
  }
}

