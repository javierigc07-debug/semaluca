import { defineStore } from 'pinia'

export const useAuthStore = defineStore('auth', {
  state: () => {
    let savedUsers = []
    try {
      const stored = localStorage.getItem('semaluca_users')
      if (stored) savedUsers = JSON.parse(stored)
    } catch(e) {}
    
    if (savedUsers.length === 0) {
      savedUsers = [
        { username: 'admin', password: 'admin123', role: 'admin' },
        { username: 'user', password: 'user123', role: 'user' }
      ]
      localStorage.setItem('semaluca_users', JSON.stringify(savedUsers))
    }

    return {
      currentUser: null, // { username, role } or 'guest'
      users: savedUsers,
      error: null,
      successMsg: null
    }
  },
  getters: {
    isLoggedIn: (state) => state.currentUser !== null,
    isAdmin: (state) => state.currentUser?.role === 'admin',
    isCommon: (state) => state.currentUser?.role === 'user',
    isGuest: (state) => state.currentUser === 'guest'
  },
  actions: {
    login(username, password) {
      this.error = null
      this.successMsg = null
      const user = this.users.find(u => u.username === username && u.password === password)
      if (user) {
        this.currentUser = { username: user.username, role: user.role }
        return true
      } else {
        this.error = 'Usuario o contraseña incorrectos'
        return false
      }
    },
    register(username, password) {
      this.error = null
      this.successMsg = null
      if (this.users.find(u => u.username === username)) {
        this.error = 'El usuario ya existe'
        return false
      }
      this.users.push({ username, password, role: 'user' })
      localStorage.setItem('semaluca_users', JSON.stringify(this.users))
      this.successMsg = '¡Cuenta creada con éxito! Ahora puedes iniciar sesión.'
      return true
    },
    loginAsGuest() {
      this.error = null
      this.successMsg = null
      this.currentUser = 'guest'
    },
    logout() {
      this.currentUser = null
    }
  }
})
