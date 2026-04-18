import React                              from 'react';
import { StatusBar, Text }                from 'react-native';
import { NavigationContainer }            from '@react-navigation/native';
import { createBottomTabNavigator }       from '@react-navigation/bottom-tabs';
import { SafeAreaProvider }               from 'react-native-safe-area-context';
import { GestureHandlerRootView }         from 'react-native-gesture-handler';

import { AppProvider }   from './src/context/AppContext';
import CalendarScreen    from './src/screens/CalendarScreen';
import MembersScreen     from './src/screens/MembersScreen';
import ReportsScreen     from './src/screens/ReportsScreen';

const Tab = createBottomTabNavigator();

export default function App() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <AppProvider>
          <NavigationContainer>
            <StatusBar backgroundColor="#0078d4" barStyle="light-content" />
            <Tab.Navigator
              screenOptions={{
                headerStyle:      { backgroundColor: '#0078d4' },
                headerTintColor:  'white',
                headerTitleStyle: { fontWeight: '700', fontSize: 17 },
                tabBarActiveTintColor:   '#0078d4',
                tabBarInactiveTintColor: '#605e5c',
                tabBarStyle: { borderTopColor: '#edebe9' },
              }}
            >
              <Tab.Screen
                name="Calendar"
                component={CalendarScreen}
                options={{
                  title:        'Office Chore Manager',
                  tabBarLabel:  'Calendar',
                  tabBarIcon:   ({ color }) => <Text style={{ fontSize: 20 }}>📅</Text>,
                }}
              />
              <Tab.Screen
                name="Team"
                component={MembersScreen}
                options={{
                  title:        'Team Members',
                  tabBarLabel:  'Team',
                  tabBarIcon:   ({ color }) => <Text style={{ fontSize: 20 }}>👥</Text>,
                }}
              />
              <Tab.Screen
                name="Reports"
                component={ReportsScreen}
                options={{
                  title:        'Reports',
                  tabBarLabel:  'Reports',
                  tabBarIcon:   ({ color }) => <Text style={{ fontSize: 20 }}>📊</Text>,
                }}
              />
            </Tab.Navigator>
          </NavigationContainer>
        </AppProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
