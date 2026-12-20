import dayjs from 'dayjs';
import { Fragment, type ReactNode } from 'react';
import { Pressable, StyleSheet } from 'react-native';
import Svg, { Rect, Text as SvgText } from 'react-native-svg';
import type { HeatMapProps } from '../types';

type Week = { weekStart: Date; days: Date[] };
interface Props {
  weeks: Week[];
  counts: Record<string, number>;
  width: number;
  height: number;
  headerHeight: number;
  cellSize: number;
  cellGap: number;
  cellRadius: number;
  cellColor: Record<number, string>;
  cellDefaultColor: string;
  cellTextColor: string;
  cellTextFontSize: number;
  cellText: HeatMapProps['cellText'];
  isCellTextVisible: boolean;
  pressable: boolean;
  onCellPress: HeatMapProps['onCellPress'];
  children: ReactNode;
}

/** 用宿主已提供的 SVG 替代原版 Skia 绘制层；坐标与触摸规则沿用原版。 */
export default function WeeklyHeatMapGrid({
  weeks,
  counts,
  width,
  height,
  headerHeight,
  cellSize,
  cellGap,
  cellRadius,
  cellColor,
  cellDefaultColor,
  cellTextColor,
  cellTextFontSize,
  cellText,
  isCellTextVisible,
  pressable,
  onCellPress,
  children,
}: Props) {
  const stride = cellSize + cellGap;
  const levels = Object.keys(cellColor)
    .map(Number)
    .sort((a, b) => b - a);
  return (
    <Pressable
      testID="weekly-heatmap-grid"
      disabled={!pressable || !onCellPress}
      style={{ width, height }}
      onPress={({ nativeEvent: { locationX, locationY } }) => {
        const y = locationY - headerHeight;
        if (
          locationX < 0 ||
          y < 0 ||
          locationX % stride >= cellSize ||
          y % stride >= cellSize
        )
          return;
        const date =
          weeks[Math.floor(locationX / stride)]?.days[Math.floor(y / stride)];
        if (date)
          onCellPress?.({
            date,
            count: counts[dayjs(date).format('YYYY-MM-DD')] || 0,
          });
      }}
    >
      <Svg
        pointerEvents="none"
        width={width}
        height={height}
        style={StyleSheet.absoluteFill}
      >
        {children}
        {weeks.flatMap((week, column) =>
          week.days.map((date, row) => {
            const key = dayjs(date).format('YYYY-MM-DD');
            const count = counts[key] || 0;
            const level = levels.find(threshold => count >= threshold);
            const x = column * stride;
            const y = headerHeight + row * stride;
            const label = isCellTextVisible
              ? cellText === 'date'
                ? dayjs(date).format('D')
                : cellText === 'count' && count > 0
                  ? String(count)
                  : undefined
              : undefined;
            return (
              <Fragment key={key}>
                <Rect
                  x={x}
                  y={y}
                  width={cellSize}
                  height={cellSize}
                  rx={Math.max(0, Math.min(cellRadius, cellSize / 2))}
                  fill={
                    level !== undefined && level > 0
                      ? cellColor[level]
                      : cellDefaultColor
                  }
                />
                {label ? (
                  <SvgText
                    key={`text:${key}`}
                    x={x + cellSize / 2}
                    y={y + cellSize / 2 + cellTextFontSize / 3}
                    fill={cellTextColor}
                    fontSize={cellTextFontSize}
                    textAnchor="middle"
                  >
                    {label}
                  </SvgText>
                ) : null}
              </Fragment>
            );
          }),
        )}
      </Svg>
    </Pressable>
  );
}
