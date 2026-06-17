// src/components/ScoreGauge.tsx
import React, { useEffect } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Animated, {
  Easing,
  useSharedValue,
  withTiming,
  useAnimatedProps,
  interpolate,
} from 'react-native-reanimated';
import Svg, { Circle, Defs, LinearGradient, Stop } from 'react-native-svg';
import { getScoreColor } from '../utils/scoreColors';
import { colors, spacing } from '../theme';

interface ScoreGaugeProps {
  score: number;
  size?: number;
}

const AnimatedCircle = Animated.createAnimatedComponent(Circle);
const AnimatedText = Animated.createAnimatedComponent(Text);

export function ScoreGauge({ score, size = 200 }: ScoreGaugeProps) {
  const animatedScore = useSharedValue(0);
  const radius = (size - 20) / 2;
  const circumference = 2 * Math.PI * radius;
  const color = getScoreColor(score);

  useEffect(() => {
    animatedScore.value = withTiming(score, {
      duration: 1000,
      easing: Easing.out(Easing.cubic),
    });
  }, [score, animatedScore]);

  const circleProps = useAnimatedProps(() => ({
    strokeDashoffset: interpolate(animatedScore.value, [0, 100], [circumference, 0]),
  }));

  const textProps = useAnimatedProps(() => ({
    text: `${Math.round(animatedScore.value)}`,
  }));

  return (
    <View style={[styles.container, { width: size, height: size }]}> 
      <Svg width={size} height={size} style={styles.svg}>
        <Defs>
          <LinearGradient id="grad" x1="0%" y1="0%" x2="100%" y2="0%">
            <Stop offset="0%" stopColor={color} stopOpacity="1" />
            <Stop offset="100%" stopColor={colors.primary} stopOpacity="1" />
          </LinearGradient>
        </Defs>
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={colors.grayLight}
          strokeWidth={12}
          fill="transparent"
        />
        <AnimatedCircle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke="url(#grad)"
          strokeWidth={12}
          fill="transparent"
          strokeDasharray={circumference}
          animatedProps={circleProps}
          strokeLinecap="round"
          rotation="-90"
          originX={size / 2}
          originY={size / 2}
        />
      </Svg>
      <View style={styles.scoreContainer}>
        <AnimatedText style={[styles.scoreText, { color }]} animatedProps={textProps} />
        <Text style={styles.scoreLabel}>Score</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  svg: {
    position: 'absolute',
  },
  scoreContainer: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  scoreText: {
    fontSize: 48,
    fontWeight: '700',
  },
  scoreLabel: {
    fontSize: 14,
    color: colors.textLight,
    marginTop: spacing.xs,
  },
});
