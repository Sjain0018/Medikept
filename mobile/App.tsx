import React, { useEffect } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import * as Notifications from 'expo-notifications';
import { RootNavigator } from './src/navigation/RootNavigator';
import { useAuthStore } from './src/store/useAuthStore';
import {
  registerForPushNotificationsAsync,
  setupNotificationCategories,
} from './src/services/notifications.service';
import { speakMedicineReminder } from './src/services/voiceAlert.service';
import { remindersApi } from './src/api/services.api';
import { MealRelation } from './src/types/models.types';

export default function App() {
  const { bootstrap, isAuthenticated, user } = useAuthStore();

  useEffect(() => {
    void bootstrap();
    void setupNotificationCategories();
  }, [bootstrap]);

  useEffect(() => {
    if (!isAuthenticated) return;
    void registerForPushNotificationsAsync();

    const receivedSub = Notifications.addNotificationReceivedListener((notification) => {
      const data = notification.request.content.data as Record<string, string> | undefined;
      if (data?.type === 'MEDICINE_DUE' && user?.preferences.voiceAlertsEnabled) {
        speakMedicineReminder({
          medicineName: data.medicineName || 'Medicine',
          dosage: data.dosage || '',
          mealRelation: (data.mealRelation as MealRelation) || 'after_food',
          language: user.preferences.language || 'en',
          customText: data.voiceText,
        });
      }
    });

    const responseSub = Notifications.addNotificationResponseReceivedListener((response) => {
      const actionId = response.actionIdentifier;
      const data = response.notification.request.content.data as Record<string, string> | undefined;
      if (!data?.logId) return;

      if (actionId === 'TAKEN_ACTION') {
        void remindersApi.actOnReminder(data.logId, { action: 'taken' });
      } else if (actionId === 'SNOOZE_ACTION') {
        void remindersApi.actOnReminder(data.logId, { action: 'snooze' });
      }
    });

    return () => {
      receivedSub.remove();
      responseSub.remove();
    };
  }, [isAuthenticated, user?.preferences.language, user?.preferences.voiceAlertsEnabled]);

  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      <RootNavigator />
    </SafeAreaProvider>
  );
}
