import { View, Text, StyleSheet } from 'react-native';
import { type ThemeColors } from '../constants/theme';

type Props = {
  history: Record<string, number>;
  colors: ThemeColors;
};

function getLocalDateKey(date: Date) {

  const year = date.getFullYear();

  const month = String(
    date.getMonth() + 1
  ).padStart(2, '0');

  const day = String(
    date.getDate()
  ).padStart(2, '0');

  return `${year}-${month}-${day}`;
}

function getLast7Days() {

  const days = [];

  for (let i = 6; i >= 0; i--) {

    const date = new Date();

    date.setDate(date.getDate() - i);

    const key = getLocalDateKey(date);

    const label = date.toLocaleDateString('en-US', {
      weekday: 'short',
    });

    days.push({ key, label });
  }

  return days;
}

export default function WeeklyGraph({
  history,
  colors,
}: Props) {

  const days = getLast7Days();

  const values = days.map(
    (day) => history[day.key] || 0
  );

  const maxValue = Math.max(...values, 1);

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
        Weekly Activity
      </Text>

      <View style={styles.chart}>

        {days.map((day) => {

          const value = history[day.key] || 0;

          const height =
            value > 0
              ? Math.max(8, (value / maxValue) * 120)
              : 8;

          return (
            <View
              key={day.key}
              style={styles.column}
            >
              <Text
                style={[
                  styles.value,
                  { color: colors.muted },
                ]}
              >
                {value > 0 ? value : ''}
              </Text>

              <View
                style={[
                  styles.bar,
                  {
                    backgroundColor: colors.accent,
                    height,
                    opacity: value > 0 ? 1 : 0.25,
                  },
                ]}
              />

              <Text
                style={[
                  styles.day,
                  { color: colors.muted },
                ]}
              >
                {day.label}
              </Text>

            </View>
          );
        })}

      </View>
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
    marginBottom: 20,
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
  },

  value: {
    fontSize: 10,
    marginBottom: 6,
    height: 14,
  },

  bar: {
    width: 22,
    borderRadius: 12,
  },

  day: {
    marginTop: 8,
    fontSize: 12,
    fontWeight: '600',
  },

});
