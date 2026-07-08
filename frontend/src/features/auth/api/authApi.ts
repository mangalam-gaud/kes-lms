import { api } from '../../../store/api';
import { LoginResponse, User, UserSession, UserDevice, SecurityLogEntry } from '../types';

export const authApi = api.injectEndpoints({
  endpoints: (builder) => ({
    login: builder.mutation<LoginResponse, { username: string; password: string; deviceId?: string; deviceName?: string; turnstileToken?: string }>({
      query: (body) => ({
        url: '/auth/login',
        method: 'POST',
        body,
      }),
    }),

    logout: builder.mutation<void, void>({
      query: () => ({
        url: '/auth/logout',
        method: 'POST',
      }),
    }),

    getMe: builder.query<User, void>({
      query: () => '/auth/me',
      providesTags: ['User'],
    }),

    changePassword: builder.mutation<void, { currentPassword: string; newPassword: string }>({
      query: (body) => ({
        url: '/auth/change-password',
        method: 'POST',
        body,
      }),
    }),

    forgotPassword: builder.mutation<void, { email: string; turnstileToken?: string }>({
      query: (body) => ({
        url: '/auth/forgot-password',
        method: 'POST',
        body,
      }),
    }),

    resetPassword: builder.mutation<void, { token: string; password: string }>({
      query: (body) => ({
        url: '/auth/reset-password',
        method: 'POST',
        body,
      }),
    }),

    verifyEmail: builder.mutation<void, { token: string }>({
      query: (body) => ({
        url: '/auth/verify-email',
        method: 'POST',
        body,
      }),
    }),

    resendVerification: builder.mutation<void, { email: string }>({
      query: (body) => ({
        url: '/auth/resend-verification',
        method: 'POST',
        body,
      }),
    }),

    getSessions: builder.query<UserSession[], void>({
      query: () => '/auth/sessions',
    }),

    revokeSession: builder.mutation<void, string>({
      query: (sessionId) => ({
        url: `/auth/sessions/${sessionId}`,
        method: 'DELETE',
      }),
    }),

    getDevices: builder.query<UserDevice[], void>({
      query: () => '/auth/devices',
    }),

    removeDevice: builder.mutation<void, string>({
      query: (deviceId) => ({
        url: `/auth/devices/${deviceId}`,
        method: 'DELETE',
      }),
    }),

    getMySecurityLogs: builder.query<{ logs: SecurityLogEntry[]; total: number }, { page?: number; limit?: number }>({
      query: (params) => ({
        url: '/auth/security-logs',
        params,
      }),
    }),

    getAllSecurityLogs: builder.query<{ logs: SecurityLogEntry[]; total: number }, { page?: number; limit?: number }>({
      query: (params) => ({
        url: '/auth/security-logs/all',
        params,
      }),
    }),
  }),
});

export const {
  useLoginMutation,
  useLogoutMutation,
  useGetMeQuery,
  useChangePasswordMutation,
  useForgotPasswordMutation,
  useResetPasswordMutation,
  useVerifyEmailMutation,
  useResendVerificationMutation,
  useGetSessionsQuery,
  useRevokeSessionMutation,
  useGetDevicesQuery,
  useRemoveDeviceMutation,
  useGetMySecurityLogsQuery,
  useGetAllSecurityLogsQuery,
} = authApi;
