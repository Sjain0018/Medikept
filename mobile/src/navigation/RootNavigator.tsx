import React from 'react';
import { ActivityIndicator, View } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useAuthStore } from '../store/useAuthStore';
import { LoginScreen } from '../screens/auth/LoginScreen';
import { CaregiverTabs } from './CaregiverTabs';
import { PatientTabs } from './PatientTabs';
import { AddMedicineScreen } from '../screens/caregiver/AddMedicineScreen';
import { FamilyLinkScreen } from '../screens/caregiver/FamilyLinkScreen';
import { DoctorShareScreen } from '../screens/share/DoctorShareScreen';
import { PricingScreen } from '../screens/subscription/PricingScreen';

const Stack = createNativeStackNavigator();

export const RootNavigator: React.FC = () => {
  const { isLoading, isAuthenticated, user } = useAuthStore();

  if (isLoading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator size="large" color="#0F4C81" />
      </View>
    );
  }

  return (
    <NavigationContainer>
      <Stack.Navigator>
        {!isAuthenticated || !user ? (
          <Stack.Screen name="Login" component={LoginScreen} options={{ headerShown: false }} />
        ) : (
          <>
            <Stack.Screen
              name="MainTabs"
              component={user.activeRole === 'patient' ? PatientTabs : CaregiverTabs}
              options={{ headerShown: false }}
            />
            <Stack.Screen
              name="AddMedicine"
              component={AddMedicineScreen}
              options={{ title: 'Add Medicine' }}
            />
            <Stack.Screen
              name="FamilyLink"
              component={FamilyLinkScreen}
              options={{ title: 'Family Linking' }}
            />
            <Stack.Screen
              name="DoctorShare"
              component={DoctorShareScreen}
              options={{ title: '1-Click Doctor Share' }}
            />
            <Stack.Screen
              name="Pricing"
              component={PricingScreen}
              options={{ title: 'Care Plans' }}
            />
          </>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
};

