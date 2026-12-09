
import { LinearGradient } from 'expo-linear-gradient';
import {
  View,
  Text,
  StyleSheet,
  NativeModules,
  ScrollView,
  PermissionsAndroid,
  Platform,
  AppState,
  TouchableOpacity,
  Alert,
} from 'react-native';

import { useCallback, useEffect, useRef, useState } from 'react';

import ProgressRing from '../../components/ProgressRing';
import AsyncStorage from '@react-native-async-storage/async-storage';
import WeeklyGraph from '../../components/WeeklyGraph';
import GoalSelector from '../../components/GoalSelector';
import ExerciseCard from '../../components/ExerciseCard';
import ThemeToggle from '../../components/ThemeToggle';
import { useAppTheme } from '../../contexts/ThemeContext';
import ExerciseHistory, {
  type ExerciseSession,
} from '../../components/ExerciseHistory';
import StartupSplash from '../../components/StartupSplash';

type StepSnapshot = {
  history: Record<string, number>;
  totalSteps: number;
  trackingEnabled: boolean;
  trackingRunning: boolean;
};

// Local date instead of UTC date
function getLocalDateKey(date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');

  return `${year}-${month}-${day}`;
}

// Read steps from Android background service
async function readNativeStepSnapshot(): Promise<StepSnapshot> {
  const stepModule = NativeModules.StepModule;

  if (
    Platform.OS !== 'android' ||
    !stepModule ||
    typeof stepModule.getStepSnapshot !== 'function'
  ) {
    throw new Error('Native step module is not available');
  }

  const rawSnapshot = await stepModule.getStepSnapshot();
  const snapshot = JSON.parse(rawSnapshot);

  if (
    !snapshot ||
    !snapshot.history ||
    typeof snapshot.history !== 'object' ||
    Array.isArray(snapshot.history) ||
    !Number.isFinite(snapshot.totalSteps) ||
    snapshot.totalSteps < 0
  ) {
    throw new Error('Invalid step snapshot');
  }

  return snapshot;
}

export default function HomeScreen() {
  const [showStartupSplash, setShowStartupSplash] = useState(true);

const [stepSnapshot, setStepSnapshot] = useState<StepSnapshot>({
  history: {},
  totalSteps: 0,
  trackingEnabled: false,
  trackingRunning: false,
});

  const [trackingBusy, setTrackingBusy] = useState(false);

  const [goal, setGoal] = useState(8000);

  const { colors, isDarkMode, toggleTheme } = useAppTheme();

  const [isExerciseActive, setIsExerciseActive] = useState(false);
  const [exerciseStartSteps, setExerciseStartSteps] = useState(0);
  const [finishedExerciseSteps, setFinishedExerciseSteps] = useState(0);
  const [exerciseType, setExerciseType] = useState<'walk' | 'run'>('walk');
  const [exerciseStartTime, setExerciseStartTime] = useState<number | null>(null);
  const [exerciseDurationSeconds, setExerciseDurationSeconds] = useState(0);
  const [exerciseHistory, setExerciseHistory] = useState<ExerciseSession[]>([]);

  const snapshotRequestId = useRef(0);
  const appliedSnapshotId = useRef(0);
  const exerciseBusy = useRef(false);

  // Today's steps and full step history
  const today = getLocalDateKey();
  const history = stepSnapshot.history;
  const totalSteps = stepSnapshot.totalSteps;
  const steps = history[today] ?? 0;

  // Exercise uses continuous total instead of daily steps
  const exerciseSteps = isExerciseActive
    ? Math.max(totalSteps - exerciseStartSteps, 0)
    : finishedExerciseSteps;

  // Distance and calorie calculations
  const dailyStepLengthMeters = 0.75;
  const dailyCaloriesPerStep = 0.04;

  const exerciseStepLengthMeters = exerciseType === 'run' ? 1.0 : 0.75;
  const exerciseCaloriesPerStep = exerciseType === 'run' ? 0.07 : 0.04;

  const distanceKm = (
    (steps * dailyStepLengthMeters) / 1000
  ).toFixed(1);

  const calories = Math.round(steps * dailyCaloriesPerStep);

  const exerciseDistanceKm = (
    (exerciseSteps * exerciseStepLengthMeters) / 1000
  ).toFixed(2);

  const exerciseCalories = Math.round(
    exerciseSteps * exerciseCaloriesPerStep
  );

  // Startup splash
  useEffect(() => {
    const timer = setTimeout(() => {
      setShowStartupSplash(false);
    }, 1800);

    return () => {
      clearTimeout(timer);
    };
  }, []);

  // Load saved daily goal
  useEffect(() => {
    const loadGoal = async () => {
      try {
        const storedGoal = await AsyncStorage.getItem('dailyGoal');

        if (storedGoal) {
          const savedGoal = Number(storedGoal);

          if (Number.isFinite(savedGoal) && savedGoal > 0) {
            setGoal(savedGoal);
          }
        }
      } catch (error) {
        console.log('Failed to load daily goal:', error);
      }
    };

    loadGoal();
  }, []);

  // Update step data from native storage
  const refreshStepSnapshot = useCallback(async () => {
    const requestId = ++snapshotRequestId.current;
    const snapshot = await readNativeStepSnapshot();

    // Prevent older requests from overwriting newer data
    if (requestId > appliedSnapshotId.current) {
      appliedSnapshotId.current = requestId;
      setStepSnapshot(snapshot);
    }

    return snapshot;
  }, []);

  // Android background step tracking
  useEffect(() => {
    const startBackgroundTracking = async () => {
      try {
        if (Platform.OS !== 'android') {
          return;
        }

        if (Number(Platform.Version) >= 29) {
          const hasPermission = await PermissionsAndroid.check(
            PermissionsAndroid.PERMISSIONS.ACTIVITY_RECOGNITION
          );

          if (!hasPermission) {
            const permission = await PermissionsAndroid.request(
              PermissionsAndroid.PERMISSIONS.ACTIVITY_RECOGNITION
            );

            if (permission !== PermissionsAndroid.RESULTS.GRANTED) {
              console.log('Activity recognition permission denied');
              return;
            }
          }
        }

        if (Number(Platform.Version) >= 33) {
          const hasNotificationPermission = await PermissionsAndroid.check(
            PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS
          );

          if (!hasNotificationPermission) {
            await PermissionsAndroid.request(
              PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS
            );
          }
        }

        await NativeModules.StepModule.ensureTracking();

        console.log('Background step tracking requested');

        await refreshStepSnapshot();
      } catch (error) {
        console.log('Background tracking error:', error);
      }
    };

    startBackgroundTracking();
  }, [refreshStepSnapshot]);

  // Read today's steps and weekly history
  useEffect(() => {
    if (Platform.OS !== 'android') {
      return;
    }

    const loadSteps = async () => {
      try {
        await refreshStepSnapshot();
      } catch (error) {
        console.log('Failed to load native steps:', error);
      }
    };

    loadSteps();

    // Refresh every 3 seconds while the app is active
    const interval = setInterval(() => {
      if (AppState.currentState === 'active') {
        loadSteps();
      }
    }, 3000);

    // Refresh immediately when returning to the app
    const subscription = AppState.addEventListener(
      'change',
      (nextAppState) => {
        if (nextAppState === 'active') {
          loadSteps();
        }
      }
    );

    return () => {
      clearInterval(interval);
      subscription.remove();
    };
  }, [refreshStepSnapshot]);

// Pause or resume background step tracking
const handleToggleTracking = async () => {
  if (trackingBusy) {
    return;
  }

  if (isExerciseActive) {
    Alert.alert(
      'Exercise active',
      'Please stop your exercise before changing step tracking.'
    );
    return;
  }

  setTrackingBusy(true);

  try {
    const snapshot = await refreshStepSnapshot();

    if (snapshot.trackingRunning) {
      await NativeModules.StepModule.stopTracking();
    } else {
      if (
        Platform.OS === 'android' &&
        Number(Platform.Version) >= 29
      ) {
        const permission = await PermissionsAndroid.request(
          PermissionsAndroid.PERMISSIONS.ACTIVITY_RECOGNITION
        );

        if (permission !== PermissionsAndroid.RESULTS.GRANTED) {
          Alert.alert(
            'Permission required',
            'Please allow physical activity recognition in your phone settings.'
          );
          return;
        }
      }

      await NativeModules.StepModule.startTracking();
    }

    await refreshStepSnapshot();

  } catch (error) {
    console.log('Tracking toggle error:', error);

    Alert.alert(
      'Step tracking',
      'Unable to change step tracking. Please try again.'
    );

  } finally {
    setTrackingBusy(false);
  }
};

  // Save daily goal
  const handleChangeGoal = async (newGoal: number) => {
    try {
      setGoal(newGoal);

      await AsyncStorage.setItem(
        'dailyGoal',
        String(newGoal)
      );
    } catch (error) {
      console.log('Failed to save daily goal:', error);
    }
  };

  // Start exercise
  const handleStartExercise = async () => {
    if (exerciseBusy.current || isExerciseActive) {
      return;
    }

    exerciseBusy.current = true;

    try {
      const snapshot = await refreshStepSnapshot();

      setExerciseStartSteps(snapshot.totalSteps);
      setFinishedExerciseSteps(0);
      setExerciseDurationSeconds(0);
      setExerciseStartTime(Date.now());
      setIsExerciseActive(true);
    } catch (error) {
      console.log('Failed to start exercise:', error);
    } finally {
      exerciseBusy.current = false;
    }
  };

  // Stop exercise and save session
  const handleStopExercise = async () => {
    if (exerciseBusy.current || !isExerciseActive) {
      return;
    }

    exerciseBusy.current = true;

    try {
      const snapshot = await refreshStepSnapshot();

      const finalExerciseSteps = Math.max(
        snapshot.totalSteps - exerciseStartSteps,
        0
      );

      const finalDurationSeconds = exerciseStartTime !== null
        ? Math.floor((Date.now() - exerciseStartTime) / 1000)
        : exerciseDurationSeconds;

      const finalDistanceKm = Number(
        (
          (finalExerciseSteps * exerciseStepLengthMeters) / 1000
        ).toFixed(2)
      );

      const finalCalories = Math.round(
        finalExerciseSteps * exerciseCaloriesPerStep
      );

      setFinishedExerciseSteps(finalExerciseSteps);
      setExerciseDurationSeconds(finalDurationSeconds);
      setIsExerciseActive(false);
      setExerciseStartTime(null);

      if (finalExerciseSteps === 0) {
        return;
      }

      const newSession: ExerciseSession = {
        id: `${Date.now()}`,
        type: exerciseType,
        date: new Date().toISOString(),
        durationSeconds: finalDurationSeconds,
        steps: finalExerciseSteps,
        distanceKm: finalDistanceKm,
        calories: finalCalories,
      };

      const updatedHistory = [
        newSession,
        ...exerciseHistory,
      ].slice(0, 10);

      setExerciseHistory(updatedHistory);

      await AsyncStorage.setItem(
        'exerciseHistory',
        JSON.stringify(updatedHistory)
      );
    } catch (error) {
      console.log('Failed to stop or save exercise:', error);
    } finally {
      exerciseBusy.current = false;
    }
  };

  // Reset exercise without resetting daily steps
  const handleResetExercise = () => {
    if (exerciseBusy.current) {
      return;
    }

    setIsExerciseActive(false);
    setExerciseStartTime(null);
    setExerciseStartSteps(totalSteps);
    setFinishedExerciseSteps(0);
    setExerciseDurationSeconds(0);
  };

  // Prevent changing exercise type during an active session
  const handleChangeExerciseType = (type: 'walk' | 'run') => {
    if (!isExerciseActive && !exerciseBusy.current) {
      setExerciseType(type);
    }
  };

  // Load saved exercise history
  useEffect(() => {
    const loadExerciseHistory = async () => {
      try {
        const storedHistory = await AsyncStorage.getItem(
          'exerciseHistory'
        );

        if (storedHistory) {
          setExerciseHistory(JSON.parse(storedHistory));
        }
      } catch (error) {
        console.log('Failed to load exercise history:', error);
      }
    };

    loadExerciseHistory();
  }, []);

  // Exercise timer
  useEffect(() => {
    if (!isExerciseActive || exerciseStartTime === null) {
      return;
    }

    const interval = setInterval(() => {
      const duration = Math.floor(
        (Date.now() - exerciseStartTime) / 1000
      );

      setExerciseDurationSeconds(duration);
    }, 1000);

    return () => {
      clearInterval(interval);
    };
  }, [isExerciseActive, exerciseStartTime]);

  // Clear exercise history
  const handleClearExerciseHistory = async () => {
    if (exerciseBusy.current) {
      return;
    }

    exerciseBusy.current = true;

    try {
      await AsyncStorage.removeItem('exerciseHistory');
      setExerciseHistory([]);
    } catch (error) {
      console.log('Failed to clear exercise history:', error);
    } finally {
      exerciseBusy.current = false;
    }
  };

  // Startup splash screen
  if (showStartupSplash) {
    return <StartupSplash />;
  }

  return (
    <LinearGradient
      colors={colors.backgroundGradient}
      style={styles.container}
    >
      <ScrollView showsVerticalScrollIndicator={false}>
        <View style={styles.content}>

          <Text style={[styles.title, { color: colors.text }]}>
            Walk N More
          </Text>

          <ThemeToggle
            isDarkMode={isDarkMode}
            onToggle={toggleTheme}
            colors={colors}
          />

          <ProgressRing
            steps={steps}
            goal={goal}
            colors={colors}
          />

<View
  style={[
    styles.trackingCard,
    { backgroundColor: colors.card },
  ]}
>
  <View style={styles.trackingRow}>
    <View style={styles.trackingInfo}>
      <Text
        style={[
          styles.trackingTitle,
          { color: colors.text },
        ]}
      >
        Step tracking
      </Text>

      <Text
        style={[
          styles.trackingStatus,
          {
            color: stepSnapshot.trackingRunning
              ? '#22C55E'
              : colors.muted,
          },
        ]}
      >
        {stepSnapshot.trackingRunning
          ? '● Active'
          : stepSnapshot.trackingEnabled
            ? '● Not running'
            : '● Paused'}
      </Text>
    </View>

    <TouchableOpacity
      accessibilityRole="button"
      disabled={trackingBusy || isExerciseActive}
      onPress={handleToggleTracking}
      style={[
        styles.trackingButton,
        {
          backgroundColor: stepSnapshot.trackingRunning
            ? '#64748B'
            : '#008CFF',
          opacity: trackingBusy || isExerciseActive
            ? 0.5
            : 1,
        },
      ]}
    >
      <Text style={styles.trackingButtonText}>
        {trackingBusy
          ? 'Please wait...'
          : stepSnapshot.trackingRunning
            ? 'Pause'
            : 'Resume'}
      </Text>
    </TouchableOpacity>
  </View>

  <Text
    style={[
      styles.trackingDescription,
      { color: colors.muted },
    ]}
  >
    {stepSnapshot.trackingRunning
      ? 'Your steps are being tracked in the background.'
      : 'Step tracking is currently inactive.'}
  </Text>
</View>

          <GoalSelector
            goal={goal}
            onChangeGoal={handleChangeGoal}
            colors={colors}
          />

          <ExerciseCard
            isActive={isExerciseActive}
            exerciseType={exerciseType}
            exerciseSteps={exerciseSteps}
            exerciseDistanceKm={exerciseDistanceKm}
            exerciseCalories={exerciseCalories}
            onChangeExerciseType={handleChangeExerciseType}
            onStart={handleStartExercise}
            onStop={handleStopExercise}
            onReset={handleResetExercise}
            colors={colors}
          />

          <ExerciseHistory
            history={exerciseHistory}
            colors={colors}
            onClearHistory={handleClearExerciseHistory}
          />

          <View style={styles.statsRow}>

            <View
              style={[
                styles.statCard,
                { backgroundColor: colors.card },
              ]}
            >
              <Text
                style={[
                  styles.statValue,
                  { color: colors.text },
                ]}
              >
                {distanceKm} km
              </Text>

              <Text
                style={[
                  styles.statLabel,
                  { color: colors.muted },
                ]}
              >
                Distance
              </Text>
            </View>

            <View
              style={[
                styles.statCard,
                { backgroundColor: colors.card },
              ]}
            >
              <Text
                style={[
                  styles.statValue,
                  { color: colors.text },
                ]}
              >
                {calories}
              </Text>

              <Text
                style={[
                  styles.statLabel,
                  { color: colors.muted },
                ]}
              >
                Calories
              </Text>
            </View>

          </View>

          <WeeklyGraph
            history={history}
            colors={colors}
          />

          <Text
            style={[
              styles.footerText,
              { color: colors.muted },
            ]}
          >
            Powered by VikingGroup. All Rights Reserved.
          </Text>

        </View>
      </ScrollView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },

  content: {
    padding: 24,
    paddingTop: 70,
    paddingBottom: 40,
  },

  title: {
    fontSize: 34,
    fontWeight: '800',
    color: '#061A4A',
    marginBottom: 24,
  },

  heroCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 30,
    padding: 24,
    alignItems: 'center',
  },

  cardLabel: {
    fontSize: 15,
    color: '#6B7280',
    marginBottom: 20,
  },

  goalText: {
    marginTop: 20,
    fontSize: 15,
    fontWeight: '700',
    color: '#008CFF',
  },

  statsRow: {
    flexDirection: 'row',
    marginTop: 18,
    gap: 14,
  },

  statCard: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 20,
  },

  statValue: {
    fontSize: 22,
    fontWeight: '800',
    color: '#061A4A',
  },

  statLabel: {
    fontSize: 13,
    color: '#6B7280',
    marginTop: 6,
  },

  motivationCard: {
    backgroundColor: '#EEF7FF',
    borderRadius: 24,
    padding: 22,
    marginTop: 18,
  },

  motivationTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#061A4A',
  },

  motivationText: {
    fontSize: 15,
    color: '#4B5563',
    marginTop: 8,
  },

  primaryButton: {
    height: 58,
    borderRadius: 22,
    backgroundColor: '#061A4A',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 22,
  },

  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: '800',
  },

  brandBlock: {
    alignItems: 'center',
    marginBottom: 22,
  },

  brandTitle: {
    fontSize: 28,
    fontWeight: '900',
    color: '#061A4A',
  },

  brandTagline: {
    marginTop: 6,
    fontSize: 12,
    fontWeight: '800',
    color: '#008CFF',
    letterSpacing: 1.2,
  },

  trackingCard: {
    borderRadius: 24,
    padding: 18,
    marginTop: 16,
    marginBottom: 8,
  },

  trackingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },

  trackingInfo: {
    flex: 1,
  },

  trackingTitle: {
    fontSize: 16,
    fontWeight: '800',
  },

  trackingStatus: {
    fontSize: 13,
    fontWeight: '600',
    marginTop: 4,
  },

  trackingButton: {
    paddingHorizontal: 20,
    paddingVertical: 11,
    borderRadius: 14,
  },

  trackingButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },

  trackingDescription: {
    fontSize: 12,
    marginTop: 12,
    lineHeight: 18,
  },

  footerText: {
    marginTop: 8,
    marginBottom: 24,
    textAlign: 'center',
    fontSize: 12,
    fontWeight: '600',
  },
});
