import DateTimePicker from '@react-native-community/datetimepicker';
import { useState } from 'react';
import { Platform, View } from 'react-native';

import { formatDate, toIsoDate } from '../utils/format';
import { Button, Note } from './ui';

export function DateField({ label, value, onChange }) {
  const [open, setOpen] = useState(false);
  return (
    <View>
      <Button title={`${label}: ${formatDate(toIsoDate(value))}`} icon="calendar-outline" variant="secondary" onPress={() => setOpen(true)} />
      {open && (
        <DateTimePicker
          value={value}
          mode="date"
          maximumDate={new Date()}
          display={Platform.OS === 'ios' ? 'inline' : 'default'}
          onChange={(_, date) => {
            setOpen(false);
            if (date) onChange(date);
          }}
        />
      )}
      {open && Platform.OS === 'ios' && <Note>Toque em um dia para escolher.</Note>}
    </View>
  );
}
