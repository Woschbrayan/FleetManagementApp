import { toIsoDate } from '../utils/format';

export function DateField({ label, value, onChange }) {
  return (
    <label style={{ fontFamily: 'system-ui', fontSize: 14, fontWeight: 600, display: 'grid', gap: 4 }}>
      {label}
      <input
        type="date"
        value={toIsoDate(value)}
        max={toIsoDate(new Date())}
        onChange={(event) => event.target.value && onChange(new Date(`${event.target.value}T12:00:00`))}
        style={{ minHeight: 48, fontSize: 16, padding: '0 12px', border: '1px solid #8B9099', borderRadius: 10 }}
      />
    </label>
  );
}
