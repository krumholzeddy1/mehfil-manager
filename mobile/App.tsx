import 'react-native-gesture-handler';
import React from 'react';
import { NavigationContainer, DefaultTheme } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { StatusBar } from 'expo-status-bar';
import { View, ActivityIndicator, Text } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AppContextProvider, useAppContext } from './context/AppContext';
import LoginScreen from './screens/LoginScreen';
import EventsScreen from './screens/EventsScreen';
import SetupScreen from './screens/SetupScreen';
import QueueScreen from './screens/QueueScreen';
import { C } from './theme';

export type EventsStackParamList = {
  EventsList: undefined;
  Queue: { eventId: string };
};

const EventsStack = createNativeStackNavigator<EventsStackParamList>();
const Tab = createBottomTabNavigator();
const Root = createNativeStackNavigator();

const NavTheme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    background: C.bg,
    card: C.surface,
    border: C.border,
    text: C.text,
    primary: C.primary,
    notification: C.error,
  },
};

function EventsNavigator() {
  return (
    <EventsStack.Navigator screenOptions={{ headerShown: false }}>
      <EventsStack.Screen name="EventsList" component={EventsScreen} />
      <EventsStack.Screen name="Queue" component={QueueScreen} />
    </EventsStack.Navigator>
  );
}

function MainTabs() {
  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarStyle: { backgroundColor: C.surface, borderTopColor: C.border, borderTopWidth: 1 },
        tabBarActiveTintColor: C.primaryBright,
        tabBarInactiveTintColor: C.muted,
        tabBarLabelStyle: { fontSize: 12, fontWeight: '600' },
      }}
    >
      <Tab.Screen name="Events" component={EventsNavigator} options={{ tabBarLabel: '🎤 Events' }} />
      <Tab.Screen name="Setup" component={SetupScreen} options={{ tabBarLabel: '⚙️ Setup' }} />
    </Tab.Navigator>
  );
}

function RootNavigator() {
  const { currentUser, authLoading } = useAppContext();

  if (authLoading) {
    return (
      <View style={{ flex: 1, backgroundColor: C.bg, alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator color={C.primary} size="large" />
        <Text style={{ color: C.muted, marginTop: 12, fontSize: 14 }}>Loading Mehfil…</Text>
      </View>
    );
  }

  return (
    <Root.Navigator screenOptions={{ headerShown: false }}>
      {!currentUser ? (
        <Root.Screen name="Login" component={LoginScreen} />
      ) : (
        <Root.Screen name="Main" component={MainTabs} />
      )}
    </Root.Navigator>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <AppContextProvider>
        <NavigationContainer theme={NavTheme}>
          <RootNavigator />
          <StatusBar style="light" />
        </NavigationContainer>
      </AppContextProvider>
    </SafeAreaProvider>
  );
}
