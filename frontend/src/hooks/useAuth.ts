import { useAppSelector, useAppDispatch } from './useAppStore';
import { login, logout, fetchMe, verifyTwoFactor } from '@/store/authSlice';
import { useCallback } from 'react';

export function useAuth() {
  const dispatch = useAppDispatch();
  const { user, isAuthenticated, isLoading, isInitialized, error } = useAppSelector((state) => state.auth);

  const loginUser = useCallback(
    (username: string, password: string) => dispatch(login({ username, password })),
    [dispatch]
  );

  const verifyTwoFactorCode = useCallback(
    (challengeToken: string, code: string) => dispatch(verifyTwoFactor({ challengeToken, code })),
    [dispatch]
  );

  const logoutUser = useCallback(() => dispatch(logout()), [dispatch]);

  const fetchCurrentUser = useCallback(() => dispatch(fetchMe()), [dispatch]);

  return {
    user,
    isAuthenticated,
    isLoading,
    isInitialized,
    error,
    login: loginUser,
    verifyTwoFactor: verifyTwoFactorCode,
    logout: logoutUser,
    fetchMe: fetchCurrentUser,
  };
}
