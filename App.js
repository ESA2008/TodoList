import React, { useState, useEffect, useRef } from 'react';
import {
  SafeAreaView,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  FlatList,
  Modal,
  StyleSheet,
  Alert,
  Animated,
  StatusBar
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

const STORAGE_KEY = '@todos_v1';
const DAY_COUNTER_KEY = '@day_counter';
const LAST_OPEN_DATE_KEY = '@last_open_date';

export default function App() {
  const [todos, setTodos] = useState([]);
  const [modalVisible, setModalVisible] = useState(false);
  const [editingTodo, setEditingTodo] = useState(null);
  const [activityText, setActivityText] = useState('');
  const [selectedTime, setSelectedTime] = useState('8:00 AM');
  const [menuVisible, setMenuVisible] = useState(null);
  const [selectedDate, setSelectedDate] = useState(new Date().toDateString());
  const [dayCounter, setDayCounter] = useState(1);
  const fadeAnim = useRef(new Animated.Value(0)).current;

  const times = [
    '12:00 AM','1:00 AM','2:00 AM','3:00 AM','4:00 AM','5:00 AM','7:00 AM','8:00 AM', '9:00 AM', '10:00 AM', '11:00 AM', '12:00 PM',
    '1:00 PM', '2:00 PM', '3:00 PM', '4:00 PM', '5:00 PM', '6:00 PM', '7:00 PM', '8:00 PM','9:00 PM','10:00 PM','11:00 PM'
  ];

  useEffect(() => {
    initializeApp();
  }, []);

  useEffect(() => {
    saveTodos(todos);
  }, [todos]);

  async function initializeApp() {
    await loadDayCounter();
    await loadTodos();
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 1000,
      useNativeDriver: true,
    }).start();
  }

  async function loadDayCounter() {
    try {
      const today = new Date().toDateString();
      const lastOpenDate = await AsyncStorage.getItem(LAST_OPEN_DATE_KEY);
      const savedDayCounter = await AsyncStorage.getItem(DAY_COUNTER_KEY);
      
      let currentDayCounter = 1;
      
      if (savedDayCounter) {
        currentDayCounter = parseInt(savedDayCounter);
      }
      
      if (lastOpenDate !== today) {
        // New day - increment counter
        currentDayCounter += 1;
        await AsyncStorage.setItem(DAY_COUNTER_KEY, currentDayCounter.toString());
        await AsyncStorage.setItem(LAST_OPEN_DATE_KEY, today);
      }
      
      setDayCounter(currentDayCounter);
    } catch (e) {
      console.warn('Failed to load day counter', e);
      setDayCounter(1);
    }
  }

  async function loadTodos() {
    try {
      const raw = await AsyncStorage.getItem(STORAGE_KEY);
      if (raw) {
        const allTodos = JSON.parse(raw);
        setTodos(allTodos);
      }
    } catch (e) {
      console.warn('Failed to load todos', e);
    }
  }

  async function saveTodos(nextTodos) {
    try {
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(nextTodos));
    } catch (e) {
      console.warn('Failed to save todos', e);
    }
  }

  const getTodosForSelectedDate = () => {
    return todos.filter(todo => todo.date === selectedDate);
  };

  const openAddModal = () => {
    setEditingTodo(null);
    setActivityText('');
    setSelectedTime('12:00 AM');
    setModalVisible(true);
  };

  const openEditModal = (todo) => {
    setEditingTodo(todo);
    setActivityText(todo.text);
    setSelectedTime(todo.time);
    setModalVisible(true);
    setMenuVisible(null);
  };

  const saveTodo = () => {
    const trimmed = activityText.trim();
    if (!trimmed) {
      Alert.alert('Error', 'Please enter an activity');
      return;
    }

    if (editingTodo) {
      setTodos(prev => prev.map(t => 
        t.id === editingTodo.id ? { ...t, text: trimmed, time: selectedTime } : t
      ));
    } else {
      const newTodo = {
        id: Date.now().toString(),
        text: trimmed,
        time: selectedTime,
        completed: false,
        date: selectedDate
      };
      setTodos(prev => [...prev, newTodo]);
    }
    setModalVisible(false);
    setActivityText('');
  };

  const deleteTodo = (id) => {
    Alert.alert(
      'Delete Activity',
      'Are you sure you want to delete this activity?',
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Delete', 
          style: 'destructive',
          onPress: () => {
            setTodos(prev => prev.filter(t => t.id !== id));
            setMenuVisible(null);
          }
        }
      ]
    );
  };

  const toggleComplete = (id) => {
    setTodos(prev => prev.map(t => 
      t.id === id ? { ...t, completed: !t.completed } : t
    ));
  };

  const toggleMenu = (id) => {
    setMenuVisible(menuVisible === id ? null : id);
  };

  const navigateDate = (direction) => {
    const currentDate = new Date(selectedDate);
    const newDate = new Date(currentDate);
    newDate.setDate(currentDate.getDate() + direction);
    setSelectedDate(newDate.toDateString());
    setMenuVisible(null);
  };

  const getDisplayDate = (dateString) => {
    const date = new Date(dateString);
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(today.getDate() - 1);
    const tomorrow = new Date(today);
    tomorrow.setDate(today.getDate() + 1);

    if (date.toDateString() === today.toDateString()) {
      return 'Today';
    } else if (date.toDateString() === yesterday.toDateString()) {
      return 'Yesterday';
    } else if (date.toDateString() === tomorrow.toDateString()) {
      return 'Tomorrow';
    } else {
      const options = { weekday: 'long', month: 'long', day: 'numeric' };
      return date.toLocaleDateString('en-US', options);
    }
  };

  const getDayLetters = () => {
    return ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
  };

  const getCurrentDayIndex = (dateString) => {
    const date = new Date(dateString);
    return date.getDay(); // 0 = Sunday, 1 = Monday, etc.
  };

  const getCurrentDayNumber = (dateString) => {
    const date = new Date(dateString);
    return date.getDate();
  };

  const getWeekDates = (dateString) => {
    const date = new Date(dateString);
    const currentDay = date.getDay();
    const currentDate = date.getDate();
    
    // Start from Sunday of this week
    const startDate = new Date(date);
    startDate.setDate(currentDate - currentDay);
    
    const weekDates = [];
    for (let i = 0; i < 7; i++) {
      const weekDate = new Date(startDate);
      weekDate.setDate(startDate.getDate() + i);
      weekDates.push({
        date: weekDate.getDate(),
        fullDate: weekDate.toDateString()
      });
    }
    
    return weekDates;
  };

  const formatTimeDisplay = (time) => {
    return time.replace(' AM', '').replace(' PM', '');
  };

  const isToday = (dateString) => {
    return new Date(dateString).toDateString() === new Date().toDateString();
  };

  // Close menu when clicking outside
  const handleBackdropPress = () => {
    if (menuVisible) {
      setMenuVisible(null);
    }
  };

  const currentWeekDates = getWeekDates(selectedDate);
  const displayDate = getDisplayDate(selectedDate);
  const currentTodos = getTodosForSelectedDate();

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" />
      
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>TODO list app</Text>
      </View>

      <Animated.View style={[styles.content, { opacity: fadeAnim }]}>
        {/* Date Navigation */}
        <View style={styles.dateNavigation}>
          <TouchableOpacity 
            style={styles.navButton}
            onPress={() => navigateDate(-1)}
          >
            <Text style={styles.navButtonText}>‹</Text>
          </TouchableOpacity>
          
          <View style={styles.dateTitleContainer}>
            <Text style={styles.scheduleTitle}>Today's Schedule</Text>
            <Text style={styles.date}>{displayDate}</Text>
          </View>
          
          <TouchableOpacity 
            style={styles.navButton}
            onPress={() => navigateDate(1)}
          >
            <Text style={styles.navButtonText}>›</Text>
          </TouchableOpacity>
        </View>
        
        {/* Date Section */}
        <View style={styles.dateSection}>
          <View style={styles.daysContainer}>
            {getDayLetters().map((day, index) => (
              <Text 
                key={index} 
                style={[
                  styles.dayLetter,
                  index === getCurrentDayIndex(selectedDate) && styles.currentDay
                ]}
              >
                {day}
              </Text>
            ))}
          </View>
          
          <View style={styles.daysNumbers}>
            {currentWeekDates.map((weekDate, index) => (
              <TouchableOpacity
                key={index}
                onPress={() => setSelectedDate(weekDate.fullDate)}
              >
                <Text 
                  style={[
                    styles.dayNumber,
                    weekDate.fullDate === selectedDate && styles.currentDayNumber,
                    isToday(weekDate.fullDate) && styles.todayIndicator
                  ]}
                >
                  {weekDate.date}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Activities List */}
        <TouchableOpacity 
          style={styles.listContainer}
          activeOpacity={1}
          onPress={handleBackdropPress}
        >
          <FlatList
            data={currentTodos.sort((a, b) => {
              // Sort by time
              const timeToMinutes = (time) => {
                const [hour, period] = time.split(' ');
                let hours = parseInt(hour.split(':')[0]);
                if (period === 'PM' && hours !== 12) hours += 12;
                if (period === 'AM' && hours === 12) hours = 0;
                return hours;
              };
              return timeToMinutes(a.time) - timeToMinutes(b.time);
            })}
            keyExtractor={(item) => item.id}
            style={styles.list}
            showsVerticalScrollIndicator={false}
            renderItem={({ item }) => (
              <View style={styles.activityItem}>
                <View style={styles.timeColumn}>
                  <Text style={styles.timeText}>{formatTimeDisplay(item.time)}</Text>
                </View>
                
                <View style={styles.dotLine}>
                  <View style={styles.dot} />
                  <View style={styles.line} />
                </View>

                {/* Completion Checkbox */}
                <TouchableOpacity 
                  style={[
                    styles.checkbox,
                    item.completed && styles.checkboxCompleted
                  ]}
                  onPress={() => toggleComplete(item.id)}
                >
                  {item.completed && <Text style={styles.checkmark}>✓</Text>}
                </TouchableOpacity>
                
                <View style={styles.activityContent}>
                  <Text style={[
                    styles.activityText,
                    item.completed && styles.completedActivity
                  ]}>
                    {item.text}
                  </Text>
                </View>
                
                <TouchableOpacity 
                  style={styles.menuButton}
                  onPress={() => toggleMenu(item.id)}
                >
                  <Text style={styles.menuDots}>⋯</Text>
                </TouchableOpacity>
                
                {menuVisible === item.id && (
                  <View style={styles.menu}>
                    <TouchableOpacity 
                      style={styles.menuItem}
                      onPress={() => openEditModal(item)}
                    >
                      <Text style={styles.menuText}>Edit</Text>
                    </TouchableOpacity>
                    <TouchableOpacity 
                      style={styles.menuItem}
                      onPress={() => deleteTodo(item.id)}
                    >
                      <Text style={[styles.menuText, styles.deleteText]}>Delete</Text>
                    </TouchableOpacity>
                  </View>
                )}
              </View>
            )}
            ListEmptyComponent={
              <View style={styles.emptyState}>
                <Text style={styles.emptyStateText}>No activities for {displayDate.toLowerCase()}</Text>
                <Text style={styles.emptyStateSubtext}>Tap + to add an activity</Text>
              </View>
            }
          />
        </TouchableOpacity>

        {/* Add Button - Only show for today */}
        {isToday(selectedDate) && (
          <TouchableOpacity style={styles.addButton} onPress={openAddModal}>
            <Text style={styles.addButtonText}>+</Text>
          </TouchableOpacity>
        )}
      </Animated.View>

      {/* Add/Edit Modal */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={modalVisible}
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>
              {editingTodo ? 'Edit Activity' : 'Add New Activity'}
            </Text>
            
            <TextInput
              style={styles.textInput}
              placeholder="Enter activity..."
              value={activityText}
              onChangeText={setActivityText}
              placeholderTextColor="#999"
              onSubmitEditing={saveTodo}
            />
            
            <Text style={styles.timeLabel}>Select Time:</Text>
            <View style={styles.timePicker}>
              <FlatList
                data={times}
                keyExtractor={(item) => item}
                showsVerticalScrollIndicator={false}
                style={styles.timeList}
                renderItem={({ item }) => (
                  <TouchableOpacity
                    style={[
                      styles.timeOption,
                      selectedTime === item && styles.selectedTimeOption
                    ]}
                    onPress={() => setSelectedTime(item)}
                  >
                    <Text style={[
                      styles.timeOptionText,
                      selectedTime === item && styles.selectedTimeOptionText
                    ]}>
                      {item}
                    </Text>
                  </TouchableOpacity>
                )}
              />
            </View>
            
            <View style={styles.modalButtons}>
              <TouchableOpacity 
                style={[styles.modalButton, styles.cancelButton]}
                onPress={() => setModalVisible(false)}
              >
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </TouchableOpacity>
              
              <TouchableOpacity 
                style={[styles.modalButton, styles.saveButton]}
                onPress={saveTodo}
              >
                <Text style={styles.saveButtonText}>
                  {editingTodo ? 'Update' : 'Save'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Footer */}
      <View style={styles.footer}>
        <Text style={styles.footerText}>Day {dayCounter} Of 100</Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#333',
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#fff',
    textAlign: 'center',
  },
  content: {
    flex: 1,
    paddingHorizontal: 20,
  },
  dateNavigation: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
    marginTop: 20,
  },
  navButton: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#333',
    borderRadius: 20,
  },
  navButtonText: {
    color: '#fff',
    fontSize: 20,
    fontWeight: 'bold',
  },
  dateTitleContainer: {
    alignItems: 'center',
    flex: 1,
  },
  scheduleTitle: {
    fontSize: 18,
    color: '#666',
    marginBottom: 5,
    fontWeight: '600',
  },
  date: {
    fontSize: 16,
    color: '#fff',
    fontWeight: '500',
  },
  dateSection: {
    marginBottom: 30,
  },
  daysContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 10,
    paddingHorizontal: 10,
  },
  dayLetter: {
    color: '#666',
    fontSize: 14,
    width: 30,
    textAlign: 'center',
  },
  currentDay: {
    color: '#fff',
    fontWeight: 'bold',
  },
  daysNumbers: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 10,
  },
  dayNumber: {
    color: '#666',
    fontSize: 14,
    width: 30,
    textAlign: 'center',
    paddingVertical: 5,
  },
  currentDayNumber: {
    color: '#fff',
    fontWeight: 'bold',
    backgroundColor: '#333',
    borderRadius: 15,
  },
  todayIndicator: {
    borderWidth: 1,
    borderColor: '#fff',
  },
  listContainer: {
    flex: 1,
  },
  list: {
    flex: 1,
  },
  activityItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
    paddingRight: 10,
    minHeight: 50,
  },
  timeColumn: {
    width: 50,
  },
  timeText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '500',
  },
  dotLine: {
    alignItems: 'center',
    marginHorizontal: 10,
    height: '100%',
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#fff',
    marginBottom: 2,
  },
  line: {
    width: 1,
    flex: 1,
    backgroundColor: '#333',
    marginTop: 2,
  },
  checkbox: {
    width: 20,
    height: 20,
    borderWidth: 2,
    borderColor: '#fff',
    borderRadius: 4,
    marginRight: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  checkboxCompleted: {
    backgroundColor: '#fff',
  },
  checkmark: {
    color: '#000',
    fontSize: 12,
    fontWeight: 'bold',
  },
  activityContent: {
    flex: 1,
    paddingVertical: 10,
    paddingRight: 10,
  },
  activityText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '500',
  },
  completedActivity: {
    textDecorationLine: 'line-through',
    color: '#666',
  },
  menuButton: {
    padding: 5,
    width: 30,
    height: 30,
    justifyContent: 'center',
    alignItems: 'center',
  },
  menuDots: {
    color: '#666',
    fontSize: 18,
    fontWeight: 'bold',
  },
  menu: {
    position: 'absolute',
    right: 10,
    top: 35,
    backgroundColor: '#1a1a1a',
    borderRadius: 8,
    padding: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.8,
    shadowRadius: 4,
    elevation: 5,
    zIndex: 1000,
    borderWidth: 1,
    borderColor: '#333',
  },
  menuItem: {
    paddingHorizontal: 15,
    paddingVertical: 8,
  },
  menuText: {
    color: '#fff',
    fontSize: 14,
  },
  deleteText: {
    color: '#ff4444',
  },
  addButton: {
    position: 'absolute',
    right: 20,
    bottom: 80,
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#fff',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.8,
    shadowRadius: 4,
    elevation: 5,
  },
  addButtonText: {
    fontSize: 24,
    color: '#000',
    fontWeight: 'bold',
  },
  modalContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.8)',
    padding: 20,
  },
  modalContent: {
    backgroundColor: '#1a1a1a',
    borderRadius: 20,
    padding: 25,
    width: '100%',
    maxHeight: '80%',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 20,
    textAlign: 'center',
  },
  textInput: {
    backgroundColor: '#2a2a2a',
    borderRadius: 10,
    padding: 15,
    color: '#fff',
    fontSize: 16,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#333',
  },
  timeLabel: {
    color: '#fff',
    fontSize: 16,
    marginBottom: 10,
    fontWeight: '500',
  },
  timePicker: {
    maxHeight: 200,
    marginBottom: 25,
  },
  timeList: {
    backgroundColor: '#2a2a2a',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#333',
  },
  timeOption: {
    padding: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#333',
  },
  selectedTimeOption: {
    backgroundColor: '#fff',
  },
  timeOptionText: {
    color: '#fff',
    fontSize: 16,
    textAlign: 'center',
  },
  selectedTimeOptionText: {
    color: '#000',
    fontWeight: 'bold',
  },
  modalButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  modalButton: {
    flex: 1,
    padding: 15,
    borderRadius: 10,
    marginHorizontal: 5,
    alignItems: 'center',
  },
  cancelButton: {
    backgroundColor: '#333',
  },
  saveButton: {
    backgroundColor: '#fff',
  },
  cancelButtonText: {
    color: '#fff',
    fontWeight: '600',
    fontSize: 16,
  },
  saveButtonText: {
    color: '#000',
    fontWeight: '600',
    fontSize: 16,
  },
  footer: {
    padding: 20,
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: '#333',
  },
  footerText: {
    color: '#666',
    fontSize: 14,
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 50,
  },
  emptyStateText: {
    color: '#666',
    fontSize: 16,
    marginBottom: 5,
  },
  emptyStateSubtext: {
    color: '#444',
    fontSize: 14,
  },
});