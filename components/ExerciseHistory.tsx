import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import type { ThemeColors } from '../constants/theme';

export type ExerciseType = 'walk' | 'run';

export type ExerciseSession = {
  id: string;
  type: ExerciseType;
  date: string;
  durationSeconds: number;
  steps: number;
  distanceKm: number;
  calories: number;
};

type Props = {
  history: ExerciseSession[];
  colors: ThemeColors;
  onClearHistory: () => void;
};

function formatDuration(seconds: number) {
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = seconds % 60;

  if (minutes === 0) {
    return `${remainingSeconds}s`;
  }

  if (remainingSeconds === 0) {
    return `${minutes} min`;
  }

  return `${minutes}m ${remainingSeconds}s`;
}

function formatDate(dateString: string) {
  const date = new Date(dateString);

  return date.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default function ExerciseHistory({
  history,
  colors,
  onClearHistory,
}: Props) {
  return (
    <View style={[styles.container, { backgroundColor: colors.card }]}>
      <View style={styles.header}>
        <Text style={[styles.title, { color: colors.text }]}>Exercise History</Text>

        {history.length > 0 && (
          <TouchableOpacity onPress={onClearHistory}>
            <Text style={[styles.clearText, { color: colors.danger }]}>Clear</Text>
          </TouchableOpacity>
        )}
      </View>

      {history.length === 0 ? (
        <Text style={[styles.emptyText, { color: colors.muted }]}>
          No saved exercises yet. Start a walk or run to create your first history item.
        </Text>
      ) : (
        <View style={styles.list}>
          {history.map((item) => {
            const typeLabel = item.type === 'run' ? 'Run' : 'Walk';

            return (
              <View
                key={item.id}
                style={[styles.item, { backgroundColor: colors.cardAlt }]}
              >
                <View style={styles.itemHeader}>
                  <Text style={[styles.itemTitle, { color: colors.text }]}>
                    {typeLabel}
                  </Text>

                  <Text style={[styles.itemDate, { color: colors.muted }]}>
                    {formatDate(item.date)}
                  </Text>
                </View>

                <Text style={[styles.itemStats, { color: colors.muted }]}>
                  {item.distanceKm.toFixed(2)} km · {item.steps.toLocaleString()} steps ·{' '}
                  {item.calories} kcal · {formatDuration(item.durationSeconds)}
                </Text>
              </View>
            );
          })}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginTop: 18,
    borderRadius: 24,
    padding: 20,
  },

  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },

  title: {
    fontSize: 18,
    fontWeight: '800',
  },

  clearText: {
    fontSize: 13,
    fontWeight: '900',
  },

  emptyText: {
    marginTop: 14,
    fontSize: 14,
    fontWeight: '600',
    lineHeight: 20,
  },

  list: {
    marginTop: 14,
    gap: 10,
  },

  item: {
    borderRadius: 18,
    padding: 14,
  },

  itemHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },

  itemTitle: {
    fontSize: 16,
    fontWeight: '900',
  },

  itemDate: {
    fontSize: 12,
    fontWeight: '700',
  },

  itemStats: {
    marginTop: 6,
    fontSize: 13,
    fontWeight: '700',
    lineHeight: 18,
  },
});