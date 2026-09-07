// Fixed order, colour and i18n key for the 5-value satisfaction scale.
// Colours are lifted from the old SurveyDashboardPage; labels are translated
// by the caller via t(`dashboard.scale.${key}`) — nothing here is localised.
export const SCALE_META = [
  { value: 'very_happy', key: 'veryHappy', color: '#10b981' },
  { value: 'happy', key: 'happy', color: '#84cc16' },
  { value: 'neutral', key: 'neutral', color: '#f59e0b' },
  { value: 'not_happy', key: 'notHappy', color: '#f97316' },
  { value: 'very_unhappy', key: 'veryUnhappy', color: '#ef4444' },
];

// A 5-step error → success ramp for the 1..5 rating type, indexed by bucket
// position (buckets arrive in fixed 1..5 order from the backend).
export const RATING_COLORS = ['#c0392b', '#e67e22', '#f1c40f', '#8bc34a', '#1e8e6f'];

// Multiple choice / checkbox are nominal categories — colour would encode
// nothing, so every bar gets the flat brand colour instead.
export const CHOICE_COLOR = '#503996';
