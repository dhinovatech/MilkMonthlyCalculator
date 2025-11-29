import AsyncStorage from '@react-native-async-storage/async-storage';
import { useRouter } from 'expo-router';
import React, { useContext, useEffect, useState } from 'react';
import { Alert, Button, Platform, ScrollView, StyleSheet, Text, TextInput, View, useColorScheme } from 'react-native';
import { AppContext } from '../context/AppContext';
import AdManager from './AdManager';
import JSFallbackPicker from './JSFallbackPicker';

const currencyOptions = [
  { label: 'INR (₹)', value: 'INR' },
  { label: 'USD ($)', value: 'USD' },
  { label: 'Pounds (£)', value: 'GBP' },
  { label: 'Euro (€)', value: 'EUR' },
];
const unitOptions = [
  { label: 'Litre', value: 'litre' },
  { label: 'Ounce', value: 'ounce' },
];
const weekdayOptions = [
  { label: 'Sunday', value: 'sunday' },
  { label: 'Monday', value: 'monday' },
];
const applyOptions = [
  { label: 'Only Future Days', value: 'future' },
  { label: 'Current Month and Future Days', value: 'currentAndFuture' },
];

export default function SettingsScreen() {
  const router = useRouter();
  const colorScheme = useColorScheme() as 'light' | 'dark';
  const { settings, setSettings, firstLoad, setFirstLoad, updateCalendarData } = useContext(AppContext);
  const [localSettings, setLocalSettings] = useState(settings);
  const [isSaving, setIsSaving] = useState(false);

  // Keep string-backed inputs for decimals while editing
  const [defaultVolumeStr, setDefaultVolumeStr] = useState(String(settings.defaultVolume));
  const [costPerVolumeStr, setCostPerVolumeStr] = useState(String(settings.costPerVolume));
  // Use localSettings.applyTo for picker value

  // AdManager handles ad unit ids and runtime availability

  useEffect(() => {
    setLocalSettings(settings);
    setDefaultVolumeStr(String(settings.defaultVolume));
    setCostPerVolumeStr(String(settings.costPerVolume));
  }, [settings]);

  // Interstitial scheduling is handled at the application level in app/(tabs)/_layout.tsx

  const saveSettings = async () => {
    if (isSaving) return;
    setIsSaving(true);

    try {
      const parsedDefault = parseFloat(defaultVolumeStr);
      const parsedCost = parseFloat(costPerVolumeStr);
      const newSettings = {
        ...localSettings,
        defaultVolume: Number.isNaN(parsedDefault) ? 0 : parsedDefault,
        costPerVolume: Number.isNaN(parsedCost) ? 0 : parsedCost,
      };

      setSettings(newSettings);
      await AsyncStorage.setItem('settings', JSON.stringify(newSettings));
      if (firstLoad) setFirstLoad(false);
      else updateCalendarData(newSettings.applyTo ?? 'future', newSettings);

      // Show interstitial ad on save
      if (Platform.OS !== 'web') {
        try {
          await AdManager.prepareAndShowInterstitial();
        } catch (e) {
          // ignore
        }
      }

      Alert.alert('Settings Saved');
      router.replace('/monthly');
    } finally {
      setIsSaving(false);
    }
  };

  const theme = {
    bg: colorScheme === 'dark' ? '#181818' : '#fff',
    fg: colorScheme === 'dark' ? '#fff' : '#222',
    inputBg: colorScheme === 'dark' ? '#222' : '#fff',
    border: colorScheme === 'dark' ? '#444' : '#ccc',
    button: colorScheme === 'dark' ? '#444' : '#007AFF',
    label: colorScheme === 'dark' ? '#fff' : '#222',
  };
  return (
    <View style={[styles.container, { backgroundColor: theme.bg }]}>
      <ScrollView contentContainerStyle={{ paddingBottom: 32 }}>
        {/* Banner Ad or placeholder */}
        <View style={styles.bannerAd}>
          {Platform.OS !== 'web' && AdManager.isAdMobAvailable() ? (
            <AdManager.Banner style={{ width: '100%' }} />
          ) : (
            <Text style={{ color: theme.fg }}>Banner Ad Here</Text>
          )}
        </View>
        <Text style={[styles.label, { color: theme.label }]}>Default Daily Milk Volume Unit</Text>
        <View style={styles.pickerWrap}>
          <JSFallbackPicker
            onValueChange={value => setLocalSettings({ ...localSettings, unit: value })}
            items={unitOptions}
            value={localSettings.unit}
            inputStyle={{ backgroundColor: theme.inputBg, color: theme.fg }}
          />
        </View>
        <Text style={[styles.label, { color: theme.label }]}>Default Milk Volume</Text>
        <TextInput
          style={[styles.input, { color: theme.fg, backgroundColor: theme.inputBg, borderColor: theme.border }]}
          keyboardType={Platform.OS === 'ios' ? 'decimal-pad' : 'numeric'}
          value={defaultVolumeStr}
          onChangeText={value => {
            if (/^\d*\.?\d*$/.test(value)) {
              setDefaultVolumeStr(value);
            }
          }}
          placeholderTextColor={theme.fg}
        />
        <Text style={[styles.label, { color: theme.label }]}>{`Cost per ${localSettings.unit ? localSettings.unit.charAt(0).toUpperCase() + localSettings.unit.slice(1) : 'Volume'}`}</Text>
        <TextInput
          style={[styles.input, { color: theme.fg, backgroundColor: theme.inputBg, borderColor: theme.border }]}
          keyboardType={Platform.OS === 'ios' ? 'decimal-pad' : 'numeric'}
          value={costPerVolumeStr}
          onChangeText={value => {
            if (/^\d*\.?\d*$/.test(value)) {
              setCostPerVolumeStr(value);
            }
          }}
          placeholderTextColor={theme.fg}
        />
        <Text style={[styles.label, { color: theme.label }]}>Currency</Text>
        <View style={styles.pickerWrap}>
          <JSFallbackPicker
            onValueChange={value => setLocalSettings({ ...localSettings, currency: value })}
            items={currencyOptions}
            value={localSettings.currency}
            inputStyle={{ backgroundColor: theme.inputBg, color: theme.fg }}
          />
        </View>
        <Text style={[styles.label, { color: theme.label }]}>Weekday Starts On</Text>
        <View style={styles.pickerWrap}>
          <JSFallbackPicker
            onValueChange={value => setLocalSettings({ ...localSettings, weekdayStart: value })}
            items={weekdayOptions}
            value={localSettings.weekdayStart}
            inputStyle={{ backgroundColor: theme.inputBg, color: theme.fg }}
          />
        </View>
        {!firstLoad && (
          <>
            <Text style={[styles.label, { color: theme.label }]}>Apply Settings To</Text>
            <View style={styles.pickerWrap}>
              <JSFallbackPicker
                onValueChange={value => setLocalSettings({ ...localSettings, applyTo: value })}
                items={applyOptions}
                value={localSettings.applyTo ?? 'future'}
                inputStyle={{ backgroundColor: theme.inputBg, color: theme.fg }}
              />
            </View>
          </>
        )}
        <View style={styles.buttonWrap}>
          <Button
            title={isSaving ? "Saving..." : "Save Settings"}
            onPress={saveSettings}
            color={theme.button}
            disabled={isSaving}
          />
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20 },
  label: { marginTop: 18, marginBottom: 6, fontWeight: 'bold', fontSize: 16 },
  input: { borderWidth: 1, padding: 12, marginBottom: 16, borderRadius: 8 },
  pickerWrap: { marginBottom: 16, borderRadius: 8, overflow: 'hidden' },
  buttonWrap: { marginVertical: 24 },
  bannerAd: { marginTop: 32, alignItems: 'center' },
});
