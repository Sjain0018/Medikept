import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import { PatientHomeScreen } from '../screens/patient/PatientHomeScreen';
import { HealthVaultScreen } from '../screens/records/HealthVaultScreen';
import { FamilyLinkScreen } from '../screens/caregiver/FamilyLinkScreen';
import { PricingScreen } from '../screens/subscription/PricingScreen';

const Tab = createBottomTabNavigator();

export const PatientTabs: React.FC = () => {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: '#0F4C81',
        tabBarLabelStyle: { fontSize: 13, fontWeight: '700' },
        tabBarIcon: ({ color, size }) => {
          const iconMap: Record<string, keyof typeof Ionicons.glyphMap> = {
            Today: 'alarm-outline',
            Records: 'document-text-outline',
            Family: 'people-outline',
            Plans: 'star-outline',
          };
          return <Ionicons name={iconMap[route.name] || 'ellipse'} size={size} color={color} />;
        },
      })}
    >
      <Tab.Screen name="Today" component={PatientHomeScreen} />
      <Tab.Screen name="Records" component={HealthVaultScreen} />
      <Tab.Screen name="Family" component={FamilyLinkScreen} />
      <Tab.Screen name="Plans" component={PricingScreen} />
    </Tab.Navigator>
  );
};
