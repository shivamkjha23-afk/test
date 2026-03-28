import axios from 'axios'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000'
})

export const fetchLiveData = async () => (await api.get('/data/live')).data
export const fetchPrediction = async (symbol, horizon) => (await api.post('/predict', { symbol, horizon })).data
export const fetchScenarios = async (symbol) => (await api.get('/scenarios', { params: { symbol } })).data
