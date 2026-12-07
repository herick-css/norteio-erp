import axios from 'axios'

// Em desenvolvimento, o Vite proxy redireciona /api -> http://localhost:3001
// Em produção, substitua pela URL real do backend
const api = axios.create({
  baseURL: '/api',
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json'
  }
})

// Interceptor para debug (mostra erros no console)
api.interceptors.response.use(
  response => response,
  error => {
    if (error.response) {
      if (error.response.status === 401 && error.config?.url !== '/login') window.dispatchEvent(new Event('session-expired'))
      console.error('Erro na resposta da API:', error.response.status, error.response.data)
    } else if (error.request) {
      console.error('Sem resposta do servidor. Verifique se o backend está rodando em http://localhost:3001')
    } else {
      console.error('Erro na requisição:', error.message)
    }
    return Promise.reject(error)
  }
)

export default api
