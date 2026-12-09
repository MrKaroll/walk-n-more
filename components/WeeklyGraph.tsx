import { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
} from 'react-native';

import { type ThemeColors } from '../constants/theme';

type Props = {
  history: Record<string, number>;
  colors: ThemeColors;
};

type Period = 'weekly' | 'monthly';

function getLocalDateKey(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');

  return `${year}-${month}-${day}`;
}

function getLastDays(count: number) {
  const days = [];

  for (let i = count - 1; i >= 0; i--) {
    const date = new Date();

    date.setDate(date.getDate() - i);

    days.push({
      key: getLocalDateKey(date),

      label: date.toLocaleDateString('en-US', {
        weekday: 'short',
      }),

      shortDate: date.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
      }),

      fullDate: date.toLocaleDateString('en-US', {
        weekday: 'long',
        month: 'short',
        day: 'numeric',
      }),
    });
  }

  return days;
}

export default function WeeklyGraph({
  history,
  colors,
}: Props) {

  const [period, setPeriod] = useState<Period>('weekly');

  const [selectedDay, setSelectedDay] =
    useState<string | null>(null);

  const isMonthly = period === 'monthly';

  const dayCount = isMonthly ? 30 : 7;

  const days = getLastDays(dayCount);

  const values = days.map(
    (day) => history[day.key] || 0
  );

  const maxValue = Math.max(...values, 1);

  const totalSteps = values.reduce(
    (sum, value) => sum + value,
    0
  );

  const dailyAverage = Math.round(
    totalSteps / dayCount
  );

  const selected = days.find(
    (day) => day.key === selectedDay
  );

  const changePeriod = (newPeriod: Period) => {
    setPeriod(newPeriod);
    setSelectedDay(null);
  };

  return (
    <View
      style={[
        styles.container,
        { backgroundColor: colors.card },
      ]}
    >

      <Text
        style={[
          styles.title,
          { color: colors.text },
        ]}
      >
        {isMonthly
          ? 'Monthly Activity'
          : 'Weekly Activity'}
      </Text>

      {/* Weekly / Monthly selector */}

      <View
        style={[
          styles.periodSelector,
          { backgroundColor: colors.option },
        ]}
      >

        <TouchableOpacity
          accessibilityRole="button"
          accessibilityState={{
            selected: period === 'weekly',
          }}
          onPress={() => changePeriod('weekly')}
          style={[
            styles.periodButton,
            {
              backgroundColor:
                period === 'weekly'
                  ? colors.secondary
                  : 'transparent',
            },
          ]}
        >
          <Text
            style={[
              styles.periodButtonText,
              {
                color:
                  period === 'weekly'
                    ? colors.white
                    : colors.muted,
              },
            ]}
          >
            Weekly
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          accessibilityRole="button"
          accessibilityState={{
            selected: period === 'monthly',
          }}
          onPress={() => changePeriod('monthly')}
          style={[
            styles.periodButton,
            {
              backgroundColor:
                period === 'monthly'
                  ? colors.secondary
                  : 'transparent',
            },
          ]}
        >
          <Text
            style={[
              styles.periodButtonText,
              {
                color:
                  period === 'monthly'
                    ? colors.white
                    : colors.muted,
              },
            ]}
          >
            Monthly
          </Text>
        </TouchableOpacity>

      </View>

      {/* Period statistics */}

      <View style={styles.statsRow}>

        <View style={styles.statItem}>
          <Text
            style={[
              styles.statLabel,
              { color: colors.muted },
            ]}
          >
            Total steps
          </Text>

          <Text
            style={[
              styles.statValue,
              { color: colors.text },
            ]}
          >
            {totalSteps.toLocaleString('en-US')}
          </Text>
        </View>

        <View
          style={[
            styles.statDivider,
            { backgroundColor: colors.border },
          ]}
        />

        <View style={styles.statItem}>
          <Text
            style={[
              styles.statLabel,
              { color: colors.muted },
            ]}
          >
            Daily average
          </Text>

          <Text
            style={[
              styles.statValue,
              { color: colors.text },
            ]}
          >
            {dailyAverage.toLocaleString('en-US')}
          </Text>
        </View>

      </View>

      {/* Activity chart */}

      <View style={styles.chart}>

        {days.map((day) => {

          const value = history[day.key] || 0;

          const height =
            value > 0
              ? Math.max(8, (value / maxValue) * 120)
              : 8;

          const isSelected =
            selectedDay === day.key;

          return (
            <TouchableOpacity
              key={day.key}
              activeOpacity={0.7}
              accessibilityRole="button"
              accessibilityLabel={
                `${day.fullDate}: ${value} steps`
              }
              onPress={() => {
                setSelectedDay(
                  isSelected ? null : day.key
                );
              }}
              style={styles.column}
            >

              {!isMonthly && (
                <Text
                  style={[
                    styles.value,
                    { color: colors.muted },
                  ]}
                >
                  {value > 0 ? value : ''}
                </Text>
              )}

              <View
                style={[
                  styles.bar,
                  {
                    width: isMonthly ? '72%' : 22,
                    height,
                    backgroundColor: isSelected
                      ? colors.secondary
                      : colors.accent,
                    opacity: value > 0 ? 1 : 0.25,
                    borderRadius: isMonthly ? 4 : 12,
                  },
                ]}
              />

              {!isMonthly && (
                <Text
                  style={[
                    styles.day,
                    { color: colors.muted },
                  ]}
                >
                  {day.label}
                </Text>
              )}

            </TouchableOpacity>
          );
        })}

      </View>

      {/* Monthly date labels */}

      {isMonthly && (
        <View style={styles.monthLabels}>

          <Text
            style={[
              styles.day,
              { color: colors.muted },
            ]}
          >
            {days[0].shortDate}
          </Text>

          <Text
            style={[
              styles.day,
              { color: colors.muted },
            ]}
          >
            {days[14].shortDate}
          </Text>

          <Text
            style={[
              styles.day,
              { color: colors.muted },
            ]}
          >
            {days[29].shortDate}
          </Text>

        </View>
      )}

      {/* Selected day's details */}

      {selected && (
        <View
          style={[
            styles.selectedCard,
            { backgroundColor: colors.option },
          ]}
        >

          <Text
            style={[
              styles.selectedDate,
              { color: colors.muted },
            ]}
          >
            {selected.fullDate}
          </Text>

          <Text
            style={[
              styles.selectedSteps,
              { color: colors.text },
            ]}
          >
            {(history[selected.key] || 0)
              .toLocaleString('en-US')} steps
          </Text>

        </View>
      )}

    </View>
  );
}

const styles = StyleSheet.create({

  container: {
    marginTop: 24,
    marginBottom: 40,
    borderRadius: 24,
    padding: 20,
  },

  title: {
    fontSize: 18,
    fontWeight: '800',
    marginBottom: 16,
  },

  periodSelector: {
    flexDirection: 'row',
    borderRadius: 14,
    padding: 4,
    gap: 4,
  },

  periodButton: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 11,
    borderRadius: 11,
  },

  periodButtonText: {
    fontSize: 14,
    fontWeight: '700',
  },

  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 22,
    marginBottom: 16,
  },

  statItem: {
    flex: 1,
    alignItems: 'center',
  },

  statLabel: {
    fontSize: 12,
    fontWeight: '500',
    marginBottom: 6,
  },

  statValue: {
    fontSize: 23,
    fontWeight: '800',
  },

  statDivider: {
    width: 1,
    height: 38,
  },

  chart: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    height: 175,
  },

  column: {
    alignItems: 'center',
    justifyContent: 'flex-end',
    flex: 1,
    minWidth: 0,
  },

  value: {
    fontSize: 10,
    marginBottom: 6,
    height: 14,
  },

  bar: {
    borderRadius: 12,
  },

  day: {
    marginTop: 8,
    fontSize: 11,
    fontWeight: '600',
  },

  monthLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },

  selectedCard: {
    marginTop: 16,
    padding: 12,
    borderRadius: 12,
    alignItems: 'center',
  },

  selectedDate: {
    fontSize: 12,
    fontWeight: '500',
  },

  selectedSteps: {
    fontSize: 18,
    fontWeight: '800',
    marginTop: 4,
  },

});
