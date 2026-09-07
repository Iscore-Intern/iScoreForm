import { Bar, BarChart, LabelList, Tooltip, XAxis, YAxis } from 'recharts';
import ChartFrame from './ChartFrame';
import { CHOICE_COLOR } from './scaleMeta';

/** Month-by-month histogram for `date` questions. */
export default function DateHistogram({ question, isPrinting }) {
  const buckets = question.buckets || [];
  const angled = buckets.length > 8;
  const naturalHeight = angled ? 280 : 220;
  const height = isPrinting ? Math.min(naturalHeight, 360) : naturalHeight;

  return (
    <ChartFrame height={height} isPrinting={isPrinting}>
      {(width, chartHeight) => (
        <BarChart
          width={width}
          height={chartHeight}
          data={buckets}
          margin={{ top: 20, right: 20, left: 0, bottom: angled ? 50 : 20 }}
        >
          <XAxis
            dataKey="month"
            angle={angled ? -45 : 0}
            textAnchor={angled ? 'end' : 'middle'}
            height={angled ? 60 : 30}
            tick={{ fill: '#4b5563', fontSize: 12 }}
          />
          <YAxis allowDecimals={false} />
          <Tooltip cursor={{ fill: 'transparent' }} contentStyle={{ borderRadius: '8px' }} />
          <Bar dataKey="count" fill={CHOICE_COLOR} radius={[4, 4, 0, 0]} isAnimationActive={false}>
            <LabelList dataKey="count" position="top" />
          </Bar>
        </BarChart>
      )}
    </ChartFrame>
  );
}
