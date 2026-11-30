import { useState } from 'react';
import { Text } from 'react-native';

import { AppointmentRow, clinicName, DateStrip, goBack, showMessage } from '@/components/common';
import { Button, Chip, Header, Input, Notice, Row, Screen, SectionHeader } from '@/components/ui';
import { useDoctor, useMe } from '@/store/DoctorStore';
import { colors, font } from '@/theme';
import { formatDate, toISODate } from '@urja/shared/format';
import { strandedAppointments } from '@urja/shared/scheduling';
import type { Doctor, Leave } from '@urja/shared/types';

const REASONS = ['Personal leave', 'Conference', 'Festival holiday', 'Clinic maintenance'];

export default function AddLeave() {
  const me = useMe();
  const { appointments, addLeave } = useDoctor();
  const [now] = useState(() => new Date());
  const dates = Array.from({ length: 60 }, (_, i) => toISODate(new Date(now.getFullYear(), now.getMonth(), now.getDate() + i)));
  const [from, setFrom] = useState(dates[1]);
  const [to, setTo] = useState(dates[1]);
  const [scope, setScope] = useState<Leave['scope']>('all');
  const [reason, setReason] = useState('');

  const end = to < from ? from : to;
  const draft: Doctor = { ...me, leaves: [...(me.leaves ?? []), { id: 'draft', from, to: end, scope, reason }] };
  const before = new Set(strandedAppointments(me, appointments, now).map((a) => a.id));
  const affected = strandedAppointments(draft, appointments, now).filter((a) => !before.has(a.id));

  const save = () => {
    if (!reason.trim()) return showMessage('Add a reason', 'Shown to URJA Admin; patients only see “Doctor unavailable”.');
    addLeave({ from, to: end, scope, reason: reason.trim() });
    goBack('/availability');
  };

  return (
    <Screen footer={<Button title={`Block ${from === end ? formatDate(from) : `${formatDate(from)} – ${formatDate(end)}`}`} onPress={save} />}>
      <Header title="Add leave" subtitle="Stops new bookings on these dates" />
      <SectionHeader title="From" />
      <DateStrip dates={dates} value={from} onChange={(d) => { setFrom(d); if (to < d) setTo(d); }} />
      <SectionHeader title="To" />
      <DateStrip dates={dates.filter((d) => d >= from)} value={end} onChange={setTo} />
      <SectionHeader title="Applies to" />
      <Row style={{ flexWrap: 'wrap' }}>
        <Chip label="Everything" selected={scope === 'all'} onPress={() => setScope('all')} />
        {me.onlineAvailable ? <Chip label="Online only" selected={scope === 'online'} onPress={() => setScope('online')} /> : null}
        {me.schedules.map((s) => (
          <Chip key={s.clinicId} label={clinicName(s.clinicId)} selected={scope === s.clinicId} onPress={() => setScope(s.clinicId)} />
        ))}
      </Row>
      <SectionHeader title="Reason" />
      <Row style={{ flexWrap: 'wrap' }}>
        {REASONS.map((r) => (
          <Chip key={r} label={r} selected={reason === r} onPress={() => setReason(r)} />
        ))}
      </Row>
      <Input placeholder="Or type a reason" value={REASONS.includes(reason) ? '' : reason} onChangeText={setReason} />
      {affected.length ? (
        <>
          <Notice tone="warning" icon="calendar-alert" text={`${affected.length} existing booking(s) fall on these dates. They stay booked — reschedule or cancel each one after saving.`} />
          {affected.map((a) => (
            <AppointmentRow key={a.id} a={a} showDate />
          ))}
        </>
      ) : (
        <Text style={[font.small, { color: colors.textMuted }]}>No existing bookings are affected.</Text>
      )}
    </Screen>
  );
}
