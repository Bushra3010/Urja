import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Switch, Text, View } from 'react-native';

import { clinicName, confirmAction, goBack, showMessage } from '@/components/common';
import { TimeField } from '@/components/TimeField';
import { Button, Card, Chip, Header, Notice, Row, Screen, SectionHeader } from '@/components/ui';
import { useDoctor, useMe } from '@/store/DoctorStore';
import { colors, font, spacing } from '@/theme';
import { clinics } from '@urja/shared/catalog';
import { dayShort, toMinutes } from '@urja/shared/format';
import type { ClinicSchedule, Doctor } from '@urja/shared/types';

const WEEK = [1, 2, 3, 4, 5, 6, 0];
type Range = { start: string; end: string };

function Session({ title, enabled, onToggle, range, onChange }: { title: string; enabled: boolean; onToggle: (v: boolean) => void; range: Range; onChange: (r: Range) => void }) {
  return (
    <Card style={{ gap: spacing.md }}>
      <Row>
        <Text style={[font.bodyStrong, { flex: 1 }]}>{title}</Text>
        <Switch value={enabled} onValueChange={onToggle} trackColor={{ true: colors.primary }} accessibilityLabel={title} />
      </Row>
      {enabled ? (
        <Row gap={spacing.md}>
          <TimeField label="From" value={range.start} onChange={(start) => onChange({ ...range, start })} />
          <TimeField label="To" value={range.end} onChange={(end) => onChange({ ...range, end })} />
        </Row>
      ) : null}
    </Card>
  );
}

export default function ScheduleEditor() {
  const { key } = useLocalSearchParams<{ key: string }>();
  const me = useMe();
  const { previewDoctorChange, updateDoctor, appointments } = useDoctor();
  const isOnline = key === 'online';
  const existing = me.schedules.find((s) => s.clinicId === key);
  const clinic = clinics.find((c) => c.id === key);

  const [days, setDays] = useState<number[]>(isOnline ? (me.onlineSchedule?.days ?? [1, 2, 3, 4, 5]) : (existing?.visitingDays ?? []));
  const [active, setActive] = useState(isOnline ? me.onlineAvailable : me.offlineAvailable);
  const [mOn, setMOn] = useState(isOnline ? true : !!existing?.morning);
  const [morning, setMorning] = useState<Range>(isOnline ? { start: me.onlineSchedule?.start ?? '14:00', end: me.onlineSchedule?.end ?? '17:00' } : (existing?.morning ?? { start: '10:00', end: '13:00' }));
  const [eOn, setEOn] = useState(!!existing?.evening);
  const [evening, setEvening] = useState<Range>(existing?.evening ?? { start: '17:00', end: '20:00' });

  const title = isOnline ? 'Online consultation hours' : clinicName(key);

  const save = () => {
    const ranges = [mOn && morning, !isOnline && eOn && evening].filter(Boolean) as Range[];
    if (active && !days.length) return showMessage('Pick at least one day', 'Or switch this off to stop taking bookings.');
    if (active && !ranges.length) return showMessage('Add at least one session');
    for (const r of ranges) if (toMinutes(r.end) - toMinutes(r.start) < me.slotMinutes) return showMessage('Check the timings', `Each session must be at least one ${me.slotMinutes}-minute slot long.`);
    if (!isOnline && mOn && eOn && toMinutes(morning.end) > toMinutes(evening.start)) return showMessage('Sessions overlap', 'The evening session must start after the morning session ends.');

    let next: Doctor;
    if (isOnline) {
      next = { ...me, onlineAvailable: active, onlineSchedule: { days, start: morning.start, end: morning.end } };
    } else {
      const sched: ClinicSchedule = { clinicId: key, visitingDays: days, ...(mOn ? { morning } : {}), ...(eOn ? { evening } : {}) };
      // Pausing in-clinic applies to all clinics (a doctor-wide flag); per-clinic pause = no visiting days.
      next = { ...me, offlineAvailable: active, schedules: me.schedules.map((s) => (s.clinicId === key ? sched : s)) };
    }

    const before = previewDoctorChange(me).length;
    const after = previewDoctorChange(next);
    const extra = after.length - before;
    const apply = () => {
      updateDoctor(next);
      goBack('/availability');
    };
    if (extra > 0) {
      confirmAction(
        `${extra} booking(s) fall outside the new timings`,
        'They will stay booked — nothing is cancelled automatically. After saving, reschedule or cancel them from the Availability tab.',
        'Save changes',
        apply,
      );
    } else apply();
  };

  const upcoming = appointments.filter((a) => a.status === 'confirmed' && (isOnline ? a.mode === 'online' : a.clinicId === key)).length;

  return (
    <Screen footer={<Button title="Save timings" onPress={save} />}>
      <Header title={title} subtitle={clinic?.address} />
      <Card>
        <Row>
          <View style={{ flex: 1 }}>
            <Text style={font.bodyStrong}>{isOnline ? 'Offer online consultations' : 'Offer in-clinic visits'}</Text>
            <Text style={[font.small, { color: colors.textMuted }]}>{active ? 'Patients can book these slots.' : 'Hidden from booking. Existing bookings are kept.'}</Text>
          </View>
          <Switch value={active} onValueChange={setActive} trackColor={{ true: colors.primary }} accessibilityLabel="Offer bookings" />
        </Row>
      </Card>

      <SectionHeader title={isOnline ? 'Days' : 'Visiting days'} />
      <Row style={{ flexWrap: 'wrap' }}>
        {WEEK.map((d) => (
          <Chip key={d} label={dayShort(d)} selected={days.includes(d)} onPress={() => setDays(days.includes(d) ? days.filter((x) => x !== d) : [...days, d])} />
        ))}
      </Row>

      <SectionHeader title="Timings" />
      {isOnline ? (
        <Session title="Online hours" enabled onToggle={() => {}} range={morning} onChange={setMorning} />
      ) : (
        <>
          <Session title="Morning session" enabled={mOn} onToggle={setMOn} range={morning} onChange={setMorning} />
          <Session title="Evening session" enabled={eOn} onToggle={setEOn} range={evening} onChange={setEvening} />
        </>
      )}
      <Notice text={`Slots are ${me.slotMinutes} minutes (change on the Availability tab). ${upcoming} confirmed booking(s) here are never cancelled by a timing change.`} />
    </Screen>
  );
}
