import React, { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity,
  StyleSheet, ScrollView, Alert, ActivityIndicator,
} from 'react-native';
import { useApp }              from '../context/AppContext';
import { buildCsv, exportCsv } from '../utils/csvExport';
import { toDateStr, addDays, isValidDateStr, parseDate, mondayDow } from '../utils/dateUtils';

export default function ReportsScreen() {
  const { state } = useApp();

  const today = new Date();
  const [fromStr,   setFromStr]   = useState(() => toDateStr(addDays(today, -28)));
  const [toStr,     setToStr]     = useState(() => toDateStr(today));
  const [preview,   setPreview]   = useState(null);
  const [exporting, setExporting] = useState(false);

  function validate() {
    if (!isValidDateStr(fromStr)) { Alert.alert('Invalid Date', 'Start date must be YYYY-MM-DD.'); return false; }
    if (!isValidDateStr(toStr))   { Alert.alert('Invalid Date', 'End date must be YYYY-MM-DD.');   return false; }
    if (parseDate(fromStr) > parseDate(toStr)) { Alert.alert('Invalid Range', 'Start date must be before end date.'); return false; }
    return true;
  }

  function buildSummaries() {
    const from = parseDate(fromStr);
    const to   = parseDate(toStr);

    const dates = [];
    let cur = new Date(from);
    while (cur <= to) { dates.push(toDateStr(cur)); cur = addDays(cur, 1); }

    return state.members.map(member => {
      const memberChores = state.chores.filter(c => (c.assignees || []).includes(member.id));
      let completed = 0, total = 0;
      const details = [];

      memberChores.forEach(chore => {
        dates.forEach(dateStr => {
          if (mondayDow(parseDate(dateStr)) === chore.dayOfWeek) {
            total++;
            const done = !!state.completions[`${chore.id}-${dateStr}`];
            if (done) completed++;
            details.push({ dateStr, chore: chore.title, done });
          }
        });
      });

      // Sort details by date
      details.sort((a, b) => a.dateStr.localeCompare(b.dateStr));
      return { member, completed, missed: total - completed, total, details };
    });
  }

  function handlePreview() {
    if (!validate()) return;
    setPreview(buildSummaries());
  }

  async function handleExport() {
    if (!validate()) return;
    setExporting(true);
    try {
      const csv      = buildCsv({ members: state.members, chores: state.chores, completions: state.completions, fromStr, toStr });
      const filename = `chore-report-${fromStr}-to-${toStr}.csv`;
      await exportCsv(csv, filename);
    } catch (e) {
      Alert.alert('Export Failed', e.message);
    } finally {
      setExporting(false);
    }
  }

  const pct = (c, t) => (t > 0 ? Math.round((c / t) * 100) + '%' : 'N/A');

  return (
    <ScrollView style={s.root} contentContainerStyle={{ padding: 16 }}>
      {/* Date range card */}
      <View style={s.card}>
        <Text style={s.cardTitle}>Date Range</Text>
        <View style={s.dateRow}>
          <View style={s.dateField}>
            <Text style={s.label}>From</Text>
            <TextInput
              style={s.input}
              value={fromStr}
              onChangeText={setFromStr}
              placeholder="YYYY-MM-DD"
              placeholderTextColor="#a19f9d"
            />
          </View>
          <View style={{ width: 12 }} />
          <View style={s.dateField}>
            <Text style={s.label}>To</Text>
            <TextInput
              style={s.input}
              value={toStr}
              onChangeText={setToStr}
              placeholder="YYYY-MM-DD"
              placeholderTextColor="#a19f9d"
            />
          </View>
        </View>

        <View style={s.btnRow}>
          <TouchableOpacity style={s.previewBtn} onPress={handlePreview}>
            <Text style={s.previewTxt}>Preview</Text>
          </TouchableOpacity>
          <TouchableOpacity style={s.exportBtn} onPress={handleExport} disabled={exporting}>
            {exporting
              ? <ActivityIndicator color="white" size="small" />
              : <Text style={s.exportTxt}>Export CSV</Text>
            }
          </TouchableOpacity>
        </View>
      </View>

      {/* Per-member cards */}
      {preview?.length === 0 && (
        <Text style={s.noData}>No team members to report on.</Text>
      )}

      {preview?.map(({ member, completed, missed, total, details }) => (
        <View key={member.id} style={s.memberCard}>
          <View style={s.memberHdr}>
            <Text style={s.memberName}>{member.name}</Text>
            <Text style={s.memberEmail}>{member.email || 'No email'}</Text>
          </View>

          {/* Stats row */}
          <View style={s.statsRow}>
            <View style={[s.stat, { backgroundColor: '#dff6dd' }]}>
              <Text style={[s.statNum, { color: '#107c10' }]}>{completed}</Text>
              <Text style={s.statLbl}>Completed</Text>
            </View>
            <View style={[s.stat, { backgroundColor: '#fde7e9' }]}>
              <Text style={[s.statNum, { color: '#c50f1f' }]}>{missed}</Text>
              <Text style={s.statLbl}>Missed</Text>
            </View>
            <View style={[s.stat, { backgroundColor: '#f3f2f1' }]}>
              <Text style={[s.statNum, { color: '#323130' }]}>{pct(completed, total)}</Text>
              <Text style={s.statLbl}>Rate</Text>
            </View>
          </View>

          {/* Detail rows (capped at 6 — rest in CSV) */}
          {details.length === 0 && (
            <Text style={s.noChores}>No chores in this date range.</Text>
          )}
          {details.slice(0, 6).map((d, i) => (
            <View key={i} style={s.detailRow}>
              <View style={[s.dot, { backgroundColor: d.done ? '#107c10' : '#c50f1f' }]} />
              <Text style={s.detailDate}>{d.dateStr}</Text>
              <Text style={s.detailChore} numberOfLines={1}>{d.chore}</Text>
              <Text style={[s.detailStatus, { color: d.done ? '#107c10' : '#c50f1f' }]}>
                {d.done ? '✓' : '✗'}
              </Text>
            </View>
          ))}
          {details.length > 6 && (
            <Text style={s.moreHint}>+{details.length - 6} more entries — export CSV to see all.</Text>
          )}
        </View>
      ))}
    </ScrollView>
  );
}

const s = StyleSheet.create({
  root:         { flex: 1, backgroundColor: '#f3f2f1' },
  card:         { backgroundColor: 'white', borderRadius: 8, padding: 16, marginBottom: 16, elevation: 2, shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.1, shadowRadius: 4 },
  cardTitle:    { fontSize: 16, fontWeight: '700', color: '#323130', marginBottom: 12 },
  label:        { fontSize: 12, fontWeight: '600', color: '#605e5c', marginBottom: 4 },
  dateRow:      { flexDirection: 'row', marginBottom: 14 },
  dateField:    { flex: 1 },
  input:        { borderWidth: 1, borderColor: '#d2d0ce', borderRadius: 4, paddingHorizontal: 10, paddingVertical: 8, fontSize: 13, color: '#323130' },
  btnRow:       { flexDirection: 'row', gap: 10 },
  previewBtn:   { flex: 1, borderWidth: 1, borderColor: '#0078d4', borderRadius: 4, paddingVertical: 10, alignItems: 'center' },
  previewTxt:   { color: '#0078d4', fontWeight: '600', fontSize: 13 },
  exportBtn:    { flex: 1, backgroundColor: '#0078d4', borderRadius: 4, paddingVertical: 10, alignItems: 'center' },
  exportTxt:    { color: 'white', fontWeight: '600', fontSize: 13 },
  memberCard:   { backgroundColor: 'white', borderRadius: 8, padding: 16, marginBottom: 12, elevation: 1, shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.08, shadowRadius: 3 },
  memberHdr:    { marginBottom: 12 },
  memberName:   { fontSize: 16, fontWeight: '700', color: '#323130' },
  memberEmail:  { fontSize: 12, color: '#605e5c', marginTop: 2 },
  statsRow:     { flexDirection: 'row', gap: 8, marginBottom: 12 },
  stat:         { flex: 1, borderRadius: 6, paddingVertical: 10, alignItems: 'center' },
  statNum:      { fontSize: 22, fontWeight: '700' },
  statLbl:      { fontSize: 10, color: '#605e5c', marginTop: 2 },
  detailRow:    { flexDirection: 'row', alignItems: 'center', paddingVertical: 5, gap: 8, borderTopWidth: 1, borderTopColor: '#f3f2f1' },
  dot:          { width: 7, height: 7, borderRadius: 4 },
  detailDate:   { fontSize: 11, color: '#605e5c', width: 84 },
  detailChore:  { flex: 1, fontSize: 12, color: '#323130' },
  detailStatus: { fontSize: 14, fontWeight: '700', width: 18, textAlign: 'center' },
  moreHint:     { fontSize: 11, color: '#a19f9d', fontStyle: 'italic', marginTop: 8 },
  noChores:     { fontSize: 13, color: '#a19f9d', fontStyle: 'italic', paddingVertical: 4 },
  noData:       { textAlign: 'center', fontSize: 14, color: '#a19f9d', paddingVertical: 24 },
});
