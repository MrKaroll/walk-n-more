import { LinearGradient } from 'expo-linear-gradient';
import { View, Text, StyleSheet, TouchableOpacity, NativeModules, ScrollView } from 'react-native';
import { useEffect, useState } from 'react';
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

export default function HomeScreen() {
  const [showStartupSplash, setShowStartupSplash] = useState(true);

  const [steps, setSteps] = useState(0);
  const [history, setHistory] = useState<Record<string, number>>({});
  const [goal, setGoal] = useState(8000);

  const { colors, isDarkMode, toggleTheme } = useAppTheme();

  const [isExerciseActive, setIsExerciseActive] = useState(false);
  const [exerciseStartSteps, setExerciseStartSteps] = useState(0);
  const [exerciseSteps, setExerciseSteps] = useState(0);
  const [exerciseType, setExerciseType] = useState<'walk' | 'run'>('walk');
  const [exerciseStartTime, setExerciseStartTime] = useState<number | null>(null);
  const [exerciseDurationSeconds, setExerciseDurationSeconds] = useState(0);
  const [exerciseHistory, setExerciseHistory] = useState<ExerciseSession[]>([]);

const dailyStepLengthMeters = 0.75;
const dailyCaloriesPerStep = 0.04;

const exerciseStepLengthMeters = exerciseType === 'run' ? 1.0 : 0.75;
const exerciseCaloriesPerStep = exerciseType === 'run' ? 0.07 : 0.04;

const distanceKm = ((steps * dailyStepLengthMeters) / 1000).toFixed(1);
const calories = Math.round(steps * dailyCaloriesPerStep);

const exerciseDistanceKm = (
  (exerciseSteps * exerciseStepLengthMeters) /
  1000
).toFixed(2);

const exerciseCalories = Math.round(exerciseSteps * exerciseCaloriesPerStep);

useEffect(() => {
  const timer = setTimeout(() => {
    setShowStartupSplash(false);
  }, 1800);

  return () => {
    clearTimeout(timer);
  };
}, []);

useEffect(() => {
  const loadGoal = async () => {
    try {
      const storedGoal = await AsyncStorage.getItem('dailyGoal');

      if (storedGoal) {
        setGoal(Number(storedGoal));
      }
    } catch (error) {
      console.log(error);
    }
  };

  loadGoal();
}, []);

  // 1. Päris sammude lugemine telefoni sensorist
  useEffect(() => {
    const stepModule =
      NativeModules.StepModule ||
      NativeModules.StepCounter ||
      NativeModules.StepCounterModule;

    if (!stepModule) {
      console.log('Step module not found');
      console.log(Object.keys(NativeModules));
      return;
    }

    const loadSteps = async () => {
      try {
        let nativeSteps = 0;

        if (typeof stepModule.getSteps === 'function') {
          nativeSteps = await stepModule.getSteps();
        } else if (typeof stepModule.getStepCount === 'function') {
          nativeSteps = await stepModule.getStepCount();
        } else {
          console.log('No getSteps or getStepCount function found');
          console.log(stepModule);
          return;
        }

        setSteps(nativeSteps);
      } catch (error) {
        console.log('Failed to load steps:', error);
      }
    };

    loadSteps();

    const interval = setInterval(() => {
      loadSteps();
    }, 3000);

    return () => {
      clearInterval(interval);
    };
  }, []);

  // 2. History laadimine
  useEffect(() => {
    const loadHistory = async () => {
      try {
        const stored = await AsyncStorage.getItem('stepHistory');

        if (stored) {
          setHistory(JSON.parse(stored));
        }
      } catch (error) {
        console.log(error);
      }
    };

    loadHistory();
  }, []);

  // 3. Tänase päeva sammude salvestamine
  useEffect(() => {
    const saveHistory = async () => {
      try {
        const today = new Date().toISOString().split('T')[0];

        const updatedHistory = {
          ...history,
          [today]: steps,
        };

        setHistory(updatedHistory);
        await AsyncStorage.setItem('stepHistory', JSON.stringify(updatedHistory));
      } catch (error) {
        console.log(error);
      }
    };

    saveHistory();
  }, [steps]);

const handleChangeGoal = async (newGoal: number) => {
  try {
    setGoal(newGoal);
    await AsyncStorage.setItem('dailyGoal', String(newGoal));
  } catch (error) {
    console.log(error);
  }
};

useEffect(() => {
  if (isExerciseActive) {
    const currentExerciseSteps = Math.max(steps - exerciseStartSteps, 0);
    setExerciseSteps(currentExerciseSteps);
  }
}, [steps, isExerciseActive, exerciseStartSteps]);

const handleStartExercise = () => {
  setExerciseStartSteps(steps);
  setExerciseSteps(0);
  setExerciseDurationSeconds(0);
  setExerciseStartTime(Date.now());
  setIsExerciseActive(true);
};

const handleStopExercise = async () => {
  const finalExerciseSteps = Math.max(steps - exerciseStartSteps, 0);

  const finalDurationSeconds = exerciseStartTime
    ? Math.floor((Date.now() - exerciseStartTime) / 1000)
    : exerciseDurationSeconds;

  const finalDistanceKm = Number(
    ((finalExerciseSteps * exerciseStepLengthMeters) / 1000).toFixed(2)
  );

  const finalCalories = Math.round(finalExerciseSteps * exerciseCaloriesPerStep);

  setExerciseSteps(finalExerciseSteps);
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

  const updatedHistory = [newSession, ...exerciseHistory].slice(0, 10);

  try {
    setExerciseHistory(updatedHistory);
    await AsyncStorage.setItem('exerciseHistory', JSON.stringify(updatedHistory));
  } catch (error) {
    console.log(error);
  }
};

const handleResetExercise = () => {
  setIsExerciseActive(false);
  setExerciseStartTime(null);
  setExerciseStartSteps(steps);
  setExerciseSteps(0);
  setExerciseDurationSeconds(0);
};

useEffect(() => {
  const loadExerciseHistory = async () => {
    try {
      const storedHistory = await AsyncStorage.getItem('exerciseHistory');

      if (storedHistory) {
        setExerciseHistory(JSON.parse(storedHistory));
      }
    } catch (error) {
      console.log(error);
    }
  };

  loadExerciseHistory();
}, []);

useEffect(() => {
  if (!isExerciseActive || !exerciseStartTime) {
    return;
  }

  const interval = setInterval(() => {
    const duration = Math.floor((Date.now() - exerciseStartTime) / 1000);
    setExerciseDurationSeconds(duration);
  }, 1000);

  return () => {
    clearInterval(interval);
  };
}, [isExerciseActive, exerciseStartTime]);

const handleClearExerciseHistory = async () => {
  try {
    setExerciseHistory([]);
    await AsyncStorage.removeItem('exerciseHistory');
  } catch (error) {
    console.log(error);
  }
};

if (showStartupSplash) {
  return <StartupSplash />;
}

return (
  <LinearGradient colors={colors.backgroundGradient} style={styles.container}>
    <ScrollView showsVerticalScrollIndicator={false}>
      <View style={styles.content}>
        <Text style={[styles.title, { color: colors.text }]}>Walk N More</Text>

       <ThemeToggle
         isDarkMode={isDarkMode}
         onToggle={toggleTheme}
         colors={colors}
       />

          <ProgressRing steps={steps} goal={goal} colors={colors} />

          <GoalSelector goal={goal} onChangeGoal={handleChangeGoal} colors={colors} />

          <ExerciseCard
          isActive={isExerciseActive}
            exerciseType={exerciseType}
            exerciseSteps={exerciseSteps}
            exerciseDistanceKm={exerciseDistanceKm}
            exerciseCalories={exerciseCalories}
            onChangeExerciseType={setExerciseType}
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
  <View style={[styles.statCard, { backgroundColor: colors.card }]}>
    <Text style={[styles.statValue, { color: colors.text }]}>{distanceKm} km</Text>
    <Text style={[styles.statLabel, { color: colors.muted }]}>Distance</Text>
  </View>

  <View style={[styles.statCard, { backgroundColor: colors.card }]}>
    <Text style={[styles.statValue, { color: colors.text }]}>{calories}</Text>
    <Text style={[styles.statLabel, { color: colors.muted }]}>Calories</Text>
  </View>
</View>

          <WeeklyGraph history={history} colors={colors} />
          <Text style={[styles.footerText, { color: colors.muted }]}>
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
footerText: {
    marginTop: 8,
    marginBottom: 24,
    textAlign: 'center',
    fontSize: 12,
    fontWeight: '600',
  },
});