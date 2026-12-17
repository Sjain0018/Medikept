import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import { CaregiverDashboardScreen } from '../screens/caregiver/CaregiverDashboardScreen';
import { HealthVaultScreen } from '../screens/records/HealthVaultScreen';
import { DoctorShareScreen } from '../screens/share/DoctorShareScreen';
import { PricingScreen } from '../screens/subscription/PricingScreen';

const Tab = createBottomTabNavigator();

export const CaregiverTabs: React.FC = () => {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: '#0F4C81',
        tabBarIcon: ({ color, size }) => {
          const iconMap: Record<string, keyof typeof Ionicons.glyphMap> = {
            Dashboard: 'medkit-outline',
            Vault: 'folder-open-outline',
            Share: 'share-social-outline',
            Plans: 'card-outline',
          };
          return <Ionicons name={iconMap[route.name] || 'ellipse'} size={size} color={color} />;
        },
      })}
    >
      <Tab.Screen name="Dashboard" component={CaregiverDashboardScreen} />
      <Tab.Screen name="Vault" component={HealthVaultScreen} />
      <Tab.Screen name="Share" component={DoctorShareScreen} />
      <Tab.Screen name="Plans" component={PricingScreen} />
    </Tab.Navigator>
  );
};
