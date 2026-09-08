import { Bar, BarChart, Cell, LabelList, Tooltip, XAxis, YAxis } from 'recharts';
import { useLanguage } from '../../i18n/LanguageContext';
import ChartFrame from './ChartFrame';
import { CHOICE_COLOR, RATING_COLORS, SCALE_META } from './scaleMeta';

const scaleColorByValue = Object.fromEntries(SCALE_META.map((entry) => [entry.value, entry.color]));

function colorFor(type, bucket, index) {
  if (type === 'scale') return scaleColorByValue[bucket.value] || CHOICE_COLOR;
  if (type === 'rating') return RATING_COLORS[index % RATING_COLORS.length];
  return CHOICE_COLOR;
}

function labelFor(type, bucket, t) {
  if (type !== 'scale') return bucket.label;
  const meta = SCALE_META.find((entry) => entry.value === bucket.value);
  return meta ? `${meta.emoji} ${t(`dashboard.scale.${meta.key}`)}` : bucket.label;
}

/** Bar chart for the four bucketed question types: multipleChoice, checkbox, rating, scale. */
export default function CategoryBarChart({ question, isPrinting }) {
  const { t, dir } = useLanguage();
  const isRtl = dir === 'rtl';
  const buckets = question.buckets || [];

  const data = buckets.map((bucket, index) => ({
    name: labelFor(question.type, bucket, t),
    count: bucket.count,
    color: colorFor(question.type, bucket, index),
  }));

  const naturalHeight = Math.max(160, buckets.length * 34 + 40);
  // A card taller than one A4 page has its break-inside: avoid ignored and
  // splits across sheets anyway, so print caps every chart near 360px.
  const height = isPrinting ? Math.min(naturalHeight, 360) : naturalHeight;

  return (
    <ChartFrame height={height} isPrinting={isPrinting}>
      {(width, chartHeight) => (
        <BarChart
          width={width}
          height={chartHeight}
          data={data}
          layout="vertical"
          margin={{ top: 0, right: 30, left: 60, bottom: 0 }}
        >
          <XAxis type="number" allowDecimals={false} reversed={isRtl} />
          <YAxis
            dataKey="name"
            type="category"
            width={120}
            orientation={isRtl ? 'right' : 'left'}
            tick={{ fill: '#4b5563', fontSize: 13 }}
          />
          <Tooltip cursor={{ fill: 'transparent' }} contentStyle={{ borderRadius: '8px' }} />
          <Bar dataKey="count" radius={[0, 4, 4, 0]} isAnimationActive={false}>
            {data.map((entry, index) => (
              <Cell key={`cell-${index}`} fill={entry.color} />
            ))}
            <LabelList dataKey="count" position="right" />
          </Bar>
        </BarChart>
      )}
    </ChartFrame>
  );
}
