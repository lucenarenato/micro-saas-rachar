import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';
import { router } from 'expo-router';

// ------------------------------------
// Configuração da URL base
// Ajuste via variável de ambiente Expo
// ------------------------------------
const BASE_URL = (process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:8000') + '/api';

const TOKEN_KEY = 'rachar_token';

// ------------------------------------
// Gerenciamento de token
// Web usa localStorage; nativo usa SecureStore
// ------------------------------------
export const tokenStorage = {
  get: () => {
    if (Platform.OS === 'web') {
      return Promise.resolve(localStorage.getItem(TOKEN_KEY));
    }
    return SecureStore.getItemAsync(TOKEN_KEY);
  },
  set: (token: string) => {
    if (Platform.OS === 'web') {
      localStorage.setItem(TOKEN_KEY, token);
      return Promise.resolve();
    }
    return SecureStore.setItemAsync(TOKEN_KEY, token);
  },
  remove: () => {
    if (Platform.OS === 'web') {
      localStorage.removeItem(TOKEN_KEY);
      return Promise.resolve();
    }
    return SecureStore.deleteItemAsync(TOKEN_KEY);
  },
};

// ------------------------------------
// Cliente HTTP base
// ------------------------------------
type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

interface ApiResponse<T> {
  data: T | null;
  error: string | null;
  status: number;
}

async function request<T>(
  method: HttpMethod,
  path: string,
  body?: unknown,
): Promise<ApiResponse<T>> {
  const token = await tokenStorage.get();

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  try {
    const response = await fetch(`${BASE_URL}${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });

    if (response.status === 204) {
      return { data: null, error: null, status: 204 };
    }

    if (response.status === 401) {
      await tokenStorage.remove();
      router.replace('/(auth)/login');
      return { data: null, error: 'Sessão expirada. Faça login novamente.', status: 401 };
    }

    const json = await response.json();

    if (!response.ok) {
      const message =
        json?.message ??
        (json?.errors ? Object.values(json.errors as Record<string, string[]>).flat().join(' ') : 'Erro desconhecido');
      return { data: null, error: message, status: response.status };
    }

    // Laravel API Resource wraps data in { data: ... }
    const responseData = json?.data !== undefined ? json.data : json;
    return { data: responseData as T, error: null, status: response.status };
  } catch (err) {
    return { data: null, error: 'Falha na conexão com o servidor.', status: 0 };
  }
}

// ------------------------------------
// Métodos de conveniência
// ------------------------------------
export const api = {
  get:    <T>(path: string)                   => request<T>('GET', path),
  post:   <T>(path: string, body?: unknown)   => request<T>('POST', path, body),
  put:    <T>(path: string, body?: unknown)   => request<T>('PUT', path, body),
  patch:  <T>(path: string, body?: unknown)   => request<T>('PATCH', path, body),
  delete: <T>(path: string)                   => request<T>('DELETE', path),
};

// ------------------------------------
// Endpoints nomeados
// ------------------------------------
export const authApi = {
  register: (payload: { full_name: string; email: string; password: string; password_confirmation: string }) =>
    api.post<{ user: import('../types').Profile; token: string }>('/auth/register', payload),

  login: (payload: { email: string; password: string }) =>
    api.post<{ user: import('../types').Profile; token: string }>('/auth/login', payload),

  me: () => api.get<import('../types').Profile>('/auth/me'),

  updateProfile: (payload: { full_name?: string; avatar_url?: string | null }) =>
    api.put<import('../types').Profile>('/auth/me', payload),

  logout: () => api.post('/auth/logout'),
};

export const groupsApi = {
  list: () =>
    api.get<import('../types').Group[]>('/groups'),

  get: (id: string) =>
    api.get<import('../types').Group>(`/groups/${id}`),

  create: (payload: { name: string; description: string; currency: string; nickname: string }) =>
    api.post<import('../types').Group>('/groups', payload),

  update: (id: string, payload: Partial<{ name: string; description: string; currency: string }>) =>
    api.put<import('../types').Group>(`/groups/${id}`, payload),

  delete: (id: string) => api.delete(`/groups/${id}`),

  join: (payload: { invite_code: string; nickname: string }) =>
    api.post<{ group_member_id: string }>('/groups/join', payload),

  leave: (groupId: string) => api.delete(`/groups/${groupId}/leave`),

  listMembers: (groupId: string) =>
    api.get<import('../types').GroupMember[]>(`/groups/${groupId}/members`),

  addExternalMember: (groupId: string, payload: { nickname: string; external_email?: string }) =>
    api.post<import('../types').GroupMember>(`/groups/${groupId}/members`, payload),

  removeMember: (groupId: string, memberId: string) =>
    api.delete(`/groups/${groupId}/members/${memberId}`),
};

export const expensesApi = {
  list: (groupId: string) =>
    api.get<import('../types').Expense[]>(`/groups/${groupId}/expenses`),

  create: (
    groupId: string,
    payload: {
      description: string;
      amount: number;
      paid_by: string;
      split_type: 'equal' | 'custom' | 'percentage';
      category: string;
      date: string;
      notes?: string;
      splits?: { member_id: string; amount: number }[];
    },
  ) => api.post<import('../types').Expense>(`/groups/${groupId}/expenses`, payload),

  update: (
    groupId: string,
    expenseId: string,
    payload: Partial<{
      description: string;
      amount: number;
      paid_by: string;
      split_type: string;
      category: string;
      date: string;
      notes: string;
      splits: { member_id: string; amount: number }[];
    }>,
  ) => api.put<import('../types').Expense>(`/groups/${groupId}/expenses/${expenseId}`, payload),

  delete: (groupId: string, expenseId: string) =>
    api.delete(`/groups/${groupId}/expenses/${expenseId}`),
};

export const settlementsApi = {
  list: (groupId: string) =>
    api.get<import('../types').Settlement[]>(`/groups/${groupId}/settlements`),

  create: (
    groupId: string,
    payload: { payer_id: string; receiver_id: string; amount: number; notes?: string },
  ) => api.post<import('../types').Settlement>(`/groups/${groupId}/settlements`, payload),
};

export const summaryApi = {
  get: (groupId: string) =>
    api.get<import('../types').GroupSummary>(`/groups/${groupId}/summary`),
};
