// src/components/ScoreHistoryChart.tsx
// Mini line chart for score history — built with react-native-svg (already in deps)
import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Svg, { Polyline, Circle, Line, Text as SvgText } from 'react-native-svg';
import { getScoreColor } from '../utils/scoreColors';
import { colors, spacing } from '../theme';

interface ScorePoint {
  score: number;
  category: string;
  recorded_at: string;
}

interface ScoreHistoryChartProps {
  data: ScorePoint[];
  width?: number;
  height?: number;
}

const CHART_WIDTH = 300;
const CHART_HEIGHT = 120;
const PADDING = { top: 12, right: 32, bottom: 28, left: 32 };

export function ScoreHistoryChart({ data, width = CHART_WIDTH, height = CHART_HEIGHT }: ScoreHistoryChartProps) {
  if (!data || data.length < 2) return null;

  const innerW = width - PADDING.left - PADDING.right;
  const innerH = height - PADDING.top - PADDING.bottom;

  const minScore = 0;
  const maxScore = 100;

  // Map data points to SVG coordinates
  const points = data.map((d, i) => {
    const x = PADDING.left + (i / (data.length - 1)) * innerW;
    const y = PADDING.top + innerH - ((d.score - minScore) / (maxScore - minScore)) * innerH;
    return { x, y, score: d.score, recorded_at: d.recorded_at };
  });

  const polylinePoints = points.map(p => `${p.x},${p.y}`).join(' ');
  const lastPoint = points[points.length - 1];
  const lineColor = getScoreColor(lastPoint.score);

  // Y axis labels: 0, 25, 50, 75, 100
  const yLabels = [0, 25, 50, 75, 100];

  // X axis: show first and last date formatted as DD/MM
  const formatDate = (iso: string) => {
    const d = new Date(iso);
    return `${d.getDate().toString().padStart(2, '0')}/${(d.getMonth() + 1).toString().padStart(2, '0')}`;
  };

  return (
    <View style={styles.container}>
      <Svg width={width} height={height}>
        {/* Y gridlines + labels */}
        {yLabels.map(val => {
          const y = PADDING.top + innerH - ((val - minScore) / (maxScore - minScore)) * innerH;
          return (
            <React.Fragment key={val}>
              <Line
                x1={PADDING.left}
                y1={y}
                x2={PADDING.left + innerW}
                y2={y}
                stroke={colors.grayLight}
                strokeWidth={1}
              />
              <SvgText
                x={PADDING.left - 4}
                y={y + 4}
                fontSize={9}
                fill={colors.textLight}
                textAnchor="end"
              >
                {val}
              </SvgText>
            </React.Fragment>
          );
        })}

        {/* Score line */}
        <Polyline
          points={polylinePoints}
          fill="none"
          stroke={lineColor}
          strokeWidth={2.5}
          strokeLinejoin="round"
          strokeLinecap="round"
        />

        {/* Data point dots */}
        {points.map((p, i) => (
          <Circle
            key={i}
            cx={p.x}
            cy={p.y}
            r={i === points.length - 1 ? 5 : 3}
            fill={i === points.length - 1 ? lineColor : colors.white}
            stroke={lineColor}
            strokeWidth={i === points.length - 1 ? 0 : 1.5}
          />
        ))}

        {/* X axis date labels: first and last only */}
        <SvgText
          x={points[0].x}
          y={height - 4}
          fontSize={9}
          fill={colors.textLight}
          textAnchor="middle"
        >
          {formatDate(data[0].recorded_at)}
        </SvgText>
        <SvgText
          x={lastPoint.x}
          y={height - 4}
          fontSize={9}
          fill={colors.textLight}
          textAnchor="middle"
        >
          {formatDate(data[data.length - 1].recorded_at)}
        </SvgText>

        {/* Current score label next to last dot */}
        <SvgText
          x={lastPoint.x + 8}
          y={lastPoint.y + 4}
          fontSize={11}
          fill={lineColor}
          fontWeight="bold"
        >
          {lastPoint.score.toFixed(0)}
        </SvgText>
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
  },
});
