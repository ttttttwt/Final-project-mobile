import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Title, Text, Button, Avatar } from 'react-native-paper';
import { useAuthStore } from '../../store/authStore';
import AsyncStorage from '@react-native-async-storage/async-storage';

export default function ProfileScreen() {
  const { user, logout } = useAuthStore();

  const handleLogout = async () => {
    await AsyncStorage.removeItem('accessToken');
    await AsyncStorage.removeItem('user');
    logout();
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Avatar.Text size={80} label={user?.fullName?.substring(0, 2).toUpperCase() || 'U'} />
        <Title style={styles.name}>{user?.fullName}</Title>
        <Text>{user?.email}</Text>
      </View>

      <View style={styles.content}>
        <Button mode="contained" onPress={handleLogout} style={styles.logoutButton} color="red">
          Logout
        </Button>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#fff',
    flex: 1,
    padding: 20,
  },
  content: {
    flex: 1,
  },
  header: {
    alignItems: 'center',
    marginBottom: 40,
    marginTop: 20,
  },
  logoutButton: {
    backgroundColor: '#d32f2f',
    marginTop: 'auto',
  },
  name: {
    fontSize: 24,
    marginTop: 10,
  },
});
