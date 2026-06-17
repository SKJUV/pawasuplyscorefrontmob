/**
 * PawaSupply-Score Mobile App
 * React Native app for shopkeepers with violet/white theme
 *
 * @format
 */

import React from 'react';
import { StatusBar } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AppNavigator } from './src/navigation/AppNavigator';

function App() {
  return (
    <SafeAreaProvider>
      <StatusBar barStyle="light-content" backgroundColor="#8B5CF6" />
      <AppNavigator />
    </SafeAreaProvider>
  );
}

export default App;
