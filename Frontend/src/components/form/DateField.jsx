import { forwardRef } from 'react';
import TextField from './TextField';

const DateField = forwardRef(function DateField(props, ref) {
  return <TextField {...props} ref={ref} type="date" />;
});

export default DateField;
