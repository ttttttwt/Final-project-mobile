import React, { useEffect } from 'react';
import { View, ActivityIndicator } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useAuthStore } from '../store/authStore';

interface AuthProviderProps {
    children: React.ReactNode;
}

export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
    const { login, logout, setLoading, isLoading } = useAuthStore();

    useEffect(() => {
        const checkAuth = async () => {
            setLoading(true);
            try {
                const token = await AsyncStorage.getItem('accessToken');
                const userStr = await AsyncStorage.getItem('user');

                if (token && userStr) {
                    const user = JSON.parse(userStr);
                    login(user, token);
                } else {
                    logout();
                }
            } catch (error) {
                console.error('Auth check failed:', error);
                logout();
            } finally {
                setLoading(false);
            }
        };

        checkAuth();
    }, [login, logout, setLoading]);

    if (isLoading) {
        return (
            <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
                <ActivityIndicator size="large" color="#0000ff" />
            </View>
        );
    }

    return <>{children}</>;
};
