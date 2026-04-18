import React, { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity,
  FlatList, StyleSheet, Alert,
} from 'react-native';
import { useApp } from '../context/AppContext';

const AVATARS = [
  '#0078d4','#107c10','#d83b01','#5c2d91',
  '#008272','#ca5010','#00b7c3','#b4009e',
  '#ffb900','#e3008c',
];

function initials(name) {
  return name.trim().split(/\s+/).map(w => w[0]).slice(0, 2).join('').toUpperCase();
}

export default function MembersScreen() {
  const { state, dispatch } = useApp();
  const [name,  setName]  = useState('');
  const [email, setEmail] = useState('');

  function handleAdd() {
    if (!name.trim()) { Alert.alert('Required', 'Please enter a name.'); return; }
    dispatch({ type: 'ADD_MEMBER', payload: { name: name.trim(), email: email.trim() } });
    setName('');
    setEmail('');
  }

  function handleRemove(member) {
    Alert.alert(
      'Remove Member',
      `Remove ${member.name}? They will be unassigned from all chores.`,
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Remove', style: 'destructive', onPress: () => dispatch({ type: 'REMOVE_MEMBER', payload: member.id }) },
      ],
    );
  }

  return (
    <View style={s.root}>
      {/* Add form */}
      <View style={s.card}>
        <Text style={s.cardTitle}>Add Team Member</Text>
        <TextInput
          style={s.input}
          value={name}
          onChangeText={setName}
          placeholder="Full name"
          placeholderTextColor="#a19f9d"
        />
        <TextInput
          style={s.input}
          value={email}
          onChangeText={setEmail}
          placeholder="email@company.com"
          placeholderTextColor="#a19f9d"
          keyboardType="email-address"
          autoCapitalize="none"
          onSubmitEditing={handleAdd}
        />
        <TouchableOpacity style={s.addBtn} onPress={handleAdd}>
          <Text style={s.addBtnTxt}>Add Member</Text>
        </TouchableOpacity>
      </View>

      <Text style={s.listHeader}>Team ({state.members.length})</Text>

      {state.members.length === 0 ? (
        <View style={s.empty}>
          <Text style={s.emptyTxt}>No team members yet.</Text>
          <Text style={s.emptyHint}>Add someone above to get started.</Text>
        </View>
      ) : (
        <FlatList
          data={state.members}
          keyExtractor={m => m.id}
          contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 24 }}
          ItemSeparatorComponent={() => <View style={{ height: 1, backgroundColor: '#edebe9' }} />}
          renderItem={({ item, index }) => (
            <View style={s.row}>
              <View style={[s.avatar, { backgroundColor: AVATARS[index % AVATARS.length] }]}>
                <Text style={s.avatarTxt}>{initials(item.name)}</Text>
              </View>
              <View style={s.info}>
                <Text style={s.memberName}>{item.name}</Text>
                <Text style={s.memberEmail}>{item.email || 'No email'}</Text>
              </View>
              <TouchableOpacity onPress={() => handleRemove(item)} style={s.removeBtn}>
                <Text style={s.removeTxt}>Remove</Text>
              </TouchableOpacity>
            </View>
          )}
        />
      )}
    </View>
  );
}

const s = StyleSheet.create({
  root:       { flex: 1, backgroundColor: '#f3f2f1' },
  card:       { margin: 16, backgroundColor: 'white', borderRadius: 8, padding: 16, elevation: 2, shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.1, shadowRadius: 4 },
  cardTitle:  { fontSize: 16, fontWeight: '700', color: '#323130', marginBottom: 12 },
  input:      { borderWidth: 1, borderColor: '#d2d0ce', borderRadius: 4, paddingHorizontal: 12, paddingVertical: 9, fontSize: 14, color: '#323130', marginBottom: 10 },
  addBtn:     { backgroundColor: '#0078d4', borderRadius: 4, paddingVertical: 10, alignItems: 'center' },
  addBtnTxt:  { color: 'white', fontWeight: '600', fontSize: 14 },
  listHeader: { fontSize: 13, fontWeight: '600', color: '#605e5c', paddingHorizontal: 16, marginBottom: 4 },
  row:        { flexDirection: 'row', alignItems: 'center', paddingVertical: 12, backgroundColor: 'white', paddingHorizontal: 16 },
  avatar:     { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  avatarTxt:  { color: 'white', fontWeight: '700', fontSize: 14 },
  info:       { flex: 1, marginLeft: 12 },
  memberName: { fontSize: 15, fontWeight: '600', color: '#323130' },
  memberEmail:{ fontSize: 12, color: '#605e5c', marginTop: 2 },
  removeBtn:  { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 4, borderWidth: 1, borderColor: '#c50f1f' },
  removeTxt:  { fontSize: 13, color: '#c50f1f', fontWeight: '500' },
  empty:      { flex: 1, alignItems: 'center', justifyContent: 'center' },
  emptyTxt:   { fontSize: 16, color: '#605e5c', fontWeight: '600' },
  emptyHint:  { fontSize: 13, color: '#a19f9d', marginTop: 6 },
});
