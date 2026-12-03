import axios from 'axios';

// Same-origin service: no cross-origin errors or sleeping external host.
export const API_BASE = '/api';
export const apiClient = axios.create({baseURL: API_BASE, timeout: 20000});
