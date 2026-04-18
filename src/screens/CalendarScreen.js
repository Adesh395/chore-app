import React, { useState, useEffect } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity,
  StyleSheet, Alert, ActivityIndicator,
} from 'react-native';
import * as Google      from 'expo-auth-session/providers/google';
import * as WebBrowser  from 'expo-web-browser';

import { useApp }              from '../context/AppContext';
import ChoreModal              from '../components/ChoreModal';
import { sendChoreReminder, GOOGLE_WEB_CLIENT_ID, GOOGLE_ANDROID_CLIENT_ID } from '../utils/gmail';
import { getWeekStart, addDays, toDateStr, formatWeekLabel, DAY_NAMES, MONTH_ABBR } from '../utils/dateUtils';

WebBrowser.maybeCompleteAuthSession();

const COL_W = 148;

export default function CalendarScreen() {
  const { state, dispatch } = useApp();

  const [weekStart,      setWeekStart]      = useState(() => getWeekStart(new Date()));
  const [modalVisible,   setModalVisible]   = useState(false);
  const [editingChore,   setEditingChore]   = useState(null);
  const [accessToken,    setAccessToken]    = useState(null);
  const [sendingFor,     setSendingFor]     = useState(null); // choreId while sending

  const [, response, promptAsync] = Google.useAuthRequest({
    androidClientId: GOOGLE_ANDROID_CLIENT_ID,
    webClientId:     GOOGLE_WEB_CLIENT_ID,
    scopes:          ['https://www.googleapis.com/auth/gmail.send'],
    extraParams:     { login_hint: 'adeshnayak28@gmail.com' },
  });

  useEffect(() => {
    if (response?.type === 'success') {
      setAccessToken(response.authentication?.accessToken ?? null);
    }
  }, [response]);

  const todayStr = toDateStr(new Date());

  function openAdd()        { setEditingChore(null); setModalVisible(true); }
  function openEdit(chore)  { setEditingChore(chore); setModalVisible(true); }

  function handleSave(data) {
    dispatch({ type: data.id ? 'UPDATE_CHORE' : 'ADD_CHORE', payload: data });
    setModalVisible(false);
  }

  function handleDelete(id) {
    Alert.alert('Delete Chore', 'Remove this chore and its completion history?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => dispatch({ type: 'DELETE_CHORE', payload: id }) },
    ]);
  }

  function toggleDone(choreId, dateStr, current) {
    dispatch({ type: 'TOGGLE_COMPLETE', payload: { key: `${choreId}-${dateStr}`, done: !current } });
  }

  async function handleEmail(chore, dateStr) {
    const assignees = (chore.assignees || [])
      .map(id => state.members.find(m => m.id === id))
      .filter(m => m?.email);

    if (!assignees.length) {
      Alert.alert('No Emails', 'No email addresses on file for assignees.');
      return;
    }

    let token = accessToken;
    if (!token) {
      const result = await promptAsync();
      if (result?.type !== 'success') return;
      token = result.authentication?.accessToken;
      if (token) setAccessToken(token);
    }
    if (!token) return;

    setSendingFor(chore.id);
    try {
      await sendChoreReminder(token, { chore, assignees, dateStr });
      Alert.alert('Sent ✓', `Reminder emailed to ${assignees.map(m => m.name).join(', ')}.`);
    } catch (e) {
      // If token expired, clear it so next attempt re-authenticates
      if (e.message?.includes('401') || e.message?.toLowerCase().includes('invalid')) {
        setAccessToken(null);
      }
      Alert.alert('Email Failed', e.message);
    } finally {
      setSendingFor(null);
    }
  }

  return (
    <View style={s.root}>
      {/* Week nav */}
      <View style={s.nav}>
        <TouchableOpacity onPress={() => setWeekStart(w => addDays(w, -7))} style={s.navBtn}>
          <Text style={s.navTxt}>‹ Prev</Text>
        </TouchableOpacity>
        <View style={{ alignItems: 'center' }}>
          <Text style={s.weekLabel}>{formatWeekLabel(weekStart)}</Text>
          <TouchableOpacity onPress={() => setWeekStart(getWeekStart(new Date()))}>
            <Text style={s.todayLink}>Today</Text>
          </TouchableOpacity>
        </View>
        <TouchableOpacity onPress={() => setWeekStart(w => addDays(w, 7))} style={s.navBtn}>
          <Text style={s.navTxt}>Next ›</Text>
        </TouchableOpacity>
      </View>

      {/* Calendar — horizontal scroll for 7 columns */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flex: 1 }}>
        <View style={s.grid}>
          {Array.from({ length: 7 }, (_, i) => {
            const day    = addDays(weekStart, i);
            const dayStr = toDateStr(day);
            const today  = dayStr === todayStr;
            const dayChores = state.chores.filter(c => c.dayOfWeek === i);

            return (
              <View key={i} style={s.col}>
                {/* Column header */}
                <View style={[s.colHdr, today && s.colHdrToday]}>
                  <Text style={[s.dayName, today && s.todayTxt]}>{DAY_NAMES[i]}</Text>
                  <View style={[s.numCircle, today && s.numCircleToday]}>
                    <Text style={[s.dayNum, today && s.dayNumToday]}>{day.getDate()}</Text>
                  </View>
                  <Text style={[s.monthTxt, today && s.todayTxt]}>{MONTH_ABBR[day.getMonth()]}</Text>
                </View>

                {/* Chore cards */}
                <ScrollView style={s.cardScroll} showsVerticalScrollIndicator={false}>
                  {dayChores.map(chore => {
                    const key        = `${chore.id}-${dayStr}`;
                    const done       = !!state.completions[key];
                    const assignees  = (chore.assignees || [])
                      .map(id => state.members.find(m => m.id === id))
                      .filter(Boolean);
                    const hasEmails  = assignees.some(m => m.email);
                    const isSending  = sendingFor === chore.id;
                    const cardColor  = chore.color || '#0078d4';

                    return (
                      <View
                        key={chore.id}
                        style={[s.card, { borderLeftColor: cardColor, backgroundColor: hexAlpha(cardColor, 0.08) }, done && s.cardDone]}
                      >
                        {/* Title + actions row */}
                        <View style={s.cardTop}>
                          <Text style={[s.cardTitle, done && s.cardTitleDone]} numberOfLines={2}>
                            {chore.title}
                          </Text>
                          <View style={s.cardBtns}>
                            <TouchableOpacity onPress={() => openEdit(chore)} style={s.iconBtn}>
                              <Text style={s.iconTxt}>✏</Text>
                            </TouchableOpacity>
                            <TouchableOpacity onPress={() => handleDelete(chore.id)} style={s.iconBtn}>
                              <Text style={s.iconTxt}>🗑</Text>
                            </TouchableOpacity>
                            {hasEmails && (
                              <TouchableOpacity
                                onPress={() => handleEmail(chore, dayStr)}
                                style={s.iconBtn}
                                disabled={isSending}
                              >
                                {isSending
                                  ? <ActivityIndicator size={12} color="#0078d4" />
                                  : <Text style={s.iconTxt}>✉</Text>
                                }
                              </TouchableOpacity>
                            )}
                          </View>
                        </View>

                        {/* Assignees */}
                        {assignees.length > 0 && (
                          <Text style={s.assigneeTxt} numberOfLines={1}>
                            👤 {assignees.map(m => m.name).join(', ')}
                          </Text>
                        )}

                        {/* Complete toggle */}
                        <TouchableOpacity
                          onPress={() => toggleDone(chore.id, dayStr, done)}
                          style={s.doneRow}
                        >
                          <View style={[s.checkbox, done && s.checkboxDone]}>
                            {done && <Text style={s.tick}>✓</Text>}
                          </View>
                          <Text style={s.doneTxt}>{done ? 'Completed' : 'Mark done'}</Text>
                        </TouchableOpacity>
                      </View>
                    );
                  })}
                </ScrollView>
              </View>
            );
          })}
        </View>
      </ScrollView>

      {/* FAB */}
      <TouchableOpacity style={s.fab} onPress={openAdd}>
        <Text style={s.fabTxt}>+</Text>
      </TouchableOpacity>

      <ChoreModal
        visible={modalVisible}
        chore={editingChore}
        members={state.members}
        onSave={handleSave}
        onClose={() => setModalVisible(false)}
      />
    </View>
  );
}

function hexAlpha(hex, a) {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return `rgba(${r},${g},${b},${a})`;
}

const s = StyleSheet.create({
  root:           { flex: 1, backgroundColor: '#f3f2f1' },
  nav:            { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: 'white', paddingHorizontal: 14, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: '#edebe9' },
  navBtn:         { paddingHorizontal: 10, paddingVertical: 6, backgroundColor: '#f3f2f1', borderRadius: 4 },
  navTxt:         { fontSize: 13, fontWeight: '600', color: '#323130' },
  weekLabel:      { fontSize: 14, fontWeight: '700', color: '#323130' },
  todayLink:      { fontSize: 12, color: '#0078d4', marginTop: 2 },
  grid:           { flexDirection: 'row', flex: 1 },
  col:            { width: COL_W, borderRightWidth: 1, borderRightColor: '#edebe9', backgroundColor: 'white' },
  colHdr:         { alignItems: 'center', paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: '#edebe9', backgroundColor: '#faf9f8' },
  colHdrToday:    { backgroundColor: '#deecf9' },
  dayName:        { fontSize: 10, color: '#605e5c', textTransform: 'uppercase', letterSpacing: 0.5 },
  todayTxt:       { color: '#0078d4' },
  numCircle:      { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center', marginVertical: 2 },
  numCircleToday: { backgroundColor: '#0078d4' },
  dayNum:         { fontSize: 20, fontWeight: '300', color: '#323130' },
  dayNumToday:    { color: 'white', fontWeight: '700' },
  monthTxt:       { fontSize: 10, color: '#a19f9d' },
  cardScroll:     { flex: 1, padding: 6 },
  card:           { borderLeftWidth: 3, borderRadius: 4, marginBottom: 6, padding: 8 },
  cardDone:       { opacity: 0.55 },
  cardTop:        { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  cardTitle:      { fontSize: 12, fontWeight: '700', color: '#323130', flex: 1, flexShrink: 1 },
  cardTitleDone:  { textDecorationLine: 'line-through', color: '#a19f9d' },
  cardBtns:       { flexDirection: 'row', gap: 2, marginLeft: 4 },
  iconBtn:        { padding: 3, borderRadius: 3 },
  iconTxt:        { fontSize: 12 },
  assigneeTxt:    { fontSize: 10, color: '#605e5c', marginTop: 3 },
  doneRow:        { flexDirection: 'row', alignItems: 'center', marginTop: 6, gap: 5 },
  checkbox:       { width: 15, height: 15, borderRadius: 3, borderWidth: 1.5, borderColor: '#8a8886', backgroundColor: 'white', alignItems: 'center', justifyContent: 'center' },
  checkboxDone:   { backgroundColor: '#0078d4', borderColor: '#0078d4' },
  tick:           { color: 'white', fontSize: 9, fontWeight: '700' },
  doneTxt:        { fontSize: 10, color: '#605e5c' },
  fab:            { position: 'absolute', bottom: 20, right: 20, width: 54, height: 54, borderRadius: 27, backgroundColor: '#0078d4', alignItems: 'center', justifyContent: 'center', elevation: 6, shadowColor: '#000', shadowOffset: { width: 0, height: 3 }, shadowOpacity: 0.25, shadowRadius: 5 },
  fabTxt:         { color: 'white', fontSize: 28, fontWeight: '300', lineHeight: 32 },
});
