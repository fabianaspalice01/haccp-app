// src/navigation/AppNavigator.js
import React from 'react';
import { Text, View } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';

import { useAuth }              from '../hooks/useAuth';
import LoginScreen              from '../screens/LoginScreen';
import ForgotPasswordScreen     from '../screens/ForgotPasswordScreen';
import CreateAccountScreen      from '../screens/CreateAccountScreen';
import HomeScreen               from '../screens/HomeScreen';
import TaskScreen               from '../screens/TaskScreen';
import DoneScreen               from '../screens/DoneScreen';
import DashboardScreen          from '../screens/DashboardScreen';
import QRScanScreen             from '../screens/QRScanScreen';
import ControlPointsScreen      from '../screens/ControlPointsScreen';

const Stack = createStackNavigator();
const Tab   = createBottomTabNavigator();

function MainTabs() {
  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarStyle: {
          borderTopWidth: 0.5,
          borderTopColor: '#e0e0e0',
          backgroundColor: '#fff',
        },
        tabBarActiveTintColor:   '#185FA5',
        tabBarInactiveTintColor: '#999',
        tabBarLabelStyle: { fontSize: 11, fontWeight: '500' },
      }}
    >
      <Tab.Screen
        name="Home"
        component={HomeScreen}
        options={{
          title: 'Turno',
          tabBarIcon: () => <Text style={{ fontSize: 20 }}>🏠</Text>,
        }}
      />
      <Tab.Screen
        name="QRScan"
        component={QRScanScreen}
        options={{
          title: 'QR Scan',
          tabBarIcon: () => <Text style={{ fontSize: 20 }}>⬜</Text>,
        }}
      />
      <Tab.Screen
        name="Dashboard"
        component={DashboardScreen}
        options={{
          title: 'Riepilogo',
          tabBarIcon: () => <Text style={{ fontSize: 20 }}>📊</Text>,
        }}
      />
      <Tab.Screen
        name="ControlPoints"
        component={ControlPointsScreen}
        options={{
          title: 'Frigoriferi',
          tabBarIcon: () => <Text style={{ fontSize: 20 }}>🧊</Text>,
        }}
      />
    </Tab.Navigator>
  );
}

function AppStack() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="Main" component={MainTabs} />
      <Stack.Screen name="Task" component={TaskScreen} />
      <Stack.Screen name="CreateAccount" component={CreateAccountScreen} />
      <Stack.Screen
        name="Done"
        component={DoneScreen}
        options={{ gestureEnabled: false }}
      />
    </Stack.Navigator>
  );
}

export default function AppNavigator() {
  const { user, loading } = useAuth();
  if (loading) return <View style={{ flex: 1, backgroundColor: '#f4f4f4' }} />;
  return (
    <NavigationContainer>
      {user
        ? <AppStack />
        : (
          <Stack.Navigator screenOptions={{ headerShown: false }}>
            <Stack.Screen name="Login" component={LoginScreen} />
            <Stack.Screen name="ForgotPassword" component={ForgotPasswordScreen} />
          </Stack.Navigator>
        )
      }
    </NavigationContainer>
  );
}