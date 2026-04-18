import React, { useState, useEffect } from 'react';
import {
  Modal, View, Text, TextInput, TouchableOpacity,
  StyleSheet, ScrollView, Alert,
} from 'react-native';

export const PALETTE = [
  '#0078d4', '#107c10', '#d83b01', '#5c2d91',
  '#008272', '#ca5010', '#00b7c3', '#b4009e',
  '#ffb900', '#e3008c',
];

const DAY_SHORT = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export default function ChoreModal({ visible, chore, members, onSave, onClose }) {
  const [title,     setTitle]     = useState('');
  const [dayOfWeek, setDayOfWeek] = useState(0);
  const [color,     setColor]     = useState(PALETTE[0]);
  const [assignees, setAssignees] = useState(new Set());

  useEffect(() => {
    if (visible) {
      setTitle(chore?.title ?? '');
      setDayOfWeek(chore?.dayOfWeek ?? 0);
      setColor(chore?.color ?? PALETTE[0]);
      setAssignees(new Set(chore?.assignees ?? []));
    }
  }, [visible, chore]);

  function toggleAssignee(id) {
    setAssignees(prev => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  }

  function handleSave() {
    if (!title.trim()) { Alert.alert('Required', 'Please enter a chore name.'); return; }
    onSave({
      ...(chore?.id ? { id: chore.id } : {}),
      title:     title.trim(),
      dayOfWeek,
      color,
      assignees: [...assignees],
    });
  }

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={s.overlay}>
        <View style={s.sheet}>
          <Text style={s.title}>{chore ? 'Edit Chore' : 'Add Chore'}</Text>

          <ScrollView showsVerticalScrollIndicator={false}>
            {/* Name */}
            <Text style={s.label}>Chore Name</Text>
            <TextInput
              style={s.input}
              value={title}
              onChangeText={setTitle}
              placeholder="e.g. Clean the kitchen"
              placeholderTextColor="#a19f9d"
              autoFocus
            />

            {/* Day */}
            <Text style={s.label}>Day of Week (repeats weekly)</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 16 }}>
              {DAY_SHORT.map((d, i) => (
                <TouchableOpacity
                  key={i}
                  onPress={() => setDayOfWeek(i)}
                  style={[s.dayChip, dayOfWeek === i && s.dayChipActive]}
                >
                  <Text style={[s.dayChipTxt, dayOfWeek === i && s.dayChipTxtActive]}>{d}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

            {/* Color */}
            <Text style={s.label}>Color</Text>
            <View style={s.colorRow}>
              {PALETTE.map(c => (
                <TouchableOpacity
                  key={c}
                  onPress={() => setColor(c)}
                  style={[s.swatch, { backgroundColor: c }, color === c && s.swatchSelected]}
                />
              ))}
            </View>

            {/* Assignees */}
            <Text style={s.label}>Assign To</Text>
            {members.length === 0
              ? <Text style={s.emptyHint}>No team members yet — add them in the Team tab.</Text>
              : (
                <View style={s.chips}>
                  {members.map(m => (
                    <TouchableOpacity
                      key={m.id}
                      onPress={() => toggleAssignee(m.id)}
                      style={[s.chip, assignees.has(m.id) && s.chipActive]}
                    >
                      <Text style={[s.chipTxt, assignees.has(m.id) && s.chipTxtActive]}>
                        {m.name}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              )
            }
          </ScrollView>

          {/* Actions */}
          <View style={s.actions}>
            <TouchableOpacity onPress={onClose} style={s.cancelBtn}>
              <Text style={s.cancelTxt}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={handleSave} style={s.saveBtn}>
              <Text style={s.saveTxt}>Save Chore</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const s = StyleSheet.create({
  overlay:        { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center' },
  sheet:          { backgroundColor: 'white', borderRadius: 8, padding: 24, width: '92%', maxHeight: '88%' },
  title:          { fontSize: 20, fontWeight: '700', color: '#323130', marginBottom: 20 },
  label:          { fontSize: 13, fontWeight: '600', color: '#323130', marginBottom: 6, marginTop: 4 },
  input:          { borderWidth: 1, borderColor: '#8a8886', borderRadius: 4, paddingHorizontal: 12, paddingVertical: 9, fontSize: 14, color: '#323130', marginBottom: 16 },
  dayChip:        { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, borderWidth: 1.5, borderColor: '#d2d0ce', backgroundColor: '#f3f2f1', marginRight: 8 },
  dayChipActive:  { borderColor: '#0078d4', backgroundColor: '#deecf9' },
  dayChipTxt:     { fontSize: 13, color: '#605e5c', fontWeight: '500' },
  dayChipTxtActive: { color: '#0078d4', fontWeight: '700' },
  colorRow:       { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 16 },
  swatch:         { width: 30, height: 30, borderRadius: 15 },
  swatchSelected: { borderWidth: 3, borderColor: '#323130' },
  chips:          { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 8 },
  chip:           { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 16, borderWidth: 1.5, borderColor: '#d2d0ce', backgroundColor: '#f3f2f1' },
  chipActive:     { borderColor: '#0078d4', backgroundColor: '#deecf9' },
  chipTxt:        { fontSize: 13, color: '#605e5c' },
  chipTxtActive:  { color: '#0078d4', fontWeight: '700' },
  emptyHint:      { fontSize: 13, color: '#a19f9d', fontStyle: 'italic', marginBottom: 12 },
  actions:        { flexDirection: 'row', justifyContent: 'flex-end', gap: 10, marginTop: 20, paddingTop: 16, borderTopWidth: 1, borderTopColor: '#edebe9' },
  cancelBtn:      { paddingHorizontal: 16, paddingVertical: 9, borderRadius: 4, borderWidth: 1, borderColor: '#8a8886' },
  cancelTxt:      { fontSize: 14, color: '#323130' },
  saveBtn:        { paddingHorizontal: 20, paddingVertical: 9, borderRadius: 4, backgroundColor: '#0078d4' },
  saveTxt:        { fontSize: 14, color: 'white', fontWeight: '600' },
});
