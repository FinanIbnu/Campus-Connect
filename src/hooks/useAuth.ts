import { useEffect, useCallback } from 'react';
import { useAuthStore } from '../store/authStore';
import { AuthService } from '../services/auth';
import type { User } from '../types';

export const useAuth = () => {
    const { user, isLoading, setUser, setLoading, logout: storeLogout } = useAuthStore();

    const refreshUser = useCallback(async () => {
        // Without a valid login, forget the remembered user too. Otherwise the
        // pages and this check keep hiding and showing each other forever.
        const currentUser = await AuthService.getCurrentUser();
        setUser(currentUser as User | null);
    }, [setUser]);

    useEffect(() => {
        // Check current session from localStorage and validate with server
        const checkSession = async () => {
            setLoading(true);
            try {
                // First check if we have a stored user
                const storedUser = AuthService.getStoredUser();
                if (storedUser) {
                    setUser(storedUser as User);
                }

                // Validate token with server and get fresh user data
                await refreshUser();
            } catch (error) {
                console.error('Session check error:', error);
                setUser(null);
            } finally {
                setLoading(false);
            }
        };

        checkSession();
    }, [setUser, setLoading, refreshUser]);

    const handleLogout = async () => {
        await AuthService.logout();
        storeLogout();
    };

    return {
        user,
        isLoading,
        isAuthenticated: !!user,
        logout: handleLogout,
        refreshUser
    };
};
