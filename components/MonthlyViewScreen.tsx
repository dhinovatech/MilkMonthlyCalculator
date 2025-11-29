import { useFocusEffect, useRouter } from 'expo-router';
import React, { useContext, useState } from 'react';
import { Button, Platform, ScrollView, StyleSheet, Text, TouchableOpacity, View, useColorScheme } from 'react-native';
import { AppContext, DayData } from '../context/AppContext';
import AdManager from './AdManager';
import CalendarGrid from './CalendarGrid';
import JSFallbackPicker from './JSFallbackPicker';

const getMonthOptions = (centerDateStr: string) => {
  const [year, month] = centerDateStr.split('-').map(Number);
  const centerDate = new Date(year, month - 1, 1);
  const months = [];
  // Generate options for +/- 6 months from selected date
  for (let i = -6; i <= 6; i++) {
    const d = new Date(centerDate.getFullYear(), centerDate.getMonth() + i, 1);
    months.push({
      label: `${d.toLocaleString('default', { month: 'long' })} ${d.getFullYear()}`,
      value: `${d.getFullYear()}-${d.getMonth() + 1}`,
    });
  }
  return months;
};

export default function MonthlyViewScreen() {
  const router = useRouter();

  // Use centralized AdManager Banner component

  const { settings, firstLoad, calendarData, setCalendarData } = useContext(AppContext);

  // Initialize with current month if not set
  const [selectedMonth, setSelectedMonth] = useState<string>(() => {
    const now = new Date();
    return `${now.getFullYear()}-${now.getMonth() + 1}`;
  });

  const colorScheme = useColorScheme() as 'light' | 'dark';

  // Ensure calendarData for selectedMonth is initialized and updates on tab focus
  useFocusEffect(
    React.useCallback(() => {
      if (firstLoad) return;
      const [year, monthNum] = selectedMonth.split('-').map(Number);
      const daysInMonth = new Date(year, monthNum, 0).getDate();
      if (!calendarData[selectedMonth] || Object.keys(calendarData[selectedMonth]).length === 0) {
        const monthData: Record<string, DayData> = {};
        const today = new Date();
        for (let d = 1; d <= daysInMonth; d++) {
          const dateObj = new Date(year, monthNum - 1, d);
          const dateKey = `${year}-${String(monthNum).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
          const applyTo = settings.applyTo ?? 'future';
          if (applyTo === 'future') {
            if (dateObj >= new Date(today.getFullYear(), today.getMonth(), today.getDate())) {
              monthData[dateKey] = {
                volume: settings.defaultVolume,
                cost: settings.costPerVolume,
              };
            } else {
              if (monthData[dateKey] === undefined) {
                monthData[dateKey] = {
                  volume: 0,
                  cost: 0,
                };
              }
            }
          } else {
            monthData[dateKey] = {
              volume: settings.defaultVolume,
              cost: settings.costPerVolume,
            };
          }
        }
        setCalendarData(prev => ({ ...prev, [selectedMonth]: monthData }));
      }
    }, [selectedMonth, calendarData, settings, setCalendarData, firstLoad])
  );

  // Calculate totals
  const monthDates = Object.values(calendarData[selectedMonth] || {}) as DayData[];
  const totalVolume = monthDates.reduce((sum: number, d: DayData) => sum + (d.volume || 0), 0);
  const totalCost = monthDates.reduce((sum: number, d: DayData) => sum + ((d.volume || 0) * (d.cost || 0)), 0);


  if (firstLoad) {
    return (
      <View style={styles.centered}>
        <Text>Monthly View is disabled until you save settings.</Text>
        <Button title="Go to Settings" onPress={() => router.push('/settings')} />
      </View>
    );
  }


  const monthOptions = getMonthOptions(selectedMonth);
  // currentIndex is always the middle one (6) because we generate +/- 6
  // But we don't rely on index for prev/next anymore

  const goPrevMonth = () => {
    const [y, m] = selectedMonth.split('-').map(Number);
    const prevDate = new Date(y, m - 1 - 1, 1);
    setSelectedMonth(`${prevDate.getFullYear()}-${prevDate.getMonth() + 1}`);
  };
  const goNextMonth = () => {
    const [y, m] = selectedMonth.split('-').map(Number);
    const nextDate = new Date(y, m - 1 + 1, 1);
    setSelectedMonth(`${nextDate.getFullYear()}-${nextDate.getMonth() + 1}`);
  };

  // Theme colors
  const theme = {
    bg: colorScheme === 'dark' ? '#181818' : '#fff',
    fg: colorScheme === 'dark' ? '#eee' : '#222',
    barBg: colorScheme === 'dark' ? '#222' : '#f5f5f5',
    border: colorScheme === 'dark' ? '#444' : '#eee',
  };
  return (
    <View style={[styles.container, { backgroundColor: theme.bg }]}>
      {/* Banner ad above month selector */}
      <View style={{ marginHorizontal: 12, marginTop: 20 }}>
        {Platform.OS !== 'web' && AdManager.isAdMobAvailable() ? (
          <AdManager.Banner style={styles.bannerAd} />
        ) : (
          <View style={styles.bannerAd}><Text style={{ color: theme.fg }}>Banner Ad Here</Text></View>
        )}
      </View>
      <View style={[styles.dropdownRow, { backgroundColor: theme.barBg, borderRadius: 12, margin: 12, padding: 12 }]}>
        <TouchableOpacity
          style={[styles.monthNavBtn, { backgroundColor: theme.bg, borderColor: theme.border }]}
          onPress={goPrevMonth}
        >
          <Text style={[styles.monthNavText, { color: theme.fg }]}>←</Text>
        </TouchableOpacity>
        <View style={[styles.monthDropdown, { marginHorizontal: 12 }]}>
          <JSFallbackPicker
            onValueChange={setSelectedMonth}
            items={monthOptions}
            value={selectedMonth}
            inputStyle={{ backgroundColor: theme.bg, color: theme.fg }}
          />
        </View>
        <TouchableOpacity
          style={[styles.monthNavBtn, { backgroundColor: theme.bg, borderColor: theme.border }]}
          onPress={goNextMonth}
        >
          <Text style={[styles.monthNavText, { color: theme.fg }]}>→</Text>
        </TouchableOpacity>
      </View>
      <ScrollView style={{ flex: 1, backgroundColor: theme.bg }}>
        <CalendarGrid
          month={selectedMonth}
          calendarData={calendarData[selectedMonth] || {}}
          settings={settings}
          setCalendarData={(monthData) => {
            setCalendarData(prev => ({
              ...prev,
              [selectedMonth]: monthData
            }));
          }}
          colorScheme={colorScheme}
        />
      </ScrollView>
      <View style={[styles.footer, { backgroundColor: theme.barBg, borderColor: theme.border }]}>
        <Text style={[styles.footerText, { color: theme.fg }]}>Total Volume: {totalVolume} {settings.unit}</Text>
        <Text style={[styles.footerText, { color: theme.fg }]}>Total Cost: {settings.currencySymbol}{totalCost.toFixed(2)}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  dropdownRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', padding: 16 },
  monthDropdown: { flex: 1, marginHorizontal: 8 },
  monthNavBtn: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    marginHorizontal: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  monthNavText: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  footer: { padding: 16, borderTopWidth: 1 },
  footerText: { fontWeight: 'bold', fontSize: 16 },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  bannerAd: { height: 60, borderRadius: 8, borderWidth: 1, borderColor: '#ddd', alignItems: 'center', justifyContent: 'center', backgroundColor: '#fafafa' },
});
